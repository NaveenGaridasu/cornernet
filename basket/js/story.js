// The home page's presentation layer: the drawings, the one reveal,
// and the hovers that explain the lane and the two receipts. No numbers are computed here, and
// the list, board, assistant and receipt sections are untouched.
//
// Motion rule: the page is complete as written (the build puts the drawings in the HTML), so it is
// right with scripts off, before any scrolling, for a screen reader and under reduced motion. With
// scripts on, a block marked .reveal plays one short rise the first time 40% of it is on screen, and
// its parts may follow in a short sequence (styles.css); each plays once and then stays. The hero's
// words rise and its numbers count up once on arrival, and the promises band runs slowly sideways.
// The one thing tied to the scroll position is the pinned "How it works" story (how-story.js).
import { lane, ledger, stillLife, street, problemIcon, wordmark } from "./scenes.js";
import { startHowStory } from "./how-story.js";

const byId = (id) => document.getElementById(id);
const media = (q) => typeof matchMedia === "function" && matchMedia(q).matches;
const scrollBehaviour = () => (media("(prefers-reduced-motion: reduce)") ? "auto" : "smooth");

/** The build writes each drawing into its mount; this only fills one that is still empty (the unbuilt page). */
function mountScenes() {
  const mounts = { "hero-scene": lane, "cta-scene": stillLife, "story-scene": ledger, "uses-scene": street, "footer-wordmark": wordmark };
  for (const [id, draw] of Object.entries(mounts)) {
    const node = byId(id);
    if (node && !node.querySelector("svg")) node.innerHTML = draw();
  }
  for (const node of document.querySelectorAll(".problem-art[data-icon]")) {
    if (!node.querySelector("svg")) node.innerHTML = problemIcon(node.dataset.icon);
  }
}

/**
 * The reveal. A .reveal block waits (hidden) only once this script has marked the page, and
 * rises into place the first time 40% of it is on screen (for a block taller than the screen: once
 * it fills 40% of the screen). Each plays once. Reduced motion, or a browser without
 * IntersectionObserver, skips the waiting state altogether.
 */
function revealOnScroll() {
  const root = document.documentElement;
  const targets = [...document.querySelectorAll(".reveal, [data-play]")]; // [data-play]: never hidden, only told when to play
  if (!("IntersectionObserver" in window) || media("(prefers-reduced-motion: reduce)")) return;
  const seen = (entry) => entry.isIntersecting && (entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= innerHeight * 0.4);
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!seen(entry)) continue;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
  root.classList.add("has-reveal");
  for (const t of targets) io.observe(t);
}

/**
 * The lane drawing answers the pointer: hovering a numbered tag, a shopfront or its legend line
 * lights that shop and dims the others; clicking jumps to the shop's card in the intro.
 */
function laneHover() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const parts = [...hero.querySelectorAll(".lane-shop, .scene-tag, .legend-shop")];
  const hot = (n) => {
    hero.classList.toggle("has-hot", Boolean(n));
    for (const part of parts) part.classList.toggle("is-hot", Boolean(n) && part.dataset.shop === n);
  };
  // What each shop answered for the example list, shown on its shopfront. The hero demo's own numbers.
  const SLIPS = {
    "01": { name: "Ravi Kirana Stores", asked: "Asked about 5 items · saw PIN area only", rows: [["Dal, rice, eggs", "₹476"], ["Onion, potato", "₹46 less next door"]], foot: "Delivery free over ₹399 · 2–4 pm", verdict: "In the split · ₹476", used: true },
    "02": { name: "Green Leaf Vegetables", asked: "Asked about 4 items · saw PIN area only", rows: [["Onion, tomato, potato", "₹128"], ["Coriander is out: mint instead", "₹12"]], foot: "Delivery free over ₹99 · 5–7 pm", verdict: "In the split · ₹140", used: true },
    "03": { name: "Daily Bake & Dairy", asked: "Asked about 3 items · saw PIN area only", rows: [["Milk, bread", "₹112"], ["Eggs", "₹12 less at Ravi's"], ["Delivery ₹15 + packing ₹5", "₹20"]], foot: "Any half hour · next 2:30 pm", verdict: "In the split · ₹132", used: true },
  };
  const scene = byId("hero-scene");
  const slip = document.createElement("div");
  slip.className = "quote-slip";
  slip.setAttribute("aria-hidden", "true"); // the legend and the receipts below carry the same facts as text
  if (scene) scene.append(slip);
  const row = (cls, a, b) => { const p = document.createElement("p"); p.className = cls; const x = document.createElement("span"); x.textContent = a; p.append(x); if (b) { const y = document.createElement("b"); y.textContent = b; p.append(y); } return p; };
  const showSlip = (n) => {
    const data = SLIPS[n];
    const front = hero.querySelector(`.lane-shop[data-shop="${n}"]`);
    if (!data || !front || !scene || !media("(min-width: 861px)")) { slip.classList.remove("is-on"); return; }
    slip.replaceChildren(row("quote-slip-head", data.name), row("quote-slip-asked", data.asked), ...data.rows.map(([a, b]) => row("quote-slip-row", a, b)), row("quote-slip-foot", data.foot), row(`quote-slip-verdict${data.used ? "" : " is-out"}`, data.verdict));
    const box = scene.getBoundingClientRect();
    const r = front.getBoundingClientRect();
    const width = 300;
    const left = Math.max(0, Math.min(box.width - width, r.left - box.left + r.width / 2 - width / 2));
    slip.style.left = `${left.toFixed(0)}px`;
    slip.style.top = `${(r.top - box.top + r.height * 0.34).toFixed(0)}px`;
    slip.dataset.shop = n;
    slip.classList.add("is-on");
  };
  const baseHot = hot;
  const hotWithSlip = (n) => { baseHot(n); if (n) showSlip(n); else slip.classList.remove("is-on"); };
  for (const part of parts) {
    part.addEventListener("pointerenter", () => hotWithSlip(part.dataset.shop));
    part.addEventListener("pointerleave", () => hotWithSlip(null));
    part.addEventListener("focus", () => hotWithSlip(part.dataset.shop));
    part.addEventListener("blur", () => hotWithSlip(null));
  }
  const go = (n) => {
    const card = document.querySelectorAll("#partner-list > li")[Number(n) - 1];
    if (!card) return;
    card.scrollIntoView({ behavior: scrollBehaviour(), block: "center" });
    card.classList.add("is-flash");
    setTimeout(() => card.classList.remove("is-flash"), 1600);
  };
  for (const part of hero.querySelectorAll(".scene-tag, .legend-shop")) part.addEventListener("click", () => go(part.dataset.shop));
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
    staples: "Dal, rice and eggs cost ₹476 at Ravi's either way.",
    veg: "Onion and potato: ₹140 at Ravi's, ₹94 at Green Leaf. That saves ₹46.",
    tomato: "Only Green Leaf has tomato. ₹34 either way.",
    dairy: "Only Daily Bake has milk and bread. ₹112 either way.",
    coriander: "No shop has coriander today. CornerNet found Green Leaf's mint for ₹12, on top of the same 8 items.",
    delivery: "With all the vegetables in one basket, Green Leaf delivers free. That saves ₹20. Daily Bake's ₹20 is the same either way.",
    same: "The same 8 items cost ₹736 here: ₹66 less than ₹802. Every fee is counted on both sides.",
    ok: "You said OK three times. Each shop got only its own items and your PIN area.",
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
  button.addEventListener("click", () => {
    // Where it can, the new theme opens in a circle from the button itself.
    if (typeof document.startViewTransition !== "function" || media("(prefers-reduced-motion: reduce)")) { flip(); return; }
    const r = button.getBoundingClientRect();
    root.style.setProperty("--tx", `${Math.round(r.left + r.width / 2)}px`);
    root.style.setProperty("--ty", `${Math.round(r.top + r.height / 2)}px`);
    root.classList.add("is-theming");
    document.startViewTransition(flip).finished.finally(() => root.classList.remove("is-theming"));
  });
}

const still = () => !("IntersectionObserver" in window) || media("(prefers-reduced-motion: reduce)");

/**
 * The hero headline arrives a word at a time. Each word is wrapped in two spans; the text, its
 * line break and what a screen reader hears are unchanged. Plays once, on load.
 */
function wordRise() {
  const h1 = byId("hero-heading");
  if (!h1 || still()) return;
  let i = 0;
  for (const node of [...h1.childNodes]) {
    if (node.nodeType !== 3) continue;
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

/**
 * The promises band runs slowly sideways: the list is followed by a copy of itself (hidden from
 * screen readers) and the pair slides by half its width, forever. It stops under the pointer or the
 * keyboard (styles.css). With scripts off or reduced motion the list simply sits, centred.
 */
function marquee() {
  const band = document.querySelector(".claims-band");
  const list = band?.querySelector(".claims");
  if (!band || !list || still()) return;
  const run = document.createElement("div");
  run.className = "claims-run reveal";
  list.classList.remove("reveal", "wrap");
  const copy = list.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  copy.removeAttribute("aria-label");
  list.replaceWith(run);
  run.append(list, copy);
  band.classList.add("is-marquee");
}

function start() {
  mountScenes();
  wordRise();
  countUp();
  marquee();
  revealOnScroll();
  startHowStory();
  laneHover();
  receiptLinks();
  themeToggle();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
