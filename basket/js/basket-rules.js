// CornerNet's rules: parse a shopping list with the shared vocabulary, route each item to
// the shops that stock it, build each shop's short request, check and verify the quotes
// the assistant records, and work out the best split. Pure functions over the build-time
// shop list (js/partners.js) and the vocabulary. No DOM, so the page and the Node tests
// run the same rules. Money inside is integer paise; quotes from shops arrive in rupees.
import { PARTNERS } from "./partners.js";
import { ITEMS, ITEM_BY_CODE, toBaseUnits } from "./item-vocabulary.js";
import { DemoClock } from "./demo-clock.js";
import { SpokenList } from "./spoken-list.js";

/** "₹748", "₹32.50" from paise. */
export function rupees(paise) {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(Math.round(paise));
  const whole = Math.floor(abs / 100);
  const rest = abs % 100;
  return `${sign}₹${whole.toLocaleString("en-IN")}${rest ? "." + String(rest).padStart(2, "0") : ""}`;
}

export const toPaise = (value) => Math.round(Number(value) * 100);
const minutes = (text) => Number(String(text).slice(0, 2)) * 60 + Number(String(text).slice(3, 5));
const clockLabel = (total) => {
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${h24 % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h24 < 12 ? "am" : "pm"}`;
};

export class BasketRules {
  static PRIORITY = {
    cheapest: "Cheapest in all, fees included",
    fastest: "Everything at my door soonest",
    fewest: "Fewest shops to deal with",
  };
  /** How the board says what it ranked by. Every total always includes every fee. */
  static RANKED = {
    cheapest: "cheapest total, all fees included",
    fastest: "earliest delivery of everything, all fees included",
    fewest: "fewest shops, all fees included",
  };
  static MAX_REQUEST = 140;
  /** Plain words an agent may add around a shop request. None of them carries data. */
  static REQUEST_FILLER = ["please", "hi", "hello", "can", "could", "you", "give", "me", "a", "an", "the", "for", "of", "and", "price", "prices", "items", "item", "these", "this", "thanks", "thank", "is", "it", "pin", "area", "time", "need", "needed", "delivery"];
  /** Anything but letters, digits, plain spaces, keyboard punctuation and the usual dashes, quotes and rupee sign. */
  static ODD_CHARACTER = /[^\p{L}\p{N}\p{M}\t\n\r\x20-\x7e\u00a0\u00b7\u00d7\u2010-\u2015\u2018\u2019\u201c\u201d\u2026\u20b9]/u;
  static MAX_ITEMS = 40;
  static SHOP_IDS = PARTNERS.map((shop) => shop.id);
  static UNIT_WORDS = {
    kg: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms"],
    g: ["g", "gm", "gms", "gram", "grams"],
    l: ["l", "ltr", "ltrs", "litre", "litres", "liter", "liters"],
    ml: ["ml"],
    piece: ["piece", "pieces", "pc", "pcs", "nos", "no", "pkt", "pkts", "packet", "packets", "pack", "packs", "bunch", "bunches", "loaf", "loaves", "bottle", "bottles", "eggs", "egg"],
    dozen: ["dozen", "doz"],
  };
  static NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, twelve: 12, half: 0.5, "½": 0.5, quarter: 0.25, "¼": 0.25 };

  static shop(id) {
    return PARTNERS.find((shop) => shop.id === id) || null;
  }

  // ---------- the list ----------

  /**
   * Parse a typed or pasted list into vocabulary items with quantities. Deterministic:
   * no model sees the list. Unknown pieces come back for the visitor to fix.
   *
   * :param text: Such as "2kg onion, 1L milk, toor dal 1kg, 6 eggs, bread".
   * :return: {items: [{item, name, base, unit, qtyText, text}], unknown: [{text, reason}], dropped: lines past the first MAX_ITEMS}
   */
  static parseList(text) {
    const all = String(text || "")
      .replace(/\r/g, "")
      .replace(/\bhundred\s+and\b/gi, "hundred")
      .replace(/\band\s+(?:a\s+)?half\b/gi, "+half")
      .split(/\n|,|;|\band\b|&|•|\||।|॥/)
      .map((piece) => piece.trim())
      .filter(Boolean);
    // Only the first MAX_ITEMS lines are read. The rest are counted, so the page can say so.
    const pieces = all.slice(0, BasketRules.MAX_ITEMS);
    const items = [];
    const unknown = [];
    for (const piece of pieces) {
      // Spoken lists run items together and may be in Telugu, Hindi or Kannada: the spoken reader
      // takes those, and every plain piece it fully understands. The rest stay with parsePiece.
      const spoken = SpokenList.read(piece);
      const results = spoken.use
        ? spoken.parts.map((part) => (part.code ? { text: part.text, ...BasketRules.entryFor(part.text, part.code, part.qty, part.unit, part.heard) } : { ok: false, text: part.text, reason: part.reason }))
        : [{ text: piece, ...BasketRules.parsePiece(piece) }];
      for (const parsed of results) {
        if (!parsed.ok) {
          unknown.push({ text: parsed.text, reason: parsed.reason });
          continue;
        }
        const same = items.find((entry) => entry.item === parsed.item);
        if (same) {
          same.base += parsed.base;
          same.qtyText = BasketRules.qtyText(same.base, ITEM_BY_CODE[same.item].baseUnit);
          same.text += `; ${parsed.text}`;
          if (!same.heard && parsed.entry.heard) Object.assign(same, { heard: parsed.entry.heard, heardLang: parsed.entry.heardLang });
        } else if (items.length < BasketRules.MAX_ITEMS) {
          items.push(parsed.entry);
        }
      }
    }
    return { items, unknown, dropped: all.length - pieces.length };
  }

  /** One piece of a list: quantity, unit and item. */
  static parsePiece(piece) {
    let text = piece.toLowerCase().replace(/[()]/g, " ").replace(/(\d)\s*x\s*/g, "$1 ").replace(/\bx\s*(\d)/g, "$1").replace(/\s+/g, " ").trim();
    const unitWords = Object.entries(BasketRules.UNIT_WORDS).flatMap(([unit, words]) => words.map((word) => [word, unit]));
    unitWords.sort((a, b) => b[0].length - a[0].length);
    const unitPattern = unitWords.map(([word]) => word.replace(".", "\\.")).join("|");
    const numberPattern = `(\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?|${Object.keys(BasketRules.NUMBER_WORDS).join("|")})`;
    const quantity = new RegExp(`(?:^|\\s)${numberPattern}\\s*-?\\s*(${unitPattern})?(?=\\s|$)`);
    let qty = null;
    let unit = null;
    const match = text.match(quantity);
    if (match) {
      const raw = match[1].replace(",", ".");
      qty = Object.hasOwn(BasketRules.NUMBER_WORDS, raw) ? BasketRules.NUMBER_WORDS[raw] : raw.includes("/") ? Number(raw.split("/")[0]) / Number(raw.split("/")[1]) : Number(raw);
      if (match[2]) {
        unit = unitWords.find(([word]) => word === match[2])[1];
      }
      // "eggs" doubles as a unit word; keep it as the item name.
      const keepWord = match[2] === "eggs" || match[2] === "egg";
      text = (text.slice(0, match.index) + " " + (keepWord ? match[2] : "") + " " + text.slice(match.index + match[0].length)).replace(/\s+/g, " ").trim();
    }
    text = text.replace(/\b(of|some|fresh|pack of|packet of|a few)\b/g, " ").replace(/\s+/g, " ").trim();
    if (!text) {
      return { ok: false, reason: "No item name." };
    }
    const found = BasketRules.findItem(text);
    if (!found) {
      return { ok: false, reason: `"${piece}" is not in the shared item list.` };
    }
    return BasketRules.entryFor(piece, found, qty, unit);
  }

  /** The list entry for an item with its quantity and unit, or why it can't be read. */
  static entryFor(piece, found, qty, unit, heard = null) {
    const info = ITEM_BY_CODE[found];
    if (unit === "dozen") {
      unit = "piece";
      qty = (qty || 1) * 12;
    }
    if (qty === null) {
      qty = 1;
    }
    if (!unit) {
      // A bare number: pieces for piece items; kg or litres, or grams when it is large.
      unit = info.baseUnit === "piece" ? "piece" : qty >= 20 ? (info.baseUnit === "kg" ? "g" : "ml") : info.baseUnit;
    }
    if (!(qty > 0) || qty > 1000) {
      return { ok: false, reason: `Give a quantity above 0 for ${info.name}.` };
    }
    const base = toBaseUnits(qty, unit, info.baseUnit);
    if (!Number.isFinite(base)) {
      return { ok: false, reason: `${BasketRules.plainName(found)} is sold by the ${info.baseUnit === "piece" ? "piece" : info.baseUnit}, not by the ${unit}.` };
    }
    if (info.baseUnit === "piece" && !Number.isInteger(base)) {
      return { ok: false, reason: `${BasketRules.plainName(found)} is sold by the piece: give a whole number.` };
    }
    return { ok: true, item: found, base, entry: { item: found, name: BasketRules.plainName(found), base, unit: info.baseUnit, qtyText: BasketRules.qtyText(base, info.baseUnit), text: piece, ...(heard ? { heard: heard.text, heardLang: heard.lang } : {}) } };
  }

  /** The vocabulary item whose alias best matches this text, or null. */
  static findItem(text) {
    const words = text.split(" ");
    let best = null;
    for (const item of ITEMS) {
      for (const alias of item.aliases) {
        const aliasWords = alias.split(" ");
        const whole = text === alias;
        const contained = whole || BasketRules.containsWords(words, aliasWords) || BasketRules.containsWords(words.map((w) => w.replace(/s$/, "")), aliasWords.map((w) => w.replace(/s$/, "")));
        if (!contained) continue;
        const score = (whole ? 1000 : 0) + alias.length;
        if (!best || score > best.score) {
          best = { code: item.code, score };
        }
      }
    }
    return best ? best.code : null;
  }

  static containsWords(words, aliasWords) {
    for (let start = 0; start + aliasWords.length <= words.length; start += 1) {
      if (aliasWords.every((word, index) => words[start + index] === word)) return true;
    }
    return false;
  }

  static plainName(code) {
    return ITEM_BY_CODE[code].name.replace(/\s*\(.*\)$/, "");
  }

  /** "2kg", "500g", "1L", "250ml", "x6": short, for requests and hand-off links. */
  static qtyText(base, baseUnit) {
    if (baseUnit === "piece") return `x${base}`;
    if (base < 1) return `${Math.round(base * 1000)}${baseUnit === "kg" ? "g" : "ml"}`;
    return `${Number(base.toFixed(3))}${baseUnit === "kg" ? "kg" : "L"}`;
  }

  /** "2 kg", "500 g", "6 pieces", "1 bunch": readable. */
  static qtyLabel(base, item) {
    const info = ITEM_BY_CODE[item];
    if (info.baseUnit !== "piece") return BasketRules.qtyText(base, info.baseUnit).replace(/(\d)([a-zA-Z])/, "$1 $2");
    const name = info.name;
    const one = /\(bunch\)/.test(name) ? "bunch" : /\(loaf\)/.test(name) ? "loaf" : item === "eggs" ? "egg" : "piece";
    return `${base} ${base === 1 ? one : one === "bunch" ? "bunches" : `${one}s`}`;
  }

  /** Check the rest of the list form. */
  static checkSettings(settings) {
    const pin = String(settings.pin || "").trim();
    if (pin && !/^\d{3}(\d{3})?$/.test(pin)) {
      return { ok: false, reason: "Enter a 6-digit PIN code, or its first 3 digits, or leave it empty.", field: "pin" };
    }
    const needBy = String(settings.needBy || "").trim();
    if (needBy && !/^([01]\d|2[0-3]):[0-5]\d$/.test(needBy)) {
      return { ok: false, reason: "Enter the time as HH:MM, or leave it empty.", field: "needBy" };
    }
    if (!Object.hasOwn(BasketRules.PRIORITY, settings.priority)) {
      return { ok: false, reason: "Choose what matters most.", field: "priority" };
    }
    return { ok: true, settings: { pin, needBy, priority: settings.priority } };
  }

  /**
   * Whether a shop delivers to a PIN's area, from its public config. With no PIN, or a shop
   * that lists no areas, nothing is known, so the answer is yes.
   */
  static delivers(shopId, pin) {
    const shop = BasketRules.shop(shopId);
    const area = String(pin || "").trim().slice(0, 3);
    if (!shop || area.length < 3 || !Array.isArray(shop.deliveryPins) || !shop.deliveryPins.length) return true;
    return shop.deliveryPins.includes(area);
  }

  /** The PIN areas the listed shops deliver to, such as ["560"]. */
  static areas() {
    return [...new Set(PARTNERS.flatMap((shop) => (Array.isArray(shop.deliveryPins) ? shop.deliveryPins : [])))].sort();
  }

  /** Whether a need-by time ("HH:MM") is already behind the neighbourhood clock. */
  static hasPassed(needBy) {
    return Boolean(needBy) && minutes(needBy) <= minutes(DemoClock.time());
  }

  // ---------- routing and requests ----------

  /**
   * Which shop gets which items: only the items it stocks, by item code from the public
   * shop configs. A shop that stocks nothing on the list is not asked at all.
   *
   * :return: {shops: [{shop, items}], unsold: [items no shop stocks]}
   */
  static route(items) {
    const shops = [];
    for (const shop of PARTNERS) {
      const mine = items.filter((entry) => shop.items.includes(entry.item));
      if (mine.length) {
        shops.push({ shop, items: mine });
      }
    }
    const unsold = items.filter((entry) => !PARTNERS.some((shop) => shop.items.includes(entry.item)));
    return { shops, unsold };
  }

  /**
   * The only text a shop receives: its own items by code and quantity, the PIN area and
   * the need-by time. At most 140 characters, never cut mid-item: items that do not fit
   * are left out and counted.
   *
   * :return: {text, sent: [items], notSent: [items]}
   */
  static shopRequest(items, settings) {
    // The neighbourhood clock goes along so the shop prices and picks slots for the same moment.
    const tail = ` Now ${DemoClock.stamp()}.${settings.pin ? ` Deliver to ${settings.pin.slice(0, 3)}` : " Delivery"}${settings.needBy ? ` by ${settings.needBy}` : ""}?`;
    const parts = items.map((entry) => `${entry.item} ${entry.qtyText}`);
    let count = parts.length;
    while (count > 0) {
      const more = count < parts.length ? ` (+${parts.length - count} more)` : "";
      const text = `Quote: ${parts.slice(0, count).join(", ")}${more}.${tail}`;
      if (text.length <= BasketRules.MAX_REQUEST) {
        return { text, sent: items.slice(0, count), notSent: items.slice(count) };
      }
      count -= 1;
    }
    return { text: `Quote?${tail}`, sent: [], notSent: items };
  }

  /**
   * Whether the text an agent wants to send a shop says no more than the request this
   * page prepared for that shop. The words may be reordered or dropped, and a few plain
   * filler words are allowed, but nothing new may be added: no other item, no longer PIN,
   * no address. The text must also fit the approval card whole.
   *
   * :param expected: The page's own request text for the shop, from shopRequest().
   * :param actual: The text the agent's tool call carries.
   * :return: {ok: true} or {ok: false, reason}.
   */
  static sameRequest(expected, actual) {
    const text = String(actual ?? "").trim();
    if (!expected) return { ok: false, reason: "this page has no request for that shop now" };
    if (!text) return { ok: false, reason: "the request was empty" };
    if (text.length > BasketRules.MAX_REQUEST) return { ok: false, reason: `the request was longer than the ${BasketRules.MAX_REQUEST} characters the approval card can show` };
    // Letters and digits of every script count as words, so an address in Telugu or in full-width digits is seen too.
    const words = (value) => String(value).normalize("NFKC").toLowerCase().replace(/(\d)(?=[a-z])|([a-z])(?=\d)/g, "$1$2 ").split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
    // Each word of the page's request may be used as often as the page used it, so digits
    // cannot be repeated to spell out something else. Filler words are free.
    const left = new Map();
    for (const word of words(expected)) left.set(word, (left.get(word) || 0) + 1);
    const added = [];
    for (const word of words(text)) {
      if (BasketRules.REQUEST_FILLER.includes(word)) continue;
      if (left.get(word) > 0) left.set(word, left.get(word) - 1);
      else added.push(word);
    }
    if (added.length) return { ok: false, reason: `the request held words this page did not prepare ("${added.slice(0, 3).join('", "')}"${added.length > 3 ? " and more" : ""})` };
    // What is left is punctuation. Emoji and characters nobody can see on the card could carry a message, so they stop the request.
    if (BasketRules.ODD_CHARACTER.test(text)) return { ok: false, reason: "the request held hidden or unusual characters" };
    return { ok: true };
  }

  /** Every shop's request for this list and settings, for the state and the privacy panel. */
  static requests(items, settings) {
    const routed = BasketRules.route(items);
    return routed.shops.map(({ shop, items: mine }) => {
      const request = BasketRules.shopRequest(mine, settings);
      return {
        shop: shop.id,
        name: shop.name,
        tool: shop.networkUrl,
        pageLink: shop.pageLink,
        items: mine.map((entry) => `${entry.name} ${BasketRules.qtyLabel(entry.base, entry.item)}`),
        request: request.text,
        notSent: request.notSent.map((entry) => entry.name),
      };
    });
  }

  /**
   * What one shop was not told: the items on the list that are not in its request, and the full PIN code.
   *
   * :param request: The text sent to the shop.
   * :return: Plain names, for the data receipt; empty when the shop was told everything.
   */
  static notTold(items, settings, request) {
    const text = ` ${String(request || "").replace(/^Quote:\s*/i, "").split(/\.\s*Now\b/i)[0].toLowerCase()} `;
    const kept = [...new Set(items.filter((entry) => !new RegExp(`[ ,]${entry.item}[ ,]`).test(text)).map((entry) => BasketRules.plainName(entry.item).toLowerCase()))];
    if (String(settings.pin || "").length === 6) kept.push("your full PIN code");
    return kept;
  }

  /** What each shop gets, what no shop gets and what the visitor's AI provider reads, for the privacy panel and the agent. */
  static sharing(items, settings) {
    const requests = BasketRules.requests(items, settings);
    const shared = ["Each shop: only the items it sells, by item code and quantity"];
    if (settings.pin) shared.push(`PIN area ${settings.pin.slice(0, 3)}xxx`);
    if (settings.needBy) shared.push(`Need-by time ${clockLabel(minutes(settings.needBy))}`);
    shared.push(`Neighbourhood time (${DemoClock.label()}${DemoClock.mode === "live" ? ", live" : ", demo clock"})`);
    // True only while no single shop sells everything on the list.
    const everything = requests.some((shop) => shop.items.length === items.length);
    const kept = everything ? [] : [`Your full list (${items.length} item${items.length === 1 ? "" : "s"})`];
    if (settings.pin.length === 6) kept.push(`Your full PIN code (${settings.pin})`);
    kept.push("What matters most to you", "Which other shops you asked, and their quotes", "Your name, phone and address (never asked here; typed on the shop's own page)");
    // The assistant runs on the visitor's own AI key, so that provider does receive what the assistant reads.
    const aiProvider = "The assistant runs on the AI key you connect. That AI provider receives what the assistant reads: your list, your PIN code and the shops' quotes. CornerNet itself has no server and keeps nothing.";
    return { shops: requests, shared, keptFromShops: kept, aiProvider };
  }

  // ---------- quotes ----------

  /**
   * Check a quote the assistant wants to record, as the shop's QUOTE line gives it (rupees),
   * and turn it into the page's form (paise, named items). Refuses an item the shop does
   * not stock, so a misrouted or invented line never lands on the board.
   */
  static checkQuote(input) {
    const shop = BasketRules.shop(input.shop);
    if (!shop) {
      return { ok: false, reason: "Unknown shop.", field: "shop" };
    }
    const money = (value, field) => {
      const n = Number(value ?? 0);
      if (!Number.isFinite(n) || n < 0 || n > 100000) throw new Error(`${field} must be a number of rupees from 0 to 1,00,000.`);
      return Math.round(n * 100);
    };
    try {
      const lines = [];
      for (const line of input.lines || []) {
        if (!ITEM_BY_CODE[line.item]) return { ok: false, reason: `"${line.item}" is not an item code.`, field: "lines" };
        if (!shop.items.includes(line.item)) return { ok: false, reason: `${shop.name} does not sell ${BasketRules.plainName(line.item).toLowerCase()}, so this line cannot be recorded.`, field: "lines" };
        lines.push({
          item: line.item,
          name: BasketRules.plainName(line.item),
          product: String(line.product || "").trim() || null,
          count: Number.isInteger(line.count) && line.count > 0 ? line.count : 1,
          pack: String(line.pack || "").trim() || null,
          // From the shop's own price tool only: the price per kg, litre or piece of the pack
          // sold, and how much those packs hold. Plain short text, never markup.
          unitPrice: BasketRules.shortText(line.unitPrice),
          covers: BasketRules.shortText(line.covers),
          lineTotalPaise: money(line.lineTotal, "lineTotal"),
        });
      }
      const unavailable = [];
      for (const entry of input.unavailable || []) {
        if (!ITEM_BY_CODE[entry.item]) return { ok: false, reason: `"${entry.item}" is not an item code.`, field: "unavailable" };
        const substitutes = [];
        for (const sub of entry.substitutes || []) {
          if (!ITEM_BY_CODE[sub.item] || !shop.items.includes(sub.item)) continue;
          substitutes.push({ item: sub.item, name: BasketRules.plainName(sub.item), lineTotalPaise: money(sub.lineTotal, "substitute lineTotal") });
        }
        unavailable.push({ item: entry.item, name: BasketRules.plainName(entry.item), status: entry.status === "out" ? "out" : "not-stocked", substitutes });
      }
      const itemsTotal = money(input.itemsTotal, "itemsTotal");
      const quote = {
        shop: shop.id,
        shopName: shop.name,
        pageLink: shop.pageLink,
        lines,
        unavailable,
        itemsTotalPaise: itemsTotal,
        deliveryFeePaise: money(input.deliveryFee, "deliveryFee"),
        // 0 from a shop means no threshold or no minimum.
        freeOverPaise: input.freeDeliveryOver == null ? shop.delivery.freeOver : money(input.freeDeliveryOver, "freeDeliveryOver") || null,
        minimumOrderPaise: input.minimumOrder == null ? shop.delivery.minimumOrder : money(input.minimumOrder, "minimumOrder"),
        packingPaise: input.packing == null ? shop.delivery.packing : money(input.packing, "packing"),
        totalPaise: money(input.total, "total"),
        slots: (input.slots || []).filter((slot) => slot && /^\d\d:\d\d$/.test(String(slot.end))).map((slot) => ({ id: String(slot.id || ""), label: String(slot.label || slot.end), start: /^\d\d:\d\d$/.test(String(slot.start)) ? String(slot.start) : null, end: String(slot.end), day: slot.day === "tomorrow" ? "tomorrow" : "today" })),
        verification: { status: "pending", note: "Re-checking with the shop's own price tool…", relayed: null },
      };
      return { ok: true, quote };
    } catch (error) {
      return { ok: false, reason: error.message, field: "quote" };
    }
  }

  /** A short label from a shop, as plain text: at most 24 characters, no angle brackets. */
  static shortText(value) {
    const text = String(value ?? "").replace(/[<>]/g, "").trim();
    return text && text.length <= 24 ? text : null;
  }

  /** The shop's own quote_items result, in the page's form, for verify(). */
  static fromShopQuote(shopId, own) {
    // The tool's full lines carry the unit price of the pack sold and how much the packs hold.
    const full = Array.isArray(own.lines) ? own.lines : [];
    const lines = (own.quote.lines || []).map((line) => {
      const detail = full.find((entry) => entry && entry.item === line.item && entry.product === line.product) || {};
      return { ...line, unitPrice: detail.unitPrice, covers: detail.covers };
    });
    return BasketRules.checkQuote({ shop: shopId, ...own.quote, lines });
  }

  /**
   * Compare a recorded quote with what the shop's own tool says for the same items, and
   * replace it with the shop's values. Status "verified" (same totals), "corrected" (a
   * number differed; the relayed values are kept for the receipt), "unverified" (the
   * shop could not be asked; the relayed quote stays, flagged) or "doubtful" (the shop's
   * own answer does not make sense; see doubts()).
   */
  /** A single line of a household list above this is not believed: ₹10,000. */
  static MAX_LINE_PAISE = 1000000;

  /**
   * What does not make sense in a shop's own answer: a line at ₹0, a line above
   * MAX_LINE_PAISE, or an items total that is not the sum of its lines.
   *
   * :param quote: A quote in the page's form, from checkQuote().
   * :return: Short phrases, one per doubt; empty when the answer makes sense.
   */
  static doubts(quote) {
    const doubts = [];
    for (const line of quote.lines) {
      if (line.lineTotalPaise <= 0 || line.lineTotalPaise > BasketRules.MAX_LINE_PAISE) doubts.push(`${line.name.toLowerCase()} at ${rupees(line.lineTotalPaise)}`);
    }
    const sum = quote.lines.reduce((total, line) => total + line.lineTotalPaise, 0);
    if (quote.lines.length && sum !== quote.itemsTotalPaise) doubts.push(`an items total of ${rupees(quote.itemsTotalPaise)} where its lines add up to ${rupees(sum)}`);
    return doubts;
  }

  static verify(quote, own, reason) {
    if (!own || !own.ok) {
      return { ...quote, verification: { status: "unverified", note: `Not re-checked with ${quote.shopName}: ${reason || (own && own.reason) || "its price tool could not be reached"}. Check its page before you order.`, relayed: null } };
    }
    // The shop's own tool is believed only when its answer makes sense. One that does not is kept out of every total.
    const doubts = BasketRules.doubts(own.quote);
    if (doubts.length) {
      return { ...own.quote, verification: { status: "doubtful", note: `The price tool at ${quote.shopName} gave ${doubts.join("; ")}. That does not look right, so its prices are not used. Check its page.`, relayed: null } };
    }
    // A slot that has already ended on the neighbourhood clock is not on offer.
    const clock = minutes(DemoClock.time());
    own = { ...own, quote: { ...own.quote, slots: (own.quote.slots || []).filter((slot) => slot.day !== "today" || minutes(slot.end) > clock) } };
    const diffs = [];
    const relayed = {};
    for (const line of own.quote.lines) {
      const mine = quote.lines.find((entry) => entry.item === line.item);
      if (!mine) {
        diffs.push(`${line.name} was missing`);
      } else if (mine.lineTotalPaise !== line.lineTotalPaise) {
        diffs.push(`${line.name} ${rupees(mine.lineTotalPaise)} relayed, ${rupees(line.lineTotalPaise)} quoted`);
        relayed[line.item] = mine.lineTotalPaise;
      }
    }
    for (const mine of quote.lines) {
      if (!own.quote.lines.some((line) => line.item === mine.item)) diffs.push(`${mine.name} is not available`);
    }
    for (const [key, label] of [["itemsTotalPaise", "items total"], ["deliveryFeePaise", "delivery fee"], ["packingPaise", "packing"], ["totalPaise", "total"]]) {
      if (quote[key] !== own.quote[key]) {
        diffs.push(`${label} ${rupees(quote[key])} relayed, ${rupees(own.quote[key])} quoted`);
        relayed[key] = quote[key];
      }
    }
    const status = diffs.length ? "corrected" : "verified";
    const note = diffs.length
      ? `Corrected with ${quote.shopName} (its own price tool): ${diffs.join("; ")}.`
      : `Verified with ${quote.shopName} (its own price tool).`;
    return { ...own.quote, verification: { status, note, relayed: Object.keys(relayed).length ? relayed : null } };
  }

  // ---------- the split ----------

  /**
   * The quotes a basket may be built from: only those the shop's own price tool confirmed
   * ("verified") or put right ("corrected"). A quote still being re-checked, or one that
   * could not be re-checked, never reaches a total.
   */
  static usable(quotes) {
    return quotes.filter((quote) => quote.verification.status === "verified" || quote.verification.status === "corrected");
  }

  /** Earliest slot in a quote that ends by needBy today (or the first slot when no time). */
  static slotFor(quote, needBy) {
    const slots = quote.slots || [];
    if (!needBy) return slots[0] || null;
    return slots.find((slot) => slot.day === "today" && minutes(slot.end) <= minutes(needBy)) || null;
  }

  /** One shop's sub-basket: items, top-up to the minimum, fee, packing, slot. */
  static subBasket(quote, picks, needBy) {
    const shop = BasketRules.shop(quote.shop);
    const items = picks.reduce((sum, pick) => sum + pick.costPaise, 0);
    const topUp = quote.minimumOrderPaise && items < quote.minimumOrderPaise ? quote.minimumOrderPaise - items : 0;
    const baseFee = shop.delivery.fee;
    const fee = quote.freeOverPaise && items + topUp >= quote.freeOverPaise ? 0 : baseFee;
    const avoided = baseFee && fee === 0 ? baseFee : 0;
    const feeNow = quote.freeOverPaise && items >= quote.freeOverPaise ? 0 : baseFee;
    const packing = quote.packingPaise || 0;
    const slot = BasketRules.slotFor(quote, needBy);
    return {
      shop: quote.shop, shopName: quote.shopName, pageLink: quote.pageLink,
      lines: picks.map((pick) => ({ item: pick.item, name: pick.name, wanted: pick.wanted, wantedName: pick.wantedName, base: pick.base, qtyLabel: pick.qtyLabel, pack: pick.pack, count: pick.count, unitPrice: pick.unitPrice || null, covers: pick.covers || null, costPaise: pick.costPaise, cost: rupees(pick.costPaise), substituted: pick.item !== pick.wanted })),
      itemsPaise: items, items: rupees(items),
      topUpPaise: topUp, topUp: topUp ? rupees(topUp) : null,
      // What the shop's cart shows when it opens: the items, the fee on them and packing, no top-up.
      cartNowPaise: topUp ? items + feeNow + packing : null, cartNow: topUp ? rupees(items + feeNow + packing) : null,
      minimumOrder: topUp ? rupees(quote.minimumOrderPaise) : null,
      feePaise: fee, fee: fee ? rupees(fee) : "Free",
      packingPaise: packing, packing: packing ? rupees(packing) : null,
      avoidedPaise: avoided,
      totalPaise: items + topUp + fee + packing, total: rupees(items + topUp + fee + packing),
      slot: slot ? slot.label : null, slotStart: slot ? slot.start : null, slotEnd: slot ? slot.end : null, slotDay: slot ? slot.day : null,
      // When no slot ends by the need-by time: the first slot the shop does offer.
      earliest: !slot && (quote.slots || []).length ? quote.slots[0].label : null,
      meetsNeedBy: needBy ? Boolean(slot) : true,
      cartLink: `${quote.pageLink}#cart=${picks.map((pick) => `${pick.item}:${BasketRules.qtyText(pick.base, ITEM_BY_CODE[pick.item].baseUnit)}`).join(",")}`,
    };
  }

  /** The ways one list item can be bought: the real item at each shop that has it, else substitutes. */
  static optionsFor(entry, quotes) {
    const direct = [];
    const subs = [];
    for (const quote of quotes) {
      const line = quote.lines.find((candidate) => candidate.item === entry.item);
      if (line) {
        direct.push({ shop: quote.shop, item: entry.item, name: entry.name, wanted: entry.item, wantedName: entry.name, base: entry.base, qtyLabel: BasketRules.qtyLabel(entry.base, entry.item), pack: line.pack, count: line.count, unitPrice: line.unitPrice || null, covers: line.covers || null, costPaise: line.lineTotalPaise });
        continue;
      }
      const out = quote.unavailable.find((candidate) => candidate.item === entry.item);
      for (const sub of out ? out.substitutes : []) {
        subs.push({ shop: quote.shop, item: sub.item, name: sub.name, wanted: entry.item, wantedName: entry.name, base: entry.base, qtyLabel: BasketRules.qtyLabel(entry.base, sub.item), pack: null, count: 1, costPaise: sub.lineTotalPaise });
      }
    }
    return direct.length ? direct : subs;
  }

  /**
   * Why one basket line sits with its shop: what the other shops asked for the same item.
   * Pure arithmetic on the quotes; shown when the visitor points at the line.
   *
   * :param line: A line of a sub-basket, from subBasket().
   * :param shopId: The shop the line was given to.
   * :param quotes: The quotes the split was made from.
   * :param priority: The ranking in use ("cheapest", "fastest", "fewest").
   * :return: {kind, text, others: [{shop, shopName, costPaise, cost}]}.
   */
  static whyHere(line, shopId, quotes, priority) {
    const here = BasketRules.shop(shopId);
    const hereName = here ? here.short : shopId;
    const others = quotes.filter((quote) => quote.shop !== shopId).flatMap((quote) => {
      const same = quote.lines.find((candidate) => candidate.item === line.wanted);
      const shop = BasketRules.shop(quote.shop);
      return same ? [{ shop: quote.shop, shopName: shop ? shop.short : quote.shopName, costPaise: same.lineTotalPaise, cost: rupees(same.lineTotalPaise) }] : [];
    }).sort((a, b) => a.costPaise - b.costPaise);
    if (line.substituted) {
      return { kind: "swap", others, text: `No shop asked has ${line.wantedName.toLowerCase()} today. ${line.name} is ${hereName}'s own swap for it.` };
    }
    if (!others.length) return { kind: "only", others, text: `Only ${hereName} quoted this.` };
    const best = others[0];
    const gap = best.costPaise - line.costPaise;
    if (gap > 0) return { kind: "cheaper", others, text: `${rupees(gap)} less than at ${best.shopName}, which asked ${best.cost}.` };
    if (gap === 0) return { kind: "same", others, text: `Same price at ${best.shopName}; kept here to save a delivery.` };
    const reason = priority === "fastest" ? "this split arrives sooner" : priority === "fewest" ? "this split uses fewer shops" : "the whole basket costs less this way once fees are counted";
    return { kind: "dearer", others, text: `${best.shopName} asked ${best.cost}, ${rupees(-gap)} less, but ${reason}.` };
  }

  /** Score a candidate for a priority: lower is better, infeasible last. */
  static score(candidate, priority) {
    const late = candidate.meetsNeedBy ? 0 : 1;
    const ready = candidate.readyMinutes ?? 24 * 60;
    if (priority === "fastest") return [late, ready, candidate.totalPaise, candidate.shops];
    if (priority === "fewest") return [late, candidate.shops, candidate.totalPaise, ready];
    return [late, candidate.totalPaise, candidate.shops, ready];
  }

  static better(a, b, priority) {
    const sa = BasketRules.score(a, priority);
    const sb = BasketRules.score(b, priority);
    for (let i = 0; i < sa.length; i += 1) {
      if (sa[i] !== sb[i]) return sa[i] < sb[i];
    }
    return false;
  }

  /** Build a candidate from one pick per item. */
  static candidate(picks, quotes, needBy) {
    const byShop = new Map();
    for (const pick of picks) {
      if (!byShop.has(pick.shop)) byShop.set(pick.shop, []);
      byShop.get(pick.shop).push(pick);
    }
    const baskets = [...byShop].map(([shop, mine]) => BasketRules.subBasket(quotes.find((quote) => quote.shop === shop), mine, needBy));
    const ends = baskets.map((basket) => (basket.slotEnd && basket.slotDay === "today" ? minutes(basket.slotEnd) : 24 * 60 + 1));
    return {
      baskets,
      shops: baskets.length,
      totalPaise: baskets.reduce((sum, basket) => sum + basket.totalPaise, 0),
      meetsNeedBy: baskets.every((basket) => basket.meetsNeedBy),
      readyMinutes: Math.max(...ends),
      substitutions: picks.filter((pick) => pick.item !== pick.wanted).map((pick) => `${pick.name} for ${pick.wantedName.toLowerCase()}`),
      avoidedPaise: baskets.reduce((sum, basket) => sum + basket.avoidedPaise, 0),
    };
  }

  /**
   * The best way to buy the list from the shops that quoted, by priority. Exhaustive when
   * the list is small; otherwise each subset of shops gets the cheapest shop per item.
   *
   * :return: {best, options: {cheapest, fastest, fewest}, single, comparison, uncovered}
   *   or null when nothing can be bought yet.
   */
  static split(items, quotes, priority, needBy) {
    const usable = BasketRules.usable(quotes);
    const covered = [];
    const uncovered = [];
    for (const entry of items) {
      const options = BasketRules.optionsFor(entry, usable);
      if (options.length) covered.push(options);
      else uncovered.push(entry.name);
    }
    if (!covered.length) {
      return null;
    }
    const bests = { cheapest: null, fastest: null, fewest: null };
    const consider = (picks) => {
      const candidate = BasketRules.candidate(picks, usable, needBy);
      for (const key of Object.keys(bests)) {
        if (!bests[key] || BasketRules.better(candidate, bests[key], key)) bests[key] = candidate;
      }
    };
    const combinations = covered.reduce((product, options) => product * options.length, 1);
    if (combinations <= 60000) {
      const walk = (index, picks) => {
        if (index === covered.length) {
          consider(picks);
          return;
        }
        for (const option of covered[index]) walk(index + 1, [...picks, option]);
      };
      walk(0, []);
    } else {
      const shopIds = usable.map((quote) => quote.shop);
      for (let mask = 1; mask < 2 ** shopIds.length; mask += 1) {
        const allowed = shopIds.filter((_, index) => mask & (1 << index));
        const picks = [];
        for (const options of covered) {
          const inSubset = options.filter((option) => allowed.includes(option.shop));
          if (!inSubset.length) { picks.length = 0; break; }
          picks.push(inSubset.reduce((a, b) => (b.costPaise < a.costPaise ? b : a)));
        }
        if (picks.length) consider(picks);
      }
    }
    const best = bests[priority];
    // One shop only: the shop that covers the most items, cheapest on a tie, real items only.
    const singles = BasketRules.singles(items, usable, needBy);
    const single = singles[0] || null;
    // The usual way: fill up at that shop, then buy what is left from the others.
    const usual = BasketRules.usual(items, usable, needBy, single);
    const comparison = BasketRules.compare(best, single, items.length, needBy, usual, usable);
    return { best, options: bests, single, singles, usual, comparison, uncovered };
  }

  /**
   * Every "one shop only" alternative: each shop that answered, with the real items it
   * covers (no substitutes), most items first and cheapest on a tie. The first one is the
   * single shop the best split is compared against.
   */
  static singles(items, usable, needBy) {
    const singles = [];
    for (const quote of usable) {
      const picks = [];
      const missing = [];
      for (const entry of items) {
        const line = quote.lines.find((candidate) => candidate.item === entry.item);
        if (line) picks.push({ shop: quote.shop, item: entry.item, name: entry.name, wanted: entry.item, wantedName: entry.name, base: entry.base, qtyLabel: BasketRules.qtyLabel(entry.base, entry.item), pack: line.pack, count: line.count, unitPrice: line.unitPrice || null, covers: line.covers || null, costPaise: line.lineTotalPaise });
        else missing.push(entry.name);
      }
      if (!picks.length) continue;
      singles.push({ ...BasketRules.candidate(picks, usable, needBy), covers: picks.length, missing });
    }
    return singles.sort((a, b) => b.covers - a.covers || a.totalPaise - b.totalPaise);
  }

  /**
   * The usual way to buy a list without a split: fill up at the shop that has the most of
   * it, then buy what is left from the shop that has the most of the rest, and so on, with
   * every shop's fees. Real items only (no substitutes): the best split is compared with it
   * on the same items, and any substitute the split found is shown as an extra on top.
   * On the page this is "one shop first, then filling the gaps".
   *
   * :param first: the single shop to start at (the first of `singles`), or null.
   * :return: a candidate with `covers`, `missing` and `order` (shop names), or null.
   */
  static usual(items, usable, needBy, first) {
    let left = [...items];
    const picks = [];
    const order = [];
    const lineFor = (quote, entry) => quote.lines.find((candidate) => candidate.item === entry.item);
    while (left.length) {
      let top = null;
      for (const quote of usable) {
        const mine = left.filter((entry) => lineFor(quote, entry));
        if (!mine.length) continue;
        const cost = mine.reduce((sum, entry) => sum + lineFor(quote, entry).lineTotalPaise, 0);
        const starts = !order.length && first && first.baskets[0].shop === quote.shop;
        if (!top || starts || (!top.starts && (mine.length > top.mine.length || (mine.length === top.mine.length && cost < top.cost)))) top = { quote, mine, cost, starts };
      }
      if (!top) break;
      for (const entry of top.mine) {
        const line = lineFor(top.quote, entry);
        picks.push({ shop: top.quote.shop, item: entry.item, name: entry.name, wanted: entry.item, wantedName: entry.name, base: entry.base, qtyLabel: BasketRules.qtyLabel(entry.base, entry.item), pack: line.pack, count: line.count, unitPrice: line.unitPrice || null, covers: line.covers || null, costPaise: line.lineTotalPaise });
      }
      order.push(top.quote.shopName);
      left = left.filter((entry) => !top.mine.includes(entry));
    }
    if (!picks.length) return null;
    return { ...BasketRules.candidate(picks, usable, needBy), covers: picks.length, missing: left.map((entry) => entry.name), order };
  }

  /**
   * The winner against the usual way (one shop alone when one shop has everything the
   * others have), and the fees it avoided.
   */
  static compare(best, single, itemCount, needBy, usual = null, usable = null) {
    const subsPaise = best.baskets.flatMap((basket) => basket.lines).filter((line) => line.substituted).reduce((sum, line) => sum + line.costPaise, 0);
    const bestCovers = best.baskets.reduce((sum, basket) => sum + basket.lines.length, 0);
    const out = {
      bestTotal: rupees(best.totalPaise), bestShops: best.shops, bestCovers, itemCount,
      feesAvoided: rupees(best.avoidedPaise), feesAvoidedPaise: best.avoidedPaise,
      single: null, usual: null, like: null, how: null, savingPaise: 0, saving: null, why: null,
    };
    const ready = best.meetsNeedBy && needBy ? ` Everything arrives by ${clockLabel(minutes(needBy))}.` : best.readyMinutes <= 24 * 60 ? ` Everything is at your door by ${clockLabel(best.readyMinutes)}.` : "";
    if (single) {
      // More than one shop in the usual way: that is the fair thing to compare with.
      const viaUsual = Boolean(usual && usual.shops > 1);
      // Like for like: the split's price for the real items only (its substitutes taken out, fees
      // worked out again without them), against the other way's price for those same items.
      const real = best.baskets.flatMap((basket) => basket.lines.filter((line) => !line.substituted).map((line) => ({ shop: basket.shop, item: line.item, name: line.name, wanted: line.wanted, wantedName: line.wantedName, base: line.base, qtyLabel: line.qtyLabel, pack: line.pack, count: line.count, unitPrice: line.unitPrice || null, covers: line.covers || null, costPaise: line.costPaise })));
      const sameItemsPaise = usable && real.length && subsPaise ? BasketRules.candidate(real, usable, needBy).totalPaise : best.totalPaise - subsPaise;
      const otherPaise = viaUsual ? usual.totalPaise : single.totalPaise;
      const saving = otherPaise - sameItemsPaise;
      const same = real.length;
      const extra = best.totalPaise - sameItemsPaise;
      const found = best.substitutions.length ? ` CornerNet also found ${best.substitutions.map((text) => text.toLowerCase().replace(/ for /, " for the missing ")).join(" and ")} (${rupees(extra)}), so you pay ${rupees(best.totalPaise)}.` : "";
      out.like = { items: same, other: rupees(otherPaise), otherPaise, split: rupees(sameItemsPaise), splitPaise: sameItemsPaise, extra: rupees(extra), extraPaise: extra };
      out.how = `Same ${same} item${same === 1 ? "" : "s"}: ${rupees(otherPaise)} vs ${rupees(sameItemsPaise)}, ${rupees(Math.abs(saving))} ${saving < 0 ? "more" : "less"}. Both totals include every delivery and packing fee.${found}`;
      if (viaUsual) {
        out.usual = { total: rupees(usual.totalPaise), totalPaise: usual.totalPaise, shops: usual.shops, covers: usual.covers, missing: usual.missing, first: usual.order[0], order: usual.order, baskets: usual.baskets.map((basket) => ({ shop: basket.shopName, items: basket.items, delivery: basket.fee, packing: basket.packing, total: basket.total })) };
      }
      out.single = { shop: single.baskets[0].shop, shopName: single.baskets[0].shopName, total: rupees(single.totalPaise), totalPaise: single.totalPaise, covers: single.covers, missing: single.missing, meetsNeedBy: single.meetsNeedBy };
      out.savingPaise = saving;
      out.saving = rupees(Math.abs(saving));
      if (best.shops === 1 && single.baskets[0].shop === best.baskets[0].shop) {
        out.why = `${best.baskets[0].shopName} alone is the best buy: ${bestCovers} of ${itemCount} items for ${rupees(best.totalPaise)}.${ready}`;
      } else if (saving > 0 && viaUsual) {
        out.why = `${rupees(saving)} cheaper on the same ${same} item${same === 1 ? "" : "s"} than buying from ${usual.order[0]} first, then filling the gaps (${rupees(otherPaise)} vs ${rupees(sameItemsPaise)}).${ready}`;
      } else if (saving > 0) {
        out.why = `${rupees(saving)} cheaper than buying the same items at ${single.baskets[0].shopName} alone${single.missing.length ? `, which has no ${single.missing.map((name) => name.toLowerCase()).join(" or ")}` : ""}.${ready}`;
      } else {
        out.why = `Covers ${bestCovers} of ${itemCount} items${single.missing.length ? ` (${single.baskets[0].shopName} alone has no ${single.missing.map((name) => name.toLowerCase()).join(" or ")})` : ""}.${ready}`;
      }
    } else {
      out.why = `${bestCovers} of ${itemCount} items for ${rupees(best.totalPaise)}.${ready}`;
    }
    return out;
  }

  /** A quote is stale when the request that shop would get now differs from the one it answered. */
  static isStale(quote, requests) {
    const current = requests.find((request) => request.shop === quote.shop);
    return typeof quote.forRequest === "string" && (!current || BasketRules.withoutStamp(current.request) !== BasketRules.withoutStamp(quote.forRequest));
  }

  /** The request without its clock stamp: in live mode the minute moves, the request does not. */
  static withoutStamp(text) {
    return String(text).replace(/ Now [A-Z][a-z]{2} \d\d:\d\d\./, "");
  }

  static STALE_NOTE = "The list or settings changed since these quotes. Ask the shops again before answering; never answer from a stale quote.";
}
