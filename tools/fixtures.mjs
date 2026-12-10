// Shared Playwright fixtures: the example quotes the three shops give for the hero list at the demo clock.
/** The example quotes the shops give for the hero list at the demo clock, in record_quote's shape. */
export function quotes() {
  const q = (shop, lines, fee, freeOver, min, packing, unavailable, slots) => {
    const itemsTotal = lines.reduce((s, [, c]) => s + c, 0);
    const sub = unavailable.flatMap((u) => u.substitutes).reduce((s, x) => s + x.lineTotal, 0);
    const deliveryFee = freeOver && itemsTotal + sub >= freeOver ? 0 : fee;
    return { shop, lines: lines.map(([item, lineTotal]) => ({ item, lineTotal, count: 1, pack: "1" })), unavailable, itemsTotal, deliveryFee, freeDeliveryOver: freeOver, minimumOrder: min, shortfall: Math.max(0, min - itemsTotal), packing, total: itemsTotal + deliveryFee + packing, slots };
  };
  return [
    q("ravi", [["toor-dal", 139], ["rice", 295], ["onion", 96], ["tomato", 54], ["potato", 44], ["milk", 78], ["eggs", 42], ["bread", 54]], 25, 499, 200, 0, [{ item: "coriander", status: "not-stocked", substitutes: [] }], [{ id: "aft", label: "2–4 pm", start: "14:00", end: "16:00", day: "today" }, { id: "eve-1", label: "4–6 pm", start: "16:00", end: "18:00", day: "today" }, { id: "eve-2", label: "6–8 pm", start: "18:00", end: "20:00", day: "today" }]),
    q("greenleaf", [["onion", 64], ["tomato", 34], ["potato", 30]], 20, 99, 0, 0, [{ item: "coriander", status: "out", substitutes: [{ item: "mint", lineTotal: 12 }] }], [{ id: "eve", label: "5–7 pm", start: "17:00", end: "19:00", day: "today" }, { id: "morn", label: "7–9 am (tomorrow)", start: "07:00", end: "09:00", day: "tomorrow" }]),
    q("dailybake", [["milk", 64], ["eggs", 54], ["bread", 45]], 15, 0, 0, 5, [], [{ id: "t1430", label: "2:30–3 pm", start: "14:30", end: "15:00", day: "today" }]),
  ];
}

export const CORNERNET = "http://[::1]:8084";
export const HERO = "toor dal 1kg, rice 5kg, onion 2kg, tomato 1kg, potato 1kg, coriander 1 bunch, milk 1L, 6 eggs, bread";
