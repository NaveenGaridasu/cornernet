#!/usr/bin/env node
// Validate shops/*.config.json against the shared vocabulary and print review tables.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ITEM_BY_CODE, CATEGORIES, toBaseUnits, UNIT_LABEL } from "../shop-kit/js/item-vocabulary.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rs = (p) => "₹" + (p / 100).toFixed(2).replace(/\.00$/, "");
const errors = [];
const seen = new Map(); // item -> [shop, ₹ per base unit, pack]
for (const file of (await readdir(path.join(ROOT, "shops"))).filter((f) => f.endsWith(".config.json")).sort()) {
  const cfg = JSON.parse(await readFile(path.join(ROOT, "shops", file), "utf8"));
  const d = cfg.data;
  const del = d.delivery;
  console.log(`\n## ${d.name} (${cfg.network}) — ${d.character}`);
  console.log(`Categories: ${d.categories.map((c) => CATEGORIES[c] || `?${c}`).join(" · ")}`);
  const slots = Array.isArray(del.slots) ? del.slots.map((s) => s.label).join(", ") : `every ${del.slots.every} min, ${del.slots.from}–${del.slots.to}, ${del.slots.leadMinutes} min lead`;
  console.log(`Delivery: fee ${rs(del.fee)}${del.freeOver ? `, free over ${rs(del.freeOver)}` : ""}${del.minimumOrder ? `, minimum order ${rs(del.minimumOrder)}` : ", no minimum"}${del.packing ? `, packing ${rs(del.packing)}` : ""}. Slots: ${slots}`);
  console.log(`\n| Code | Item | Product | Pack | Price | MRP | ${"Unit price"} | Stock | Notes |\n|---|---|---|---|---|---|---|---|---|`);
  const codes = new Set();
  for (const p of d.products) {
    if (codes.has(p.code)) errors.push(`${file}: duplicate code ${p.code}`); codes.add(p.code);
    const item = ITEM_BY_CODE[p.item];
    if (!item) { errors.push(`${file}: ${p.code} has unknown item "${p.item}"`); continue; }
    if (!d.categories.includes(item.category)) errors.push(`${file}: ${p.code} (${p.item}) is in category ${item.category}, which the shop does not list`);
    if (p.price > p.mrp) errors.push(`${file}: ${p.code} price above MRP`);
    if (!["in", "low", "out"].includes(p.stock)) errors.push(`${file}: ${p.code} bad stock "${p.stock}"`);
    const base = toBaseUnits(p.pack, p.unit, item.baseUnit);
    if (!Number.isFinite(base) || base <= 0) { errors.push(`${file}: ${p.code} pack ${p.pack} ${p.unit} does not convert to ${item.baseUnit}`); continue; }
    const unitPrice = p.price / base;
    if (!seen.has(p.item)) seen.set(p.item, []);
    seen.get(p.item).push([d.name, unitPrice, `${p.pack} ${p.unit}`, p.stock]);
    const unitLabel = item.baseUnit === "piece" ? `${rs(unitPrice)} each` : `${rs(Math.round(unitPrice))}${UNIT_LABEL[item.baseUnit].slice(1)}`;
    console.log(`| ${p.code} | ${p.item} | ${p.name} (${p.brand}) | ${p.pack} ${p.unit} | ${rs(p.price)} | ${p.mrp > p.price ? rs(p.mrp) : "—"} | ${unitLabel} | ${p.stock} | ${p.notes || ""} |`);
  }
  for (const [from, tos] of Object.entries(d.substitutions || {})) {
    if (!d.products.some((p) => p.item === from)) errors.push(`${file}: substitution for ${from}, which the shop does not sell`);
    for (const to of tos) if (!d.products.some((p) => p.item === to)) errors.push(`${file}: substitution ${from} -> ${to}, which the shop does not sell`);
  }
}
console.log("\n## Items sold by more than one shop (unit price, cheapest first)\n");
for (const [item, rows] of [...seen].filter(([, r]) => new Set(r.map((x) => x[0])).size > 1)) {
  const best = new Map();
  for (const [shop, up, pack, stock] of rows) if (!best.has(shop) || up < best.get(shop)[0]) best.set(shop, [up, pack, stock]);
  const unit = ITEM_BY_CODE[item].baseUnit;
  console.log(`- **${item}**: ` + [...best].sort((a, b) => a[1][0] - b[1][0]).map(([shop, [up, pack, stock]]) => `${shop} ${rs(Math.round(up))}${unit === "piece" ? " each" : "/" + (unit === "l" ? "L" : unit)} (${pack}${stock !== "in" ? ", " + stock : ""})`).join(" · "));
}
if (errors.length) { console.log("\nERRORS:\n" + errors.join("\n")); process.exit(1); }
console.log("\nAll shop configs valid.");
