// Reads one run of a shopping list the way people say it: English, Telugu, Hindi or Kannada, in
// the language's own script or in Latin letters, with or without commas between the items
// ("రెండు కిలోల ఉల్లిపాయలు ఒక లీటర్ పాలు", "do kilo pyaaz aur ek litre doodh", "2 kg onion 6 eggs").
// Pure and deterministic: no model, no network. The words were written by a non-native speaker
// of Hindi and Kannada; tests/spoken-phrases.json marks what still needs a native speaker's check.
import { ITEMS, ITEM_BY_CODE } from "./item-vocabulary.js";

const NUMBERS = {
  en: { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, half: 0.5, quarter: 0.25, "three quarter": 0.75, "three quarters": 0.75, "½": 0.5, "¼": 0.25, "¾": 0.75 },
  te: {
    "ఒక": 1, "ఒకటి": 1, "ఒక్క": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "అయిదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10, "పన్నెండు": 12, "ఇరవై": 20, "యాభై": 50,
    "అర": 0.5, "సగం": 0.5, "పావు": 0.25, "ముప్పావు": 0.75, "ఒకటిన్నర": 1.5, "రెండున్నర": 2.5,
    oka: 1, okati: 1, rendu: 2, moodu: 3, mudu: 3, nalugu: 4, naalugu: 4, aidu: 5, ayidu: 5, aaru: 6, edu: 7, yedu: 7, enimidi: 8, tommidi: 9, padi: 10, pannendu: 12, ara: 0.5, pavu: 0.25, paavu: 0.25,
  },
  hi: {
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "छह": 6, "छः": 6, "छे": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "बारह": 12, "बीस": 20, "पचास": 50,
    "आधा": 0.5, "आधी": 0.5, "पाव": 0.25, "पौना": 0.75, "पौन": 0.75, "सवा": 1.25, "डेढ": 1.5, "ढाई": 2.5,
    ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, che: 6, chhe: 6, chah: 6, cheh: 6, saat: 7, aath: 8, nau: 9, das: 10, barah: 12, bees: 20, pachas: 50,
    aadha: 0.5, adha: 0.5, aadhi: 0.5, pav: 0.25, paav: 0.25, pauna: 0.75, sava: 1.25, dedh: 1.5, dhai: 2.5, adhai: 2.5,
  },
  kn: {
    "ಒಂದು": 1, "ಎರಡು": 2, "ಮೂರು": 3, "ನಾಲ್ಕು": 4, "ಐದು": 5, "ಆರು": 6, "ಏಳು": 7, "ಎಂಟು": 8, "ಒಂಬತ್ತು": 9, "ಹತ್ತು": 10, "ಹನ್ನೆರಡು": 12, "ಇಪ್ಪತ್ತು": 20, "ಐವತ್ತು": 50, "ನೂರು": 100, "ಇನ್ನೂರು": 200, "ಐನೂರು": 500,
    "ಅರ್ಧ": 0.5, "ಕಾಲು": 0.25, "ಮುಕ್ಕಾಲು": 0.75, "ಒಂದೂವರೆ": 1.5, "ಎರಡೂವರೆ": 2.5,
    ondu: 1, eradu: 2, mooru: 3, muru: 3, nalku: 4, naalku: 4, elu: 7, yelu: 7, entu: 8, ombattu: 9, hattu: 10, hanneradu: 12, nooru: 100, ardha: 0.5, kaalu: 0.25,
  },
};
// "two hundred", "ఐదు వందల", "ढाई सौ": the number before is multiplied; alone it is 100.
const HUNDREDS = { en: ["hundred"], te: ["వంద", "వందల", "వందలు", "vanda", "vandala"], hi: ["सौ", "sau"] };
// "साढ़े तीन" is three and a half.
const PLUS_HALF_BEFORE = { hi: ["साढे", "saadhe", "sadhe"] };
// One word that is a quantity and a unit together.
const WHOLE = {
  te: { "అరకిలో": [0.5, "kg"], "పావుకిలో": [0.25, "kg"], "అరలీటరు": [0.5, "l"], "అరలీటర్": [0.5, "l"], "అరడజను": [0.5, "dozen"], "అరడజన్": [0.5, "dozen"] },
};
const UNITS = {
  kg: { en: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms"], te: ["కిలో", "కిలోల", "కిలోలు", "కేజీ", "కేజీలు", "కేజీల", "కిలోగ్రాము", "కిలోగ్రాముల"], hi: ["किलो", "किलोग्राम", "केजी"], kn: ["ಕೆಜಿ", "ಕೇಜಿ", "ಕಿಲೋ", "ಕಿಲೋಗ್ರಾಂ"] },
  g: { en: ["g", "gm", "gms", "gram", "grams"], te: ["గ్రాము", "గ్రాములు", "గ్రాముల", "గ్రాం", "గ్రామ్", "గ్రాములో"], hi: ["ग्राम"], kn: ["ಗ್ರಾಂ", "ಗ್ರಾಮ್"] },
  l: { en: ["l", "ltr", "ltrs", "litre", "litres", "liter", "liters"], te: ["లీటర్", "లీటరు", "లీటర్లు", "లీటర్ల", "లీటరుల"], hi: ["लीटर", "लिटर"], kn: ["ಲೀಟರ್", "ಲೀಟರು", "ಲೀಟರ್‌ಗಳು"] },
  ml: { en: ["ml", "millilitre", "millilitres", "milliliter", "milliliters"], te: ["ఎంఎల్", "మిల్లీలీటర్లు", "మిల్లీలీటర్ల"], hi: ["एमएल", "मिलीलीटर"], kn: ["ಎಂಎಲ್", "ಮಿಲಿಲೀಟರ್"] },
  piece: {
    en: ["piece", "pieces", "pc", "pcs", "nos", "pkt", "pkts", "packet", "packets", "pack", "packs", "bunch", "bunches", "loaf", "loaves", "bottle", "bottles"],
    te: ["ప్యాకెట్", "ప్యాకెట్లు", "ప్యాకెట్ల", "కట్ట", "కట్టలు", "కట్టల", "packetlu", "katta", "kattalu"],
    hi: ["पैकेट", "गड्डी", "पीस", "नग", "gaddi"],
    kn: ["ಪ್ಯಾಕೆಟ್", "ಕಟ್ಟು", "ಪೀಸ್", "kattu"],
  },
  dozen: { en: ["dozen", "doz", "dozens"], te: ["డజను", "డజన్", "డజన్ల", "dajanu"], hi: ["दर्जन", "darjan"], kn: ["ಡಜನ್", "ಡಜನ್‌"] },
};
// Said with a list but not part of it.
const FILLERS = {
  en: ["of", "some", "fresh", "please", "i", "want", "need", "get", "me", "the", "also", "plus", "then", "buy", "bring", "x", "we", "with"],
  te: ["కావాలి", "కావలి", "మరియు", "ఇంకా", "కూడా", "ఇవ్వండి", "తీసుకురా", "తీసుకురండి", "నాకు", "kavali", "kaavali", "inka", "kuda", "kooda", "naaku", "ivvandi", "mariyu"],
  hi: ["और", "चाहिए", "चाहिये", "भी", "का", "की", "के", "मुझे", "देना", "दीजिए", "दे", "लाना", "साथ", "aur", "chahiye", "bhi", "ka", "ki", "ke", "mujhe", "dena", "dijiye", "lana"],
  kn: ["ಬೇಕು", "ಮತ್ತು", "ಹಾಗೂ", "ಕೊಡಿ", "ನನಗೆ", "ಕೂಡ", "beku", "mattu", "haagu", "kodi", "nanage"],
};
// "दो" is also "give": a bare one left over at the end of a Hindi list is dropped, not flagged.
const GIVE_WORDS = ["दो", "do"];
// Endings a word can carry and still be the same item (plural and case endings).
const ENDINGS = { te: ["లు", "ల", "ను", "ని", "కి", "లో"], kn: ["ಗಳು", "ಗಳ", "ಯನ್ನು", "ವನ್ನು", "ನ್ನು"], en: ["es", "s"] };
const SCRIPT_LANG = [[/[ఀ-౿]/, "te"], [/[ऀ-ॿ]/, "hi"], [/[ಀ-೿]/, "kn"]];
const NATIVE_DIGITS = /[०-९౦-౯೦-೯]/g;

/** Folds a word to the form the tables are keyed by: joiners, nuktas and native digits removed. */
const fold = (word) => word.normalize("NFC")
  .toLowerCase()
  .replace(/[​-‍﻿]/g, "")
  .replace(/़/g, "")
  .replace(/ँ/g, "ं")
  .replace(NATIVE_DIGITS, (digit) => String((digit.codePointAt(0) - 6) % 16));

export class SpokenList {
  static table = SpokenList.buildTable();

  /** Every phrase the reader knows, keyed by its folded words. */
  static buildTable() {
    const table = new Map();
    const put = (phrase, entry) => {
      const key = SpokenList.words(phrase).map((word) => word.key).join(" ");
      if (!key) return;
      const held = table.get(key);
      // "pav" is a bun and a quarter: it stays an item, and counts as the number before a unit.
      if (held && held.kind === "item" && entry.kind === "number") held.alsoNumber = entry.value;
      if (!held) table.set(key, entry);
    };
    // Spoken words first, so a word listed both ways counts as spoken and is shown under the chip.
    for (const item of ITEMS) {
      for (const [lang, words] of Object.entries(item.spoken || {})) {
        for (const word of words) put(word, { kind: "item", code: item.code, lang, spoken: true });
      }
    }
    for (const item of ITEMS) {
      for (const alias of item.aliases) put(alias, { kind: "item", code: item.code, lang: "en", spoken: false });
    }
    for (const [lang, words] of Object.entries(WHOLE)) {
      for (const [word, [value, unit]] of Object.entries(words)) put(word, { kind: "whole", value, unit, lang });
    }
    for (const [lang, words] of Object.entries(HUNDREDS)) for (const word of words) put(word, { kind: "hundred", lang });
    for (const [lang, words] of Object.entries(PLUS_HALF_BEFORE)) for (const word of words) put(word, { kind: "half-before", lang });
    for (const [lang, words] of Object.entries(NUMBERS)) {
      for (const [word, value] of Object.entries(words)) put(word, { kind: "number", value, lang });
    }
    for (const [unit, langs] of Object.entries(UNITS)) {
      for (const [lang, words] of Object.entries(langs)) for (const word of words) put(word, { kind: "unit", unit, lang });
    }
    for (const [lang, words] of Object.entries(FILLERS)) for (const word of words) put(word, { kind: "skip", lang });
    table.set("+half", { kind: "half-after", lang: "en" });
    return table;
  }

  /** The words of a phrase: what was said (shown back to the visitor) and its folded key. */
  static words(text) {
    return String(text || "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/[()[\]"“”‘’!?।॥:]/g, " ")
      .replace(/-/g, " ")
      .replace(/(\d)\s*x(?=\s|$)/g, "$1 ")
      .replace(/(^|\s)x\s*(?=\d)/g, "$1")
      .replace(/(\d)(?=[^\d\s.,/])/g, "$1 ")
      .replace(/([^\d\s.,/+])(?=\d)/g, "$1 ")
      .replace(/[.,](?=\s|$)/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((said) => ({ said, key: fold(said) }));
  }

  static langOf(said, lang) {
    for (const [script, code] of SCRIPT_LANG) {
      if (script.test(said)) return code;
    }
    return lang === "en" ? "en" : `${lang}-Latn`;
  }

  /** The longest known phrase starting at this word, allowing plural and case endings. */
  static match(words, start) {
    for (let length = Math.min(4, words.length - start); length >= 1; length -= 1) {
      const keys = words.slice(start, start + length).map((word) => word.key);
      const exact = SpokenList.table.get(keys.join(" "));
      if (exact && length === 1 && exact.alsoNumber !== undefined && start + 1 < words.length) {
        const next = SpokenList.table.get(words[start + 1].key);
        if (next && next.kind === "unit") return { entry: { kind: "number", value: exact.alsoNumber, lang: exact.lang }, length };
      }
      if (exact) return { entry: exact, length };
      const last = keys[length - 1];
      for (const endings of Object.values(ENDINGS)) {
        for (const ending of endings) {
          if (last.length <= ending.length + 1 || !last.endsWith(ending)) continue;
          const entry = SpokenList.table.get([...keys.slice(0, -1), last.slice(0, -ending.length)].join(" "));
          if (entry && entry.kind === "item") return { entry, length };
        }
      }
    }
    return null;
  }

  /**
   * Read one run of words into items with quantities.
   *
   * :param text: One piece of a list, with no comma inside it.
   * :return: {use, parts}. use is false when the plain one-item reader should handle the piece.
   *     parts: [{code, qty, unit, heard, text}] for items, [{text, reason}] for what was not understood.
   */
  static read(text) {
    const words = SpokenList.words(text);
    const segments = [];
    let spoken = false;
    let index = 0;
    const said = (from, to) => words.slice(from, to).map((word) => word.said).join(" ");
    while (index < words.length) {
      const word = words[index];
      const digits = /^\d+(?:[.,]\d+)?(?:\/\d+)?$/.test(word.key);
      const found = digits ? null : SpokenList.match(words, index);
      const kind = digits ? "number" : found ? found.entry.kind : "unknown";
      if (found && found.entry.lang !== "en") spoken = true;
      if (!digits && /[^\x00-\x7f]/.test(word.key) && !/^[½¼¾]$/.test(word.key)) spoken = true;
      if (kind === "skip") {
        index += found.length;
        continue;
      }
      if (kind === "item") {
        const last = segments[segments.length - 1];
        const piece = { kind: "item", code: found.entry.code, from: index, to: index + found.length, heard: found.entry.spoken ? { text: said(index, index + found.length), lang: SpokenList.langOf(word.said, found.entry.lang) } : null };
        if (last && last.kind === "item" && last.code === piece.code) {
          last.to = piece.to;
          last.heard = last.heard || piece.heard;
        } else {
          segments.push(piece);
        }
        index += found.length;
        continue;
      }
      if (kind === "whole") {
        segments.push({ kind: "qty", value: found.entry.value, unit: found.entry.unit, from: index, to: index + found.length });
        index += found.length;
        continue;
      }
      if (kind === "number" || kind === "hundred" || kind === "half-before" || kind === "unit") {
        const quantity = SpokenList.quantity(words, index);
        if (quantity) {
          if (quantity.composed) spoken = true;
          segments.push({ kind: "qty", ...quantity, from: index, to: quantity.to });
          index = quantity.to;
          continue;
        }
      }
      const last = segments[segments.length - 1];
      if (last && last.kind === "unknown" && last.to === index) {
        last.to = index + 1;
      } else {
        segments.push({ kind: "unknown", from: index, to: index + 1 });
      }
      index += 1;
    }
    // "pack of 6 eggs": the bare unit before a number is not a quantity of its own.
    for (let at = segments.length - 2; at >= 0; at -= 1) {
      if (segments[at].kind === "qty" && segments[at].bare && segments[at + 1].kind === "qty" && !segments[at + 1].bare) segments.splice(at, 1);
    }
    SpokenList.pair(segments);
    const parts = [];
    for (let at = 0; at < segments.length; at += 1) {
      const segment = segments[at];
      if (segment.kind === "item") {
        const qty = segment.qty;
        const from = qty ? Math.min(segment.from, qty.from) : segment.from;
        const to = qty ? Math.max(segment.to, qty.to) : segment.to;
        parts.push({ code: segment.code, qty: qty ? qty.value : null, unit: qty ? qty.unit : null, heard: segment.heard, text: said(from, to) });
      } else if (segment.kind === "unknown") {
        const before = segments[at - 1];
        const after = segments[at + 1];
        const from = before && before.kind === "qty" && !before.claimed ? before.from : segment.from;
        const to = after && after.kind === "qty" && !after.claimed ? after.to : segment.to;
        for (const near of [before, after]) {
          if (near && near.kind === "qty" && !near.claimed) near.claimed = true;
        }
        parts.push({ text: said(from, to), reason: `"${said(from, to)}" is not in the shared item list.` });
      }
    }
    for (const segment of segments) {
      if (segment.kind !== "qty" || segment.claimed) continue;
      const only = words.slice(segment.from, segment.to);
      if (only.length === 1 && GIVE_WORDS.includes(only[0].key)) continue;
      parts.push({ text: said(segment.from, segment.to), reason: "No item name." });
    }
    const items = parts.filter((part) => part.code).length;
    const understood = parts.every((part) => part.code);
    if (items === 1 && understood) parts[0].text = String(text).trim();
    return { use: items > 0 && (items >= 2 || spoken || understood), parts };
  }

  /** A quantity starting at this word: a number with its hundreds, halves and unit, or a unit alone. */
  static quantity(words, start) {
    let at = start;
    let value = null;
    let composed = false;
    let plusHalf = false;
    const entryAt = (position) => {
      if (position >= words.length) return null;
      const key = words[position].key;
      if (/^\d+(?:[.,]\d+)?(?:\/\d+)?$/.test(key)) {
        const raw = key.replace(",", ".");
        return { kind: "number", value: raw.includes("/") ? Number(raw.split("/")[0]) / Number(raw.split("/")[1]) : Number(raw), length: 1, digits: true };
      }
      const found = SpokenList.match(words, position);
      return found ? { ...found.entry, length: found.length } : null;
    };
    let entry = entryAt(at);
    if (entry && entry.kind === "half-before") {
      plusHalf = true;
      at += entry.length;
      entry = entryAt(at);
    }
    if (entry && entry.kind === "number") {
      value = entry.value;
      const article = !entry.digits && ["a", "an"].includes(words[at].key);
      at += entry.length;
      let next = entryAt(at);
      // "a half kilo", "a dozen", "half a kilo": the article is not a second number.
      if (article && next && (next.kind === "number" || next.kind === "hundred")) {
        value = next.kind === "number" ? next.value : 100;
        at += next.length;
        next = entryAt(at);
      } else if (value < 1 && next && next.kind === "number" && !next.digits && ["a", "an"].includes(words[at].key)) {
        at += 1;
        next = entryAt(at);
      }
      if (next && next.kind === "hundred") {
        value *= 100;
        composed = true;
        at += next.length;
        next = entryAt(at);
        if (next && next.kind === "number" && Number.isInteger(next.value) && next.value < 100 && !(["a", "an"].includes(words[at].key))) {
          value += next.value;
          at += next.length;
          next = entryAt(at);
        }
      }
      if (next && next.kind === "half-after") {
        value += 0.5;
        composed = true;
        at += next.length;
      }
    } else if (entry && entry.kind === "hundred") {
      value = 100;
      at += entry.length;
    } else if (entry && entry.kind === "unit" && !plusHalf) {
      // "a kilo of onions" said without the "a": కిలో ఉల్లిపాయలు, packet biscuits.
      if (["g", "ml"].includes(entry.unit) || words[at].key.length === 1) return null;
      return { value: 1, unit: entry.unit, to: at + entry.length, bare: true };
    } else {
      return null;
    }
    if (plusHalf) {
      value += 0.5;
      composed = true;
    }
    let unit = null;
    const after = entryAt(at);
    if (after && after.kind === "unit") {
      unit = after.unit;
      at += after.length;
    }
    return { value, unit, to: at, composed };
  }

  /**
   * Give each item its quantity. People say "2 kg onion" and "onion 2 kg", and mix them, so
   * four ways of pairing are scored and the one where the units fit the items best wins.
   */
  static pair(segments) {
    const fits = (item, qty) => {
      if (!qty.unit) return 1;
      const base = ITEM_BY_CODE[item.code].baseUnit;
      const family = { kg: "kg", g: "kg", l: "l", ml: "l", piece: "piece", dozen: "piece" }[qty.unit];
      return family === base ? 2 : -2;
    };
    const plan = (order) => {
      const claimed = new Set();
      const pairs = [];
      let score = 0;
      for (let at = 0; at < segments.length; at += 1) {
        if (segments[at].kind !== "item") continue;
        for (const step of order) {
          const near = segments[at + step];
          if (near && near.kind === "qty" && !claimed.has(near)) {
            claimed.add(near);
            pairs.push([segments[at], near]);
            score += fits(segments[at], near);
            break;
          }
        }
      }
      // A quantity left with no item is worse than a unit that does not fit: the misfit is explained to the visitor.
      score -= 3 * segments.filter((segment) => segment.kind === "qty" && !claimed.has(segment)).length;
      return { pairs, score };
    };
    const first = segments.find((segment) => segment.kind !== "unknown");
    const orders = first && first.kind === "qty" ? [[-1], [-1, 1], [1], [1, -1]] : [[1], [1, -1], [-1], [-1, 1]];
    let best = null;
    for (const order of orders) {
      const tried = plan(order);
      if (!best || tried.score > best.score) best = tried;
    }
    for (const [item, qty] of best ? best.pairs : []) {
      item.qty = qty;
      qty.claimed = true;
    }
  }
}
