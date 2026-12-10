#!/usr/bin/env node
// The hero demo list, priced by hand-checkable brute force over the shop configs: every way
// of assigning each item to a shop (or to a substitute), with each shop's pack choice, fees,
// free-delivery threshold, minimum-order top-up, packing and slots against "need by".
// This is the reference the basket optimizer's tests will be checked against.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ITEM_BY_CODE, toBaseUnits } from "../shop-kit/js/item-vocabulary.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rs = (p) => "₹" + (p / 100).toFixed(2).replace(/\.00$/, "");
const LIST = [
  { item: "toor-dal", qty: 1, unit: "kg" }, { item: "rice", qty: 5, unit: "kg" }, { item: "onion", qty: 2, unit: "kg" },
  { item: "tomato", qty: 1, unit: "kg" }, { item: "potato", qty: 1, unit: "kg" }, { item: "coriander", qty: 1, unit: "piece" },
  { item: "milk", qty: 1, unit: "l" }, { item: "eggs", qty: 6, unit: "piece" }, { item: "bread", qty: 1, unit: "piece" },
];
const NOW = "15:00", NEED_BY = "19:00";
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

const shops = [];
for (const f of (await readdir(path.join(ROOT, "shops"))).filter((x) => x.endsWith(".config.json")).sort()) {
  shops.push(JSON.parse(await readFile(path.join(ROOT, "shops", f), "utf8")).data);
}

/** Cheapest way to cover qty of item at a shop: {cost, line} or null (not stocked / out). */
function priceAt(shop, item, qty) {
  const base = ITEM_BY_CODE[item].baseUnit;
  let best = null;
  for (const p of shop.products.filter((x) => x.item === item && x.stock !== "out")) {
    const packBase = toBaseUnits(p.pack, p.unit, base);
    const count = Math.ceil(qty / packBase - 1e-9);
    const cost = count * p.price;
    if (!best || cost < best.cost || (cost === best.cost && count * packBase < best.covers)) {
      best = { cost, covers: count * packBase, line: `${count} × ${p.name} ${p.pack} ${p.unit} @ ${rs(p.price)}` };
    }
  }
  return best;
}
/** Earliest slot that ends by needBy, or null. */
function slotBy(shop, now, needBy) {
  const d = shop.delivery;
  if (Array.isArray(d.slots)) {
    const ok = d.slots.filter((s) => !s.nextDay && mins(s.start) >= mins(now) - 60 && mins(s.end) <= mins(needBy));
    return ok.length ? ok[0].label : null;
  }
  const start = mins(now) + d.slots.leadMinutes;
  if (start + d.slots.every > mins(needBy) || start > mins(d.slots.to)) return null;
  const h = Math.floor(start / 60), m = start % 60;
  return `${h}:${String(m).padStart(2, "0")} (30-min slot)`;
}
/** Total for a sub-basket at one shop, with fees, top-up and the fee it avoided. */
function basket(shop, lines) {
  const items = lines.reduce((s, l) => s + l.cost, 0);
  const d = shop.delivery;
  const topUp = d.minimumOrder && items < d.minimumOrder ? d.minimumOrder - items : 0;
  const fee = d.freeOver && items + topUp >= d.freeOver ? 0 : d.fee;
  const avoided = d.freeOver && fee === 0 ? d.fee : 0;
  return { shop: shop.name, items, topUp, fee, packing: d.packing || 0, avoided, total: items + topUp + fee + (d.packing || 0), lines, slot: slotBy(shop, NOW, NEED_BY) };
}

// For each list entry, the options: (shop, substituteItem|null) with a cost.
const options = LIST.map((want) => {
  const opts = [];
  for (const shop of shops) {
    const direct = priceAt(shop, want.item, want.qty);
    if (direct) opts.push({ shop, item: want.item, sub: null, ...direct });
    else if (shop.products.some((p) => p.item === want.item) && shop.substitutions?.[want.item]) {
      for (const alt of shop.substitutions[want.item]) {
        const q = priceAt(shop, alt, want.qty);
        if (q) opts.push({ shop, item: alt, sub: `${alt} for ${want.item}`, ...q });
      }
    }
  }
  return { want, opts };
});

// Brute force every assignment.
const results = [];
(function walk(i, chosen) {
  if (i === options.length) {
    const byShop = new Map();
    for (const c of chosen) { if (!byShop.has(c.shop)) byShop.set(c.shop, []); byShop.get(c.shop).push(c); }
    const baskets = [...byShop].map(([shop, lines]) => basket(shop, lines));
    const total = baskets.reduce((s, b) => s + b.total, 0);
    const subs = chosen.filter((c) => c.sub).map((c) => c.sub);
    results.push({ total, baskets, subs, shops: baskets.length, byNeed: baskets.every((b) => b.slot) });
    return;
  }
  for (const o of options[i].opts) walk(i + 1, [...chosen, o]);
})(0, []);

const covering = results.filter((r) => r.byNeed);
const cheapest = covering.reduce((a, b) => (b.total < a.total ? b : a));
const fewest = covering.filter((r) => r.shops === Math.min(...covering.map((x) => x.shops))).reduce((a, b) => (b.total < a.total ? b : a));
const show = (title, r) => {
  console.log(`\n### ${title}: ${rs(r.total)} from ${r.shops} shop${r.shops > 1 ? "s" : ""}${r.subs.length ? ` (substituted: ${r.subs.join(", ")})` : ""}`);
  for (const b of r.baskets) {
    console.log(`- **${b.shop}** ${rs(b.total)} = items ${rs(b.items)}${b.topUp ? ` + top-up ${rs(b.topUp)}` : ""}${b.fee ? ` + delivery ${rs(b.fee)}` : " + delivery free"}${b.packing ? ` + packing ${rs(b.packing)}` : ""}${b.avoided ? ` (avoided ${rs(b.avoided)})` : ""} · slot ${b.slot}`);
    for (const l of b.lines) console.log(`  - ${l.line}${l.sub ? ` ← ${l.sub}` : ""}`);
  }
};
console.log(`# Hero demo: ${LIST.map((w) => `${w.item} ${w.qty}${w.unit === "piece" ? "" : w.unit}`).join(", ")} · need by ${NEED_BY}, ordered ${NOW}, PIN 560xxx`);
show("Cheapest split", cheapest);
show("Fewest shops that cover the list", fewest);
console.log("\n### One shop only (items it stocks, same quantities)");
for (const shop of shops) {
  const lines = []; const missing = [];
  for (const w of LIST) { const q = priceAt(shop, w.item, w.qty); if (q) lines.push(q); else missing.push(w.item); }
  const b = basket(shop, lines);
  const sameItems = cheapest.baskets.flatMap((x) => x.lines).filter((l) => !l.sub && !missing.includes(l.item)).reduce((s, l) => s + l.cost, 0);
  console.log(`- **${shop.name}**: ${rs(b.total)} for ${lines.length} of ${LIST.length} items${missing.length ? ` (missing: ${missing.join(", ")})` : ""}; items ${rs(b.items)}${b.fee ? `, delivery ${rs(b.fee)}` : ", delivery free"}${b.packing ? `, packing ${rs(b.packing)}` : ""}; slot ${b.slot || "none by " + NEED_BY}`);
}
const ravi = shops.find((s) => s.id === "ravi");
const raviOnly = basket(ravi, LIST.map((w) => priceAt(ravi, w.item, w.qty)).filter(Boolean));
const splitSame = cheapest.baskets.reduce((s, b) => s + b.total, 0) - cheapest.baskets.flatMap((b) => b.lines).filter((l) => l.sub).reduce((s, l) => s + l.cost, 0);
console.log(`\n**Headline:** cheapest split ${rs(cheapest.total)} vs Ravi's alone ${rs(raviOnly.total)} for the ${LIST.length - 1} items Ravi's stocks → the split is **${rs(raviOnly.total - splitSame)} cheaper on the same items**, adds a coriander substitute for ${rs(cheapest.total - splitSame)}, and everything arrives by ${NEED_BY}. Fees avoided: ${rs(cheapest.baskets.reduce((s, b) => s + b.avoided, 0))}.`);
