// The home page's presentation layer: the drawings, the one reveal,
// and the hovers that explain the lane and the two receipts. No numbers are computed here, and
// the list, board, assistant and receipt sections are untouched.
//
// Motion rule: the page is complete as written (the build puts the drawings in the HTML), and no block
// is ever hidden to wait for the visitor: it is right with scripts off, before any scrolling, after a
// fast scroll, for a screen reader and under reduced motion. With scripts on, a block marked .reveal
// that comes up from under the screen takes one soft 200 ms step into place (styles.css). The hero's
// words rise once on arrival, and its picture tells its story (hero-story.js), which ends the moment
// the page is scrolled. Nothing is tied to the scroll position. The rules are in design/MOTION.md.
import { laneShop, stillLife, problemIcon, wordmark } from "./scenes.js";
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
  for (const node of document.querySelectorAll(".problem-art[data-icon]")) {
    if (!node.querySelector("svg")) node.innerHTML = problemIcon(node.dataset.icon);
  }
}

/**
 * Arriving. No block ever waits unseen: the page is drawn complete and stays that way. A .reveal block
 * that comes up from under the screen takes one soft step into place (200 ms, styles.css), and only if
 * it is still just a sliver at the bottom edge when the browser tells us. A block that is already on
 * screen (at load, after a fling, after a jump to a section, or coming down from above) is left exactly
 * as it is, so nothing blinks. Each block is looked at once.
 */
function arriveOnScroll() {
  const root = document.documentElement;
  if (!("IntersectionObserver" in window) || Motion.reduced()) return;
  root.classList.add("has-reveal"); // the hero's words rise once, and the closing price tag swings (styles.css)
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
      block.addEventListener("animationend", (event) => { if (event.target === block) block.classList.remove("is-coming"); });
    }
    atLoad = false;
  }, { threshold: 0 });
  for (const block of document.querySelectorAll(".reveal")) io.observe(block);
  // [data-play]: a picture with one small move of its own (the closing bag's price tag swings). It is never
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
  // Pointing at a shop (or tabbing to it) keeps only the lines of the list that shop is asked for.
  const list = document.querySelector(".hero-list");
  const ASKED = { "01": ["toor dal", "rice", "eggs", "onion", "potato"], "02": ["onion", "tomato", "potato", "coriander"], "03": ["milk", "eggs", "bread"] };
  const ask = (names) => {
    list.classList.toggle("is-asking", Boolean(names));
    for (const li of list.querySelectorAll("li")) li.classList.toggle("is-asked", Boolean(names?.includes(li.children[1].textContent)));
  };
  for (const button of document.querySelectorAll(".hero-shop")) {
    const { shop } = button.dataset;
    button.addEventListener("click", () => go(shop));
    if (!list) continue;
    button.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") ask(ASKED[shop]); });
    button.addEventListener("pointerleave", () => ask(null));
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) ask(ASKED[shop]); });
    button.addEventListener("blur", () => ask(null));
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

/** Under a mouse, the pictures on the old-way tiles and the shop cards lean a little towards the pointer. */
function cardDepth() {
  Motion.parallax(document.querySelector(".problem-grid"), "li", ".problem-art svg");
  Motion.parallax(byId("partner-list"), ".partner", ".av");
}

const still = () => !("IntersectionObserver" in window) || Motion.reduced();

/**
 * The hero headline arrives a word at a time. Each word is wrapped in two spans; the text, its
 * line break and what a screen reader hears are unchanged. Plays once, on load.
 */
function wordRise() {
  const h1 = byId("hero-heading");
  if (!h1 || still()) return;
  let i = 0;
  const words = [...h1.childNodes].flatMap((node) => (node.nodeType === 3 ? [node] : [...node.childNodes].filter((n) => n.nodeType === 3)));
  for (const node of words) {
    const frag = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.append(part); continue; }
      const outer = document.createElement("span");
      outer.className = "m-word";
      const inner = document.createElement("span");
      inner.textContent = part;
      inner.style.setProperty("--w", String(i++));
      outer.append(inner);
      frag.append(outer);
    }
    node.replaceWith(frag);
  }
}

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
  wordRise();
  countUp();
  arriveOnScroll();
  startHeroStory();
  heroShops();
  receiptLinks();
  themeToggle();
  cardDepth();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
