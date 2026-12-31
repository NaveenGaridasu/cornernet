// The facts under the hero (next slot, delivery, opening hours), as plain
// data. The page draws them from here, and build.mjs writes the same content into
// index.html for the demo clock, so the first paint already has them and nothing moves
// when the scripts arrive. No DOM.
import { SHOP } from "./shop-data.js";
import { rupees } from "./shop-rules.js";

/** The next slot in time: one today if there is one, else the first on offer (a shop may list tomorrow's first). */
function soonest(slots) {
  return slots.find((slot) => slot.day === "today") || slots[0];
}

/** The rows: [{ label, value, cls }]. */
export function heroFacts(slots) {
  const next = soonest(slots);
  const d = SHOP.delivery;
  const rows = [
    { label: "Next slot", value: next ? `${next.label}${next.day === "tomorrow" || /tomorrow/i.test(next.label) ? "" : " today"}` : "Tomorrow morning", cls: "is-next" },
    { label: "Delivery", value: d.fee ? `${rupees(d.fee)}${d.freeOver ? `, free over ${rupees(d.freeOver)}` : ""}` : "Free", cls: null },
  ];
  if (d.minimumOrder) rows.push({ label: "Minimum order", value: rupees(d.minimumOrder), cls: null });
  if (d.packing) rows.push({ label: "Packing", value: rupees(d.packing), cls: null });
  rows.push({ label: "Open", value: SHOP.support.hours.replace(/^Every day, /, ""), cls: null });
  return rows;
}
