// The shop's business rules: catalog with unit prices, quotes for a list of items (pack
// choice, stock, substitutes, delivery fee, free-delivery threshold, minimum order,
// packing), delivery by PIN area with slots, and order checks.
// Pure functions over the shop's data. No DOM, so the page, the action bridge (which has
// no page) and the Node tests all run the same rules. Amounts are integer paise.
import { SHOP } from "./shop-data.js";
import { ITEM_BY_CODE, toBaseUnits, UNIT_LABEL } from "./item-vocabulary.js";
import { DemoClock } from "./demo-clock.js";

/**
 * Format paise as rupees, the way the page shows amounts: "₹139", "₹32.50".
 */
export function rupees(paise) {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${sign}₹${whole.toLocaleString("en-IN")}${rest ? "." + String(rest).padStart(2, "0") : ""}`;
}

/** Minutes since midnight for "HH:MM". */
export function minutes(text) {
  const [h, m] = String(text).split(":").map(Number);
  return h * 60 + m;
}

/** "HH:MM" for minutes since midnight. */
export function clock(total) {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "7:30 am" for minutes since midnight, the way people say it. */
export function clockLabel(total) {
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h = h24 % 12 || 12;
  return `${h}${m ? ":" + String(m).padStart(2, "0") : ""} ${h24 < 12 ? "am" : "pm"}`;
}

export class ShopRules {
  static UNITS = ["kg", "g", "l", "ml", "piece"];
  static STOCK_LABELS = { in: "In stock", low: "Only a few left", out: "Out of stock today" };

  /**
   * The page's facts: address, delivery terms, support and policies.
   *
   * :param pageLink: The address of the shop's page.
   */
  static facts(pageLink) {
    const d = SHOP.delivery;
    return {
      shop: SHOP.name,
      character: SHOP.character,
      address: SHOP.address,
      deliversTo: `PIN codes starting ${SHOP.deliveryPins.join(", ")}`,
      delivery: ShopRules.deliveryTerms(),
      slots: Array.isArray(d.slots) ? d.slots.map((s) => s.label).join(", ") : `Any 30-minute slot, ${clockLabel(minutes(d.slots.from))} to ${clockLabel(minutes(d.slots.to))}`,
      slotNote: d.slotNote,
      supportPhone: SHOP.support.phone,
      supportHours: SHOP.support.hours,
      policies: [...SHOP.policies],
      pageLink: pageLink,
      demo: "Demo shop: products, prices and orders are sample data. No payment is taken.",
    };
  }

  /**
   * Two or three in-stock products, not yet in the cart, that would fill a minimum-order
   * shortfall: the cheapest ones that close the gap on their own first, then the cheapest
   * that helps. Each carries the fields the page needs to add it with one tap.
   */
  static topUpSuggestions(cart, shortfallPaise, limit = 3) {
    if (!shortfallPaise) return [];
    const inCart = new Set(Object.keys(cart.items || {}).filter((code) => cart.items[code] > 0));
    const itemsInCart = new Set(SHOP.products.filter((p) => inCart.has(p.code)).map((p) => p.item));
    const candidates = SHOP.products.filter((p) => p.stock !== "out" && !inCart.has(p.code) && !itemsInCart.has(p.item));
    const closes = candidates.filter((p) => p.price >= shortfallPaise).sort((a, b) => a.price - b.price);
    const helps = candidates.filter((p) => p.price < shortfallPaise).sort((a, b) => b.price - a.price);
    return [...closes.slice(0, 2), ...helps].slice(0, limit).map((p) => ({ code: p.code, item: p.item, name: p.name, pack: ShopRules.packText(p), price: rupees(p.price), pricePaise: p.price }));
  }

  /** One sentence on fees: "Delivery ₹25, free over ₹499. Minimum order ₹200." */
  static deliveryTerms() {
    const d = SHOP.delivery;
    const parts = [];
    parts.push(d.fee ? `Delivery ${rupees(d.fee)}${d.freeOver ? `, free over ${rupees(d.freeOver)}` : " flat"}` : "Free delivery");
    if (d.minimumOrder) parts.push(`Minimum order ${rupees(d.minimumOrder)}`);
    if (d.packing) parts.push(`Packing ${rupees(d.packing)} per order`);
    return parts.join(". ") + ".";
  }

  /** The product with this code, or null. */
  static product(code) {
    return SHOP.products.find((p) => p.code === code) || null;
  }

  /** The item codes this shop stocks (including items out today), sorted. */
  static itemCodes() {
    return [...new Set(SHOP.products.map((p) => p.item))].sort();
  }

  /** Product codes, for schemas. */
  static productCodes() {
    return SHOP.products.map((p) => p.code);
  }

  /** Unit price in paise per base unit (₹/kg, ₹/L or ₹ each) for a product. */
  static unitPricePaise(product) {
    const item = ITEM_BY_CODE[product.item];
    return product.price / toBaseUnits(product.pack, product.unit, item.baseUnit);
  }

  /** "₹139/kg", "₹64/L" or "₹7 each". */
  static unitPriceText(product) {
    const item = ITEM_BY_CODE[product.item];
    const amount = rupees(Math.round(ShopRules.unitPricePaise(product)));
    return item.baseUnit === "piece" ? `${amount} each` : `${amount}${UNIT_LABEL[item.baseUnit].slice(1)}`;
  }

  /** What one piece of an item is called: bunch, loaf, egg or piece. */
  static pieceName(itemCode, count) {
    const name = ITEM_BY_CODE[itemCode].name;
    const one = /\(bunch\)/.test(name) ? "bunch" : /\(loaf\)/.test(name) ? "loaf" : itemCode === "eggs" ? "egg" : "piece";
    return count === 1 ? one : one === "bunch" ? "bunches" : `${one}s`;
  }

  /** "5 kg", "500 g", "6 eggs", "1 bunch", "1 loaf". */
  static packText(product) {
    if (product.unit === "piece") {
      return `${product.pack} ${ShopRules.pieceName(product.item, product.pack)}`;
    }
    return `${product.pack} ${product.unit === "l" ? "L" : product.unit}`;
  }

  /** The item's plain name without its unit hint: "Coriander", not "Coriander (bunch)". */
  static plainName(itemCode) {
    return ITEM_BY_CODE[itemCode].name.replace(/\s*\(.*\)$/, "");
  }

  /**
   * Describe a product as plain data for the agent and the page, with readable prices.
   */
  static describeProduct(product) {
    const item = ITEM_BY_CODE[product.item];
    return {
      code: product.code,
      item: product.item,
      itemName: item.name,
      category: item.category,
      name: product.name,
      brand: product.brand,
      pack: ShopRules.packText(product),
      price: rupees(product.price),
      mrp: product.mrp > product.price ? rupees(product.mrp) : null,
      unitPrice: ShopRules.unitPriceText(product),
      stock: product.stock,
      stockLabel: ShopRules.STOCK_LABELS[product.stock],
      notes: product.notes || null,
    };
  }

  /**
   * Check a requested quantity: {item, qty, unit} -> {ok, base} in the item's base unit.
   */
  static requested(line) {
    const item = ITEM_BY_CODE[line.item];
    if (!item) return { ok: false, reason: `"${line.item}" is not an item code in the shared vocabulary.`, field: "item" };
    const qty = Number(line.qty);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 1000) return { ok: false, reason: `Give a quantity above 0 for ${item.name}.`, field: "qty" };
    const unit = line.unit || item.baseUnit;
    const base = toBaseUnits(qty, unit, item.baseUnit);
    if (!Number.isFinite(base)) return { ok: false, reason: `${item.name} is sold by the ${item.baseUnit === "piece" ? "piece" : item.baseUnit}, not by ${unit}.`, field: "unit" };
    return { ok: true, item, base, qty, unit };
  }

  /**
   * Cheapest way to cover `base` units of an item with one of its packs in stock.
   * Ties go to the smaller overshoot. Returns null when nothing in stock fits.
   */
  static bestPack(itemCode, base) {
    const item = ITEM_BY_CODE[itemCode];
    let best = null;
    for (const product of SHOP.products.filter((p) => p.item === itemCode && p.stock !== "out")) {
      const packBase = toBaseUnits(product.pack, product.unit, item.baseUnit);
      const count = Math.ceil(base / packBase - 1e-9);
      const cost = count * product.price;
      const covers = count * packBase;
      if (!best || cost < best.cost || (cost === best.cost && covers < best.covers)) {
        best = { product, count, cost, covers, mrpCost: count * product.mrp };
      }
    }
    return best;
  }

  /** A readable quantity in the base unit: 2 kg, 500 g, 1.5 L, 6 pieces. */
  static baseText(base, baseUnit, itemCode) {
    if (baseUnit === "piece") return `${base} ${ShopRules.pieceName(itemCode, base)}`;
    if (base < 1) return `${Math.round(base * 1000)} ${baseUnit === "kg" ? "g" : "ml"}`;
    return `${Number(base.toFixed(3))} ${baseUnit === "l" ? "L" : "kg"}`;
  }

  /**
   * Price a list of items: the best pack for each, unit prices, stock, substitutes for
   * items out today, then delivery fee, free-delivery gap, minimum-order shortfall,
   * packing and the total. Changes nothing.
   *
   * :param input: {items: [{item, qty, unit?}], pin?: "560" or "560001", needBy?: "19:00", now?: "Sat 14:00" or "15:00" (the caller's clock stamp; default this site's clock)}
   * :return: {ok: true, ...} or {ok: false, reason, field}.
   */
  static quoteItems(input) {
    const items = Array.isArray(input.items) ? input.items : [];
    if (!items.length) return { ok: false, reason: "Give at least one item.", field: "items" };
    if (items.length > 40) return { ok: false, reason: "At most 40 items per quote.", field: "items" };
    const lines = [];
    const unavailable = [];
    let subtotal = 0;
    let mrpTotal = 0;
    for (const want of items) {
      const req = ShopRules.requested(want);
      if (!req.ok) return req;
      const sells = SHOP.products.some((p) => p.item === want.item);
      if (!sells) {
        unavailable.push({ item: want.item, itemName: req.item.name, status: "not-stocked", note: `${SHOP.name} does not sell ${ShopRules.plainName(want.item).toLowerCase()}.` });
        continue;
      }
      const best = ShopRules.bestPack(want.item, req.base);
      if (!best) {
        const subs = (SHOP.substitutions?.[want.item] || []).map((alt) => ShopRules.bestPack(alt, req.base)).filter(Boolean)
          .map((alt) => ({ item: alt.product.item, itemName: ITEM_BY_CODE[alt.product.item].name, product: alt.product.code, name: alt.product.name, pack: ShopRules.packText(alt.product), count: alt.count, price: rupees(alt.product.price), lineTotal: rupees(alt.cost), lineTotalPaise: alt.cost }));
        unavailable.push({ item: want.item, itemName: req.item.name, status: "out", note: `${ShopRules.plainName(want.item)} is out of stock today.`, substitutes: subs });
        continue;
      }
      const p = best.product;
      subtotal += best.cost;
      mrpTotal += best.mrpCost;
      lines.push({
        item: want.item,
        itemName: req.item.name,
        requested: ShopRules.baseText(req.base, req.item.baseUnit, want.item),
        product: p.code,
        name: p.name,
        brand: p.brand,
        pack: ShopRules.packText(p),
        count: best.count,
        covers: ShopRules.baseText(best.covers, req.item.baseUnit, want.item),
        price: rupees(p.price),
        unitPrice: ShopRules.unitPriceText(p),
        lineTotal: rupees(best.cost),
        lineTotalPaise: best.cost,
        savedVsMrp: best.mrpCost > best.cost ? rupees(best.mrpCost - best.cost) : null,
        stock: p.stock,
        notes: p.notes || null,
      });
    }
    const fees = ShopRules.fees(subtotal);
    const delivery = input.pin ? ShopRules.checkDelivery(input.pin, ShopRules.nowFrom(input.now), input.needBy) : null;
    return {
      ok: true,
      shop: SHOP.name,
      lines: lines,
      unavailable: unavailable,
      itemsTotal: rupees(subtotal),
      itemsTotalPaise: subtotal,
      savedVsMrp: mrpTotal > subtotal ? rupees(mrpTotal - subtotal) : null,
      ...fees,
      delivery: delivery,
      // Machine-readable, in rupees, for the basket agent to copy as it is.
      quote: {
        shop: SHOP.id,
        lines: lines.map((l) => ({ item: l.item, product: l.product, count: l.count, pack: l.pack, lineTotal: l.lineTotalPaise / 100 })),
        unavailable: unavailable.map((u) => ({ item: u.item, status: u.status, substitutes: (u.substitutes || []).map((s) => ({ item: s.item, lineTotal: s.lineTotalPaise / 100 })) })),
        itemsTotal: subtotal / 100,
        deliveryFee: fees.deliveryFeePaise / 100,
        // 0 means none: the basket's schema takes numbers only.
        freeDeliveryOver: SHOP.delivery.freeOver ? SHOP.delivery.freeOver / 100 : 0,
        minimumOrder: SHOP.delivery.minimumOrder ? SHOP.delivery.minimumOrder / 100 : 0,
        shortfall: fees.shortfallPaise / 100,
        packing: fees.packingPaise / 100,
        total: fees.totalPaise / 100,
        slots: delivery?.ok && delivery.deliverable ? delivery.slots.map((s) => ({ id: s.id, label: s.label, end: s.end, day: s.day })) : [],
      },
    };
  }

  /**
   * Fees for an items subtotal: delivery (free over the threshold), the gap to free
   * delivery, the minimum-order shortfall, packing and the total the visitor pays.
   */
  static fees(subtotal) {
    const d = SHOP.delivery;
    const free = Boolean(d.freeOver && subtotal >= d.freeOver);
    const deliveryFee = subtotal === 0 ? 0 : free ? 0 : d.fee;
    const gap = d.freeOver && !free ? d.freeOver - subtotal : 0;
    const shortfall = d.minimumOrder && subtotal < d.minimumOrder ? d.minimumOrder - subtotal : 0;
    const packing = subtotal === 0 ? 0 : d.packing || 0;
    const total = subtotal + deliveryFee + packing;
    return {
      deliveryFee: rupees(deliveryFee),
      deliveryFeePaise: deliveryFee,
      deliveryNote: free ? `Free delivery (orders over ${rupees(d.freeOver)})` : gap ? `Add ${rupees(gap)} more for free delivery` : d.fee ? `Delivery ${rupees(d.fee)}` : "Free delivery",
      freeDeliveryGapPaise: gap,
      minimumOrder: d.minimumOrder ? rupees(d.minimumOrder) : null,
      shortfall: shortfall ? rupees(shortfall) : null,
      shortfallPaise: shortfall,
      belowMinimum: shortfall > 0,
      packing: packing ? rupees(packing) : null,
      packingPaise: packing,
      total: rupees(total),
      totalPaise: total,
    };
  }

  /**
   * Check delivery to a PIN code (6 digits) or its first 3 digits, and list the slots.
   *
   * :param pin: "560001" or "560".
   * :param now: "HH:MM", for rolling slots and same-day cutoffs. Defaults to the clock.
   * :param needBy: optional "HH:MM"; slots are marked meetsNeedBy.
   * :return: {ok: true, area, deliverable, slots, note} or {ok: false, reason, field}.
   */
  static checkDelivery(pin, now, needBy) {
    const text = String(pin || "").trim();
    if (!/^\d{3}(\d{3})?$/.test(text)) {
      return { ok: false, reason: "Enter a 6-digit PIN code, or its first 3 digits.", field: "pin" };
    }
    const area = text.slice(0, 3);
    const deliverable = SHOP.deliveryPins.includes(area);
    if (!deliverable) {
      return { ok: true, area: `${area}xxx`, deliverable: false, slots: [], note: `${SHOP.name} delivers only to PIN codes starting ${SHOP.deliveryPins.join(", ")}.` };
    }
    const slots = ShopRules.slots(now).map((s) => ({ ...s, meetsNeedBy: needBy ? s.day === "today" && minutes(s.end) <= minutes(needBy) : null }));
    return { ok: true, area: `${area}xxx`, deliverable: true, slots: slots, note: SHOP.delivery.slotNote };
  }

  /**
   * The delivery slots on offer from "now": fixed slots that have not started (today's
   * and tomorrow-morning ones), or the next six 30-minute slots for a rolling shop.
   */
  static slots(now) {
    const d = SHOP.delivery;
    const nowMin = now ? minutes(now) : ShopRules.clockNow();
    if (Array.isArray(d.slots)) {
      return d.slots
        .filter((s) => s.nextDay || minutes(s.start) >= nowMin)
        .map((s) => ({ id: s.id, label: s.label, start: s.start, end: s.end, day: s.nextDay ? "tomorrow" : "today" }));
    }
    const out = [];
    let start = Math.ceil((nowMin + d.slots.leadMinutes) / d.slots.every) * d.slots.every;
    start = Math.max(start, minutes(d.slots.from));
    while (out.length < 6 && start + d.slots.every <= minutes(d.slots.to)) {
      const end = start + d.slots.every;
      out.push({ id: `t${clock(start).replace(":", "")}`, label: `${clockLabel(start)}–${clockLabel(end)}`, start: clock(start), end: clock(end), day: "today" });
      start += d.slots.every;
    }
    return out;
  }

  /** The neighbourhood time as minutes since midnight (Asia/Kolkata, demo or live). Tests pass `now` instead. */
  static clockNow() {
    return minutes(DemoClock.time());
  }

  /** "HH:MM" from a request's clock stamp ("Sat 14:00", "14:00"), or undefined for this site's clock. */
  static nowFrom(text) {
    return DemoClock.parse(text) || undefined;
  }

  /** The slot with this id for "now", or null. */
  static slot(slotId, now) {
    return ShopRules.slots(now).find((s) => s.id === slotId) || null;
  }

  /**
   * Price the cart: {items: {[productCode]: count}} -> lines and fees. Changes nothing.
   */
  static cartQuote(cart) {
    const lines = [];
    let subtotal = 0;
    let mrpTotal = 0;
    for (const [code, count] of Object.entries(cart.items || {})) {
      const p = ShopRules.product(code);
      if (!p || !count) continue;
      const item = ITEM_BY_CODE[p.item];
      subtotal += p.price * count;
      mrpTotal += p.mrp * count;
      lines.push({ product: code, item: p.item, itemName: item.name, name: p.name, pack: ShopRules.packText(p), count: count, price: rupees(p.price), unitPrice: ShopRules.unitPriceText(p), lineTotal: rupees(p.price * count), lineTotalPaise: p.price * count, stock: p.stock });
    }
    return { lines: lines, count: lines.reduce((s, l) => s + l.count, 0), itemsTotal: rupees(subtotal), itemsTotalPaise: subtotal, savedVsMrp: mrpTotal > subtotal ? rupees(mrpTotal - subtotal) : null, ...ShopRules.fees(subtotal) };
  }

  /**
   * Check a cart change: product codes exist, counts are 0–20 whole numbers, nothing out
   * of stock. Returns the next items map or a refusal. Changes nothing.
   */
  static checkCart(current, changes) {
    const next = { ...current };
    for (const change of changes) {
      const p = ShopRules.product(change.product);
      if (!p) return { ok: false, reason: `No product with code ${change.product}.`, field: "product" };
      const count = Number(change.count);
      if (!Number.isInteger(count) || count < 0 || count > 20) return { ok: false, reason: `Give a whole number from 0 to 20 for ${p.name}.`, field: "count" };
      if (count > 0 && p.stock === "out") return { ok: false, reason: `${p.name} is out of stock today.`, field: "product" };
      if (count === 0) delete next[change.product];
      else next[change.product] = count;
    }
    return { ok: true, items: next };
  }

  /**
   * Check an order before it is placed. Changes nothing.
   *
   * :param cart: {items, slotId}.
   * :param details: {name, phone, address, pin}.
   * :param now: "HH:MM" for slot checks.
   */
  static checkOrder(cart, details, now) {
    const quote = ShopRules.cartQuote(cart);
    if (!quote.lines.length) return { ok: false, reason: "The cart is empty. Add something first.", field: "items" };
    if (quote.belowMinimum) return { ok: false, reason: `Minimum order is ${quote.minimumOrder}. Add ${quote.shortfall} more.`, field: "items" };
    const name = String(details.name || "").trim();
    if (name.length < 2 || name.length > 80) return { ok: false, reason: "Enter your name (2 to 80 characters).", field: "name" };
    const phone = String(details.phone || "").replace(/[\s-]/g, "");
    if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) return { ok: false, reason: "Enter a 10-digit Indian mobile number.", field: "phone" };
    const address = String(details.address || "").trim();
    if (address.length < 6 || address.length > 160) return { ok: false, reason: "Enter the delivery address (house, street, landmark).", field: "address" };
    const pin = String(details.pin || "").trim();
    if (!/^\d{6}$/.test(pin)) return { ok: false, reason: "Enter the 6-digit PIN code.", field: "pin" };
    const delivery = ShopRules.checkDelivery(pin, now);
    if (!delivery.deliverable) return { ok: false, reason: delivery.note, field: "pin" };
    const slot = delivery.slots.find((s) => s.id === cart.slotId);
    if (!slot) return { ok: false, reason: "Choose a delivery slot.", field: "slotId" };
    return { ok: true, quote: quote, slot: slot, name: name, phone: phone, address: address, pin: pin };
  }
}
