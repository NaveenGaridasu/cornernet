#!/usr/bin/env node
// Judge QA, Phase 1: recompute every rupee figure from the shops' own price data, then
// compare it with what the four sites show.
//
// Part 1 reads shops/*.config.json (prices, MRPs, stock, substitutes, delivery fee, free
// delivery threshold, minimum order, packing, slots) and works out, with its own
// arithmetic (it does not call shop-rules.js or basket-rules.js): each shop's quote for
// the example list, every possible split, the best split, the "one kirana first" way,
// the like-for-like comparison, the fees avoided and the one-shop options.
// Part 2 loads the sites and reads every figure off the page: static text, the finished
// no-key run, and each shop's cart from the run's hand-off link.
//
// It changes nothing. Usage:
//   node tools/numbers-check.mjs                 # live sites
//   node tools/numbers-check.mjs --env local     # the local build
//   node tools/numbers-check.mjs --json out.json # also write every row as JSON
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";
import { ITEM_BY_CODE } from "../shop-kit/js/item-vocabulary.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i === -1 ? fallback : args[i + 1]; };
const ENV = flag("--env", "prod");
const JSON_OUT = flag("--json", null);
const deploy = JSON.parse(readFileSync(path.join(root, "deploy.config.json"), "utf8"));
const origins = deploy[ENV] || deploy.environments?.[ENV];
if (!origins) { console.error(`No "${ENV}" in deploy.config.json: ${Object.keys(deploy).join(", ")}`); process.exit(2); }
const originOf = (id) => String(typeof origins[id] === "string" ? origins[id] : origins[id]?.origin || origins[id]?.url).replace(/\/$/, "");

// ---------------------------------------------------------------- part 1: recompute

const SHOP_IDS = ["ravi", "greenleaf", "dailybake"];
const SHOPS = Object.fromEntries(SHOP_IDS.map((id) => [id, JSON.parse(readFileSync(path.join(root, "shops", `${id}.config.json`), "utf8"))]));
const SHORT = { ravi: "Rajwada", greenleaf: "Green Leaf", dailybake: "Daily Bake" };

/** "₹1,234" or "₹32.50" from paise. */
const rs = (paise) => {
  const whole = Math.floor(Math.abs(paise) / 100);
  const rest = Math.abs(paise) % 100;
  return `${paise < 0 ? "-" : ""}₹${whole.toLocaleString("en-IN")}${rest ? "." + String(rest).padStart(2, "0") : ""}`;
};
const toBase = (qty, unit, baseUnit) => {
  if (baseUnit === "kg") return unit === "g" ? qty / 1000 : unit === "kg" ? qty : NaN;
  if (baseUnit === "l") return unit === "ml" ? qty / 1000 : unit === "l" ? qty : NaN;
  return unit === "piece" ? qty : NaN;
};
const mins = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const clockLabel = (total) => { const h24 = Math.floor(total / 60) % 24; const m = total % 60; return `${h24 % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h24 < 12 ? "am" : "pm"}`; };
const unitSuffix = (baseUnit) => (baseUnit === "piece" ? " each" : baseUnit === "l" ? "/L" : "/kg");
const unitPriceText = (product) => { const base = ITEM_BY_CODE[product.item].baseUnit; return `${rs(Math.round(product.price / toBase(product.pack, product.unit, base)))}${unitSuffix(base)}`; };

// The example list on CornerNet ("Try the example list"), as item codes.
const LIST = [
  { item: "toor-dal", qty: 1, unit: "kg" }, { item: "rice", qty: 5, unit: "kg" }, { item: "onion", qty: 2, unit: "kg" },
  { item: "tomato", qty: 1, unit: "kg" }, { item: "potato", qty: 1, unit: "kg" }, { item: "coriander", qty: 1, unit: "piece" },
  { item: "milk", qty: 1, unit: "l" }, { item: "eggs", qty: 6, unit: "piece" }, { item: "bread", qty: 1, unit: "piece" },
];
const NOW = "14:00"; // the demo clock, Sat 2:00 pm
const NEED_BY = "19:00"; // the page's default "need it by"

/** Cheapest way to cover `base` units with one in-stock pack size; ties go to the smaller overshoot. */
function bestPack(shopId, item, base) {
  let best = null;
  for (const p of SHOPS[shopId].data.products.filter((q) => q.item === item && q.stock !== "out")) {
    const packBase = toBase(p.pack, p.unit, ITEM_BY_CODE[item].baseUnit);
    const count = Math.ceil(base / packBase - 1e-9);
    const cost = count * p.price;
    if (!best || cost < best.cost || (cost === best.cost && count * packBase < best.covers)) best = { product: p, count, cost, covers: count * packBase, mrpCost: count * p.mrp };
  }
  return best;
}

/** Delivery, packing and total for an items subtotal at one shop. */
function fees(shopId, items) {
  const d = SHOPS[shopId].data.delivery;
  const topUp = d.minimumOrder && items < d.minimumOrder ? d.minimumOrder - items : 0;
  const free = Boolean(d.freeOver && items >= d.freeOver);
  const fee = items === 0 ? 0 : free ? 0 : d.fee;
  const packing = items === 0 ? 0 : d.packing || 0;
  return { fee, packing, topUp, free, gap: d.freeOver && !free ? d.freeOver - items : 0, total: items + fee + packing };
}

/** The slots a shop offers from `now`, the way shops/*.config.json describes them. */
function slots(shopId, now) {
  const s = SHOPS[shopId].data.delivery.slots;
  if (Array.isArray(s)) return s.filter((x) => x.nextDay || mins(x.start) >= mins(now)).map((x) => ({ label: x.label, start: mins(x.start), end: mins(x.end), day: x.nextDay ? "tomorrow" : "today" }));
  const out = [];
  let start = Math.max(Math.ceil((mins(now) + s.leadMinutes) / s.every) * s.every, mins(s.from));
  while (out.length < 6 && start + s.every <= mins(s.to)) { out.push({ label: `${clockLabel(start)}–${clockLabel(start + s.every)}`, start, end: start + s.every, day: "today" }); start += s.every; }
  return out;
}
const slotFor = (shopId) => slots(shopId, NOW).find((s) => s.day === "today" && s.end <= mins(NEED_BY)) || null;

/** One shop's answer for the part of the list it stocks. */
function quote(shopId, list) {
  const data = SHOPS[shopId].data;
  const mine = list.filter((w) => data.products.some((p) => p.item === w.item));
  const lines = [];
  const out = [];
  for (const w of mine) {
    const base = toBase(w.qty, w.unit, ITEM_BY_CODE[w.item].baseUnit);
    const best = bestPack(shopId, w.item, base);
    if (best) { lines.push({ item: w.item, base, ...best }); continue; }
    const subs = (data.substitutions?.[w.item] || []).map((alt) => ({ alt, best: bestPack(shopId, alt, base) })).filter((x) => x.best).map((x) => ({ item: x.alt, cost: x.best.cost, product: x.best.product, count: x.best.count }));
    out.push({ item: w.item, subs });
  }
  const items = lines.reduce((s, l) => s + l.cost, 0);
  return { shop: shopId, asked: mine.map((w) => w.item), lines, out, items, mrp: lines.reduce((s, l) => s + l.mrpCost, 0), ...fees(shopId, items) };
}

/** A set of picks (one per item) turned into per-shop baskets with every fee. */
function candidate(picks) {
  const baskets = SHOP_IDS.filter((id) => picks.some((p) => p.shop === id)).map((id) => {
    const mine = picks.filter((p) => p.shop === id);
    const d = SHOPS[id].data.delivery;
    const items = mine.reduce((s, p) => s + p.cost, 0);
    const topUp = d.minimumOrder && items < d.minimumOrder ? d.minimumOrder - items : 0;
    const fee = d.freeOver && items + topUp >= d.freeOver ? 0 : d.fee;
    const slot = slotFor(id);
    return { shop: id, picks: mine, items, topUp, fee, packing: d.packing || 0, avoided: d.fee && fee === 0 ? d.fee : 0, total: items + topUp + fee + (d.packing || 0), slot };
  });
  return { baskets, shops: baskets.length, total: baskets.reduce((s, b) => s + b.total, 0), avoided: baskets.reduce((s, b) => s + b.avoided, 0), ready: Math.max(...baskets.map((b) => (b.slot ? b.slot.end : 24 * 60 + 1))), late: baskets.some((b) => !b.slot) };
}

function recompute(list) {
  const quotes = SHOP_IDS.map((id) => quote(id, list)).filter((q) => q.asked.length);
  // The ways to buy each item: the real item wherever a shop has it, else a shop's own substitute.
  const options = list.map((w) => {
    const direct = quotes.flatMap((q) => q.lines.filter((l) => l.item === w.item).map((l) => ({ shop: q.shop, item: w.item, wanted: w.item, cost: l.cost, base: l.base })));
    if (direct.length) return direct;
    return quotes.flatMap((q) => q.out.filter((o) => o.item === w.item).flatMap((o) => o.subs.map((s) => ({ shop: q.shop, item: s.item, wanted: w.item, cost: s.cost, base: toBase(w.qty, w.unit, ITEM_BY_CODE[w.item].baseUnit) }))));
  });
  const covered = options.filter((o) => o.length);
  const rank = { cheapest: (c) => [c.late ? 1 : 0, c.total, c.shops, c.ready], fastest: (c) => [c.late ? 1 : 0, c.ready, c.total, c.shops], fewest: (c) => [c.late ? 1 : 0, c.shops, c.total, c.ready] };
  const less = (a, b) => { for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
  const bests = { cheapest: null, fastest: null, fewest: null };
  let tried = 0;
  const walk = (i, picks) => {
    if (i === covered.length) {
      tried += 1;
      const c = candidate(picks);
      for (const key of Object.keys(bests)) if (!bests[key] || less(rank[key](c), rank[key](bests[key]))) bests[key] = c;
      return;
    }
    for (const o of covered[i]) walk(i + 1, [...picks, o]);
  };
  walk(0, []);
  // One shop only, real items only.
  const singles = quotes.map((q) => ({ ...candidate(q.lines.filter((l) => list.some((w) => w.item === l.item)).map((l) => ({ shop: q.shop, item: l.item, wanted: l.item, cost: l.cost, base: l.base }))), shop: q.shop, covers: q.lines.length })).sort((a, b) => b.covers - a.covers || a.total - b.total);
  // The usual way: fill up at the shop with the most of the list, then the most of what is left, and so on.
  let left = list.map((w) => w.item);
  const usualPicks = [];
  const order = [];
  while (left.length) {
    let top = null;
    for (const q of quotes) {
      const mine = q.lines.filter((l) => left.includes(l.item));
      if (!mine.length) continue;
      const cost = mine.reduce((s, l) => s + l.cost, 0);
      const starts = !order.length && q.shop === singles[0].shop;
      if (!top || starts || (!top.starts && (mine.length > top.mine.length || (mine.length === top.mine.length && cost < top.cost)))) top = { q, mine, cost, starts };
    }
    if (!top) break;
    for (const l of top.mine) usualPicks.push({ shop: top.q.shop, item: l.item, wanted: l.item, cost: l.cost, base: l.base });
    order.push(top.q.shop);
    left = left.filter((item) => !top.mine.some((l) => l.item === item));
  }
  const usual = { ...candidate(usualPicks), order, covers: usualPicks.length, missing: left };
  const best = bests.cheapest;
  const real = best.baskets.flatMap((b) => b.picks.filter((p) => p.item === p.wanted));
  const same = candidate(real);
  return { quotes, bests, best, singles, usual, same, tried, saving: usual.total - same.total, extra: best.total - same.total };
}

const R = recompute(LIST);
const Q = Object.fromEntries(R.quotes.map((q) => [q.shop, q]));
const B = Object.fromEntries(R.best.baskets.map((b) => [b.shop, b]));
const U = Object.fromEntries(R.usual.baskets.map((b) => [b.shop, b]));
const S = Object.fromEntries(R.same.baskets.map((b) => [b.shop, b]));
const costAt = (shop, items) => items.reduce((s, item) => s + Q[shop].lines.find((l) => l.item === item).cost, 0);

// ---------------------------------------------------------------- part 2: read the sites

const rows = [];
const figs = (text) => (String(text).match(/₹ ?\d+(?:,\d+)*(?:\.\d\d)?/g) || []).map((f) => f.replace(/\s/g, ""));
/** Compare the rupee figures in a piece of page text, in order, with the recomputed ones. */
function check(site, where, shownText, expected, note = "") {
  const shown = figs(shownText);
  const want = expected.map((e) => (typeof e === "number" ? rs(e) : e));
  const ok = shown.length === want.length && shown.every((f, i) => f === want[i]);
  rows.push({ site, where, shown: shown.join(" ") || String(shownText).trim().slice(0, 60) || "(nothing)", expected: want.join(" "), ok, note });
}
/** Compare a whole string. */
function same(site, where, shownText, expected, note = "") {
  const shown = String(shownText ?? "(missing)").replace(/\s+/g, " ").trim();
  rows.push({ site, where, shown, expected, ok: shown === expected, note });
}
const sweeps = [];
/** Every rupee figure in a page state must be a recomputed value for that page. */
function sweep(site, state, text, allowed) {
  const all = [...String(text).matchAll(/₹ ?\d+(?:,\d+)*(?:\.\d\d)?/g)];
  const odd = all.filter((m) => !allowed.has(m[0].replace(/\s/g, ""))).map((m) => `${m[0]} in "${text.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, " ")}"`);
  sweeps.push({ site, state, count: all.length, odd });
}
const pageText = (page) => page.evaluate(() => {
  const labels = [...document.querySelectorAll("[aria-label], [title], [placeholder], [data-say], [alt]")].map((n) => ["aria-label", "title", "placeholder", "data-say", "alt"].map((a) => n.getAttribute(a) || "").join(" "));
  const svg = [...document.querySelectorAll("svg text")].map((n) => n.textContent);
  return `${document.body.innerText}\n${labels.join("\n")}\n${svg.join("\n")}`;
});

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const errors = [];
const watch = (page, name) => {
  page.on("pageerror", (e) => errors.push(`${name}: page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: console error: ${m.text()}`); });
};

// ----- the three shops: every product, the fee lines, and carts
const pieceName = (item, count) => { const name = ITEM_BY_CODE[item].name; const one = /\(bunch\)/.test(name) ? "bunch" : /\(loaf\)/.test(name) ? "loaf" : item === "eggs" ? "egg" : "piece"; return count === 1 ? one : one === "bunch" ? "bunches" : `${one}s`; };
const packText = (p) => (p.unit === "piece" ? `${p.pack} ${pieceName(p.item, p.pack)}` : `${p.pack} ${p.unit === "l" ? "L" : p.unit}`);

async function openShop(id, hash = "") {
  const page = await context.newPage();
  watch(page, `${id}${hash}`);
  await page.goto(`${originOf(id)}/${hash}`, { waitUntil: "load" });
  if (hash) await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#demo-clock[data-mounted] b", { timeout: 30000 });
  await page.waitForTimeout(900);
  return page;
}

const allowedExtra = {};
function shopAllowed(id) {
  const d = SHOPS[id].data;
  const set = new Set([...[d.delivery.fee, d.delivery.freeOver, d.delivery.minimumOrder, d.delivery.packing].filter(Boolean).map(rs), ...(allowedExtra[id] || [])]);
  for (const p of d.products) {
    set.add(rs(p.price)); set.add(rs(p.mrp));
    set.add(unitPriceText(p).replace(/( each|\/kg|\/L)$/, ""));
    const unitOf = (q) => q.price / toBase(q.pack, q.unit, ITEM_BY_CODE[q.item].baseUnit);
    const sameProduct = d.products.filter((q) => q.item === p.item && q.name === p.name && q.stock !== "out").map(unitOf);
    if (sameProduct.length > 1) set.add(rs(Math.round(Math.max(...sameProduct) - Math.min(...sameProduct))));
  }
  return set;
}

async function checkCart(id, label, wants, extra = {}) {
  const site = SHOPS[id].data.name;
  const hash = `#cart=${wants.map((w) => `${w.item}:${w.unit === "piece" ? `x${w.qty}` : `${w.qty}${w.unit === "l" ? "L" : w.unit}`}`).join(",")}`;
  const page = await openShop(id, extra.hash || hash);
  const where = `cart from ${extra.hash || hash} (${label})`;
  const lines = wants.map((w) => bestPack(id, w.item, toBase(w.qty, w.unit, ITEM_BY_CODE[w.item].baseUnit)));
  const items = lines.reduce((s, l) => s + l.cost, 0);
  const mrp = lines.reduce((s, l) => s + l.mrpCost, 0);
  const f = fees(id, items);
  const shown = await page.evaluate(() => ({
    lines: [...document.querySelectorAll("#cart-lines .cart-line")].map((li) => ({ name: li.querySelector(".cart-name")?.textContent, meta: li.querySelector(".cart-meta")?.textContent, amount: li.querySelector(".cart-amount")?.textContent })),
    receipt: Object.fromEntries([...document.querySelectorAll("#cart-receipt dl.receipt dt")].map((dt) => [dt.textContent.trim(), dt.nextElementSibling?.textContent.trim()])),
    progress: document.querySelector("#cart-receipt .progress")?.textContent.trim() || "",
    receiptText: document.querySelector("#cart-receipt")?.innerText || "",
    note: document.querySelector("#cart-note")?.hidden ? "" : document.querySelector("#cart-note")?.textContent || "",
    bar: [...document.querySelectorAll("a, button, span, p")].filter((n) => /^\s*\d+ · ₹[\d,]+\s*$/.test(n.textContent) && !n.children.length).map((n) => n.textContent.trim())[0] || "",
    slots: [...document.querySelectorAll("#slot-list .slot-label")].map((n) => n.textContent.trim()),
    all: document.body.innerText,
  }));
  rows.push({ site, where: `${where}: number of lines`, shown: String(shown.lines.length), expected: String(lines.length), ok: shown.lines.length === lines.length, note: "" });
  lines.forEach((l, i) => {
    const got = shown.lines[i] || {};
    same(site, `${where}: line ${i + 1} name and pack`, `${got.name} · ${got.meta}`, `${l.product.name} · ${packText(l.product)} × ${l.count} · ${unitPriceText(l.product)}`);
    check(site, `${where}: line ${i + 1} amount (${l.product.name})`, got.amount, [l.cost]);
  });
  check(site, `${where}: Items`, shown.receipt.Items, [items]);
  if (mrp > items) check(site, `${where}: You save vs MRP`, shown.receipt["You save vs MRP"], [mrp - items]);
  else rows.push({ site, where: `${where}: You save vs MRP`, shown: shown.receipt["You save vs MRP"] || "(not shown)", expected: "(not shown)", ok: !shown.receipt["You save vs MRP"], note: "" });
  same(site, `${where}: Delivery`, shown.receipt.Delivery, f.fee ? rs(f.fee) : "Free");
  if (f.packing) check(site, `${where}: Packing`, shown.receipt.Packing, [f.packing]);
  check(site, `${where}: Total`, shown.receipt.Total, [f.total]);
  if (f.gap) check(site, `${where}: free-delivery gap`, shown.progress, [f.gap], shown.progress);
  else if (SHOPS[id].data.delivery.freeOver) same(site, `${where}: free-delivery line`, shown.progress, "Free delivery unlocked");
  if (f.topUp) rows.push({ site, where: `${where}: minimum-order shortfall`, shown: (figs(shown.receiptText + " " + shown.all.split("Your cart")[1]?.split("Delivery slot")[0]).includes(rs(f.topUp)) ? rs(f.topUp) : "(not found)"), expected: rs(f.topUp), ok: (shown.all.split("Your cart")[1] || "").includes(rs(f.topUp)), note: "looked for the amount anywhere in the cart section" });
  if (shown.bar) check(site, `${where}: cart button in the header`, shown.bar, [f.total], shown.bar);
  if (extra.slot) rows.push({ site, where: `${where}: CornerNet's slot is one the shop offers`, shown: shown.slots.join(", "), expected: `includes ${extra.slot}`, ok: shown.slots.map((x) => x.replace(/ pm–/, "–")).includes(extra.slot.replace(/ pm–/, "–")), note: "" });
  const allowed = shopAllowed(id);
  [items, mrp - items, f.total, f.gap, f.topUp, ...lines.map((l) => l.cost)].filter(Boolean).forEach((v) => allowed.add(rs(v)));
  sweep(site, where, shown.all, allowed);
  await page.close();
  return f.total;
}

for (const id of SHOP_IDS) {
  const d = SHOPS[id].data;
  const site = d.name;
  const page = await openShop(id);
  // Raw HTML too, for the <head> tags.
  const html = await (await context.request.get(`${originOf(id)}/`)).text();
  const delivery = d.delivery;
  // Fee lines, wherever the page states them.
  const feeText = await page.evaluate(() => ({
    hero: document.querySelector("#hero-facts")?.innerText || "",
    terms: document.querySelector("#delivery-terms")?.innerText || "",
    body: document.body.innerText,
  }));
  const staticChecks = [
    [/Free delivery over (₹\d+(?:,\d+)*)/g, delivery.freeOver, "free delivery threshold"],
    [/free (?:on orders )?over (₹\d+(?:,\d+)*)/gi, delivery.freeOver, "free delivery threshold"],
    [/Minimum order (₹\d+(?:,\d+)*)/g, delivery.minimumOrder, "minimum order"],
    [/Delivery (₹\d+(?:,\d+)*)/g, delivery.fee, "delivery fee"],
    [/plus (₹\d+(?:,\d+)*) packing|Packing (₹\d+(?:,\d+)*)/g, delivery.packing, "packing"],
  ];
  for (const [source, label] of [[feeText.body, "page text"], [html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " "), "raw HTML (head and body)"], [d.policies.join(" ") + " " + SHOPS[id].brand.pitch, "shops/" + id + ".config.json policies and pitch"]]) {
    for (const [re, value, what] of staticChecks) {
      const found = [...source.matchAll(re)].map((m) => m[1] || m[2]);
      if (!found.length) continue;
      const wrong = found.filter((f) => f !== (value ? rs(value) : null));
      rows.push({ site, where: `${label}: ${what}, stated ${found.length} time${found.length === 1 ? "" : "s"}`, shown: [...new Set(found)].join(" "), expected: value ? rs(value) : "(this shop has none)", ok: !wrong.length, note: "" });
    }
  }
  // Notes on a product that state a price ("₹64/L vs ₹66/L for 500 ml") must match the prices.
  for (const p of d.products.filter((q) => /₹/.test(q.notes || ""))) {
    const units = new Set(d.products.filter((q) => q.item === p.item).map((q) => unitPriceText(q).replace(/( each|\/kg|\/L)$/, "")));
    const stated = figs(p.notes);
    const other = /more than (?:at )?(Rajwada|Green Leaf|Daily Bake)/.exec(p.notes);
    if (other) {
      // A note that compares with another shop: same item, same pack, at that shop.
      const otherId = Object.keys(SHORT).find((k) => SHORT[k] === other[1]);
      const theirs = SHOPS[otherId].data.products.find((q) => q.item === p.item && q.pack === p.pack && q.unit === p.unit);
      rows.push({ site, where: `shops/${id}.config.json note on ${p.code} ${p.name} ${packText(p)}: "${p.notes}"`, shown: stated.join(" "), expected: theirs ? rs(p.price - theirs.price) : "(the other shop has no such pack)", ok: Boolean(theirs) && stated[0] === rs(p.price - theirs.price), note: theirs ? `${rs(p.price)} here, ${rs(theirs.price)} at ${other[1]}` : "" });
      allowedExtra[id] = [...(allowedExtra[id] || []), ...stated];
      continue;
    }
    rows.push({ site, where: `shops/${id}.config.json note on ${p.code} ${p.name} ${packText(p)}: "${p.notes}"`, shown: stated.join(" "), expected: `each one of ${[...units].join(", ")}`, ok: stated.every((f) => units.has(f)), note: "the note is shown on the product card and in the cart" });
  }
  // Every product card under every category tab.
  const tabs = await page.$$eval("#category-tabs .tab", (nodes) => nodes.map((n) => n.dataset.category));
  const allowed = shopAllowed(id);
  let cards = 0;
  const seen = new Set();
  for (const tab of tabs) {
    await page.click(`#category-tabs .tab[data-category="${tab}"]`);
    await page.waitForTimeout(350);
    const shown = await page.$$eval("#product-grid article.product", (nodes) => nodes.map((n) => ({
      id: n.id,
      packs: [...n.querySelectorAll(".pack")].map((b) => ({ code: b.dataset.product, on: b.classList.contains("is-on"), label: b.querySelector("b")?.textContent, small: b.querySelector("small")?.textContent, value: (b.dataset.best && n.querySelector(".pack-value")?.textContent) || "" })),
      amount: n.querySelector(".product-amount")?.textContent, mrp: n.querySelector(".product-mrp")?.textContent || "", unit: (n.querySelector(".pack.is-on small") || n.querySelector(".product-unit"))?.textContent, pill: n.querySelector(".pill")?.textContent,
      controls: n.querySelector(".product-controls")?.id || "",
    })));
    for (const card of shown) {
      cards += 1;
      const item = card.id.replace(/^product-/, "");
      const products = d.products.filter((p) => p.item === item);
      const code = card.packs.find((p) => p.on)?.code || card.controls.replace(/^controls-/, "") || products[0]?.code;
      const on = d.products.find((p) => p.code === code);
      if (!on) { rows.push({ site, where: `product card ${card.id}`, shown: code || "(no code)", expected: "a product in the config", ok: false, note: "" }); continue; }
      seen.add(on.code);
      check(site, `${tab} tab: ${on.name} ${packText(on)} (${on.code}) price`, card.amount, [on.price]);
      if (on.mrp > on.price) check(site, `${tab} tab: ${on.name} (${on.code}) MRP`, card.mrp, [on.mrp]);
      else rows.push({ site, where: `${tab} tab: ${on.name} (${on.code}) MRP`, shown: card.mrp || "(not shown)", expected: "(not shown: price is the MRP)", ok: !card.mrp, note: "" });
      // One kilo's price is its price per kilo: the card says it once.
      if (card.unit || !(on.pack === 1 && /^(kg|l)$/i.test(on.unit))) same(site, `${tab} tab: ${on.name} (${on.code}) unit price`, card.unit, unitPriceText(on));
      const unitOf = (p) => p.price / toBase(p.pack, p.unit, ITEM_BY_CODE[p.item].baseUnit);

      for (const pack of card.packs) {
        const p = d.products.find((q) => q.code === pack.code);
        if (!p) { rows.push({ site, where: `${tab} tab: pack button ${pack.code}`, shown: pack.small, expected: "a product in the config", ok: false, note: "" }); continue; }
        seen.add(p.code);
        same(site, `${tab} tab: ${p.name} pack button ${packText(p)} (${p.code})`, pack.small, unitPriceText(p));
        if (pack.value) {
          // The page compares pack sizes of the same product (toned milk with toned milk).
          const sorted = products.filter((q) => q.stock !== "out" && q.name === p.name).sort((a, b) => unitOf(a) - unitOf(b));
          const saves = Math.round(unitOf(sorted[sorted.length - 1]) - unitOf(sorted[0]));
          rows.push({ site, where: `${tab} tab: ${p.name} ${packText(p)} "Better value" is on the cheapest pack per unit`, shown: p.code, expected: sorted[0].code, ok: p.code === sorted[0].code, note: "" });
          check(site, `${tab} tab: ${p.name} ${packText(p)} "Better value" note`, pack.value, [saves], pack.value);
          allowed.add(rs(saves));
        }
      }
    }
    sweep(site, `${tab} tab`, await pageText(page), allowed);
  }
  const missing = d.products.filter((p) => !seen.has(p.code));
  rows.push({ site, where: "products in the config that the page shows a price for", shown: `${seen.size} of ${d.products.length}${missing.length ? ` (not shown: ${missing.map((p) => `${p.code} ${p.name} ${packText(p)}, stock ${p.stock}`).join("; ")})` : ""}`, expected: `${d.products.length} of ${d.products.length}`, ok: !missing.length, note: `${cards} cards read` });
  sweep(site, "raw HTML", html.replace(/<script[\s\S]*?<\/script>/g, ""), allowed);
  await page.close();
}

// ----- what the shops say about themselves against each other's prices
{
  const unit = (id, item) => { const list = SHOPS[id].data.products.filter((p) => p.item === item && p.stock !== "out").map((p) => p.price / toBase(p.pack, p.unit, ITEM_BY_CODE[item].baseUnit)); return list.length ? Math.min(...list) : null; };
  const shared = Object.keys(ITEM_BY_CODE).filter((item) => SHOP_IDS.filter((id) => unit(id, item) !== null).length > 1);
  for (const item of shared) {
    const have = SHOP_IDS.filter((id) => unit(id, item) !== null);
    const text = have.map((id) => `${SHORT[id]} ${rs(Math.round(unit(id, item)))}${unitSuffix(ITEM_BY_CODE[item].baseUnit)}`).join(", ");
    const cheapest = have.reduce((a, b) => (unit(b, item) < unit(a, item) ? b : a));
    const cat = ITEM_BY_CODE[item].category;
    // Rajwada: "Cheapest staples. Stocks onions, potatoes and eggs too, pricier than the market."
    if (have.includes("ravi") && ["onion", "potato", "eggs"].includes(item)) rows.push({ site: "Rajwada Provisions", where: `shop description says ${item} is "pricier than the market" at Rajwada`, shown: text, expected: "Rajwada is the dearer one", ok: cheapest !== "ravi", note: SHOPS.ravi.data.character });
    else if (have.includes("ravi")) rows.push({ site: "Rajwada Provisions", where: `"Cheapest staples": ${item} (${cat}) against the other shops`, shown: text, expected: "Rajwada is the cheapest", ok: cheapest === "ravi", note: SHOPS.ravi.brand.tagline });
    if (have.includes("dailybake")) rows.push({ site: "Daily Bake & Dairy", where: `"Slightly pricier": ${item} against the other shops`, shown: text, expected: "Daily Bake is the dearer one", ok: cheapest !== "dailybake", note: SHOPS.dailybake.data.character });
  }
  for (const id of SHOP_IDS) for (const p of SHOPS[id].data.products.filter((q) => /At MRP/.test(q.notes || ""))) rows.push({ site: SHOPS[id].data.name, where: `note "At MRP" on ${p.code} ${p.name}`, shown: `price ${rs(p.price)}, MRP ${rs(p.mrp)}`, expected: "price equals MRP", ok: p.price === p.mrp, note: "" });
}

// ----- CornerNet: static text
const CN = "CornerNet";
const cn = await context.newPage();
watch(cn, "cornernet");
await cn.goto(`${originOf("cornernet")}/`, { waitUntil: "load" });
await cn.waitForSelector("#demo-clock[data-mounted] b", { timeout: 30000 });
await cn.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
await cn.waitForTimeout(1500);

const cnAllowed = new Set();
const allow = (...values) => values.forEach((v) => cnAllowed.add(typeof v === "number" ? rs(v) : v));
const usualFees = R.usual.baskets.reduce((s, b) => s + b.fee + b.packing, 0);
const sameFees = R.same.baskets.reduce((s, b) => s + b.fee + b.packing, 0);
const staples = costAt("ravi", ["toor-dal", "rice", "eggs"]);
const raviVeg = costAt("ravi", ["onion", "potato"]);
const glVeg = costAt("greenleaf", ["onion", "potato"]);
const glTomato = costAt("greenleaf", ["tomato"]);
const dairy = costAt("dailybake", ["milk", "bread"]);
const mint = B.greenleaf.picks.find((p) => p.item !== p.wanted)?.cost || 0;
const dbFees = SHOPS.dailybake.data.delivery.fee + SHOPS.dailybake.data.delivery.packing;
allow(B.ravi.total, B.greenleaf.total, B.dailybake.total, R.best.total, R.saving, R.usual.total, R.same.total, staples, raviVeg, glVeg, glTomato, dairy, mint, usualFees, sameFees, raviVeg - glVeg, SHOPS.greenleaf.data.delivery.fee, dbFees, S.greenleaf.items, R.best.avoided, ...R.quotes.map((q) => q.total));

const st = await cn.evaluate(() => {
  const t = (sel) => [...document.querySelectorAll(sel)].map((n) => n.textContent.replace(/\s+/g, " ").trim());
  return {
    heroPrices: t(".hero-shops .hero-shop-price"), heroTotal: t("#hero-ticket .hero-best-total"), heroCount: document.querySelector("#hero-ticket [data-count]")?.dataset.count, heroSave: t("#hero-ticket .hero-best-save"),
    heroBar: [...document.querySelectorAll("#hero-ticket .hero-best-bar i")].map((n) => n.style.flexGrow), heroWhen: t("#hero-ticket .hero-best-when"),
    heading: t("#split-heading"), lead: t("#split-heading ~ .lead, .split-head .lead"),
    oldRows: t(".rcpt-old .rcpt-rows li"), oldTotal: t(".rcpt-old .rcpt-total"), oldNote: t(".rcpt-old .rcpt-note"),
    newRows: t(".rcpt-new .rcpt-rows li"), newTotal: t(".rcpt-new .rcpt-total"), newNote: t(".rcpt-new .rcpt-note"), stamp: t(".rcpt-new .rcpt-stamp"),
    mini: t(".stall-foot [data-for='4']"), miniItems: t(".stall-foot [data-for='2']"), miniTotal: t(".steps-foot b"), miniBar: [...document.querySelectorAll(".mini-bar i")].map((n) => n.style.flexGrow),
  };
});
const order = ["ravi", "greenleaf", "dailybake"];
order.forEach((id, i) => check(CN, `hero, shop card ${i + 1} (${SHORT[id]})`, st.heroPrices[i], [B[id].total], "this shop's part of the best split"));
check(CN, "hero ticket, You pay", st.heroTotal[0], [R.best.total]);
same(CN, "hero ticket, data-count (the number the count-up ends on)", st.heroCount, String(R.best.total / 100));
check(CN, "hero ticket, saving line", st.heroSave[0], [R.saving], st.heroSave[0]);
same(CN, "hero ticket, saving line wording", st.heroSave[0], `${rs(R.saving)} less for the same ${R.same.baskets.reduce((s, b) => s + b.picks.length, 0)} items`);
same(CN, "hero ticket, coloured bar proportions", st.heroBar.join(" : "), order.map((id) => B[id].total / 100).join(" : "));
check(CN, "The difference, heading", st.heading[0], [], st.heading[0]);
check(CN, "The difference, lead line", st.lead[0], [], st.lead[0]);
const oldWant = [[staples, "Rajwada: dal, rice, eggs"], [raviVeg, "Rajwada: onion, potato"], [dairy, "Daily Bake: milk, bread"], [glTomato, "Green Leaf: tomato"], [null, "coriander"], [usualFees, "delivery and packing, two shops"]];
oldWant.forEach(([value, label], i) => (value === null ? same(CN, `old-way receipt, row ${i + 1} (${label})`, st.oldRows[i], "Corianderno shop has it", "no figure on this row; the two cells read 'coriander' and 'no shop has it'") : check(CN, `old-way receipt, row ${i + 1} (${label})`, st.oldRows[i], [value], st.oldRows[i])));
check(CN, "old-way receipt, total", st.oldTotal[0], [R.usual.total], st.oldTotal[0]);
rows.push({ site: CN, where: "old-way receipt, rows add up to its total", shown: rs(staples + raviVeg + dairy + glTomato + usualFees), expected: rs(R.usual.total), ok: staples + raviVeg + dairy + glTomato + usualFees === R.usual.total, note: "sum of the recomputed rows" });
const newWant = [[staples, "R Rajwada"], [S.greenleaf.items, "G Green Leaf: onion, tomato, potato"], [dairy, "D Daily Bake"], [sameFees, "delivery and packing, Daily Bake only"], [R.same.total, "The same 8 items"], [mint, "plus mint"]];
newWant.forEach(([value, label], i) => check(CN, `CornerNet receipt, row ${i + 1} (${label})`, st.newRows[i], [value], st.newRows[i]));
check(CN, "CornerNet receipt, You pay", st.newTotal[0], [R.best.total], st.newTotal[0]);
check(CN, "CornerNet receipt, note", st.newNote[0], [sameFees], st.newNote[0]);
check(CN, "CornerNet receipt, stamp", st.stamp[0], [R.saving], st.stamp[0]);
order.forEach((id, i) => same(CN, `How it works, quote row ${i + 1} (${SHORT[id]})`, st.mini[i], `${B[id].slot.label.replace(/ pm–/, "–")}`, "this shop's slot"));
same(CN, "How it works, Best basket", st.miniTotal[0], `Best basket: ${order.length} shops`);
same(CN, "How it works, coloured bar proportions", st.miniBar.join(" : "), order.map((id) => B[id].total / 100).join(" : "));

// The captions that show when you point at a receipt row live in js/story.js.
const storyJs = await (await context.request.get(`${originOf("cornernet")}/js/story.js`)).text();
const caption = (key) => (new RegExp(`\\b${key}: "([^"]+)"`).exec(storyJs) || [])[1] || "(not found)";
check(CN, "receipt caption: staples", caption("staples"), [staples], caption("staples"));
check(CN, "receipt caption: veg", caption("veg"), [raviVeg, glVeg, raviVeg - glVeg], caption("veg"));
check(CN, "receipt caption: tomato", caption("tomato"), [glTomato], caption("tomato"));
check(CN, "receipt caption: dairy", caption("dairy"), [dairy], caption("dairy"));
check(CN, "receipt caption: coriander", caption("coriander"), [mint], caption("coriander"));
check(CN, "receipt caption: delivery", caption("delivery"), [SHOPS.greenleaf.data.delivery.fee, dbFees], caption("delivery"));
check(CN, "receipt caption: same", caption("same"), [R.same.total, R.saving, R.usual.total], caption("same"));
rows.push({ site: CN, where: "the ₹66 is made of the veg saving plus Green Leaf's delivery", shown: `${rs(raviVeg - glVeg)} + ${rs(SHOPS.greenleaf.data.delivery.fee)}`, expected: rs(R.saving), ok: raviVeg - glVeg + SHOPS.greenleaf.data.delivery.fee === R.saving, note: "arithmetic on the recomputed values" });
const cnHtml = await (await context.request.get(`${originOf("cornernet")}/`)).text();
// The Hard question on a lying shop names the page's own limits for a price it will not use (BasketRules.doubts).
const rulesJs = await (await context.request.get(`${originOf("cornernet")}/js/basket-rules.js`)).text();
allow(0, Number(/MAX_LINE_PAISE = (\d+)/.exec(rulesJs)[1]));
sweep(CN, "static page (text, labels, drawings)", await pageText(cn), cnAllowed);
sweep(CN, "raw HTML (head and body)", cnHtml.replace(/<script[\s\S]*?<\/script>/g, ""), cnAllowed);
for (const file of ["js/story.js", "js/scenes.js", "js/hero-story.js"]) {
  const text = (await (await context.request.get(`${originOf("cornernet")}/${file}`)).text()).split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
  sweep(CN, `${file} (text it can put on the page)`, text.replace(/`₹\$\{[^`]*`/g, ""), cnAllowed);
}

// ----- CornerNet: the finished no-key run
await cn.click("#list-example");
await cn.fill("#list-pin", "560034");
await cn.dispatchEvent("#list-pin", "change");
await cn.waitForTimeout(1200);
const needByShown = await cn.evaluate(() => document.querySelector("#list-needby, #list-need-by, input[type=time]")?.value || "");
same(CN, "run: need-it-by time used", needByShown, NEED_BY);
await cn.fill("#ns-input", "get quotes for my list");
await cn.press("#ns-input", "Enter");
for (let i = 0; i < R.quotes.length; i += 1) {
  const card = cn.locator(".ns-consent").nth(i);
  await card.waitFor({ timeout: 30000 });
  await cn.waitForTimeout(500);
  await card.locator('button[data-d="allow"]').click();
}
await cn.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
await cn.waitForTimeout(2500);
await cn.click("#board-alts-summary").catch(() => {});
await cn.waitForTimeout(400);
const run = await cn.evaluate(() => {
  const t = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
  const all = (sel, rootNode = document) => [...rootNode.querySelectorAll(sel)];
  return {
    consent: all(".ns-consent").map((n) => t(n.querySelector(".ns-consent-req"))),
    quotes: all("#board-quotes .ask-row").map((n) => ({ name: t(n.querySelector(".ask-name")), total: t(n.querySelector(".ask-total")), cls: n.className, meta: t(n.querySelector(".ask-meta")) })),
    badge: t(document.querySelector(".winner-badge")), total: t(document.querySelector(".winner-total")), badges: all(".winner-badges > *").map(t), why: t(document.querySelector(".winner-why")),
    facts: Object.fromEntries(all(".winner-facts dt").map((dt) => [t(dt), t(dt.nextElementSibling)])),
    bars: all(".timeline-row").map((n) => `${t(n.querySelector(".timeline-name"))}: ${t(n.querySelector(".timeline-bar"))}`),
    options: all("#board-options .tab").map(t),
    baskets: all("#board-baskets .basket").map((n) => ({
      shop: t(n.querySelector(".basket-shop")), href: n.querySelector("a.btn")?.getAttribute("href") || "",
      lines: all(".line", n).map((li) => ({ name: t(li.querySelector(".line-name")), meta: t(li.querySelector(".line-meta")), amount: t(li.querySelector(".line-amount")), why: t(li.querySelector(".line-why")) })),
      receipt: all("dl.receipt dt", n).map((dt) => [t(dt), t(dt.nextElementSibling)]),
    })),
    altsSummary: t(document.querySelector("#board-alts-summary")),
    alts: all("#board-alts-list .alt-row").map((n) => ({ name: t(n.querySelector(".alt-name")), meta: t(n.querySelector(".alt-meta")), amount: t(n.querySelector(".alt-amount b")), pill: t(n.querySelector(".alt-amount .pill")) })),
    answer: all("#ns-msgs .ns-msg.bot").pop()?.innerText || "",
    board: document.querySelector("#board")?.innerText || "",
  };
});
const NAME = (id) => SHOPS[id].data.name;
const listCount = LIST.length;
const bestCovers = R.best.baskets.reduce((s, b) => s + b.picks.length, 0);
const sameCount = R.same.baskets.reduce((s, b) => s + b.picks.length, 0);
R.quotes.forEach((q, i) => {
  same(CN, `run: quote row ${i + 1}, shop`, run.quotes[i]?.name, NAME(q.shop));
  check(CN, `run: quote row ${i + 1} (${NAME(q.shop)}), total for everything it was asked`, run.quotes[i]?.total, [q.total], `asked for ${q.asked.join(", ")}; items ${rs(q.items)} + delivery ${rs(q.fee)} + packing ${rs(q.packing)}`);
  rows.push({ site: CN, where: `run: quote row ${i + 1} (${NAME(q.shop)}) state`, shown: run.quotes[i]?.cls || "", expected: "ask-row is-answered", ok: /is-answered/.test(run.quotes[i]?.cls || "") && !/is-corrected/.test(run.quotes[i]?.cls || ""), note: run.quotes[i]?.meta || "" });
});
same(CN, "run: winner badge", run.badge, `Best split · ${R.best.shops} shops · all by ${clockLabel(mins(NEED_BY))}`);
check(CN, "run: best split total", run.total, [R.best.total]);
same(CN, "run: saving badge", run.badges[0], `${rs(R.saving)} less on the same ${sameCount} items`);
same(CN, "run: fees badge", run.badges.find((b) => /fees/.test(b)), `${rs(R.best.avoided)} in fees avoided`);
check(CN, "run: why line", run.why, [R.saving, R.usual.total, R.same.total], run.why);
same(CN, "run: Items covered", run.facts["Items covered"], `${bestCovers} of ${listCount}`);
check(CN, "run: Fees you avoided", run.facts["Fees you avoided"], [R.best.avoided], "free delivery reached at " + R.best.baskets.filter((b) => b.avoided).map((b) => `${NAME(b.shop)} (${rs(b.avoided)})`).join(" and "));
same(CN, "run: One shop first, then filling the gaps", run.facts["One shop first, then filling the gaps"], `${rs(R.usual.total)} for ${R.usual.covers} of ${listCount}: ${NAME(R.usual.order[0])} first, then the other shops`);
check(CN, "run: How we compare", run.facts["How we compare"], [R.usual.total, R.same.total, R.saving, R.extra, R.best.total], run.facts["How we compare"]);
order.forEach((id, i) => same(CN, `run: delivery bar ${i + 1}`, run.bars[i], `${SHORT[id][0]}${SHORT[id]}: by ${clockLabel(B[id].slot.end)}`));
["cheapest", "fastest", "fewest"].forEach((key, i) => check(CN, `run: "${["Cheapest", "Fastest", "Fewest shops"][i]}" tab`, run.options[i], [R.bests[key].total], `${run.options[i]}; recomputed ${R.bests[key].shops} shops`));
R.best.baskets.forEach((b, i) => {
  const got = run.baskets[i] || { lines: [], receipt: [] };
  const where = `run: basket ${i + 1} (${NAME(b.shop)})`;
  same(CN, `${where}: shop`, got.shop, `${NAME(b.shop)[0]}${NAME(b.shop)}`);
  rows.push({ site: CN, where: `${where}: number of lines`, shown: String(got.lines.length), expected: String(b.picks.length), ok: got.lines.length === b.picks.length, note: "" });
  b.picks.forEach((p, j) => {
    const line = got.lines[j] || {};
    const baseUnit = ITEM_BY_CODE[p.item].baseUnit;
    check(CN, `${where}: ${p.item}${p.item !== p.wanted ? ` (for ${p.wanted})` : ""} amount`, line.amount, [p.cost], line.name);
    check(CN, `${where}: ${p.item} unit price`, line.meta, [Math.round(p.cost / p.base)], `${line.meta} (${baseUnit})`);
    allow(Math.round(p.cost / p.base));
    // What the other shops asked for the same item.
    const others = R.quotes.filter((q) => q.shop !== b.shop).flatMap((q) => q.lines.filter((l) => l.item === p.wanted).map((l) => ({ shop: q.shop, cost: l.cost }))).sort((a, c) => a.cost - c.cost);
    if (p.item !== p.wanted) return;
    if (!others.length) { same(CN, `${where}: ${p.item} reason`, line.why, `Only ${SHORT[b.shop]} quoted this.`); return; }
    const gap = others[0].cost - p.cost;
    allow(Math.abs(gap), others[0].cost);
    if (gap > 0) same(CN, `${where}: ${p.item} reason`, line.why, `${rs(gap)} less than at ${SHORT[others[0].shop]}, which asked ${rs(others[0].cost)}.`);
    else check(CN, `${where}: ${p.item} reason`, line.why, gap === 0 ? [] : [others[0].cost, -gap], line.why);
  });
  const rec = Object.fromEntries(got.receipt);
  check(CN, `${where}: Items`, rec.Items, [b.items]);
  same(CN, `${where}: Delivery`, rec.Delivery, b.fee ? rs(b.fee) : "Free");
  if (b.packing) check(CN, `${where}: Packing`, rec.Packing, [b.packing]);
  else rows.push({ site: CN, where: `${where}: Packing`, shown: rec.Packing || "(not shown)", expected: "(not shown)", ok: !rec.Packing, note: "" });
  same(CN, `${where}: Slot`, (rec.Slot || "").replace(/ pm–/, "–"), b.slot.label.replace(/ pm–/, "–"));
  check(CN, `${where}: Total`, rec.Total, [b.total]);
  const sum = b.picks.reduce((s, p) => s + p.cost, 0) + b.fee + b.packing + b.topUp;
  rows.push({ site: CN, where: `${where}: lines + delivery + packing add up to the total`, shown: rs(sum), expected: rs(b.total), ok: sum === b.total, note: "sum of the recomputed lines" });
  const link = `${originOf(b.shop)}/#cart=${b.picks.map((p) => `${p.item}:${ITEM_BY_CODE[p.item].baseUnit === "piece" ? `x${p.base}` : `${p.base}${ITEM_BY_CODE[p.item].baseUnit === "l" ? "L" : "kg"}`}`).join(",")}`;
  same(CN, `${where}: hand-off link`, got.href, link);
});
rows.push({ site: CN, where: "run: the three basket totals add up to the best split", shown: R.best.baskets.map((b) => rs(b.total)).join(" + "), expected: rs(R.best.total), ok: R.best.baskets.reduce((s, b) => s + b.total, 0) === R.best.total, note: "" });
same(CN, "run: One shop instead, summary", run.altsSummary, `One shop instead · from ${rs(R.singles[0].total)}, ${R.singles[0].covers} of ${listCount} items`);
R.singles.forEach((s, i) => {
  check(CN, `run: One shop instead, row ${i + 1} (${NAME(s.shop)})`, run.alts[i]?.amount, [s.total], `${run.alts[i]?.name}: ${run.alts[i]?.meta}; ${run.alts[i]?.pill}`);
  same(CN, `run: One shop instead, row ${i + 1} cover count`, (run.alts[i]?.meta || "").split(" · ")[0] + " / " + run.alts[i]?.pill, `${s.covers} of ${listCount} items / ${listCount - s.covers} missing`);
});
// The assistant's written answer.
const answerWant = [R.best.total, R.saving, R.usual.total, R.same.total];
for (const b of R.best.baskets) { b.picks.forEach((p) => answerWant.push(p.cost)); if (b.fee) answerWant.push(b.fee); if (b.packing) answerWant.push(b.packing); if (b.topUp) answerWant.push(b.topUp); answerWant.push(b.total); }
answerWant.push(R.best.avoided, R.singles[0].total, mint);
check(CN, "run: the assistant's written answer, every figure in order", run.answer, answerWant, "best total, saving, old way, same items, then each basket's lines, delivery, packing, any top-up and total, fees avoided, one shop only, substitute");
allow(...answerWant, R.extra, ...R.singles.map((s) => s.total), ...R.best.baskets.flatMap((b) => [b.items, b.fee, b.packing].filter(Boolean)));
sweep(CN, "page after the run (board, chat, receipt, labels)", await pageText(cn), cnAllowed);
for (const shop of Object.values(SHOPS)) allow(...[shop.data.delivery.fee, shop.data.delivery.freeOver].filter(Boolean));
sweep(CN, "questions page (every answer)", (await (await context.request.get(`${originOf("cornernet")}/questions/`)).text()).replace(/<script[\s\S]*?<\/script>/g, ""), cnAllowed);
const links = run.baskets.map((b) => b.href);
await cn.close();

// ----- each shop's cart from the run's hand-off link, and the carts behind the ₹802
const want = (id) => B[id].picks.map((p) => ({ item: p.item, qty: p.base, unit: ITEM_BY_CODE[p.item].baseUnit }));
const cartTotals = {};
for (const [i, id] of order.entries()) {
  const hash = links[i] ? links[i].slice(links[i].indexOf("#")) : null;
  cartTotals[id] = await checkCart(id, "the run's hand-off link", want(id), { hash, slot: B[id].slot.label });
  rows.push({ site: NAME(id), where: "cart total from the hand-off link vs CornerNet's basket total", shown: rs(cartTotals[id]), expected: rs(B[id].total), ok: cartTotals[id] === B[id].total, note: "the shop's page and CornerNet must agree" });
}
rows.push({ site: "all three shops", where: "the three carts add up to CornerNet's best split", shown: order.map((id) => rs(cartTotals[id])).join(" + "), expected: rs(R.best.total), ok: order.reduce((s, id) => s + cartTotals[id], 0) === R.best.total, note: "" });
// The "one kirana first" way, bought on the shops' own pages.
const usualWant = (id) => U[id].picks.map((p) => ({ item: p.item, qty: p.base, unit: ITEM_BY_CODE[p.item].baseUnit }));
let usualSum = 0;
for (const id of R.usual.order) usualSum += await checkCart(id, "the one-kirana-first way", usualWant(id));
rows.push({ site: "all three shops", where: "the one-kirana-first carts add up to CornerNet's ₹802", shown: rs(usualSum), expected: rs(R.usual.total), ok: usualSum === R.usual.total, note: R.usual.order.map((id) => `${NAME(id)} ${rs(U[id].total)}`).join(" + ") });
// Below the minimum order and below free delivery.
await checkCart("ravi", "below the ₹200 minimum", [{ item: "eggs", qty: 6, unit: "piece" }]);
await checkCart("dailybake", "one small order", [{ item: "eggs", qty: 6, unit: "piece" }]);
// Exactly on the free-delivery threshold: the shops' pages say "free over ₹399" and "free over ₹99".
await checkCart("ravi", "items come to exactly ₹399", [{ item: "rice", qty: 5, unit: "kg" }, { item: "moong-dal", qty: 500, unit: "g" }, { item: "poha", qty: 500, unit: "g" }]);
await checkCart("greenleaf", "items come to exactly ₹99", [{ item: "onion", qty: 2, unit: "kg" }, { item: "beans", qty: 500, unit: "g" }]);
for (const id of ["ravi", "greenleaf"]) {
  const d = SHOPS[id].data.delivery;
  const at = rows.filter((r) => r.site === SHOPS[id].data.name && /items come to exactly/.test(r.where) && /: Delivery$/.test(r.where))[0];
  rows.push({ site: SHOPS[id].data.name, where: `wording "free over ${rs(d.freeOver)}" against a cart of exactly ${rs(d.freeOver)}`, shown: `Delivery ${at?.shown}`, expected: `Delivery ${rs(d.fee)} if "over" is meant strictly`, ok: at?.shown === rs(d.fee), note: "the page gives free delivery at exactly the threshold; the words say over it" });
}

// ----- two more lists: one below a shop's minimum order, one that asks for less than a pack.
// For each basket CornerNet shows, open its hand-off link and compare with the shop's own cart.
async function edgeRun(label, listText) {
  const page = await context.newPage();
  watch(page, `cornernet (${label})`);
  await page.goto(`${originOf("cornernet")}/`, { waitUntil: "load" });
  await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
  await page.fill("#list-text", listText);
  await page.dispatchEvent("#list-text", "input");
  await page.dispatchEvent("#list-text", "change");
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  await page.waitForTimeout(1000);
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  for (let i = 0; i < 3; i += 1) {
    const state = await page.waitForFunction((n) => (document.querySelectorAll(".ns-consent")[n] ? "card" : document.querySelector(".ns-inputbar")?.dataset.turnActive === "false" && !document.querySelector("#board-winner").hidden ? "done" : false), i, { timeout: 60000 }).then((h) => h.jsonValue());
    if (state !== "card") break;
    await page.waitForTimeout(450);
    await page.locator(".ns-consent").nth(i).locator('button[data-d="allow"]').click();
  }
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  const shown = await page.evaluate(() => {
    const t = (n) => (n ? n.textContent.replace(/\s+/g, " ").trim() : "");
    return {
      total: t(document.querySelector(".winner-total")), answer: [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.innerText || "",
      baskets: [...document.querySelectorAll("#board-baskets .basket")].map((n) => ({ shop: t(n.querySelector(".basket-shop")).slice(1), href: n.querySelector("a.btn")?.getAttribute("href") || "", lines: [...n.querySelectorAll(".line")].map((li) => ({ name: t(li.querySelector(".line-name")), meta: t(li.querySelector(".line-meta")), amount: t(li.querySelector(".line-amount")) })), receipt: [...n.querySelectorAll("dl.receipt dt")].map((dt) => [t(dt), t(dt.nextElementSibling)]), text: n.innerText.replace(/\n+/g, " | ") })),
    };
  });
  await page.close();
  let sum = 0;
  for (const b of shown.baskets) {
    const id = SHOP_IDS.find((k) => SHOPS[k].data.name === b.shop);
    const rec = Object.fromEntries(b.receipt);
    // Below a shop's minimum order the card names two figures: what the shop's cart costs now, and the total once the gap is filled.
    const cardTotal = rec.Total || rec["Total after you add them"] || "";
    const cartNow = rec["In the shop's cart now"] || cardTotal;
    const cart = await openShop(id, b.href.slice(b.href.indexOf("#")));
    const theirs = await cart.evaluate(() => ({
      lines: [...document.querySelectorAll("#cart-lines .cart-line")].map((li) => ({ name: li.querySelector(".cart-name")?.textContent, meta: li.querySelector(".cart-meta")?.textContent, amount: li.querySelector(".cart-amount")?.textContent })),
      receipt: Object.fromEntries([...document.querySelectorAll("#cart-receipt dl.receipt dt")].map((dt) => [dt.textContent.trim(), dt.nextElementSibling?.textContent.trim()])),
      cartText: (document.querySelector("#cart .cart-column")?.innerText || "").replace(/\n+/g, " | ").slice(0, 600),
    }));
    await cart.close();
    const where = `${label}: ${b.shop}`;
    rows.push({ site: "CornerNet vs " + b.shop, where: `${where}: what CornerNet says the shop's cart costs vs Total in the shop's cart from the hand-off link`, shown: `CornerNet ${cartNow} (${b.receipt.map(([k, v]) => `${k} ${v}`).join(", ")})`, expected: `shop cart ${theirs.receipt.Total} (${Object.entries(theirs.receipt).map(([k, v]) => `${k} ${v}`).join(", ")})`, ok: cartNow === theirs.receipt.Total, note: theirs.cartText });
    b.lines.forEach((line, i) => {
      const their = theirs.lines[i] || {};
      rows.push({ site: "CornerNet vs " + b.shop, where: `${where}: ${line.name}, amount on CornerNet vs in the shop's cart`, shown: line.amount, expected: their.amount || "(no such line)", ok: line.amount === their.amount, note: `${their.name} ${their.meta}` });
      const ours = (line.meta.match(/₹[\d,.]+(?:\/kg|\/L| each)/) || [""])[0];
      const shopUnit = ((their.meta || "").match(/₹[\d,.]+(?:\/kg|\/L| each)/) || [""])[0];
      rows.push({ site: "CornerNet vs " + b.shop, where: `${where}: ${line.name}, unit price on CornerNet vs in the shop's cart`, shown: ours || "(none shown)", expected: shopUnit, ok: ours === shopUnit, note: `CornerNet line "${line.name}${line.meta}"; the shop's cart line "${their.name} · ${their.meta}"` });
    });
    const lines = b.lines.reduce((s, l) => s + Number((l.amount.match(/[\d,]+/) || ["0"])[0].replace(/,/g, "")), 0);
    const named = b.receipt.filter(([k]) => !/^(Items|Slot|Total|Total after you add them|In the shop's cart now)$/.test(k)).reduce((s, [, v]) => s + Number((v.match(/[\d,]+/) || ["0"])[0].replace(/,/g, "")), 0);
    const total = Number((cardTotal.match(/[\d,]+/) || ["0"])[0].replace(/,/g, ""));
    rows.push({ site: CN, where: `${where}: lines plus the fee rows on the card add up to the card's Total`, shown: `₹${lines + named}`, expected: cardTotal, ok: lines + named === total, note: b.receipt.map(([k, v]) => `${k} ${v}`).join(", ") });
    // The written answer: this shop's sentence, added up the way a reader would.
    const sentence = (shown.answer.split("\n").find((l) => l.startsWith(`${b.shop}: `) && /total/.test(l)) || "");
    const parts = figs(sentence.replace(/total ₹[\d,]+.*/, "")).map((f) => Number(f.replace(/[₹,]/g, "")));
    const said = Number(((/total ₹([\d,]+)/.exec(sentence) || [])[1] || "0").replace(/,/g, ""));
    rows.push({ site: CN, where: `${where}: the written answer's figures for this shop add up to the total it states`, shown: `${parts.map((x) => `₹${x}`).join(" + ")} = ₹${parts.reduce((s, x) => s + x, 0)}`, expected: `₹${said}`, ok: parts.reduce((s, x) => s + x, 0) === said, note: sentence.replace(/ Order: .*/, "") });
    sum += total;
  }
  rows.push({ site: CN, where: `${label}: the basket cards add up to the best-split total`, shown: `₹${sum}`, expected: shown.total, ok: `₹${sum.toLocaleString("en-IN")}` === shown.total, note: "" });
}
// The example list's written answer, checked the same way: it names Daily Bake's packing, so the line adds up.
{
  const sentence = run.answer.split("\n").find((l) => l.startsWith(`${NAME("dailybake")}: `) && /total/.test(l)) || "";
  const parts = figs(sentence.replace(/total ₹[\d,]+.*/, "")).map((f) => Number(f.replace(/[₹,]/g, "")));
  rows.push({ site: CN, where: "example list: the written answer's figures for Daily Bake add up to the total it states", shown: `${parts.map((x) => `₹${x}`).join(" + ")} = ₹${parts.reduce((s, x) => s + x, 0)}`, expected: rs(B.dailybake.total), ok: parts.reduce((s, x) => s + x, 0) * 100 === B.dailybake.total, note: sentence.replace(/ Order: .*/, "") });
}
await edgeRun("list below Rajwada minimum order (toor dal 1kg, milk 1L)", "toor dal 1kg, milk 1L");
await edgeRun("list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml)", "rice 1kg, toor dal 250g, 2 eggs, milk 250ml");

await browser.close();

// ---------------------------------------------------------------- report

const bad = rows.filter((r) => !r.ok);
const oddSweeps = sweeps.filter((s) => s.odd.length);
const esc = (s) => String(s).replace(/\|/g, "\\|");
console.log(`# Numbers check (${ENV}), ${new Date().toISOString()}\n`);
console.log("## Recomputed from shops/*.config.json\n");
for (const q of R.quotes) console.log(`- ${NAME(q.shop)} quote for ${q.asked.join(", ")}: items ${rs(q.items)}${q.out.length ? ` (out today: ${q.out.map((o) => `${o.item}, substitute ${o.subs.map((s) => `${s.item} ${rs(s.cost)}`).join(" or ") || "none"}`).join("; ")})` : ""}, delivery ${q.fee ? rs(q.fee) : "free"}, packing ${q.packing ? rs(q.packing) : "none"}, total ${rs(q.total)}`);
console.log(`- Splits tried: ${R.tried}. Best: ${rs(R.best.total)} from ${R.best.shops} shops: ${R.best.baskets.map((b) => `${NAME(b.shop)} ${rs(b.total)} (items ${rs(b.items)}, delivery ${b.fee ? rs(b.fee) : "free"}, packing ${b.packing ? rs(b.packing) : "none"}, slot ${b.slot?.label})`).join("; ")}`);
console.log(`- One kirana first: ${rs(R.usual.total)} for ${R.usual.covers} items: ${R.usual.baskets.map((b) => `${NAME(b.shop)} ${rs(b.total)}`).join(" + ")}`);
console.log(`- Same ${sameCount} items in the split: ${rs(R.same.total)}; ${rs(R.saving)} less; substitute on top ${rs(R.extra)}; fees avoided ${rs(R.best.avoided)}`);
console.log(`- One shop only: ${R.singles.map((s) => `${NAME(s.shop)} ${rs(s.total)} for ${s.covers}`).join("; ")}`);
console.log(`\n## Every figure: ${rows.length} checked, ${bad.length} do not match\n`);
console.log("| # | Site | Where | Shown | Recomputed | Match |\n|---|---|---|---|---|---|");
rows.forEach((r, i) => console.log(`| ${i + 1} | ${esc(r.site)} | ${esc(r.where)} | ${esc(r.shown)} | ${esc(r.expected)} | ${r.ok ? "yes" : "**NO**"} |`));
console.log(`\n## Sweep: every ₹ figure in each page state must be a recomputed value\n`);
console.log("| Site | Page state | ₹ figures found | Not accounted for |\n|---|---|---|---|");
for (const s of sweeps) console.log(`| ${esc(s.site)} | ${esc(s.state)} | ${s.count} | ${s.odd.length ? esc(s.odd.join("; ")) : "none"} |`);
console.log(`\n## Console and page errors: ${errors.length}\n`);
errors.forEach((e) => console.log(`- ${e}`));
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ env: ENV, rows, sweeps, errors }, null, 2));
console.error(`${rows.length} figures, ${bad.length} mismatches, ${oddSweeps.length} sweeps with figures not accounted for, ${errors.length} errors`);
process.exit(bad.length || oddSweeps.length ? 1 : 0);
