// The shop's page: today's prices by category, the cart (a receipt that adds up fees as
// you go), the delivery check with slots, and the checkout form. One page object,
// ShopPage.page, owns the state. The page's own buttons and the assistant's actions
// (site-actions.js) call the same methods.
import { SHOP, ORDER_PREFIX } from "./shop-data.js";
import { ShopRules, rupees } from "./shop-rules.js";
import { CATEGORIES, ITEM_BY_CODE, toBaseUnits } from "./item-vocabulary.js";
import { DemoClock } from "./demo-clock.js";
import { heroFacts } from "./promise.js";
import { Motion } from "./motion.js";
import { illustrationFor } from "./illustrations.js";
import { goodByCode, EMPTY_ART } from "./goods.js";

const ICON_RIBBON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M9 13.5L7 21l5-2.5L17 21l-2-7.5"/></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

/** An item's picture: CornerNet's drawing where it has one, else the kit's own. */
const OWN = new Set(["basmati-rice", "moong-dal", "chana-dal", "mint"]); // CornerNet draws these like their cousins; on a shelf they stand side by side
const pictureOf = (item) => (!OWN.has(item) && goodByCode(item)) || illustrationFor(item);

/** A span holding inline SVG. The tests' DOM stub has no innerHTML; setting it there is harmless. */
function art(markup, className) {
  const node = el("span", className || "product-art");
  node.innerHTML = markup;
  return node;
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

export class ShopPage {
  /** The one page object. Created when this module loads. */
  static page = null;

  constructor() {
    // What the visitor has already watched happen: lines settled in the cart, the free-delivery bar, the printed order.
    this.settled = new Set();
    this.barAt = { full: 0, unlocked: false };
    this.printed = null;
    this.cart = { items: {}, slotId: null };
    this.version = 0;
    this.orders = [];
    this.latestOrder = null;
    this.category = SHOP.categories[0];
    this.deliveryPin = "";
    // One card per item code; the chosen pack (product code) per item.
    this.cards = new Map();
    this.packChoice = {};
    this.now = undefined;
  }

  // ---------- reads ----------

  /**
   * Plain JSON copy of everything the page shows: the catalog with unit prices and stock,
   * the cart with its version, lines and fees, the slots on offer and the chosen one, the
   * latest order, and the page's facts. No other visitor's data.
   */
  getState() {
    const quote = ShopRules.cartQuote(this.cart);
    return {
      shop: SHOP.name,
      priceDate: SHOP.priceDate,
      items: ShopRules.itemCodes(),
      categories: SHOP.categories.map((c) => ({ id: c, label: CATEGORIES[c] })),
      products: SHOP.products.map(ShopRules.describeProduct),
      cart: {
        lines: quote.lines,
        count: quote.count,
        itemsTotal: quote.itemsTotal,
        deliveryFee: quote.deliveryFee,
        deliveryNote: quote.deliveryNote,
        minimumOrder: quote.minimumOrder,
        shortfall: quote.shortfall,
        packing: quote.packing,
        total: quote.total,
        slotId: this.cart.slotId,
        slot: this.cart.slotId ? ShopRules.slot(this.cart.slotId, this.now)?.label || null : null,
      },
      slots: ShopRules.slots(this.now),
      clock: { ...DemoClock.now(), stamp: DemoClock.stamp() },
      version: this.version,
      latestOrder: this.latestOrder ? { ...this.latestOrder } : null,
      pageFacts: ShopPage.pageFacts(),
    };
  }

  static pageFacts() {
    return ShopRules.facts(new URL("./index.html", document.URL).href);
  }

  quoteItems(input) {
    return ShopRules.quoteItems({ ...input, now: this.now });
  }

  checkDelivery(pin, needBy) {
    return ShopRules.checkDelivery(pin, this.now, needBy);
  }

  // ---------- writes ----------

  /**
   * Set product counts in the cart. Checks every change first and changes nothing when
   * one is refused.
   */
  setCart(changes) {
    const check = ShopRules.checkCart(this.cart.items, Array.isArray(changes) ? changes : []);
    if (!check.ok) {
      return check;
    }
    this.cart.items = check.items;
    this.version += 1;
    ShopPage.clearMessage("order-error");
    this.render();
    const quote = ShopRules.cartQuote(this.cart);
    return { ok: true, cart: { lines: quote.lines, count: quote.count, itemsTotal: quote.itemsTotal, deliveryFee: quote.deliveryFee, deliveryNote: quote.deliveryNote, shortfall: quote.shortfall, packing: quote.packing, total: quote.total }, version: this.version };
  }

  /** Choose a delivery slot from the ones on offer now. */
  chooseSlot(slotId) {
    const slot = ShopRules.slot(slotId, this.now);
    if (!slot) {
      return { ok: false, reason: "That slot is not on offer now. Check the slots again.", field: "slotId" };
    }
    this.cart.slotId = slot.id;
    this.version += 1;
    ShopPage.clearMessage("order-error");
    this.render();
    return { ok: true, slot: slot, version: this.version };
  }

  /**
   * Read-only check for placing the order. The page's form, the confirmation dialog and
   * placeOrder all call it.
   */
  checkOrder(args) {
    if (args.expectedVersion !== this.version) {
      return { ok: false, reason: "The cart changed since you last saw it. Read the cart and total again.", field: "expectedVersion" };
    }
    return ShopRules.checkOrder(this.cart, args, this.now);
  }

  /** Place the demo order for the cart and slot. Irreversible. */
  placeOrder(args) {
    const check = this.checkOrder(args);
    if (!check.ok) {
      return check;
    }
    const q = check.quote;
    const order = {
      orderCode: `${ORDER_PREFIX}-${String(2041 + this.orders.length * 53)}`,
      lines: q.lines.map((l) => ({ product: l.product, name: l.name, pack: l.pack, count: l.count, lineTotal: l.lineTotal })),
      itemsTotal: q.itemsTotal,
      deliveryFee: q.deliveryFee,
      packing: q.packing,
      total: q.total,
      totalPaise: q.totalPaise,
      slot: `${check.slot.label}${check.slot.day === "tomorrow" ? "" : " today"}`,
      name: check.name,
      phone: check.phone,
      address: check.address,
      pin: check.pin,
      payment: "Cash or UPI on delivery (demo: nothing is charged)",
      status: "Demo order placed",
      nextSteps: [
        `We pack your order for the ${check.slot.label} slot. Pay ${q.total} on delivery (demo: nothing is charged, nothing is delivered).`,
        `Anything that runs out before packing is refunded on the spot. Questions: ${SHOP.support.phone}.`,
      ],
    };
    this.orders.push(order);
    this.latestOrder = order;
    this.cart = { items: {}, slotId: null };
    this.version += 1;
    ShopPage.clearMessage("order-error");
    this.render();
    return { ok: true, ...order, version: this.version };
  }

  // ---------- rendering ----------

  static clearMessage(id) {
    const node = byId(id);
    if (node) {
      node.textContent = "";
      node.hidden = true;
    }
  }

  render() {
    this.renderCards();
    this.renderCart();
    this.renderSlots();
    this.renderLatestOrder();
  }

  renderTabs() {
    const tabs = byId("category-tabs");
    const buttons = [];
    for (const category of SHOP.categories) {
      const button = el("button", category === this.category ? "tab is-active" : "tab", CATEGORIES[category]);
      button.type = "button";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", category === this.category ? "true" : "false");
      button.addEventListener("click", ShopPage.onTab);
      buttons.push(button);
    }
    tabs.replaceChildren(...buttons);
  }

  renderProducts() {
    const grid = byId("product-grid");
    const cards = [];
    this.cards.clear();
    const groups = new Map();
    for (const product of SHOP.products.filter((p) => ITEM_BY_CODE[p.item].category === this.category)) {
      if (!groups.has(product.item)) groups.set(product.item, []);
      groups.get(product.item).push(product);
    }
    for (const [item, products] of groups) {
      const first = products[0];
      const d = ShopRules.describeProduct(first);
      const card = el("article", "product");
      card.id = `product-${item}`;
      const head = el("div", "product-head");
      const names = el("div");
      const title = el("h3", "product-name", d.name);
      names.append(title);
      if (d.brand && d.brand !== "Loose") names.append(el("p", "product-meta", d.brand)); // "Loose" is how most of it is sold: it tells nobody anything
      head.append(art(pictureOf(item)), names);
      const body = el("div", "product-body");
      card.append(head, body);
      cards.push(card);
      this.cards.set(item, { card, body, products, title });
    }
    grid.replaceChildren(...cards);
    this.renderCards();
  }

  /** The chosen pack for an item: the one in the cart, else the pack picked, else the first. */
  chosenProduct(item, products) {
    const inCart = products.find((p) => this.cart.items[p.code]);
    if (inCart) return inCart;
    return products.find((p) => p.code === this.packChoice[item]) || products[0];
  }

  /** The pack chips, price row, stock pill and the add button or stepper on each visible card. */
  renderCards() {
    for (const [item, { card, body, products, title }] of this.cards) {
      const product = this.chosenProduct(item, products);
      const d = ShopRules.describeProduct(product);
      const count = this.cart.items[product.code] || 0;
      const children = [];
      if (products.length > 1) {
        const packs = el("div", "packs");
        // One card can hold different products of the same item (toned and full cream milk): each
        // pack then says which it is, and "better value" compares packs of the same product only.
        const mixed = new Set(products.map((p) => p.name)).size > 1;
        if (mixed && title) title.textContent = d.name;
        let value = null;
        for (const p of products) {
          const inStock = products.filter((q) => q.stock !== "out" && q.name === p.name);
          const best = inStock.length > 1 ? inStock.reduce((a, b) => (ShopRules.unitPricePaise(b) < ShopRules.unitPricePaise(a) ? b : a)) : null;
          const worst = inStock.length > 1 ? inStock.reduce((a, b) => (ShopRules.unitPricePaise(b) > ShopRules.unitPricePaise(a) ? b : a)) : null;
          const dp = ShopRules.describeProduct(p);
          const chip = el("button", `pack${p.code === product.code ? " is-on" : ""}${p.stock === "out" ? " is-out" : ""}`);
          chip.type = "button";
          chip.dataset.item = item;
          chip.dataset.product = p.code;
          chip.setAttribute("aria-pressed", p.code === product.code ? "true" : "false");
          chip.addEventListener("click", ShopPage.onPack);
          chip.append(el("b", null, mixed ? `${dp.pack} · ${p.name}` : dp.pack), el("small", null, dp.unitPrice));
          if (best && worst && p.code === best.code && ShopRules.unitPricePaise(worst) > ShopRules.unitPricePaise(best)) {
const saves = `${rupees(Math.round(ShopRules.unitPricePaise(worst) - ShopRules.unitPricePaise(best)))}${ShopRules.unitPriceText(p).replace(/^[^/]*/, "")}`;
            chip.dataset.best = "true";
            value = el("p", "pack-value", `${dp.pack} is better value, saves ${saves}`);
          }
          packs.append(chip);
        }
        children.push(packs);
        if (value) children.push(value);
      } else {
        // "1 kg · ₹32/kg" would say the price twice.
        const line = el("p", "product-meta pack-line", d.pack);
        if (!/^1 (kg|L)$/.test(d.pack)) line.append(" · ", el("span", "product-unit", d.unitPrice));
        children.push(line);
      }
      const price = el("p", "product-price");
      price.append(el("span", "product-amount", d.price));
      if (d.mrp) price.append(el("s", "product-mrp", `MRP ${d.mrp}`));
      // "In stock" is what a price means; only a card that is running low, or out, says more.
      if (d.stock !== "in") price.append(el("span", `pill pill-${d.stock}`, d.stockLabel));
      // A note that only names the wrapper (cup, jar, pouch) is left to the assistant.
      if (d.notes && /[\s\d]/.test(d.notes) && !d.notes.includes(d.unitPrice)) children.push(el("p", "product-notes", d.notes));
      const foot = el("div", "product-foot");
      foot.append(price);
      const controls = el("div", "product-controls");
      controls.id = `controls-${product.code}`;
      if (product.stock === "out") {
        const button = el("button", "btn btn-ghost-dark", "Out today");
        button.type = "button";
        button.disabled = true;
        controls.append(button);
      } else if (!count) {
        const button = el("button", "btn btn-primary add", "Add");
        button.type = "button";
        button.dataset.product = product.code;
        button.dataset.delta = "1";
        button.addEventListener("click", ShopPage.onStep);
        controls.append(button);
      } else {
        controls.append(ShopPage.stepper(product.code, product.name, count));
      }
      foot.append(controls);
      children.push(foot);
      body.replaceChildren(...children);
      card.className = products.some((p) => this.cart.items[p.code]) ? "product in-cart" : "product";
    }
  }

  /** A − count + stepper for one product. */
  static stepper(code, name, count, small) {
    const box = el("div", small ? "stepper stepper-sm" : "stepper");
    const minus = el("button", "step", "−");
    minus.type = "button";
    minus.setAttribute("aria-label", `One less ${name}`);
    minus.dataset.product = code;
    minus.dataset.delta = "-1";
    minus.addEventListener("click", ShopPage.onStep);
    const plus = el("button", "step", "+");
    plus.type = "button";
    plus.setAttribute("aria-label", `One more ${name}`);
    plus.dataset.product = code;
    plus.dataset.delta = "1";
    plus.addEventListener("click", ShopPage.onStep);
    box.append(minus, el("span", "step-count", count), plus);
    return box;
  }

  /**
   * After a press on Add, − or +: the card's button and the stepper turn into each other (the page has already drawn
   * the new one), and a keyboard keeps its place, on the button that now does the same job.
   */
  static morph({ region, code, delta, width, focused }) {
    const now = region?.querySelector?.(`[data-product="${code}"][data-delta="${delta}"]`) || region?.querySelector?.(`[data-product="${code}"][data-delta="1"]`);
    if (!now) return;
    if (focused) now.focus({ preventScroll: true });
    if (Motion.reduced()) return;
    const stepper = now.closest(".stepper");
    const count = stepper?.querySelector(".step-count");
    if (width && stepper && !stepper.classList.contains("stepper-sm") && count.textContent === "1" && delta > 0) {
      // Add folds down to the stepper's width, then hands over to it.
      const fold = el("span", "add-fold");
      fold.setAttribute("aria-hidden", "true");
      const to = stepper.offsetWidth;
      fold.style.width = `${to}px`;
      stepper.parentElement.append(fold);
      fold.animate([{ transform: `scaleX(${width / to})` }, { transform: "none" }], { duration: Motion.dur.smooth, easing: Motion.ease.spring });
      fold.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: Motion.dur.smooth }).finished.catch(() => {}).then(() => fold.remove());
      for (const [step, x] of [[stepper.firstElementChild, 10], [stepper.lastElementChild, -10]]) step.animate([{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], { duration: Motion.dur.base, delay: 120, easing: Motion.ease.enter, fill: "backwards" });
    } else if (width && now.classList.contains("add")) {
      // The last one is taken out: the stepper opens back up into Add.
      now.animate([{ clipPath: `inset(0 ${Math.max(0, now.offsetWidth - width)}px 0 0 round 22px)` }, { clipPath: "inset(0 0 0 0 round 22px)" }], { duration: Motion.dur.base, easing: Motion.ease.enter });
    } else {
      Motion.bump(count);
    }
  }

  renderCart() {
    const quote = ShopRules.cartQuote(this.cart);
    byId("cart-badge").textContent = quote.count ? `${quote.count} · ${quote.total}` : "Cart";
    const lines = byId("cart-lines");
    const receipt = byId("cart-receipt");
    const button = byId("order-submit");
    const panel = byId("checkout-panel");
    const bar = byId("cart-bar");
    const slotBox = byId("slot-box");
    if (slotBox) slotBox.hidden = !quote.lines.length;
    if (!quote.lines.length) {
      const empty = el("div", "cart-empty");
      empty.append(art(EMPTY_ART, "cart-empty-art"), el("p", "cart-empty-hint", "Your cart is empty. Add something from today's prices."));
      lines.replaceChildren(empty);
      receipt.replaceChildren();
      receipt.hidden = true;
      this.stopSettle?.();
      this.stopFill?.();
      this.settled = new Set();
      this.barAt = { full: 0, unlocked: false };
      button.disabled = true;
      if (panel) panel.hidden = true;
      if (bar) { bar.hidden = true; bar.replaceChildren(); }
      if (typeof document !== "undefined" && document.body && document.body.classList) document.body.classList.remove("has-cart-bar");
      return;
    }
    const list = el("ul", "cart-list");
    for (const line of quote.lines) {
      const row = el("li", "cart-line");
      const text = el("div");
      text.append(el("span", "cart-name", `${line.name}`), el("span", "cart-meta", `${line.pack} × ${line.count} · ${line.unitPrice}`));
      const controls = el("div", "cart-controls");
      controls.append(ShopPage.stepper(line.product, line.name, line.count, true));
      row.append(art(pictureOf(line.item), "cart-art"), text, controls, el("span", "cart-amount", line.lineTotal));
      list.append(row);
    }
    lines.replaceChildren(list);
    this.settleLines(list, quote.lines);
    const children = [];
    this.stopFill?.();
    this.stopFill = null;
    const freeOver = SHOP.delivery.freeOver || 0;
    let fillBar = null;
    if (freeOver) {
      const unlocked = !quote.freeDeliveryGapPaise && !quote.deliveryFeePaise;
      const progress = el("div", unlocked ? "progress is-unlocked" : "progress");
      const label = el("span");
      if (unlocked) label.append(art(ICON_RIBBON, "progress-icon"), el("span", null, " Free delivery unlocked"));
      else label.append(el("span", null, `Add ${rupees(quote.freeDeliveryGapPaise)} more for free delivery`));
      const track = el("div", "progress-track");
      const fill = el("div", "progress-fill");
      const full = Math.min(100, Math.round((quote.itemsTotalPaise / freeOver) * 100));
      fill.style.transform = `translateX(${full - 100}%)`;
      track.append(fill);
      progress.append(label, track);
      children.push(progress);
      fillBar = () => this.fillBar(progress, fill, full, unlocked);
    }
    const dl = el("dl", "receipt");
    const rows = [["Items", quote.itemsTotal]];
    if (quote.savedVsMrp) rows.push(["You save vs MRP", quote.savedVsMrp]);
    rows.push(["Delivery", quote.deliveryFeePaise ? quote.deliveryFee : "Free"]);
    if (quote.packing) rows.push(["Packing", quote.packing]);
    rows.push(["Total", quote.total]);
    for (const [label, value] of rows) {
      const cls = label === "Total" ? "receipt-total" : label === "Delivery" && value === "Free" ? "is-free" : null;
      dl.append(el("dt", label === "Total" ? "receipt-total" : null, label), el("dd", cls, value));
    }
    children.push(dl);
    if (quote.belowMinimum) {
      const topup = el("div", "topup");
      topup.append(el("p", "topup-title", `Add ${quote.shortfall} more to order`), el("p", "topup-sub", `${SHOP.name} needs ${quote.minimumOrder} to deliver. Any of these fills the gap:`));
      const picks = ShopRules.topUpSuggestions(this.cart, quote.shortfallPaise);
      if (picks.length) {
        const list = el("ul", "topup-list");
        for (const pick of picks) {
          const row = el("li", "topup-item");
          const text = el("span", "topup-text");
          text.append(el("b", null, pick.name), el("small", null, `${pick.pack} · ${pick.price}`));
          const add = el("button", "btn btn-outline btn-sm", "Add");
          add.type = "button";
          add.dataset.product = pick.code;
          add.dataset.delta = "1";
          add.setAttribute("aria-label", `Add ${pick.name} ${pick.pack} for ${pick.price}`);
          add.addEventListener("click", ShopPage.onStep);
          row.append(art(pictureOf(pick.item), "topup-art"), text, add);
          list.append(row);
        }
        topup.append(list);
      }
      children.push(topup);
    } else if (!freeOver && !quote.deliveryFeePaise) {
      children.push(el("p", "quote-good", quote.deliveryNote));
    }
    receipt.replaceChildren(...children);
    receipt.hidden = false;
    fillBar?.();
    button.disabled = quote.belowMinimum;
    if (panel) panel.hidden = false;
    if (bar) {
      const arriving = bar.hidden;
      bar.hidden = false;
      const text = el("div");
      text.append(el("b", null, quote.total), el("small", null, `${quote.count} item${quote.count === 1 ? "" : "s"} · ${quote.deliveryFeePaise ? `${quote.deliveryFee} delivery` : "free delivery"}`));
      const go = el("a", "btn btn-accent btn-sm", quote.belowMinimum ? `Add ${quote.shortfall} more` : "Go to cart");
      go.href = "#cart";
      bar.replaceChildren(text, go);
      if (arriving) Motion.spring(bar, [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }]);
      if (typeof document !== "undefined" && document.body && document.body.classList) document.body.classList.add("has-cart-bar");
    }
  }

  /** Lines new to the cart settle in, 40 ms apart, once the cart is on screen: one from "Add", or a whole handed-over basket. */
  settleLines(list, lines) {
    this.stopSettle?.();
    const here = new Set(lines.map((line) => line.product));
    for (const code of this.settled) if (!here.has(code)) this.settled.delete(code);
    const fresh = lines.map((line, i) => [line.product, list.children[i]]).filter(([code]) => !this.settled.has(code));
    if (!fresh.length) return;
    const wait = this.handedOver ? 260 : 0; // after the page's own cross-fade
    this.stopSettle = Motion.whenSeen(list, fresh.map(([, row], i) => [row, [{ opacity: 0, transform: "translateY(-12px)" }, { opacity: 1, transform: "none" }], { duration: Motion.dur.spring, easing: Motion.ease.spring, delay: wait + Motion.staggerAt(i) }]), () => {
      for (const [code] of fresh) this.settled.add(code);
      this.handedOver = false;
    });
  }

  /** The free-delivery bar fills from where you last saw it; reaching the end earns one pulse. */
  fillBar(progress, fill, full, unlocked) {
    const from = this.barAt;
    const pulse = unlocked && !from.unlocked;
    if (from.full === full && !pulse) { this.barAt = { full, unlocked }; return; }
    this.stopFill = Motion.whenSeen(progress, [[fill, [{ transform: `translateX(${from.full - 100}%)` }, { transform: `translateX(${full - 100}%)` }], { duration: Motion.dur.smooth, easing: Motion.ease.standard }]], () => {
      this.barAt = { full, unlocked };
      if (pulse && Motion.motionOK()) progress.classList.add("is-pulse");
    });
  }

  renderSlots() {
    const box = byId("slot-list");
    const slots = ShopRules.slots(this.now);
    this.renderPromise(slots);
    if (!slots.length) {
      box.replaceChildren(el("p", "muted", "No more slots today. Order again in the morning."));
      return;
    }
    const children = [];
    for (const slot of slots) {
      const label = el("label", slot.id === this.cart.slotId ? "slot is-chosen" : "slot");
      const input = el("input");
      input.type = "radio";
      input.name = "slot";
      input.value = slot.id;
      input.checked = slot.id === this.cart.slotId;
      input.addEventListener("change", ShopPage.onSlot);
      label.append(input, el("span", "slot-label", slot.label), el("span", "slot-day", slot.day));
      children.push(label);
    }
    // The list is drawn again on every change. A visitor who picked a slot with the keyboard stays on it.
    const held = document.activeElement && document.activeElement.name === "slot" ? document.activeElement.value : null;
    box.replaceChildren(...children);
    if (held !== null) {
      const again = children.map((label) => label.children[0]).find((input) => input && input.value === held);
      if (again && again.focus) again.focus({ preventScroll: true });
    }
  }

  /** The facts under the hero, from the slots on offer now. */
  renderPromise(slots) {
    const facts = byId("hero-facts");
    if (facts) {
      facts.replaceChildren(...heroFacts(slots).flatMap(({ label, value, cls }) => [el("dt", null, label), el("dd", cls || null, value)]));
    }
  }

  renderLatestOrder() {
    const box = byId("order-result");
    const order = this.latestOrder;
    if (!order) {
      box.hidden = true;
      box.replaceChildren();
      return;
    }
    const cartNote = byId("cart-note");
    if (cartNote) { cartNote.hidden = true; cartNote.textContent = ""; }
    if (this.printed === order.orderCode) return; // it is on the page already, and it prints once
    this.printed = order.orderCode;
    box.hidden = false;
    const stamp = el("span", "order-stamp");
    stamp.append(art(ICON_CHECK, "stamp-icon"), el("span", null, `Order placed · ${order.slot.replace(/ today$/, "")}`));
    const items = el("ul", "lines");
    order.lines.forEach((line) => {
      const row = el("li", "line");
      const name = el("span");
      name.append(el("span", "line-name", line.name), el("span", "line-meta", ` · ${line.pack} × ${line.count}`));
      row.append(name, el("span", "line-amount", line.lineTotal));
      items.append(row);
    });
    const dl = el("dl", "receipt");
    const rows = [["Items", order.itemsTotal], ["Delivery", order.deliveryFee === "₹0" ? "Free" : order.deliveryFee]];
    if (order.packing && order.packing !== "₹0") rows.push(["Packing", order.packing]);
    rows.push(["Slot", order.slot], ["To", `${order.address}, ${order.pin}`], ["Total on delivery", order.total]);
    for (const [label, value] of rows) {
      const total = label === "Total on delivery";
      dl.append(el("dt", total ? "receipt-total" : null, label), el("dd", total ? "receipt-total" : value === "Free" ? "is-free" : null, value));
    }
    const steps = el("ul", "order-next");
    for (const step of order.nextSteps) steps.append(el("li", null, step));
    box.replaceChildren(stamp, el("h3", null, "Thank you, your order is in"), el("p", "order-code", `Order ${order.orderCode} · ${order.payment}`), items, dl, steps);
    if (SHOP.thanks) box.append(el("p", "order-thanks", SHOP.thanks));
    this.printOrder(box, stamp, [...box.children].flatMap((node) => (node === stamp ? [] : node === items ? [...items.children] : node === dl ? [...dl.children] : [node])));
  }

  /** The confirmation prints a line at a time where you can see it, and the stamp lands last. */
  printOrder(box, stamp, parts) {
    let line = -1;
    const at = parts.map((node) => { if (node.tagName !== "DD") line += 1; return line; }); // a label and its amount are one line
    const step = Math.min(Motion.stagger * 2, 1100 / (line + 1));
    Motion.whenSeen(box, [
      ...parts.map((node, i) => [node, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: Motion.dur.quick, delay: 120 + at[i] * step }]),
      [stamp, [{ opacity: 0, transform: "scale(1.2)" }, { opacity: 1, transform: "none" }], { duration: Motion.dur.spring, delay: 240 + line * step, easing: Motion.ease.spring }],
    ]);
  }

  static renderDelivery(result) {
    const box = byId("delivery-result");
    box.hidden = false;
    if (!result.ok) {
      box.className = "check-result is-bad";
      box.replaceChildren(el("p", null, result.reason));
      return;
    }
    box.className = result.deliverable ? "check-result is-good" : "check-result is-bad";
    const children = [el("p", "check-title", result.deliverable ? `Yes, we deliver to ${result.area}.` : `Sorry, not to ${result.area}.`)];
    if (result.deliverable) {
      children.push(el("p", null, result.slots.length ? `Slots now: ${result.slots.map((s) => s.label).join(", ")}.` : "No more slots today."));
    }
    children.push(el("p", "small", result.note));
    box.replaceChildren(...children);
  }

  renderFacts() {
    const facts = ShopPage.pageFacts();
    byId("shop-address").textContent = facts.address;
    byId("delivery-terms").textContent = facts.delivery;
    byId("delivers-to").textContent = facts.deliversTo;
    byId("support-phone").textContent = facts.supportPhone;
    byId("support-hours").textContent = facts.supportHours;
    byId("policies-list").replaceChildren(...facts.policies.map((line) => el("li", null, line)));
  }

  /**
   * A cart handed over by a basket site in the URL hash, "#cart=onion:2kg,tomato:1kg,mint:x1":
   * item codes and quantities only, never personal data. Returns the cart changes (the
   * cheapest pack per quantity, as quote_items would choose) and the items it could not fill.
   */
  static cartFromHash(hash) {
    const match = /[#&]cart=([^&]*)/.exec(String(hash || ""));
    const changes = [];
    const skipped = [];
    if (!match) return { changes, skipped };
    for (const part of decodeURIComponent(match[1]).split(",").filter(Boolean).slice(0, 40)) {
      const [item, qtyText] = part.split(":");
      const info = ITEM_BY_CODE[item];
      const pieces = /^x(\d{1,3})$/.exec(qtyText || "");
      const measure = /^(\d+(?:\.\d+)?)(kg|g|l|ml)$/i.exec(qtyText || "");
      if (!info || (!pieces && !measure)) { skipped.push(part); continue; }
      const base = pieces ? Number(pieces[1]) : toBaseUnits(Number(measure[1]), measure[2].toLowerCase(), info.baseUnit);
      const best = Number.isFinite(base) && base > 0 ? ShopRules.bestPack(item, base) : null;
      if (!best) { skipped.push(part); continue; }
      changes.push({ product: best.product.code, count: Math.min(best.count, 20) });
    }
    return { changes, skipped };
  }

  /** Fill the cart from the URL hash, and say so above the cart. */
  applyCartHash(hash) {
    const handed = ShopPage.cartFromHash(hash);
    if (!handed.changes.length && !handed.skipped.length) return null;
    const result = handed.changes.length ? this.setCart(handed.changes) : { ok: false, reason: "Nothing in the handed-over cart could be filled." };
    const note = byId("cart-note");
    if (note) {
      note.hidden = false;
      note.textContent = result.ok
        ? `Your basket from CornerNet is in the cart: ${handed.changes.length} item${handed.changes.length === 1 ? "" : "s"}.${handed.skipped.length ? ` Could not fill: ${handed.skipped.join(", ")}.` : ""} Check it, pick a slot and type your address below.`
        : result.reason;
    }
    return result;
  }

  // ---------- page handlers (focus and form resets live here, not in operations) ----------

  static onTab(event) {
    ShopPage.page.category = event.currentTarget.dataset.category;
    ShopPage.page.renderTabs();
    ShopPage.page.renderProducts();
  }

  static onPack(event) {
    const { item, product } = event.currentTarget.dataset;
    ShopPage.page.packChoice[item] = product;
    ShopPage.page.renderCards();
    // Picking the smaller pack makes the better-value pack glow once, with its saving.
    const entry = ShopPage.page.cards.get(item);
    const valueChip = entry?.body?.querySelector?.(".pack[data-best]");
    if (valueChip && valueChip.dataset.product !== product) Motion.glow(valueChip);
  }

  static onStep(event) {
    const button = event.currentTarget;
    const code = button.dataset.product;
    const delta = Number(button.dataset.delta);
    const count = (ShopPage.page.cart.items[code] || 0) + delta;
    // Measure the item's illustration before the cart re-renders the card (the node is replaced).
    const source = button.closest?.(".product, .topup-item");
    const picture = delta > 0 ? source?.querySelector?.(".product-art, .topup-art") : null;
    const fromRect = picture?.getBoundingClientRect?.();
    const region = button.closest?.("#product-grid, #cart-lines, #cart-receipt");
    const width = button.closest?.(".product") ? (button.closest(".stepper") || button).offsetWidth : 0;
    const focused = document.activeElement === button;
    const result = ShopPage.page.setCart([{ product: code, count: Math.max(0, count) }]);
    if (!result.ok) {
      byId("cart-receipt").prepend(el("p", "quote-warning", result.reason));
      return;
    }
    ShopPage.morph({ region, code, delta, width, focused });
    if (picture) {
      // The item's illustration arcs into the cart (on a phone, the bar at the foot of the screen) and its count bumps.
      const bar = byId("cart-bar");
      const cart = bar?.offsetHeight ? bar.querySelector("b") : byId("cart-badge");
      if (cart) Motion.fly(picture, cart, { duration: 620, shrink: 0.3, fromRect, onLand: () => Motion.bump(cart.isConnected ? cart : bar.querySelector("b")) });
    }
  }

  static onSlot(event) {
    ShopPage.page.chooseSlot(event.currentTarget.value);
  }

  static onDelivery(event) {
    event.preventDefault();
    const pin = byId("delivery-pin").value;
    ShopPage.page.deliveryPin = pin;
    const result = ShopPage.page.checkDelivery(pin);
    ShopPage.renderDelivery(result);
    if (result.ok && result.deliverable && /^\d{6}$/.test(pin.trim())) {
      byId("order-pin").value = pin.trim();
    }
  }

  static onOrder(event) {
    event.preventDefault();
    const result = ShopPage.page.placeOrder({
      name: byId("order-name").value,
      phone: byId("order-phone").value,
      address: byId("order-address").value,
      pin: byId("order-pin").value,
      expectedVersion: ShopPage.page.version,
    });
    const error = byId("order-error");
    if (!result.ok) {
      error.textContent = result.reason;
      error.hidden = false;
      const field = { name: "order-name", phone: "order-phone", address: "order-address", pin: "order-pin" }[result.field];
      if (field) {
        byId(field).focus();
      } else if (/slot/i.test(String(result.field || ""))) {
        // "Choose a delivery slot": go to the slots, not back to a field that is already right.
        const first = byId("slot-list").querySelector ? byId("slot-list").querySelector("input[name=slot]") : null;
        if (first) first.focus();
      }
      return;
    }
    byId("order-form").reset?.();
    byId("order-result").focus?.();
  }

  static start() {
    const page = new ShopPage();
    ShopPage.page = page;
    DemoClock.mount(byId("demo-clock"), Motion.tick);
    Motion.parallax(byId("product-grid"), ".product", ".product-art svg");
    // The phone's bar says "Go to cart": it steps aside while the cart is on screen, or it would sit on the order button.
    if (typeof IntersectionObserver !== "undefined") new IntersectionObserver(([cart]) => document.body.classList.toggle("at-cart", cart.isIntersecting), { rootMargin: "0px 0px -84px 0px" }).observe(byId("cart"));
    DemoClock.onChange(() => page.render());
    page.renderTabs();
    page.renderProducts();
    page.renderFacts();
    page.render();
    byId("delivery-form").addEventListener("submit", ShopPage.onDelivery);
    byId("order-form").addEventListener("submit", ShopPage.onOrder);
    if (typeof window !== "undefined" && window.location && window.location.hash) {
      // Handed over from CornerNet: one cross-fade to the filled cart, then its items settle in. (A View Transition
      // between the two pages is not possible: they are different sites, and the shop opens in its own tab.)
      const arrive = () => {
        page.handedOver = true;
        const handed = page.applyCartHash(window.location.hash);
        if (handed && handed.ok) byId("cart")?.scrollIntoView?.({ block: "start", behavior: "instant" });
      };
      if (/[#&]cart=/.test(window.location.hash)) Motion.crossfade(arrive, byId("top"));
    }
    return page;
  }
}

ShopPage.start();
