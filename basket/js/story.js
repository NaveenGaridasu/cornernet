// The home page's presentation layer: the drawings, the one reveal,
// and the hovers that explain the lane and the two receipts. No numbers are computed here, and
// the list, board, assistant and receipt sections are untouched.
//
// Motion rule: the page is complete as written (the build puts the drawings in the HTML), and no block
// is ever hidden to wait for the visitor: it is right with scripts off, before any scrolling, after a
// fast scroll, for a screen reader and under reduced motion. With scripts on, a block marked .reveal
// that comes up from under the screen settles into place once (gloss.css). The hero's
// words rise once on arrival, its letters turn over (gloss.js), and its picture tells its story (hero-story.js), which ends the moment
// the page is scrolled. Nothing is tied to the scroll position. The rules are in design/MOTION.md.
import { laneShop, stillLife, wordmark } from "./scenes.js";
import { startHeroStory } from "./hero-story.js";
import { startPhoneBar } from "./phone-bar.js";
import { Motion } from "./motion.js";

const byId = (id) => document.getElementById(id);
const SHOP_KIND = { "01": "ravi", "02": "greenleaf", "03": "dailybake" };
const media = (q) => typeof matchMedia === "function" && matchMedia(q).matches;
const scrollBehaviour = () => (Motion.reduced() ? "auto" : "smooth");

/** The build writes each drawing into its mount; this only fills one that is still empty (the unbuilt page). */
function mountScenes() {
  const mounts = { "cta-scene": stillLife, "footer-wordmark": wordmark };
  for (const [id, draw] of Object.entries(mounts)) {
    const node = byId(id);
    if (node && !node.querySelector("svg")) node.innerHTML = draw();
  }
  for (const button of document.querySelectorAll(".hero-shop[data-shop]")) {
    const front = button.querySelector(".hero-front");
    const kind = SHOP_KIND[button.dataset.shop];
    if (front && kind && !front.querySelector("svg")) front.insertAdjacentHTML("afterbegin", laneShop(kind));
  }
}

/**
 * Arriving. No block ever waits unseen: the page is drawn complete and stays that way. A .reveal block
 * that comes up from under the screen settles into place (readable within 200 ms, still within 600, gloss.css), and only if
 * it is still just a sliver at the bottom edge when the browser tells us. A block that is already on
 * screen (at load, after a fling, after a jump to a section, or coming down from above) is left exactly
 * as it is, so nothing blinks. Each block is looked at once.
 */
function arriveOnScroll() {
  const root = document.documentElement;
  if (!("IntersectionObserver" in window) || Motion.reduced()) return;
  root.classList.add("has-reveal"); // the closing call's shopping drops in (lane.css)
  let atLoad = true;
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const block = entry.target;
      io.unobserve(block);
      block.classList.add("is-in");
      const box = entry.boundingClientRect;
      const showing = entry.intersectionRect.height;
      const justComing = box.top > 0 && showing <= Math.min(96, box.height * 0.25);
      if (atLoad || !justComing || Motion.reduced()) continue;
      block.classList.add("is-coming");
      block.addEventListener("animationend", (event) => { if (event.target === block && event.animationName !== "cn-clear") block.classList.remove("is-coming"); });
    }
    atLoad = false;
  }, { threshold: 0 });
  for (const block of document.querySelectorAll(".reveal")) io.observe(block);
  // [data-play]: a picture with one small move of its own (the shopping drops in round the closing card). It is never
  // hidden; it is only told when it is well on screen.
  for (const picture of document.querySelectorAll("[data-play]")) Motion.onceVisible(picture, () => picture.classList.add("is-in"), 0.4);
}

/**
 * The hero's three shop cards are buttons: each takes you to that shop's card in "The shops", which says
 * what it was asked and what it sent.
 */
function heroShops() {
  const go = (n) => {
    const card = document.querySelectorAll("#partner-list > li")[Number(n) - 1];
    if (!card) return;
    card.scrollIntoView({ behavior: scrollBehaviour(), block: "center" });
    card.classList.add("is-flash");
    setTimeout(() => card.classList.remove("is-flash"), 1600);
  };
  // Pointing at a shop (or tabbing to it) keeps only what you buy there: the lines that name it, and its price. (Until
  // Dec 31 it kept everything the shop was asked for, so Rajwada lit an onion marked "Green Leaf".)
  const list = document.querySelector(".hero-list");
  const caption = list?.querySelector("figcaption");
  const buy = document.createElement("span"); // drawn over the caption while a shop is pointed at; the button says the same to a screen reader
  buy.className = "hero-buy";
  buy.setAttribute("aria-hidden", "true");
  caption?.append(buy);
  const pick = (button) => {
    const shop = button?.dataset.shop;
    const lines = [...list.querySelectorAll("li")];
    const mine = lines.filter((li) => shop && li.querySelector(".hero-dot").dataset.shop === shop);
    for (const li of lines) li.classList.toggle("is-picked", mine.includes(li));
    list.classList.toggle("is-picking", mine.length > 0);
    if (!mine.length) return;
    list.style.setProperty("--picked", `var(--shop-${SHOP_KIND[shop]})`);
    buy.textContent = `You buy ${mine.length} at ${button.querySelector(".hero-shop-name").textContent}`;
    const price = document.createElement("b");
    price.textContent = button.querySelector(".hero-shop-price").textContent;
    buy.append(price);
  };
  for (const button of document.querySelectorAll(".hero-shop")) {
    const { shop } = button.dataset;
    button.addEventListener("click", () => go(shop));
    if (!list) continue;
    button.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") pick(button); });
    button.addEventListener("pointerleave", () => pick(null));
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) pick(button); });
    button.addEventListener("blur", () => pick(null));
  }
}

/**
 * The two receipts answer each other: pointing at a line (or tabbing to it) lights the same
 * goods on the other receipt and says what changed between them. Fixed copy, the demo's numbers.
 */
function receiptLinks() {
  const grid = document.querySelector(".split-grid");
  const note = byId("split-note");
  if (!grid || !note) return;
  const NOTES = {
    staples: "Dal, rice and eggs cost ₹476 at Rajwada either way.",
    veg: "Onion and potato: ₹140 at Rajwada, ₹94 at Green Leaf. That saves ₹46.",
    tomato: "Only Green Leaf has tomato. ₹34 either way.",
    dairy: "Only Daily Bake has milk and bread. ₹112 either way.",
    coriander: "No shop has coriander today. CornerNet found Green Leaf's mint for ₹12, on top of the same 8 items.",
    delivery: "With all the vegetables in one basket, Green Leaf delivers free. That saves ₹20. Daily Bake's ₹20 is the same either way.",
    same: "The same 8 items cost ₹736 here: ₹66 less than ₹802. Every fee is counted on both sides.",
  };
  const rows = [...grid.querySelectorAll("[data-link]")];
  const light = (keys) => {
    grid.classList.toggle("has-link", Boolean(keys));
    for (const row of rows) row.classList.toggle("is-linked", Boolean(keys) && row.dataset.link.split(" ").some((k) => keys.includes(k)));
    note.textContent = keys ? keys.map((k) => NOTES[k]).join(" ") : note.dataset.rest;
    note.classList.toggle("is-on", Boolean(keys));
  };
  for (const row of rows) {
    const keys = row.dataset.link.split(" ");
    row.addEventListener("pointerenter", () => light(keys));
    row.addEventListener("pointerleave", () => light(null));
    row.addEventListener("focus", () => light(keys));
    row.addEventListener("blur", () => light(null));
  }
}

/** The header's theme button: light is the default; the choice is kept in this browser only. */
function themeToggle() {
  const button = byId("theme-toggle");
  const root = document.documentElement;
  if (!button) return;
  const label = () => button.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme");
  label();
  const flip = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("cornernet.theme", root.dataset.theme); } catch { /* private mode: the choice lasts for this visit */ }
    label();
  };
  button.addEventListener("click", () => Motion.crossfade(flip, null, "is-theming"));
}

/** Under a mouse, the pictures on the shop and use cards lean a little towards the pointer. */
function cardDepth() {
  Motion.parallax(byId("partner-list"), ".partner", ".av");
  Motion.parallax(document.querySelector(".use-list"), "li", ".tile");
}

const still = () => !("IntersectionObserver" in window) || Motion.reduced();

/** Numbers marked data-count count up from zero once, on load (600 ms). The HTML holds the final number. */
function countUp() {
  if (still()) return;
  for (const node of document.querySelectorAll("[data-count]")) {
    if (node.closest(".hero-stage")) continue; // the hero story rolls its own numbers
    const end = Number(node.dataset.count);
    const prefix = node.dataset.prefix || "";
    if (!Number.isFinite(end)) continue;
    const t0 = performance.now() + 250;
    const tick = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 600));
      node.textContent = `${prefix}${Math.round(end * (1 - (1 - k) ** 3))}`;
      if (k < 1) requestAnimationFrame(tick);
    };
    node.textContent = `${prefix}0`;
    requestAnimationFrame(tick);
  }
}

function start() {
  startPhoneBar();
  mountScenes();
  countUp();
  arriveOnScroll();
  startHeroStory();
  heroShops();
  receiptLinks();
  themeToggle();
  cardDepth();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
