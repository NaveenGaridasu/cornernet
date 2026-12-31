// CornerNet page: the visitor's list and settings (no shop gets them in full; no server keeps them), the privacy panel
// with each shop's exact request, the basket board the assistant fills from the shops'
// quotes, the split the page works out, hand-off links, and the data receipt.
// One page object, BasketPage.page. The page's own controls and the assistant's actions
// (site-actions.js) call the same methods.
import { PARTNERS } from "./partners.js";
import { BasketRules, rupees } from "./basket-rules.js";
import { VoiceInput } from "./voice-input.js";
import { ITEM_BY_CODE, UNIT_LABEL } from "./item-vocabulary.js";
import { DemoClock } from "./demo-clock.js";
import { Motion } from "./motion.js";
import { inlineAnswer } from "./inline-answer.js";
import { illustrationFor, SHUTTER } from "./illustrations.js";
import { goodByCode, EMPTY_ART } from "./goods.js";

const ICON_CHECK = `<svg class="ask-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const ICON_CLOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`;
const ICON_SEAL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.2 1.6 2.7-.3 1 2.5 2.4 1.3-.5 2.7 1.7 2.2-1.7 2.2.5 2.7-2.4 1.3-1 2.5-2.7-.3L12 21.5l-2.2-1.6-2.7.3-1-2.5-2.4-1.3.5-2.7L2.5 12l1.7-2.2-.5-2.7 2.4-1.3 1-2.5 2.7.3z"/><path d="M8.5 12.2l2.3 2.3 4.7-5"/></svg>`;
const ICON_BASKET = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h16l-1.5 9h-13z"/><path d="M8 10l3-6M16 10l-3-6"/></svg>`;
const toMinutes = (text) => Number(String(text).slice(0, 2)) * 60 + Number(String(text).slice(3, 5));
const hourLabel = (mins) => { const h = Math.floor(mins / 60) % 24; const m = mins % 60; return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`; };
const clock12 = (hhmm) => (hhmm ? hourLabel(toMinutes(hhmm)) : "");
const ICON_DOWNLOAD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>`;

/** A span holding inline SVG. The tests' DOM stub has no innerHTML; setting it there is harmless. */
function art(markup, className) {
  const node = el("span", className || "chip-art");
  node.innerHTML = markup;
  return node;
}

function avatar(shop, size) {
  return el("span", `av av-${shop.id}${size ? ` av-${size}` : ""}`, shop.short.slice(0, 1).toUpperCase());
}

/** Mark a node as part of the page's linked hovers: pointing at it lights every node that lists its key. */
function hot(node, key, lights) {
  node.dataset.hot = key;
  node.dataset.hotFor = lights.join(" ");
}

/** A shop's request as text, with each item its own span so a list chip can light exactly what that shop is told. */
function requestLine(text, codes) {
  const line = el("p", "share-request");
  const hits = codes.map((code) => ({ code, at: ` ${text}`.indexOf(` ${code} `) })).filter((hit) => hit.at >= 0).sort((a, b) => a.at - b.at);
  let pos = 0;
  for (const hit of hits) {
    if (hit.at < pos) continue;
    const stops = [text.indexOf(",", hit.at), text.indexOf(". ", hit.at)].filter((at) => at >= 0);
    const end = stops.length ? Math.min(...stops) : text.length;
    if (hit.at > pos) line.append(el("span", null, text.slice(pos, hit.at)));
    const item = el("span", "req-item", text.slice(hit.at, end));
    item.dataset.hotFor = `item:${hit.code}`;
    line.append(item);
    pos = end;
  }
  if (pos < text.length) line.append(el("span", null, text.slice(pos)));
  return line;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined && text !== null) {
    node.textContent = String(text);
  }
  return node;
}

function byId(id) {
  return document.getElementById(id);
}

export class BasketPage {
  static page = null;
  static EXAMPLE = "toor dal 1kg, rice 5kg, onion 2kg, tomato 1kg, potato 1kg, coriander 1 bunch, milk 1L, 6 eggs, bread";
  /** The label on the Best basket and the data receipt when the scripted test model ran the agents. */
  static SCRIPTED_LABEL = "Scripted test run";
  /** The privacy panel's line about the AI model while no key is connected. */
  static SCRIPTED_PROVIDER = "No AI key is connected, so the scripted test model is answering. It runs inside this browser and sends nothing to any AI provider. Each shop still gets only what its approval card shows. If you add an AI key, that AI provider receives what the assistant reads: your list, your PIN code and the shops' quotes. CornerNet itself has no server and keeps nothing.";

  constructor() {
    this.seenRows = new Set();
    this.listText = "";
    this.items = [];
    this.unknown = [];
    this.settings = { pin: "560", needBy: "19:00", priority: "cheapest" };
    this.quotes = [];
    this.contacts = [];
    // Shops that were allowed and asked but had sent no quote when the assistant's turn ended.
    this.silent = new Set();
    this.version = 0;
    // Set by site.js once the runtime is up: re-checks quotes with the shops' own tools.
    this.verifier = null;
    // True while no key is connected and the scripted test model answers (set by site.js).
    this.scriptedModel = false;
    this.now = undefined;
    // Item codes whose chips have already popped in, so a re-render does not replay it.
    this.popped = new Set();
    this.flown = new Set();
    // Items on their way to a shop's card, by shop: its count goes up as each one lands.
    this.inAir = new Map();
    // The asking rows on the board, by shop, kept while they say the same thing.
    this.rowNodes = new Map();
    // What the board and the data receipt last drew, so the same thing is not drawn (or announced) twice.
    this.boardKey = "";
    this.receiptKey = "";
    this.revealed = "";
    this.stamped = new Set();
    this.receiptWatch = [];
    this.opened = new Set();
    // A shop whose answer this page refused to record, and why (cleared when it is asked again).
    this.refused = new Map();
    // What sits in the PIN field while it is not a PIN. No PIN is sent to any shop until it is put right.
    this.pinTyped = null;
    // Lines of the list past the first MAX_ITEMS, which are not read.
    this.dropped = 0;
  }

  // ---------- reads ----------

  /** Everything the page shows: the list, requests, sharing, quotes, the split and the receipt. */
  getState() {
    const requests = BasketRules.requests(this.items, this.settings);
    const split = BasketRules.split(this.items, this.quotes, this.settings.priority, this.settings.needBy);
    const stale = this.quotes.filter((quote) => BasketRules.isStale(quote, requests));
    return {
      list: {
        text: this.listText,
        items: this.items.map((entry) => ({ item: entry.item, name: entry.name, qty: BasketRules.qtyLabel(entry.base, entry.item) })),
        unknown: this.unknown.map((entry) => entry.text),
      },
      settings: { ...this.settings, priorityLabel: BasketRules.PRIORITY[this.settings.priority] },
      requests,
      unsold: BasketRules.route(this.items).unsold.map((entry) => entry.name),
      sharing: BasketRules.sharing(this.items, this.settings),
      shops: PARTNERS.map((shop) => ({ id: shop.id, name: shop.name, tool: shop.networkUrl, pageLink: shop.pageLink, character: shop.character })),
      quotes: this.quotes.map((quote) => ({
        shop: quote.shop, shopName: quote.shopName, verification: quote.verification.status, note: quote.verification.note,
        items: quote.lines.map((line) => `${line.name} ${rupees(line.lineTotalPaise)}`),
        unavailable: quote.unavailable.map((entry) => `${entry.name}: ${entry.status === "out" ? "out today" : "not sold"}${entry.substitutes.length ? `, substitute ${entry.substitutes.map((sub) => `${sub.name} ${rupees(sub.lineTotalPaise)}`).join(" or ")}` : ""}`),
        total: rupees(quote.totalPaise), stale: BasketRules.isStale(quote, requests),
      })),
      staleQuotes: stale.map((quote) => quote.shopName),
      note: stale.length ? BasketRules.STALE_NOTE : null,
      board: split ? { ...BasketPage.describeSplit(split), ...(this.outOfArea(split) ? { notDelivered: this.outOfArea(split) } : {}), withoutShops: this.absentShops(split, true).map((gone) => ({ shop: gone.shop.name, reason: gone.state === "unverified" ? "its prices could not be re-checked, so they are not used" : gone.label === "Stopped by this page" ? "the request was stopped by the page" : gone.state === "declined" ? "declined by the shopper" : gone.state === "refused" ? "its answer could not be used by the page" : gone.state === "doubtful" ? "its own price tool gave a price that does not look right, so its prices are not used" : gone.state === "silent" ? "did not answer" : "no quote recorded yet", leftOut: gone.lost })) } : null,
      receipt: this.contacts.map((entry) => ({ ...entry })),
      clock: { ...DemoClock.now(), stamp: DemoClock.stamp() },
      version: this.version,
    };
  }

  /** The split as plain data for the agent: winner, why, baskets, the other options. */
  /** One plain line when no shop in the basket delivers to the visitor's PIN area, else "". The board and the assistant say the same words. */
  outOfArea(split) {
    const area = String(this.settings.pin || "").slice(0, 3);
    if (!area || !split.best.baskets.every((sub) => !BasketRules.delivers(sub.shop, area))) return "";
    return `None of these shops delivers to PIN codes starting ${area}. They deliver to ${BasketRules.areas().join(", ")}. The prices are theirs, but an order to this PIN will be refused.`;
  }

  static describeSplit(split) {
    const basket = (candidate) => ({
      total: rupees(candidate.totalPaise), shops: candidate.shops, meetsNeedBy: candidate.meetsNeedBy,
      substitutions: candidate.substitutions,
      baskets: candidate.baskets.map((sub) => ({
        shop: sub.shopName, items: sub.lines.map((line) => `${line.name} ${line.qtyLabel}${line.substituted ? ` (for ${line.wantedName.toLowerCase()})` : ""} ${line.cost}`),
        itemsTotal: sub.items, topUp: sub.topUp, delivery: sub.fee, packing: sub.packing, total: sub.total, slot: sub.slot || (sub.earliest ? `none by your time (earliest: ${sub.earliest})` : "none on offer"), cartLink: sub.cartLink,
      })),
    });
    return {
      winner: basket(split.best),
      why: split.comparison.why,
      feesAvoided: split.comparison.feesAvoided,
      singleShop: split.comparison.single,
      usualWay: split.comparison.usual,
      howWeCompare: split.comparison.how,
      sameItems: split.comparison.like,
      options: Object.fromEntries(Object.entries(split.options).map(([key, candidate]) => [key, { total: rupees(candidate.totalPaise), shops: candidate.shops, meetsNeedBy: candidate.meetsNeedBy }])),
      uncovered: split.uncovered,
    };
  }

  // ---------- writes ----------

  /** Save the list text and settings. Parses here; refuses bad settings and changes nothing then. */
  saveList(changes) {
    const next = { ...this.settings };
    for (const key of ["pin", "needBy", "priority"]) {
      if (changes[key] !== undefined) next[key] = changes[key];
    }
    const check = BasketRules.checkSettings(next);
    if (!check.ok) {
      return check;
    }
    if (changes.text !== undefined) {
      const parsed = BasketRules.parseList(changes.text);
      this.listText = String(changes.text);
      this.items = parsed.items;
      this.unknown = parsed.unknown;
      this.dropped = parsed.dropped || 0;
    }
    if (changes.pin !== undefined) this.pinTyped = null;
    this.settings = check.settings;
    this.version += 1;
    this.render();
    const state = this.getState();
    return { ok: true, items: state.list.items, unknown: state.list.unknown, unsold: state.unsold, requests: state.requests, version: this.version };
  }

  /**
   * The PIN field holds something that is not a PIN. The PIN saved before is dropped, so no
   * shop is sent a PIN the visitor has since changed; the field keeps what was typed.
   */
  holdPin(typed) {
    this.pinTyped = String(typed);
    if (this.settings.pin) {
      this.settings = { ...this.settings, pin: "" };
      this.version += 1;
    }
    this.render();
  }

  /**
   * Replace the list from the assistant's save_list. A text in which the page can read no
   * item never wipes a list that has items: a chat sentence is not a shopping list.
   */
  saveListFromAssistant(changes) {
    if (changes && changes.text !== undefined && this.items.length && String(changes.text).trim() && !BasketRules.parseList(changes.text).items.length) {
      return { ok: false, reason: "The page could not read any item in that text, so the list on the page was kept as it is.", field: "text" };
    }
    return this.saveList(changes);
  }

  /** A shop's answer could not be recorded: its row and the data receipt say so, with the reason. */
  noteRefused(input, reason) {
    const shop = BasketRules.shop(input && input.shop);
    if (!shop || !this.wasAllowed(shop.id)) return;
    const why = String(reason || "it was not in the form this page accepts").replace(/\.+$/, "").slice(0, 160);
    this.refused.set(shop.id, why);
    this.logContact({ shop: shop.name, host: new URL(shop.origin).host, what: `its answer was refused by this page: ${why}`, request: "" });
    this.renderBoard();
  }

  /** Record a shop's quote, then re-check it with the shop's own price tool. */
  async recordQuote(input) {
    const check = BasketRules.checkQuote(input);
    if (!check.ok) {
      this.noteRefused(input, check.reason);
      return check;
    }
    if (!this.wasAllowed(check.quote.shop)) {
      return { ok: false, reason: `${check.quote.shopName} has not been asked in this session, so it has no quote to record. Ask its assistant first; the visitor must allow it on the card.`, field: "shop" };
    }
    const requests = BasketRules.requests(this.items, this.settings);
    const request = requests.find((entry) => entry.shop === check.quote.shop);
    let quote = { ...check.quote, forRequest: request ? request.request : null };
    this.refused.delete(quote.shop);
    this.replaceQuote(quote);
    quote = BasketRules.verify(quote, ...(await this.checkWithShop(quote)));
    quote.forRequest = request ? request.request : null;
    this.replaceQuote(quote);
    const state = this.getState();
    return { ok: true, recorded: state.quotes.find((entry) => entry.shop === quote.shop), verification: quote.verification, board: state.board, version: this.version };
  }

  /** Whether the visitor allowed a contact with this shop in this session (the data receipt has it). */
  wasAllowed(shopId) {
    const shop = BasketRules.shop(shopId);
    return Boolean(shop) && this.contacts.some((entry) => entry.decision === "allowed" && (entry.shop === shop.name || entry.host === new URL(shop.origin).host));
  }

  replaceQuote(quote) {
    this.quotes = this.quotes.filter((entry) => entry.shop !== quote.shop);
    this.quotes.push(quote);
    this.version += 1;
    this.render();
  }

  /**
   * Ask the shop's own shared quote_items for the items this page routed to it (never
   * the full list), with the PIN area and need-by time. Reads only, after the visitor
   * allowed that shop. Never throws.
   *
   * :return: [ownQuote, reason]: the shop's quote in the page's form, or null and why.
   */
  async checkWithShop(quote) {
    const shop = BasketRules.shop(quote.shop);
    if (!this.verifier) {
      return [null, "the assistant is not connected"];
    }
    const routed = BasketRules.route(this.items).shops.find((entry) => entry.shop.id === shop.id);
    const sent = routed ? BasketRules.shopRequest(routed.items, this.settings).sent : [];
    if (!sent.length) {
      return [null, "none of your items is routed to it now"];
    }
    const args = { items: sent.map((entry) => ({ item: entry.item, qty: entry.base, unit: entry.unit })) };
    if (this.settings.pin) args.pin = this.settings.pin.slice(0, 3);
    if (this.settings.needBy) args.needBy = this.settings.needBy;
    args.now = DemoClock.stamp();
    try {
      const own = await this.verifier.read(shop.origin, "quote_items", args);
      this.logContact({ shop: shop.name, host: new URL(shop.origin).host, what: "quote_items re-check (the shop's own price tool, in your browser)", request: args.items.map((entry) => `${entry.item} ${BasketRules.qtyText(entry.qty, entry.unit)}`).join(", ") + (args.pin ? ` · PIN area ${args.pin}` : "") + (args.needBy ? ` · by ${args.needBy}` : "") + ` · now ${args.now}` });
      if (!own || own.ok === false) {
        return [null, own && own.reason ? own.reason : "its price tool refused"];
      }
      return [BasketRules.fromShopQuote(shop.id, own), null];
    } catch (error) {
      const message = String(error && error.message ? error.message : error);
      return [null, message === "not contacted" ? "it was not contacted in this session" : `its tool failed: ${message}`];
    }
  }

  clearBoard() {
    this.quotes = [];
    this.version += 1;
    this.render();
    return { ok: true, version: this.version };
  }

  /**
   * Say whether the scripted test model is answering (no key connected). The Best basket, the data
   * receipt and the privacy panel then say so. Called by site.js once the assistant has started.
   */
  setScriptedModel(on) {
    this.scriptedModel = Boolean(on);
    this.renderSharing();
    this.renderReceipt();
  }

  /**
   * Whether two amounts in words are the same amount: "5 kg" and "5 kg", "6 eggs" and "6 eggs".
   * Returns null when either cannot be read, so the caller says nothing rather than guess.
   */
  static sameAmount(a, b) {
    const read = (text) => {
      const match = /^([\d.]+)\s*([a-zA-Z]+)$/.exec(String(text).trim());
      if (!match) return null;
      const unit = match[2].toLowerCase();
      const n = Number(match[1]);
      if (!Number.isFinite(n)) return null;
      if (unit === "g" || unit === "ml") return `${n / 1000}${unit === "g" ? "kg" : "l"}`;
      if (unit === "kg" || unit === "l") return `${n}${unit}`;
      return `${n}piece`;
    };
    const one = read(a);
    const two = read(b);
    return one === null || two === null ? null : one === two;
  }

  /** Add a line to the data receipt: who was contacted, with what. */
  logContact(entry) {
    // The time on the visitor's own clock. What was not told is worked out now, so a later change to the list does not change what this line says.
    const notTold = entry.decision === "allowed" ? BasketRules.notTold(this.items, this.settings, entry.request) : [];
    this.contacts.push({ at: new Date().toTimeString().slice(0, 8), ...entry, ...(notTold.length ? { notTold } : {}) });
    this.renderReceipt();
    // A consent answer changes that shop's row on the board ("Asking…" or "Declined") at once.
    if (entry.decision) {
      const again = PARTNERS.find((shop) => shop.name === entry.shop || entry.host === new URL(shop.origin).host);
      if (again) { this.silent.delete(again.id); this.refused.delete(again.id); }
      this.renderBoard();
    }
  }

  /**
   * The assistant's turn is over. A shop that was allowed and asked but sent no quote
   * (its site is down, or its agent gave up) stops saying "Asking…": its row says so
   * plainly, and the split goes on with the shops that did answer. Called by site.js.
   */
  turnEnded() {
    const before = this.silent.size;
    for (const shop of PARTNERS) {
      const contacts = this.contacts.filter((entry) => entry.decision && (entry.shop === shop.name || entry.host === new URL(shop.origin).host));
      const last = contacts[contacts.length - 1];
      const quoted = this.quotes.some((entry) => entry.shop === shop.id);
      if (last && last.decision === "allowed" && !quoted) this.silent.add(shop.id);
    }
    if (this.silent.size !== before) this.renderBoard();
  }

  // ---------- rendering ----------

  render() {
    this.renderForm();
    this.renderList();
    this.renderSharing();
    this.renderBoard();
    this.renderReceipt();
    this.flyNew();
    this.landChips();
  }

  renderForm() {
    byId("list-text").value = this.listText;
    const pin = byId("list-pin");
    pin.value = this.pinTyped ?? this.settings.pin;
    if (this.pinTyped === null) pin.removeAttribute("aria-invalid"); else pin.setAttribute("aria-invalid", "true");
    byId("list-needby").value = this.settings.needBy;
    // Two plain notes under the fields: a PIN no listed shop delivers to, and a time that has already passed.
    const note = (id, text) => { const box = byId(id); if (box) { box.textContent = text; box.hidden = !text; } };
    const off = this.settings.pin && !PARTNERS.some((shop) => BasketRules.delivers(shop.id, this.settings.pin));
    note("list-pin-note", off ? `These shops deliver only to PIN codes starting ${BasketRules.areas().join(", ")}.` : "");
    note("list-needby-note", BasketRules.hasPassed(this.settings.needBy) ? `That time has passed. The clock here says ${DemoClock.label()}.` : "");
    // The button's own note ("Add your list first") has done its work once there is a list.
    if (this.items.length) note("list-ask-note", "");
    note("list-dropped", this.dropped ? `Only the first ${BasketRules.MAX_ITEMS} lines are used. ${this.dropped} more ${this.dropped === 1 ? "was" : "were"} left out.` : "");
    for (const label of byId("list-priority").children) {
      const input = label.children[0];
      if (input) input.checked = input.value === this.settings.priority;
    }
  }

  renderList() {
    const parsed = byId("list-parsed");
    const unknown = byId("list-unknown");
    if (!this.items.length && !this.unknown.length) {
      const empty = el("div", "empty");
      empty.append(art(EMPTY_ART, "empty-art"), el("b", null, "Paste or speak your list."), el("span", "small", "Items appear here as chips, each with the shops that sell it."));
      parsed.replaceChildren(empty);
      unknown.replaceChildren();
      unknown.hidden = true;
      this.popped.clear();
      return;
    }
    const list = el("ul", "chips");
    const fresh = [];
    for (const entry of this.items) {
      const chip = el("li", "chip");
      chip.dataset.item = entry.item;
      const sellers = PARTNERS.filter((shop) => shop.items.includes(entry.item));
      hot(chip, `item:${entry.item}`, [`item:${entry.item}`, ...sellers.map((shop) => `shop:${shop.id}`)]);
      const name = el("span", "chip-name", entry.name);
      if (entry.heard) {
        // The word as it was said or typed, under the English name it was matched to.
        const heard = el("span", "chip-heard", entry.heard);
        if (entry.heardLang) heard.setAttribute("lang", entry.heardLang);
        name.append(heard);
      }
      chip.append(art(goodByCode(entry.item) || illustrationFor(entry.item)), name, el("span", "chip-qty", BasketRules.qtyLabel(entry.base, entry.item)));
      if (sellers.length) {
        const shops = el("span", "chip-shops");
        shops.setAttribute("title", `Sold by ${sellers.map((shop) => shop.short).join(", ")}`);
        shops.append(...sellers.map((shop) => avatar(shop)));
        chip.append(shops);
      } else {
        chip.className += " is-unsold";
        chip.append(el("span", "chip-qty", "· no shop here sells this"));
      }
      if (!this.popped.has(entry.item)) {
        this.popped.add(entry.item);
        fresh.push(chip);
      }
      list.append(chip);
    }
    parsed.replaceChildren(list);
    this.fresh = fresh;
    if (this.unknown.length) {
      unknown.hidden = false;
      const chips = el("ul", "chips");
      for (const entry of this.unknown) {
        const chip = el("li", "chip is-unknown", `${entry.text} · ${entry.reason}`);
        chips.append(chip);
        Motion.wiggle(chip);
      }
      unknown.replaceChildren(el("p", "unknown-title", `${this.unknown.length} line${this.unknown.length > 1 ? "s" : ""} I couldn't read. Fix the wording, or ask the assistant.`), chips);
    } else {
      unknown.replaceChildren();
      unknown.hidden = true;
    }
  }

  renderSharing() {
    const sharing = BasketRules.sharing(this.items, this.settings);
    const shops = byId("share-shops");
    const routed = BasketRules.route(this.items).shops;
    if (!sharing.shops.length) {
      const empty = el("div", "empty");
      empty.append(el("b", null, "No shop has anything to see yet."), el("span", "small", "Add a list to see exactly what each shop would be asked."));
      shops.replaceChildren(empty);
    } else {
      shops.replaceChildren(...sharing.shops.map((entry) => {
        const shop = PARTNERS.find((candidate) => candidate.name === entry.name) || PARTNERS.find((candidate) => candidate.id === entry.shop);
        const mine = routed.find((candidate) => shop && candidate.shop.id === shop.id);
        const count = mine ? mine.items.length : 0;
        const block = el("div", "share-shop");
        if (shop) block.dataset.shop = shop.id;
        if (shop) hot(block, `shop:${shop.id}`, [`shop:${shop.id}`, ...(mine ? mine.items.map((item) => `item:${item.item}`) : [])]);
        const head = el("div", "share-shop-head");
        const names = el("div");
        const meta = el("p", "share-shop-meta");
        const tally = el("span", "share-count");
        tally.dataset.count = String(count);
        meta.append(tally, el("span", null, ` · PIN area ${this.settings.pin ? `${this.settings.pin.slice(0, 3)}xxx` : "not given"}${this.settings.needBy ? ` · by ${clock12(this.settings.needBy)}` : ""}`));
        this.showCount(tally, shop?.id);
        names.append(el("p", "share-shop-name", entry.name), meta);
        if (shop) head.append(avatar(shop));
        head.append(names);
        block.append(head, requestLine(entry.request, mine ? mine.items.map((item) => item.item) : []));
        if (entry.notSent.length) {
          block.append(el("p", "share-warn", `Too long for one request: ${entry.notSent.join(", ")} not sent. Shorten the list or ask again.`));
        }
        if (count) block.append(inlineAnswer("why-only-this", { key: `why-${entry.shop || entry.name}`, values: { shop: entry.name, n: count, total: this.items.length, these: count === 1 ? "that one" : `those ${count}` } }));
        return block;
      }));
    }
    const countEl = byId("privacy-count");
    if (countEl) countEl.textContent = `${sharing.shops.length} shop${sharing.shops.length === 1 ? "" : "s"}`;
    byId("share-list").replaceChildren(...sharing.shared.map((line) => el("li", null, line)));
    byId("keep-list").replaceChildren(...sharing.keptFromShops.map((line) => el("li", null, line)));
    const provider = byId("share-provider");
    if (provider) provider.textContent = this.scriptedModel ? BasketPage.SCRIPTED_PROVIDER : sharing.aiProvider;
  }

  /**
   * The total as steps a visitor can add up: each shop's items, delivery, packing and top-up, then the shops
   * together. Every amount is the one the split itself used (BasketRules.subBasket).
   */
  static sumSteps(best) {
    const steps = el("ul", "why-sum");
    for (const sub of best.baskets) {
      const parts = [`items ${sub.items}`, sub.feePaise ? `delivery ${sub.fee}` : "delivery free"];
      if (sub.packingPaise) parts.push(`packing ${sub.packing}`);
      if (sub.topUpPaise) parts.push(`still to add ${sub.topUp}`);
      steps.append(el("li", null, `${sub.shopName}: ${parts.join(" + ")} = ${sub.total}`));
    }
    if (best.baskets.length > 1) steps.append(el("li", "why-sum-all", `${best.baskets.map((sub) => sub.total).join(" + ")} = ${rupees(best.totalPaise)}`));
    return steps;
  }

  /** A shop's item count. While items are on their way it shows those that have landed; a screen reader gets the count. */
  showCount(tally, shopId) {
    const count = Number(tally.dataset.count);
    const say = (n) => `${n} item${n === 1 ? "" : "s"}`;
    const away = this.inAir.get(shopId) || 0;
    if (!away) { tally.textContent = say(count); return; }
    const seen = el("span", null, say(Math.max(0, count - away)));
    seen.setAttribute("aria-hidden", "true");
    tally.replaceChildren(el("span", "roll-said", say(count)), seen);
  }

  /**
   * The signature moment: each newly recognised item flies from its chip to the card of every shop that will be asked
   * about it, wearing that shop's colour, and that shop's count goes up as it lands. So "each shop sees only its own
   * items" is something you watch happen. Once per item; on a phone, where the cards are folded away, they fly to the
   * panel's button. An item whose shop is off screen has simply arrived.
   */
  flyNew() {
    if (Motion.reduced()) return;
    const parsed = byId("list-parsed");
    const shops = byId("share-shops");
    if (!parsed || !shops || typeof parsed.querySelectorAll !== "function") return;
    const routed = BasketRules.route(this.items).shops;
    const cardOf = (id) => shops.querySelector(`.share-shop[data-shop="${id}"]`);
    const onScreen = (r) => r.width > 0 && r.top < innerHeight && r.bottom > 0;
    const flights = [];
    let i = 0;
    for (const chip of parsed.querySelectorAll(".chip[data-item]")) {
      const code = chip.dataset.item;
      if (this.flown.has(code)) continue;
      this.flown.add(code);
      const from = chip.getBoundingClientRect();
      if (!onScreen(from)) continue;
      const delay = (this.spokenAt ? 560 : 240) + Motion.staggerAt(i); // spoken words become chips first
      for (const entry of routed.filter((shop) => shop.items.some((item) => item.item === code))) {
        const card = cardOf(entry.shop.id);
        const to = [card?.querySelector(".av"), byId("privacy-toggle")].filter(Boolean).map((node) => node.getBoundingClientRect()).find(onScreen);
        if (to) flights.push({ from, to, delay, shop: entry.shop.id, name: chip.querySelector(".chip-name").firstChild.textContent });
      }
      i += 1;
    }
    for (const { from, to, delay, shop, name } of flights) {
      this.inAir.set(shop, (this.inAir.get(shop) || 0) + 1);
      Motion.send(el("span", "air-item", name), from, to, { delay, colour: `var(--shop-${shop})`, onLand: () => this.itemLanded(shop, cardOf(shop)) });
    }
    for (const shop of new Set(flights.map((flight) => flight.shop))) {
      const tally = cardOf(shop)?.querySelector(".share-count");
      if (tally) this.showCount(tally, shop);
    }
  }

  /** New chips arrive: spoken ones from where their words stood, the rest where they are. */
  landChips() {
    const fresh = this.fresh || [];
    this.fresh = null;
    const from = this.spokenAt;
    if (!from || Motion.reduced()) { Motion.popIn(fresh); return; }
    const places = fresh.map((chip) => chip.getBoundingClientRect());
    fresh.forEach((chip, i) => {
      const to = places[i];
      const x = from.left + (from.width * (i + 0.5)) / fresh.length - (to.left + to.width / 2);
      const y = from.top + from.height / 2 - (to.top + to.height / 2);
      const how = { duration: 420, delay: Motion.staggerAt(i), fill: "backwards" };
      chip.animate([{ transform: `translate(${x}px, ${y}px) scale(0.85)` }, { transform: "none" }], { ...how, easing: Motion.ease.standard });
      chip.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], how);
    });
  }

  itemLanded(shop, card) {
    this.inAir.set(shop, Math.max(0, (this.inAir.get(shop) || 0) - 1));
    const tally = card?.querySelector(".share-count");
    if (!tally) return;
    this.showCount(tally, shop);
    Motion.spring(tally, [{ transform: "translateY(-4px)" }, { transform: "none" }], { duration: 260 });
  }

  /**
   * The shops this basket was built without: allowed but silent, or declined. Each carries the
   * list items that only it could have supplied (`lost`), so the board can say what is left out.
   *
   * :param pending: also include shops that were allowed and have not sent a quote yet.
   */
  absentShops(split, pending = false) {
    const requests = BasketRules.route(this.items).shops;
    const uncovered = split ? split.uncovered : [];
    return this.shopRows(BasketRules.requests(this.items, this.settings)).filter((row) => row.state === "silent" || row.state === "refused" || row.state === "declined" || row.state === "unverified" || row.state === "doubtful" || (pending && row.state === "asking")).map((row) => {
      const mine = requests.find((entry) => entry.shop.id === row.shop.id);
      return { ...row, lost: (mine ? mine.items : []).map((item) => item.name).filter((name) => uncovered.includes(name)) };
    });
  }

  /** One row per shop: Not needed → Waiting for your OK → Asking → Answered / Declined. */
  shopRows(requests) {
    const routed = BasketRules.route(this.items).shops;
    const rows = [];
    for (const shop of PARTNERS) {
      const mine = routed.find((entry) => entry.shop.id === shop.id);
      const quote = this.quotes.find((entry) => entry.shop === shop.id);
      const contacts = this.contacts.filter((entry) => entry.shop === shop.name || entry.host === new URL(shop.origin).host);
      const last = contacts[contacts.length - 1];
      if (!mine && !quote) {
        rows.push({ shop, state: "skip", label: "Not needed", meta: "sells none of these" });
      } else if (quote) {
        const stale = BasketRules.isStale(quote, requests);
        const status = quote.verification.status;
        const checked = status === "verified" || status === "corrected";
        rows.push({ shop, state: status === "verified" ? "answered" : status, stale, total: checked || status === "pending" ? rupees(quote.totalPaise) : null,
          label: stale ? "Quoted for a different list" : status === "verified" ? "Answered · verified" : status === "corrected" ? "Answered · corrected" : status === "doubtful" ? "Check this price" : "Answered · not re-checked",
          meta: stale ? "Ask again for the new list." : checked || status === "pending" ? quote.verification.note : status === "doubtful" ? `${quote.verification.note} Ask again to retry.` : `${quote.verification.note.replace(/ Check its page before you order\.$/, "")} Its prices are left out of the Best basket. Ask again to retry.` });
      } else if (this.refused.has(shop.id)) {
        rows.push({ shop, state: "refused", label: "Answer refused", meta: `This page could not use its answer: ${this.refused.get(shop.id)}. Its items are left out. Ask again to retry.` });
      } else if (last && last.decision === "stopped") {
        rows.push({ shop, state: "declined", label: "Stopped by this page", meta: "Nothing was sent to this shop: the request was not the one this page prepared. Ask again to retry." });
      } else if (last && last.decision === "declined") {
        rows.push({ shop, state: "declined", label: "Declined", meta: "Nothing was sent to this shop. The basket is built from the other shops." });
      } else if (last && last.decision === "allowed" && this.silent.has(shop.id)) {
        rows.push({ shop, state: "silent", label: "No answer", meta: "No answer this page could use came back from it this time, so its items are left out. Ask again to retry." });
      } else if (last && last.decision === "allowed") {
        rows.push({ shop, state: "asking", label: "Asking…", meta: `${mine.items.length} item${mine.items.length === 1 ? "" : "s"} sent, waiting for its answer` });
      } else {
        rows.push({ shop, state: "waiting", label: "Waiting for your OK", meta: `${mine.items.length} item${mine.items.length === 1 ? "" : "s"} to ask about` });
      }
    }
    return rows;
  }

  /** The asking rows. A row that says the same thing stays the same node: nothing replays and nothing is re-announced. */
  renderRows(box, rows) {
    const nodes = rows.map((row) => {
      const key = JSON.stringify([row.state, row.label, row.meta, row.total, row.stale]);
      const kept = this.rowNodes.get(row.shop.id);
      if (kept && kept.key === key) return kept.node;
      const node = this.shopRow(row);
      this.rowNodes.set(row.shop.id, { key, node });
      return node;
    });
    const now = Array.from(box.children);
    if (now.length === nodes.length && nodes.length && typeof now[0].replaceWith === "function") {
      nodes.forEach((node, i) => { if (now[i] !== node) now[i].replaceWith(node); });
    } else {
      box.replaceChildren(...nodes);
    }
  }

  shopRow(row) {
    const li = el("li", `ask-row is-${row.state}${row.stale ? " is-stale" : ""}`);
    const text = el("div");
    text.append(el("span", "ask-name", row.shop.name), el("br"), el("span", "ask-meta", row.meta));
    const state = el("span", "ask-state");
    if (row.state === "answered" || row.state === "corrected" || row.state === "unverified") state.append(art(ICON_CHECK, "ask-icon"));
    else if (row.state === "declined" || row.state === "silent" || row.state === "refused" || row.state === "doubtful") state.append(art(SHUTTER, "ask-icon"));
    else if (row.state === "asking") state.append(el("span", "ask-dot"));
    else if (row.state === "waiting") state.append(art(ICON_CLOCK, "ask-icon"));
    state.append(el("span", null, row.label));
    if (row.total) state.append(el("span", "ask-total", row.total));
    li.append(avatar(row.shop, "lg"), text, state);
    // A shop's row slides in once; after that only its status line moves, once for each new state.
    const seen = `${row.shop.id}:${row.state}:${row.total || ""}`;
    if (!this.seenRows.has(seen) && row.state !== "skip" && !Motion.reduced()) li.classList.add(this.seenRows.has(row.shop.id) ? "is-changed" : "is-arriving");
    this.seenRows.add(seen);
    this.seenRows.add(row.shop.id);
    hot(li, `shop:${row.shop.id}`, [`shop:${row.shop.id}`]);
    return li;
  }

  /**
   * The Best basket's reveal, once per result: when no shop is still to answer, and not before it is on screen (the
   * answers arrive while you are down in the chat). Until then it is held back, but it is in the page and announced.
   * What is already showing never leaves in order to arrive: an earlier result being read, or a strip of the card at
   * the screen's edge, keeps its place (.is-kept) and only its total and its saving move.
   *
   * :param from: the total shown before this one, in rupees; 0 when there was none.
   */
  reveal(winner, baskets, total, key, settled, from) {
    this.stopReveal?.();
    if (!settled || Motion.reduced() || this.revealed === key || typeof IntersectionObserver !== "function") return;
    const timers = [];
    const watches = [];
    let stopRoll = () => {};
    let first = 0;
    // Where things are is the observer's to say. Measuring now would be too early: the board has just grown, and the
    // browser has yet to put the scroll position right.
    const watch = (node, share, onPlay) => {
      let placed = false;
      if (!from) node.classList.add("is-held");
      const io = new IntersectionObserver(([entry]) => {
        const shown = entry.isIntersecting && entry.intersectionRect.height >= 24; // less is only the card's own padding
        const enough = shown && entry.intersectionRect.height >= Math.min(entry.boundingClientRect.height, innerHeight) * share;
        if (!placed) {
          placed = true;
          const kept = shown && (from > 0 || !enough);
          node.classList.toggle("is-kept", kept);
          node.classList.toggle("is-held", !shown);
        }
        if (!enough) return;
        io.disconnect();
        onPlay();
        node.classList.remove("is-held");
        node.classList.add("rise");
        timers.push(setTimeout(() => node.classList.remove("rise", "is-kept"), 2300));
      }, { rootMargin: "-72px 0px 0px 0px", threshold: [0, 0.02, 0.04, 0.1, 0.2, 0.35, 0.5, 0.75, 1] }); // the page's header covers its top 72 px
      io.observe(node);
      watches.push(io);
    };
    watch(winner, 0.35, () => {
      this.revealed = key;
      first = performance.now();
      const kept = winner.classList.contains("is-kept");
      if (!kept || from) stopRoll = Motion.countTo(total, total.textContent, { from: kept ? from : 0, duration: 700 });
    });
    // Seen together, the shops' baskets follow the total; further down the page they wait for you, and come as soon as
    // their edge shows, so there is never an empty strip on screen.
    watch(baskets, 0.04, () => baskets.style.setProperty("--d", first && performance.now() - first < 300 ? "420ms" : "0ms"));
    this.stopReveal = () => {
      for (const io of watches) io.disconnect();
      for (const timer of timers) clearTimeout(timer);
      stopRoll();
      for (const node of [winner, baskets]) node.classList.remove("rise", "is-held", "is-kept");
      this.stopReveal = null;
    };
  }

  renderBoard() {
    const requests = BasketRules.requests(this.items, this.settings);
    const split = BasketRules.split(this.items, this.quotes, this.settings.priority, this.settings.needBy);
    byId("board-priority").textContent = BasketRules.RANKED[this.settings.priority];
    byId("board-clear").hidden = this.quotes.length === 0;
    const empty = byId("board-empty");
    const winner = byId("board-winner");
    const baskets = byId("board-baskets");
    const options = byId("board-options");
    const quotesBox = byId("board-quotes");
    const shopRows = this.items.length || this.quotes.length ? this.shopRows(requests) : [];
    // Nothing asked and nothing answered: the section stays out of the way (gloss.css), unless a link goes to it.
    byId("board")?.classList?.toggle("is-empty", !this.quotes.length && !this.contacts.length);
    this.renderRows(quotesBox, shopRows);
    this.renderTracker(split);
    if (!split) {
      if (!this.items.length) {
        const emptyBox = el("div", "empty");
        emptyBox.append(art(EMPTY_ART, "empty-art"), el("b", null, "Nothing to compare yet."), el("span", "small", "Add your list above, then ask the assistant to get quotes."));
        empty.replaceChildren(emptyBox);
      } else {
        empty.replaceChildren(el("p", "muted", "Ask the assistant to get quotes. Each shop's card shows its exact request before anything is sent."));
      }
      empty.hidden = false;
      winner.hidden = true;
      baskets.replaceChildren();
      options.replaceChildren();
      this.stopReveal?.();
      this.boardKey = "";
      this.revealed = "";
      this.shownTotal = 0;
      return;
    }
    empty.hidden = true;
    winner.hidden = false;
    const best = split.best;
    const c = split.comparison;
    const stale = this.quotes.some((quote) => BasketRules.isStale(quote, requests));
    const states = shopRows.map((row) => [row.shop.id, row.state]);
    const boardKey = JSON.stringify([split, this.settings, stale, states, this.quotes, [...this.opened], DemoClock.time()]);
    if (boardKey === this.boardKey) return;
    this.boardKey = boardKey;
    this.stopReveal?.();
    winner.className = stale ? "winner is-stale" : "winner";
    const head = el("div", "winner-head");
    const title = el("div");
    const total = el("p", "winner-total price-hero", rupees(best.totalPaise));
    const area = String(this.settings.pin || "").slice(0, 3);
    const outOfArea = this.outOfArea(split);
    title.append(el("p", "winner-badge", outOfArea ? `Prices only · no delivery to ${area}` : best.shops > 1 ? `Best split · ${best.shops} shops${best.meetsNeedBy && this.settings.needBy ? ` · all by ${clock12(this.settings.needBy)}` : ""}` : "Best buy · one shop"), total);
    const badges = el("div", "winner-badges");
    if (c.single && c.savingPaise > 0 && best.shops > 1) {
      const save = el("span", "badge-save", `${c.saving} less on the same ${c.like.items} item${c.like.items === 1 ? "" : "s"}`);
      badges.append(save);
    }
    // A run on the scripted test model says so on the answer itself (a replayed run carries its own label).
    const scriptedRun = this.scriptedModel && document.documentElement.dataset.replay !== "on";
    if (scriptedRun) badges.append(el("span", "pill pill-neutral pill-scripted", BasketPage.SCRIPTED_LABEL));
    if (c.feesAvoidedPaise) badges.append(el("span", "pill pill-success", `${c.feesAvoided} in fees avoided`));
    if (best.substitutions.length) badges.append(el("span", "pill pill-info", best.substitutions.join("; ")));
    if (!best.meetsNeedBy && this.settings.needBy) badges.append(el("span", "pill pill-danger", `Misses your ${clock12(this.settings.needBy)}`));
    head.append(title, badges);
    const why = el("p", "winner-why", c.why);
    const facts = el("dl", "winner-facts");
    const rows = [["Items covered", `${c.bestCovers} of ${c.itemCount}`], ["Fees you avoided", c.feesAvoidedPaise ? c.feesAvoided : "None to avoid"]];
    if (c.usual) rows.push(["One shop first, then filling the gaps", `${c.usual.total} for ${c.usual.covers} of ${c.itemCount}: ${c.usual.first} first, then the other shops`]);
    else if (c.single) rows.push([`${c.single.shopName} alone`, `${c.single.total} for ${c.single.covers} of ${c.itemCount}${c.single.missing.length ? ` (no ${c.single.missing.map((name) => name.toLowerCase()).join(", ")})` : ""}`]);
    if (best.substitutions.length) rows.push(["Substitutions", best.substitutions.join("; ")]);
    if (c.how && c.savingPaise > 0 && best.shops > 1) rows.push(["How we compare", c.how]);
    // A shop that did not answer, or that you declined: say plainly that this basket is built without it.
    const absent = this.absentShops(split);
    const lost = absent.flatMap((gone) => gone.lost);
    // An item that did not fit in any shop's one request was never asked about: that is not "not available".
    const asks = BasketRules.route(this.items).shops.map(({ items: mine }) => BasketRules.shopRequest(mine, this.settings));
    const askedNames = new Set(asks.flatMap((ask) => ask.sent.map((entry) => entry.name)));
    const notAsked = [...new Set(asks.flatMap((ask) => ask.notSent.map((entry) => entry.name)))].filter((name) => !askedNames.has(name) && split.uncovered.includes(name) && !lost.includes(name));
    const nowhere = split.uncovered.filter((name) => !lost.includes(name) && !notAsked.includes(name));
    if (notAsked.length) rows.push(["Not asked (list too long)", notAsked.join(", ")]);
    for (const gone of absent) rows.push([gone.state === "silent" ? "No answer" : gone.state === "refused" ? "Answer refused" : gone.state === "doubtful" ? "Price in doubt" : gone.state === "unverified" ? "Not re-checked" : gone.label === "Declined" ? "Declined" : "Stopped by this page", `${gone.shop.name}${gone.lost.length ? `: ${gone.lost.join(", ").toLowerCase()} left out` : ": nothing left out"}`]);
    if (nowhere.length) rows.push(["Not available anywhere", nowhere.join(", ")]);
    for (const [label, value] of rows) facts.append(el("dt", null, label), el("dd", null, value));
    const without = absent.map((gone) => {
      const names = gone.lost.join(" and ").toLowerCase();
      const left = names ? ` ${names[0].toUpperCase()}${names.slice(1)} ${gone.lost.length === 1 ? "is" : "are"} left out.` : "";
      const note = gone.state === "silent"
        ? `${gone.shop.name} did not answer. This is the best basket without it.${left} Ask again to retry.`
        : gone.state === "refused"
          ? `${gone.shop.name} sent an answer this page could not use. This is the best basket without it.${left} Ask again to retry.`
        : gone.state === "doubtful"
          ? `The price tool at ${gone.shop.name} gave a price that does not look right, so its prices are not used. This is the best basket without it.${left} Ask again to retry.`
        : gone.state === "unverified"
          ? `${gone.shop.name}'s prices could not be re-checked with its own price tool, so they are not used. This is the best basket without it.${left} Ask again to retry.`
          : gone.label === "Declined"
            ? `You declined ${gone.shop.name}. This is the best basket without it.${left}`
            : `This page stopped a request to ${gone.shop.name}. This is the best basket without it.${left} Ask again to retry.`;
      const line = el("p", "offer-warn winner-without", note);
      line.dataset.shop = gone.shop.id;
      return line;
    });
    const folds = [inlineAnswer("worked-out", { body: [BasketPage.sumSteps(best)] })];
    if (scriptedRun) folds.push(inlineAnswer("real-key"));
    winner.replaceChildren(head, why, ...without, this.renderTimeline(best), facts, ...folds);
    if (stale) winner.append(el("p", "offer-warn", "The list or settings changed since these quotes. Ask the assistant to quote again."));
    if (outOfArea) winner.append(el("p", "offer-warn", outOfArea));
    else if (!best.meetsNeedBy && this.settings.needBy && BasketRules.hasPassed(this.settings.needBy)) winner.append(el("p", "offer-warn", `Your ${clock12(this.settings.needBy)} has already passed: the clock here says ${DemoClock.label()}. Each shop's card shows the earliest slot it can do.`));
    else if (!best.meetsNeedBy && this.settings.needBy) winner.append(el("p", "offer-warn", `No slot meets your ${clock12(this.settings.needBy)} time at every shop. The split below shows the slots on offer.`));
    baskets.replaceChildren(...best.baskets.map((sub) => {
      const card = el("article", "basket");
      hot(card, `shop:${sub.shop}`, [`shop:${sub.shop}`]);
      const shop = BasketRules.shop(sub.shop);
      const heading = el("h3", "basket-shop");
      if (shop) heading.append(avatar(shop));
      heading.append(el("span", null, sub.shopName));
      card.append(heading);
      const lines = el("ul", "lines");
      for (const line of sub.lines) {
        const row = el("li", line.substituted ? "line is-sub" : "line");
        const info = ITEM_BY_CODE[line.item];
        // The unit price is the shop's own, for the pack it sells. Without one (a substitute), it is worked out from the amount asked for.
        const unit = line.unitPrice || (info && line.base ? `${rupees(Math.round(line.costPaise / line.base))}${UNIT_LABEL[info.baseUnit] ? UNIT_LABEL[info.baseUnit].replace("₹", "") : ""}` : "");
        // A pack that holds more than was asked for is named, so the amount and the unit price agree.
        const more = line.covers && line.pack && BasketPage.sameAmount(line.covers, line.qtyLabel) === false ? ` · sold as ${line.count > 1 ? `${line.count} × ` : ""}${line.pack}` : "";
        const name = el("span");
        name.append(el("span", "line-name", `${line.name} ${line.qtyLabel}`), el("span", "line-meta", `${line.substituted ? ` · for ${line.wantedName.toLowerCase()}` : ""}${more}${unit ? ` · ${unit}` : ""}`));
        row.append(name, el("span", "line-amount", line.cost));
        // Point at a line (or tab to it) to see why it sits with this shop: the other shops' price for it.
        const why = BasketRules.whyHere(line, sub.shop, BasketRules.usable(this.quotes), this.settings.priority);
        row.append(el("span", `line-why is-${why.kind}`, why.text));
        row.setAttribute("tabindex", "0");
        lines.append(row);
      }
      const receipt = el("dl", "receipt");
      const fees = [["Items", sub.items]];
      fees.push(["Delivery", sub.fee]);
      if (sub.packing) fees.push(["Packing", sub.packing]);
      if (sub.topUp) fees.push(["In the shop's cart now", sub.cartNow], [`Still to add there (minimum order ${sub.minimumOrder})`, sub.topUp]);
      const noSlot = !BasketRules.delivers(sub.shop, this.settings.pin) ? `Does not deliver to ${String(this.settings.pin).slice(0, 3)}xxx`
        : sub.earliest && this.settings.needBy ? `None by ${clock12(this.settings.needBy)} · earliest ${sub.earliest}` : "No slot in time";
      fees.push(["Slot", sub.slot ? `${sub.slot}${sub.slotDay === "tomorrow" ? " (tomorrow)" : ""}` : noSlot]);
      fees.push([sub.topUp ? "Total after you add them" : "Total", sub.total]);
      for (const [label, value] of fees) {
        const free = label === "Delivery" && value === "Free";
        const isTotal = label.startsWith("Total");
        receipt.append(el("dt", isTotal ? "receipt-total" : null, label), el("dd", isTotal ? "receipt-total" : free ? "is-free" : null, value));
      }
      const link = el("a", "btn btn-primary", `Order at ${sub.shopName}`);
      link.href = sub.cartLink;
      link.target = "_blank";
      link.rel = "noopener";
      link.dataset.shop = sub.shop;
      link.addEventListener("click", BasketPage.onOpenShop);
      card.append(lines, receipt, link);
      const note = el("p", "handoff-note", sub.topUp
        ? `Opens the shop's page with these items in its cart (${sub.cartNow}). ${sub.shopName} delivers from ${sub.minimumOrder}, so add ${sub.topUp} more of anything there before you order. You type your address there, never here.`
        : "Opens the shop's page with these items in its cart. You type your address there, never here.");
      if (this.opened.has(sub.shop)) note.prepend(el("span", "pill pill-success opened", "Opened"));
      card.append(note);
      return card;
    }));
    const tabs = Object.entries(split.options).map(([key, candidate]) => {
      const tab = el("button", key === this.settings.priority ? "tab is-active" : "tab", `${BasketPage.shortPriority(key)} · ${rupees(candidate.totalPaise)} · ${candidate.shops} shop${candidate.shops > 1 ? "s" : ""}${candidate.meetsNeedBy ? "" : " · misses your time"}`);
      tab.type = "button";
      tab.dataset.priority = key;
      tab.setAttribute("aria-pressed", key === this.settings.priority ? "true" : "false");
      tab.addEventListener("click", BasketPage.onPriorityTab);
      return tab;
    });
    options.replaceChildren(...tabs);
    this.reveal(winner, baskets, total, `${best.totalPaise}:${this.quotes.length}`, !states.some(([, state]) => state === "asking" || state === "waiting"), this.shownTotal / 100 || 0);
    this.shownTotal = best.totalPaise;
    this.renderAlternatives(split);
  }

  /**
   * The delivery timeline: one bar per shop on a shared hour ruler, the "need by" line, a
   * "now" marker, and anything late or without a slot in danger style.
   */
  renderTimeline(best) {
    const needBy = this.settings.needBy || null;
    const now = toMinutes(DemoClock.time());
    const rows = best.baskets.map((sub) => ({
      sub, shop: BasketRules.shop(sub.shop), today: sub.slotDay !== "tomorrow" && Boolean(sub.slotEnd),
      start: sub.slotStart ? toMinutes(sub.slotStart) : sub.slotEnd ? toMinutes(sub.slotEnd) - 20 : null, end: sub.slotEnd ? toMinutes(sub.slotEnd) : null,
      pin: !sub.slotStart,
    }));
    const times = [now, needBy ? toMinutes(needBy) : null, ...rows.flatMap((row) => (row.today ? [row.start, row.end] : []))].filter((value) => value !== null);
    const lo = Math.floor(Math.min(...times) / 60) * 60;
    const hi = Math.max(lo + 120, Math.ceil((Math.max(...times) + 1) / 60) * 60);
    const pct = (mins) => `${Math.max(0, Math.min(100, ((mins - lo) / (hi - lo)) * 100)).toFixed(1)}%`;
    const box = el("div", "timeline");
    const head = el("div", "timeline-head");
    head.append(el("span", "timeline-title", "Deliveries"), el("span", "timeline-needby-label", needBy ? `Need by ${hourLabel(toMinutes(needBy))}` : "No time set"));
    box.append(head);
    const ruler = el("div", "timeline-ruler");
    for (let tick = lo; tick <= hi; tick += 60) {
      const mark = el("span", "timeline-tick", hourLabel(tick));
      mark.style.left = pct(tick);
      ruler.append(mark);
    }
    box.append(ruler);
    rows.forEach((row, index) => {
      const line = el("div", `timeline-row${row.sub.meetsNeedBy && row.sub.slot ? "" : " is-late"}`);
      hot(line, `shop:${row.sub.shop}`, [`shop:${row.sub.shop}`]);
      line.style.setProperty?.("--i", String(index));
      const name = el("span", "timeline-name");
      if (row.shop) name.append(avatar(row.shop, "sm"));
      name.append(el("span", null, row.shop ? row.shop.short : row.sub.shopName));
      const track = el("div", "timeline-track");
      if (needBy) { const mark = el("span", "timeline-needby"); mark.style.left = pct(toMinutes(needBy)); track.append(mark); }
      const nowMark = el("span", "timeline-now"); nowMark.style.left = pct(now); track.append(nowMark);
      if (row.today) {
        const bar = el("span", "timeline-bar", row.pin ? `by ${hourLabel(row.end)}` : row.sub.slot);
        bar.style.left = pct(row.start);
        bar.style.width = `${Math.max(8, ((row.end - row.start) / (hi - lo)) * 100).toFixed(1)}%`;
        track.append(bar);
      } else {
        track.append(el("span", "timeline-bar is-off", row.sub.slot ? `${row.sub.slot}${/tomorrow/i.test(row.sub.slot) ? "" : " tomorrow"}` : "No slot in time"));
      }
      line.append(name, track);
      box.append(line);
    });
    return box;
  }

  /** The single-shop alternatives, collapsed under the split: what one shop alone would cost. */
  renderAlternatives(split) {
    const details = byId("board-alts");
    const list = byId("board-alts-list");
    const summary = byId("board-alts-summary");
    if (!details || !list) return;
    const singles = split.singles || [];
    if (!singles.length) { details.hidden = true; list.replaceChildren(); return; }
    details.hidden = false;
    const best = split.best;
    summary.textContent = `One shop instead · from ${singles[0].total || rupees(singles[0].totalPaise)}${singles[0].covers < split.comparison.itemCount ? `, ${singles[0].covers} of ${split.comparison.itemCount} items` : ""}`;
    list.replaceChildren(...singles.map((single) => {
      const sub = single.baskets[0];
      const shop = BasketRules.shop(sub.shop);
      const row = el("li", "alt-row");
      const name = el("span", "alt-name");
      if (shop) name.append(avatar(shop));
      name.append(el("span", null, sub.shopName));
      const parts = [`${single.covers} of ${split.comparison.itemCount} items`];
      if (single.missing.length) parts.push(`no ${single.missing.map((item) => item.toLowerCase()).join(", ")}`);
      parts.push(sub.slot ? `${sub.slot}${sub.slotDay === "tomorrow" ? " tomorrow" : ""}` : "no slot in time");
      const meta = el("span", "alt-meta", parts.join(" · "));
      const diff = single.totalPaise - best.totalPaise;
      const amount = el("span", "alt-amount");
      amount.append(el("b", null, rupees(single.totalPaise)));
      if (single.covers === split.comparison.itemCount && diff > 0) amount.append(el("span", "pill pill-neutral", `+${rupees(diff)}`));
      else if (single.covers < split.comparison.itemCount) amount.append(el("span", "pill pill-danger", `${split.comparison.itemCount - single.covers} missing`));
      if (!single.meetsNeedBy && this.settings.needBy) amount.append(el("span", "pill pill-danger", "late"));
      row.append(name, meta, amount);
      return row;
    }));
  }

  renderReceipt() {
    const list = byId("receipt-list");
    const download = byId("receipt-download");
    if (download) download.hidden = !this.contacts.length;
    const label = byId("receipt-model");
    if (label) label.hidden = !(this.scriptedModel && this.contacts.length);
    byId("receipt")?.classList?.toggle("is-empty", !this.contacts.length);
    if (!this.contacts.length) {
      const empty = el("li", "empty");
      empty.append(el("b", null, "No shop has been contacted yet."), el("span", "small", "Each contact appears here with the exact text sent, like a bank statement."));
      list.replaceChildren(empty);
      this.receiptKey = "";
      return;
    }
    const receiptKey = JSON.stringify([this.contacts, this.settings.pin]);
    if (receiptKey === this.receiptKey) return;
    this.receiptKey = receiptKey;
    for (const stop of this.receiptWatch) stop();
    this.receiptWatch = [];
    list.replaceChildren(...this.contacts.map((entry) => {
      const row = el("li", "contact-row");
      const shop = PARTNERS.find((candidate) => candidate.name === entry.shop || new URL(candidate.origin).host === entry.host);
      const what = el("span", "contact-what");
      what.append(el("b", null, entry.shop || entry.host), el("span", null, ` · ${entry.what}`));
      if (entry.decision === "declined") what.append(el("span", "pill pill-neutral", "Declined"));
      else if (entry.decision === "stopped") what.append(el("span", "pill pill-neutral", "Stopped · nothing sent"));
      else if (entry.decision) {
        const sent = String(entry.request || "").replace(/^Quote:\s*/i, "").split(/\.\s*Now\b/i)[0];
        const count = sent ? sent.split(",").filter((part) => part.trim()).length : 0;
        const seal = el("span", "seal");
        seal.append(art(ICON_SEAL, "seal-icon"), el("span", null, `Sent · ${count} item${count === 1 ? "" : "s"}${this.settings.pin ? ` · ${this.settings.pin.slice(0, 3)}xxx` : ""}`));
        what.append(seal);
        // Each seal is stamped once, the first time it is on screen (its row, as Motion.onceVisible asks).
        if (!Motion.reduced() && !this.stamped.has(entry)) {
          this.receiptWatch.push(Motion.onceVisible(row, () => { this.stamped.add(entry); seal.classList.add("is-stamped"); }));
        }
      }
      what.append(el("code", "receipt-request", entry.request || ""));
      if (entry.notTold) what.append(el("span", "receipt-kept", `Not told: ${entry.notTold.join(", ")}.`));
      row.append(el("time", null, entry.at), shop ? avatar(shop) : el("span", "av", "·"), what);
      return row;
    }));
  }

  /** The data receipt as a file the visitor can keep. */
  static downloadReceipt() {
    const page = BasketPage.page;
    const data = { site: "CornerNet", clock: DemoClock.stamp(), contacts: page.contacts, quotes: page.getState().quotes };
    if (page.scriptedModel) data.model = "CornerNet's scripted test model: a script, not an AI, and no key";
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "cornernet-data-receipt.json";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }

  /** The four-step path at the top of the list section. */
  renderTracker(split) {
    const tracker = byId("path-tracker");
    if (!tracker) return;
    const done = this.items.length ? (split ? 3 : this.quotes.length ? 2 : this.contacts.length ? 1 : 1) : 0;
    Array.from(tracker.children).forEach((step, index) => {
      step.className = index < done ? "is-done" : index === done ? "is-current" : "";
    });
  }

  static shortPriority(key) {
    return { cheapest: "Cheapest", fastest: "Fastest", fewest: "Fewest shops" }[key] || key;
  }

  fillSelects() {
    byId("list-priority").replaceChildren(...Object.keys(BasketRules.PRIORITY).map((value) => {
      const label = el("label");
      const input = el("input");
      input.type = "radio";
      input.name = "priority";
      input.value = value;
      input.checked = value === this.settings.priority;
      input.addEventListener("change", BasketPage.onPriorityTab);
      label.setAttribute("title", BasketRules.PRIORITY[value]);
      label.append(input, el("span", null, BasketPage.shortPriority(value)));
      return label;
    }));
    byId("partner-list").replaceChildren(...PARTNERS.map((shop) => {
      const item = el("li");
      const link = el("a", "partner");
      link.href = shop.pageLink;
      link.target = "_blank";
      link.rel = "noopener";
      const text = el("span");
      text.append(el("b", null, shop.name), el("span", "partner-character", shop.character), el("span", "partner-items", `Sells ${shop.items.length} everyday items · has its own agent`));
      link.append(avatar(shop, "lg"), text);
      item.append(link);
      return item;
    }));
  }

  // ---------- page handlers ----------

  static onListChange() {
    const result = BasketPage.page.saveList({
      text: byId("list-text").value,
      pin: byId("list-pin").value,
      needBy: byId("list-needby").value,
    });
    const error = byId("list-error");
    error.hidden = result.ok;
    error.textContent = result.ok ? "" : result.reason;
    // The list text is saved on its own, so a PIN that is not a PIN never holds the list back.
    if (!result.ok && result.field === "pin") {
      const typed = byId("list-pin").value;
      BasketPage.page.saveList({ text: byId("list-text").value, needBy: byId("list-needby").value });
      BasketPage.page.holdPin(typed);
    }
  }

  static onPriorityTab(event) {
    const target = event.currentTarget;
    BasketPage.page.saveList({ priority: target.dataset.priority || target.value });
  }

  static onExample() {
    BasketPage.finishTyping?.();
    const box = byId("list-text");
    if (!byId("list-pin").value) byId("list-pin").value = "560034";
    byId("list")?.scrollIntoView?.({ block: "start", behavior: Motion.reduced() ? "auto" : "smooth" });
    if (Motion.reduced() || box.value === BasketPage.EXAMPLE || BasketPage.page.quotes.length) {
      box.value = BasketPage.EXAMPLE;
      BasketPage.onListChange();
      return;
    }
    BasketPage.typeExample(box);
  }

  /**
   * The example list writes itself, and the page reads each item as its comma lands. Any click,
   * key or focus finishes it at once, so nothing can act on half a list. Presentation only: what
   * is saved is always the textarea's own text.
   */
  static typeExample(box) {
    const text = BasketPage.EXAMPLE;
    const events = ["pointerdown", "keydown", "focusin"];
    let at = 0;
    let timer = 0;
    const finish = () => {
      clearTimeout(timer);
      for (const name of events) document.removeEventListener(name, finish, true);
      BasketPage.finishTyping = null;
      box.classList.remove("is-typing");
      box.value = text;
      BasketPage.onListChange();
    };
    const step = () => {
      at += 1;
      if (at >= text.length) { finish(); return; }
      box.value = text.slice(0, at);
      const comma = text[at - 1] === ",";
      if (comma) BasketPage.onListChange();
      timer = setTimeout(step, comma ? 50 : 12);
    };
    BasketPage.finishTyping = finish;
    box.value = "";
    BasketPage.onListChange();
    box.classList.add("is-typing");
    for (const name of events) document.addEventListener(name, finish, true);
    timer = setTimeout(step, 450);
  }

  static onOpenShop(event) {
    BasketPage.page.opened.add(event.currentTarget.dataset.shop);
    const { shop } = event.currentTarget.dataset;
    const note = event.currentTarget.nextSibling;
    if (!note || note.children.length) return;
    note.prepend(el("span", "pill pill-success opened", "Opened"));
    // The shop opens in its own tab, over this one: the mark arrives when you come back to see it.
    const back = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", back);
      Motion.spring(document.querySelector(`#board-baskets [data-shop="${shop}"] + .handoff-note .opened`), [{ opacity: 0, transform: "scale(0.8)" }, { opacity: 1, transform: "none" }], { delay: 160 });
    };
    document.addEventListener("visibilitychange", back);
  }

  /** Parse as you type, a moment after the last keystroke. */
  /** A phrase from the mic: added to the list box as text, then read like anything typed. */
  static onSpoken(words, said) {
    BasketPage.finishTyping?.();
    const box = byId("list-text");
    const before = box.value.trim();
    box.value = before ? `${before.replace(/[,;]$/, "")}, ${words}` : words;
    BasketPage.page.spokenAt = said?.width ? said : null;
    BasketPage.onListChange();
    BasketPage.page.spokenAt = null;
  }

  static onListInput() {
    clearTimeout(BasketPage.inputTimer);
    BasketPage.inputTimer = setTimeout(BasketPage.onListChange, 350);
  }

  static start() {
    const page = new BasketPage();
    BasketPage.page = page;
    DemoClock.mount(byId("demo-clock"), Motion.tick);
    DemoClock.onChange(() => page.render());
    page.fillSelects();
    page.render();
    for (const id of ["list-text", "list-pin", "list-needby"]) {
      byId(id).addEventListener("change", BasketPage.onListChange);
      byId(id).addEventListener("input", BasketPage.onListInput);
    }
    // A reload or Back can put the visitor's text back in the box after the page has drawn itself: read it again,
    // so the box and the chips under it never disagree.
    if (typeof window !== "undefined") window.addEventListener("pageshow", () => {
      const box = byId("list-text");
      if (box && box.value.trim() && box.value !== BasketPage.page.listText) BasketPage.onListChange();
    });
    byId("list-form").addEventListener("submit", (event) => {
      event.preventDefault();
      BasketPage.onListChange();
    });
    // "See a run" in the hero: the published recording when there is one, else the short test clip.
    const watch = () => {
      const offer = byId("replay-offer");
      const real = offer && !offer.hidden ? byId("replay-start") : null;
      const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (real) {
        real.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
        real.click();
        return;
      }
      const clip = byId("run-first");
      if (!clip) return;
      if (clip.openPlayer) return clip.openPlayer(); // test-run.js: the player opens here, over the page
      clip.open = true;
      clip.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      clip.querySelector("summary")?.focus({ preventScroll: true });
    };
    for (const button of [byId("hero-watch"), byId("hood-watch")]) button?.addEventListener("click", watch);
    for (const id of ["list-example", "hero-example", "nav-example"]) {
      byId(id)?.addEventListener("click", (event) => { event.preventDefault?.(); BasketPage.onExample(); });
    }
    byId("board-clear").addEventListener("click", () => BasketPage.page.clearBoard());
    byId("receipt-download")?.addEventListener("click", BasketPage.downloadReceipt);
    byId("privacy-toggle")?.addEventListener("click", BasketPage.onPrivacyToggle);
    VoiceInput.mount({ onText: BasketPage.onSpoken });
    BasketPage.decorateAgents();
    BasketPage.linkHovers();
    return page;
  }

  /**
   * Linked hovers: pointing at (or tabbing to) a list item lights the shops that will be told
   * about it and the exact words they get; pointing at a shop lights its items, its basket and
   * its delivery bar. Presentation only: it reads data-hot / data-hot-for set while rendering.
   */
  static linkHovers() {
    const main = byId("top");
    if (!main || typeof main.addEventListener !== "function" || typeof main.querySelectorAll !== "function") return;
    const light = (key) => {
      for (const section of main.querySelectorAll("#list, #board")) section.classList.toggle("has-hot", Boolean(key) && Boolean(section.querySelector(`[data-hot="${key}"]`)));
      for (const node of main.querySelectorAll("[data-hot-for]")) node.classList.toggle("is-hot", Boolean(key) && node.dataset.hotFor.split(" ").includes(key));
    };
    const keyOf = (event) => event.target?.closest?.("[data-hot]")?.dataset.hot || null;
    main.addEventListener("pointerover", (event) => { if (event.pointerType !== "touch") light(keyOf(event)); });
    main.addEventListener("pointerleave", () => light(null));
    main.addEventListener("focusin", (event) => light(keyOf(event)));
    main.addEventListener("focusout", () => light(null));
  }

  /** On phones the privacy panel folds under its heading; this opens and closes it. */
  static onPrivacyToggle(event) {
    const aside = byId("privacy-body")?.parentElement;
    if (!aside || !aside.classList) return;
    const open = aside.classList.toggle("is-open");
    event.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
  }

  /**
   * The runtime draws its "Agents working for you" list with a generic icon per agent.
   * This swaps each icon for the shop's avatar (a page-side decoration; the runtime is not
   * edited), as the list is redrawn.
   */
  static decorateAgents() {
    if (typeof MutationObserver === "undefined") return;
    const app = byId("agent-app");
    if (!app) return;
    const decorate = () => {
      for (const node of app.querySelectorAll(".ns-anode:not([data-av])")) {
        node.dataset.av = "1";
        const icon = node.querySelector(".ns-aicon");
        const name = node.querySelector(".ns-aname")?.textContent?.trim() || "";
        if (!icon) continue;
        const shop = PARTNERS.find((candidate) => name.startsWith(candidate.name.slice(0, 8)));
        icon.replaceChildren(shop ? avatar(shop, "sm") : art(ICON_BASKET, "av av-sm av-home"));
      }
    };
    new MutationObserver(decorate).observe(app, { childList: true, subtree: true });
    decorate();
  }
}

BasketPage.start();
