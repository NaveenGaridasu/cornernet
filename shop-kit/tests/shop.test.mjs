// Checks the shop site: its network, manifest, page actions, shared bridge reads, quote
// math, delivery and slots, cart refusals, the order dialog and orders. Uses the real
// runtime and page code; no LLM calls.
// Run from the site folder's parent:  node --test "<site>/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

const BASE = "http://localhost:8080";
globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;

const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
const NETWORK = manifest.networks[0].name;
const config = JSON.parse(await readFile(new URL(`../${NETWORK}.network.json`, import.meta.url), "utf8"));
const { SHOP } = await import("../js/shop-data.js");
const { ShopRules, rupees } = await import("../js/shop-rules.js");
const { ITEM_BY_CODE, toBaseUnits } = await import("../js/item-vocabulary.js");
const { ShopPage } = await import("../js/shop-page.js");
const { registerActions } = await import("../site-actions.js");
const { DemoClock } = await import("../js/demo-clock.js");
const bridge = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");

// Tests run at a fixed clock: 3 pm, so every shop still has slots today.
ShopPage.page.now = "15:00";

const scope = { base: BASE, network: NETWORK };
const registry = new ActionRegistry();
await registerActions({ register: registry.register.bind(registry, scope) });

async function run(name, args, approve = () => true) {
  const entry = registry.catalog(scope).find((item) => item.name === name);
  assert.ok(entry, `${name} is registered`);
  const plan = registry.prepare({ kind: "action", action: entry.ref, arguments: args });
  const receipts = await registry.execute(plan, approve, `test-${name}`);
  // A declined confirmation runs nothing; the runner reports it as "cancelled".
  return receipts === null ? { status: "cancelled" } : receipts[0];
}

function paise(text) {
  return Math.round(Number(text.replace(/[₹,]/g, "")) * 100);
}

const inStock = SHOP.products.filter((p) => p.stock !== "out");
const firstItem = inStock[0].item;
const PIN_OK = `${SHOP.deliveryPins[0]}001`;

test("the network is valid and matches the manifest", () => {
  const network = new AgentNetwork(config, NETWORK);
  assert.deepEqual(validateNetwork(network).errors, []);
  assert.equal(network.findFrontMan(), manifest.networks[0].front_man);
  assert.deepEqual(config.metadata?.sample_queries ?? manifest.networks[0].sample_queries, manifest.networks[0].sample_queries);
});

test("every agentTools name is a local-only page action, and every page action is listed", () => {
  const names = registry.catalog(scope).map((entry) => entry.name).sort();
  assert.deepEqual(names, [...manifest.actions.agentTools].sort());
  for (const entry of registry.catalog(scope)) {
    assert.equal(entry.availability ?? "local-only", "local-only");
  }
});

test("the bridge shares only reads, with every site, and never a cart or an order", () => {
  const shared = [];
  bridge.registerActions({ register: (definition) => shared.push(definition) });
  assert.deepEqual(shared.map((d) => d.name).sort(), ["check_delivery", "get_shop_state", "quote_items"]);
  for (const definition of shared) {
    assert.equal(definition.effect, "read");
    assert.equal(definition.availability, "bridge");
    assert.deepEqual(definition.callerOrigins, ["*"]);
    assert.ok(manifest.actions.agentTools.includes(definition.name));
  }
  const state = shared.find((d) => d.name === "get_shop_state").execute({});
  assert.equal(state.cart, undefined, "the bridge never sees a visitor's cart");
  assert.equal(state.latestOrder, undefined, "the bridge never sees a visitor's order");
  assert.equal(state.version, undefined);
  assert.deepEqual(state.items, ShopRules.itemCodes());
  // The bridge's quote is the page's quote.
  const args = { items: [{ item: firstItem, qty: 1 }], pin: PIN_OK, needBy: "19:00" };
  const fromBridge = shared.find((d) => d.name === "quote_items").execute(args);
  const fromPage = ShopPage.page.quoteItems(args);
  assert.deepEqual(fromBridge.quote.lines, fromPage.quote.lines);
  assert.equal(fromBridge.quote.total, fromPage.quote.total);
});

test("a read shared with another site uses the PIN area only, even when a full PIN code is sent", () => {
  const shared = [];
  bridge.registerActions({ register: (definition) => shared.push(definition) });
  const area = String(PIN_OK).slice(0, 3);
  const full = `${area}034`;
  const seen = [];
  const quoteItems = ShopRules.quoteItems;
  const checkDelivery = ShopRules.checkDelivery;
  ShopRules.quoteItems = (input) => { seen.push(input.pin); return quoteItems.call(ShopRules, input); };
  ShopRules.checkDelivery = (pin, ...rest) => { seen.push(pin); return checkDelivery.call(ShopRules, pin, ...rest); };
  try {
    const args = { items: [{ item: firstItem, qty: 1 }], needBy: "19:00" };
    const withFull = shared.find((d) => d.name === "quote_items").execute({ ...args, pin: full });
    const withArea = shared.find((d) => d.name === "quote_items").execute({ ...args, pin: area });
    assert.deepEqual(withFull.quote, withArea.quote);
    const delivery = shared.find((d) => d.name === "check_delivery").execute({ pin: full });
    assert.equal(delivery.area, `${area}xxx`);
  } finally {
    ShopRules.quoteItems = quoteItems;
    ShopRules.checkDelivery = checkDelivery;
  }
  assert.ok(seen.length >= 3);
  assert.ok(seen.every((pin) => pin === area), `the shop's rules saw only the area: ${seen.join(", ")}`);
});

test("every product maps to a vocabulary item in a category the shop lists, with a unit price", () => {
  const codes = new Set();
  for (const p of SHOP.products) {
    assert.ok(!codes.has(p.code), `${p.code} once`);
    codes.add(p.code);
    const item = ITEM_BY_CODE[p.item];
    assert.ok(item, `${p.code} item ${p.item}`);
    assert.ok(SHOP.categories.includes(item.category), `${p.code} category ${item.category}`);
    assert.ok(Number.isFinite(toBaseUnits(p.pack, p.unit, item.baseUnit)), `${p.code} pack converts`);
    assert.ok(p.price <= p.mrp, `${p.code} price at or under MRP`);
    const d = ShopRules.describeProduct(p);
    assert.match(d.unitPrice, /^₹[\d,.]+(\/kg|\/L| each)$/);
    assert.equal(d.price, rupees(p.price));
  }
});

test("quotes pick the cheapest pack per quantity and add up unit price, fees and total", () => {
  // Every in-stock item, at a few quantities: the chosen packs cost no more than any other
  // single pack size would, and the totals add up.
  for (const item of ShopRules.itemCodes()) {
    const info = ITEM_BY_CODE[item];
    for (const qty of [0.5, 1, 2, 3]) {
      const base = info.baseUnit === "piece" ? Math.ceil(qty * 2) : qty;
      const q = ShopRules.quoteItems({ items: [{ item, qty: base }] });
      assert.equal(q.ok, true);
      const packs = SHOP.products.filter((p) => p.item === item && p.stock !== "out");
      if (!packs.length) {
        assert.equal(q.lines.length, 0);
        assert.equal(q.unavailable[0].status, "out");
        continue;
      }
      const line = q.lines[0];
      const cheapest = Math.min(...packs.map((p) => Math.ceil(base / toBaseUnits(p.pack, p.unit, info.baseUnit) - 1e-9) * p.price));
      assert.equal(line.lineTotalPaise, cheapest, `${item} x${base}`);
      assert.equal(q.itemsTotalPaise, cheapest);
      const d = SHOP.delivery;
      const fee = d.freeOver && cheapest >= d.freeOver ? 0 : d.fee;
      assert.equal(q.deliveryFeePaise, fee);
      assert.equal(q.packingPaise, d.packing || 0);
      assert.equal(q.totalPaise, cheapest + fee + (d.packing || 0));
      assert.equal(q.quote.total, q.totalPaise / 100);
      assert.equal(q.belowMinimum, Boolean(d.minimumOrder && cheapest < d.minimumOrder));
    }
  }
});

test("quotes name what is out, what is not sold, and the substitutes on offer", () => {
  const out = SHOP.products.find((p) => p.stock === "out");
  const notSold = Object.keys(ITEM_BY_CODE).find((code) => !SHOP.products.some((p) => p.item === code));
  const q = ShopRules.quoteItems({ items: [{ item: firstItem, qty: 1 }, { item: notSold, qty: 1 }, ...(out ? [{ item: out.item, qty: 1 }] : [])] });
  assert.equal(q.lines.length, 1);
  const missing = q.unavailable.find((u) => u.item === notSold);
  assert.equal(missing.status, "not-stocked");
  if (out) {
    const entry = q.unavailable.find((u) => u.item === out.item);
    assert.equal(entry.status, "out");
    const alts = SHOP.substitutions?.[out.item] || [];
    assert.deepEqual(entry.substitutes.map((s) => s.item), alts.filter((alt) => ShopRules.bestPack(alt, 1)));
    for (const s of entry.substitutes) {
      assert.equal(s.lineTotalPaise, ShopRules.bestPack(s.item, 1).cost);
    }
  }
  // Refusals: unknown item, bad quantity, wrong unit.
  assert.equal(ShopRules.quoteItems({ items: [{ item: "unicorn", qty: 1 }] }).ok, false);
  assert.equal(ShopRules.quoteItems({ items: [{ item: firstItem, qty: 0 }] }).ok, false);
  const kgItem = ShopRules.itemCodes().find((c) => ITEM_BY_CODE[c].baseUnit === "kg");
  if (kgItem) {
    assert.equal(ShopRules.quoteItems({ items: [{ item: kgItem, qty: 1, unit: "l" }] }).field, "unit");
    assert.equal(ShopRules.quoteItems({ items: [{ item: kgItem, qty: 500, unit: "g" }] }).lines[0].requested, "500 g");
  }
  assert.equal(ShopRules.quoteItems({ items: [] }).ok, false);
});

test("delivery takes a full PIN or its first 3 digits, lists slots that meet a time, and refuses other areas", () => {
  const full = ShopRules.checkDelivery(PIN_OK, "15:00", "19:00");
  const short = ShopRules.checkDelivery(SHOP.deliveryPins[0], "15:00", "19:00");
  assert.equal(full.deliverable, true);
  assert.deepEqual(full.slots, short.slots);
  assert.ok(full.slots.length > 0, "slots at 3 pm");
  for (const slot of full.slots) {
    assert.equal(slot.meetsNeedBy, slot.day === "today" && slot.end <= "19:00");
  }
  assert.ok(full.slots.some((s) => s.meetsNeedBy), "a slot meets 7 pm");
  // Slots that already started are gone; next-day slots stay.
  const late = ShopRules.checkDelivery(PIN_OK, "21:30");
  assert.ok(late.slots.every((s) => s.day === "tomorrow"));
  const elsewhere = ShopRules.checkDelivery("110001");
  assert.equal(elsewhere.deliverable, false);
  assert.deepEqual(elsewhere.slots, []);
  assert.equal(ShopRules.checkDelivery("56").ok, false);
  assert.equal(ShopRules.checkDelivery("5600a1").ok, false);
});

test("reads change nothing on the page", async () => {
  const before = document.snapshot();
  for (const [name, args] of [["get_shop_state", {}], ["quote_items", { items: [{ item: firstItem, qty: 2 }], pin: PIN_OK }], ["check_delivery", { pin: SHOP.deliveryPins[0] }]]) {
    const receipt = await run(name, args);
    assert.equal(receipt.status, "succeeded", name);
    assert.equal(receipt.result.ok ?? true, true, name);
  }
  assert.deepEqual(document.snapshot(), before);
  const state = await run("get_shop_state", {});
  assert.equal(state.result.products.length, SHOP.products.length);
  assert.equal(state.result.cart.count, 0);
});

test("set_cart changes the cart and the page, and refuses without changing anything", async () => {
  const p = inStock[0];
  const ok = await run("set_cart", { changes: [{ product: p.code, count: 2 }] });
  assert.equal(ok.result.ok, true);
  assert.equal(ok.result.cart.count, 2);
  assert.equal(paise(ok.result.cart.itemsTotal), p.price * 2);
  assert.match(document.getElementById("cart-badge").textContent, /^2 · ₹/);
  const before = document.snapshot();
  const version = ShopPage.page.version;
  // The schema refuses an unknown product, too many or a fraction before anything runs.
  for (const changes of [[{ product: "NOPE-1", count: 1 }], [{ product: p.code, count: 21 }], [{ product: p.code, count: 1.5 }]]) {
    await assert.rejects(run("set_cart", { changes }), /Invalid arguments/);
    assert.equal(ShopPage.page.version, version);
    assert.deepEqual(document.snapshot(), before);
  }
  // The rules refuse them as well, for the page's own buttons.
  assert.equal(ShopRules.checkCart({}, [{ product: "NOPE-1", count: 1 }]).ok, false);
  assert.equal(ShopRules.checkCart({}, [{ product: p.code, count: 21 }]).ok, false);
  const out = SHOP.products.find((x) => x.stock === "out");
  if (out) {
    const refused = await run("set_cart", { changes: [{ product: out.code, count: 1 }] });
    assert.equal(refused.result.ok, false);
    assert.deepEqual(document.snapshot(), before);
  }
  // Removing with count 0.
  const gone = await run("set_cart", { changes: [{ product: p.code, count: 0 }] });
  assert.equal(gone.result.cart.count, 0);
});

test("choose_slot takes only a slot on offer now", async () => {
  const slots = ShopRules.slots("15:00");
  const bad = await run("choose_slot", { slotId: "never" });
  assert.equal(bad.result.ok, false);
  assert.equal(ShopPage.page.cart.slotId, null);
  const good = await run("choose_slot", { slotId: slots[0].id });
  assert.equal(good.result.ok, true);
  assert.equal(ShopPage.page.cart.slotId, slots[0].id);
});

test("place_order: hidden refusals, stale versions, a declined dialog and a confirmed order", async () => {
  // Fill the cart past the minimum order with in-stock products.
  const changes = [];
  let total = 0;
  for (const p of inStock) {
    if (total >= Math.max(SHOP.delivery.minimumOrder || 0, 1)) break;
    changes.push({ product: p.code, count: 1 });
    total += p.price;
  }
  await run("set_cart", { changes });
  const slot = ShopRules.slots("15:00")[0];
  await run("choose_slot", { slotId: slot.id });
  const version = ShopPage.page.version;
  const good = { name: "  Priya Raman ", phone: "98450 12345", address: "12, 3rd Cross, Lakeview Layout", pin: PIN_OK, expectedVersion: version };
  for (const [field, bad] of [["name", { name: "P" }], ["phone", { phone: "12345" }], ["address", { address: "x" }], ["pin", { pin: "5600" }], ["pin", { pin: "110001" }], ["expectedVersion", { expectedVersion: version - 1 }], ["expectedVersion", { expectedVersion: version + 1 }]]) {
    const check = ShopPage.page.checkOrder({ ...good, ...bad });
    assert.equal(check.ok, false, field);
    assert.equal(check.field, field);
    const content = AssistantMount.dialogContent({ action: "place_order", origin: BASE, effect: "irreversible", arguments: { ...good, ...bad } });
    assert.equal(content.refusal, check.reason, "no dialog opens for a refused order");
  }
  // The dialog shows the real details.
  const content = AssistantMount.dialogContent({ action: "place_order", origin: BASE, effect: "irreversible", arguments: good });
  const quote = ShopRules.cartQuote(ShopPage.page.cart);
  assert.equal(content.details["Total on delivery"], quote.total);
  assert.equal(content.details.Name, "Priya Raman");
  assert.equal(content.details.Mobile, "9845012345");
  assert.ok(content.details.Slot.includes(slot.label));
  assert.ok(!JSON.stringify(AssistantMount.DIALOGS).includes("TODO"));
  // Declined: nothing happens.
  const declined = await run("place_order", good, () => false);
  assert.equal(declined.status, "cancelled");
  assert.equal(ShopPage.page.latestOrder, null);
  // Confirmed: the order is recorded, the cart is emptied, and the page shows it.
  const placed = await run("place_order", good);
  assert.equal(placed.status, "succeeded");
  assert.equal(placed.result.ok, true);
  assert.equal(placed.result.totalPaise, quote.totalPaise);
  assert.equal(placed.result.lines.length, changes.length);
  assert.equal(document.getElementById("order-result").hidden, false);
  assert.equal(ShopPage.page.getState().cart.count, 0);
  // The old version is now stale, and the cart is empty.
  const again = await run("place_order", good);
  assert.equal(again.result.ok, false);
});

test("an empty cart or one under the minimum order cannot be ordered", () => {
  const args = { name: "Priya Raman", phone: "9845012345", address: "12, 3rd Cross, Lakeview Layout", pin: PIN_OK, expectedVersion: ShopPage.page.version };
  assert.equal(ShopPage.page.checkOrder(args).field, "items");
  if (SHOP.delivery.minimumOrder) {
    const cheap = inStock.reduce((a, b) => (a.price <= b.price ? a : b));
    if (cheap.price < SHOP.delivery.minimumOrder) {
      ShopPage.page.setCart([{ product: cheap.code, count: 1 }]);
      const check = ShopPage.page.checkOrder({ ...args, expectedVersion: ShopPage.page.version });
      assert.equal(check.ok, false);
      assert.match(check.reason, /Minimum order/);
      assert.equal(document.getElementById("order-submit").disabled, true);
      ShopPage.page.setCart([{ product: cheap.code, count: 0 }]);
    }
  }
});

test("instructions stay grounded, and a basket's request gets the QUOTE line rule with the quote's fields", () => {
  const front = config.tools.find((t) => t.name === manifest.networks[0].front_man);
  const text = JSON.stringify(config);
  assert.ok(!/demo_mode/i.test(text));
  const rules = config.commondefs.replacement_strings;
  assert.ok(front.instructions.includes("{honesty_rules}") || front.instructions.includes("Never hide a fee"));
  assert.ok(front.instructions.includes("{quote_rules}") || front.instructions.includes("QUOTE"));
  assert.match(rules.honesty_rules, /Never hide a fee/);
  assert.match(rules.quote_rules, /starts with "Quote:"/);
  const example = JSON.parse(rules.quote_rules.match(/QUOTE (\{.*\})/)[1]);
  const quote = ShopRules.quoteItems({ items: [{ item: firstItem, qty: 1 }], pin: PIN_OK }).quote;
  for (const key of Object.keys(quote)) {
    assert.ok(Object.hasOwn(example, key), `example has ${key}`);
  }
  for (const key of Object.keys(quote.lines[0])) {
    assert.ok(Object.hasOwn(example.lines[0], key), `example line has ${key}`);
  }
});

test("a cart handed over in the URL hash fills the cheapest packs, and skips what it cannot read", () => {
  const p = inStock[0];
  const info = ITEM_BY_CODE[p.item];
  const qty = info.baseUnit === "piece" ? `x${p.pack}` : `${p.pack}${p.unit}`;
  const handed = ShopPage.cartFromHash(`#cart=${p.item}:${qty},unicorn:2kg,${p.item}:nonsense`);
  assert.deepEqual(handed.changes, [{ product: ShopRules.bestPack(p.item, toBaseUnits(p.pack, p.unit, info.baseUnit)).product.code, count: 1 }]);
  assert.deepEqual(handed.skipped, ["unicorn:2kg", `${p.item}:nonsense`]);
  assert.deepEqual(ShopPage.cartFromHash("#nothing"), { changes: [], skipped: [] });
  const notSold = Object.keys(ITEM_BY_CODE).find((code) => !SHOP.products.some((x) => x.item === code));
  assert.deepEqual(ShopPage.cartFromHash(`#cart=${notSold}:x1`).changes, []);
  const applied = ShopPage.page.applyCartHash(`#cart=${p.item}:${qty}`);
  assert.equal(applied.ok, true);
  assert.equal(document.getElementById("cart-note").hidden, false);
  assert.match(document.getElementById("cart-note").textContent, /CornerNet/);
  ShopPage.page.setCart([{ product: handed.changes[0].product, count: 0 }]);
});

test("the clock is Asia/Kolkata demo time by default, a request's stamp is read as now, and live mode flags a missed time", () => {
  assert.equal(DemoClock.stamp(), "Sat 14:00");
  assert.equal(DemoClock.parse("now: Sat 14:00"), "14:00");
  assert.equal(DemoClock.parse("Sat 9:05"), "09:05");
  assert.equal(DemoClock.parse("junk"), null);
  assert.equal(DemoClock.parse("Sat 25:00"), null);
  const p = inStock[0];
  const item = { item: p.item, qty: p.pack, unit: p.unit };
  // Asked for 2 pm with a 7 pm need-by, some slot meets it (no explicit now: the demo clock).
  const atTwo = ShopRules.quoteItems({ items: [item], pin: SHOP.deliveryPins[0], needBy: "19:00" });
  assert.ok(atTwo.quote.slots.some((s) => s.day === "today" && s.end <= "19:00"), `a slot by 7 pm at 2 pm: ${JSON.stringify(atTwo.quote.slots)}`);
  const stamped = ShopRules.quoteItems({ items: [item], pin: SHOP.deliveryPins[0], needBy: "19:00", now: "Sat 19:35" });
  assert.ok(!stamped.quote.slots.some((s) => s.day === "today" && s.end <= "19:00"), "a request stamped 19:35 gets no slot by 7 pm");
  assert.deepEqual(ShopRules.quoteItems({ items: [item], pin: SHOP.deliveryPins[0], needBy: "19:00", now: "Sat 14:00" }).quote.slots, atTwo.quote.slots, "the stamp and the demo clock agree");
  // Live mode at 19:35 IST, with no stamp: the shop's own clock says the same.
  const restore = DemoClock.dateNow;
  try {
    DemoClock.dateNow = () => new Date("2026-12-12T14:05:00Z");
    DemoClock.setMode("live");
    assert.equal(DemoClock.stamp(), "Sat 19:35");
    const live = ShopRules.checkDelivery(SHOP.deliveryPins[0], undefined, "19:00");
    assert.ok(live.slots.every((s) => s.meetsNeedBy === false), `live 19:35 flags every slot: ${JSON.stringify(live.slots)}`);
    assert.ok(!live.slots.some((s) => s.day === "today" && s.end <= "19:00"), "nothing by 7 pm at 19:35");
    assert.equal(ShopPage.page.getState().clock.mode, "live");
  } finally {
    DemoClock.dateNow = restore;
    DemoClock.setMode("demo");
  }
});
