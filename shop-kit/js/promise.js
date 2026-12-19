// The delivery promise under the header and the "Today at" facts in the hero, as plain
// data. The page draws them from here, and build.mjs writes the same content into
// index.html for the demo clock, so the first paint already has them and nothing moves
// when the scripts arrive. No DOM.
import { SHOP } from "./shop-data.js";
import { rupees } from "./shop-rules.js";

export const PROMISE_ICONS = {
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  truck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/></svg>`,
};

/** The next slot in time: one today if there is one, else the first on offer (a shop may list tomorrow's first). */
function soonest(slots) {
  return slots.find((slot) => slot.day === "today") || slots[0];
}

/** The strip under the header: [{ icon, text, cls }] for the slots on offer (ShopRules.slots). */
export function promiseParts(slots) {
  const next = soonest(slots);
  const d = SHOP.delivery;
  return [
    // Said first and at every width: these shops are made up. A real shop's config will replace this line.
    { icon: null, text: "Demo shop · sample prices", cls: "promise-demo" },
    { icon: "clock", text: next ? `Next slot ${next.label}${next.day === "tomorrow" ? "" : " today"}` : "No more slots today", cls: "promise-next" },
    { icon: "truck", text: d.freeOver ? `Free delivery over ${rupees(d.freeOver)}` : d.fee ? `${rupees(d.fee)} delivery` : "Free delivery", cls: null },
    { icon: null, text: d.minimumOrder ? `Minimum order ${rupees(d.minimumOrder)}` : "No minimum order", cls: null },
  ];
}

/** The hero card's rows: [{ label, value, cls }]. */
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
