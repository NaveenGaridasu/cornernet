// The home page's scroll story. Mounts the line-art scenes, reveals copy as it comes into
// view, and steps the pinned ledger through its five beats as the visitor scrolls. Everything
// here is presentation: no numbers are computed, and the list, board, assistant and receipt
// sections are untouched. Under prefers-reduced-motion every scene is shown at once.
import { lane, ledger, stillLife, street, problemIcon, wordmark } from "./scenes.js";
import { startScrollFx } from "./scrollfx.js";

const byId = (id) => document.getElementById(id);
const media = (q) => typeof matchMedia === "function" && matchMedia(q).matches;
const scrollBehaviour = () => (media("(prefers-reduced-motion: reduce)") ? "auto" : "smooth");

/** Put each scene where its mount is; a mount that is missing is skipped. */
function mountScenes() {
  const mounts = { "hero-scene": lane, "cta-scene": stillLife, "story-scene": ledger, "uses-scene": street, "footer-wordmark": wordmark };
  for (const [id, draw] of Object.entries(mounts)) {
    const node = byId(id);
    if (node) node.innerHTML = draw();
  }
  for (const node of document.querySelectorAll(".problem-art[data-icon]")) {
    node.innerHTML = problemIcon(node.dataset.icon);
    // Every stroke gets a unit length so the stylesheet can draw it in when the card reveals.
    node.querySelectorAll("path, circle, rect").forEach((el, i) => { el.setAttribute("pathLength", "1"); el.style.setProperty("--k", String(i)); });
  }
}

/**
 * The example basket, narrated as the page scrolls: a small line at the foot of the screen that
 * says where the nine-item basket stands in the section (or the story step) now in view.
 * Fixed copy from the page's data-ticker attributes; nothing is computed here.
 */
function basketTicker() {
  const ticker = byId("ticker");
  const text = byId("ticker-text");
  const stops = [...document.querySelectorAll("[data-ticker]")];
  if (!ticker || !text || !stops.length || !("IntersectionObserver" in window)) return;
  let shown = "";
  const say = (line) => {
    if (line === shown) return;
    shown = line;
    text.classList.remove("is-in");
    void text.offsetWidth; // restart the slide for the new line
    text.textContent = line;
    text.classList.add("is-in");
    ticker.classList.add("is-on");
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      // Inside the pinned story the steps speak, not the section.
      if (entry.target.id === "how") continue;
      say(entry.target.dataset.ticker);
    }
  }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
  for (const stop of stops) io.observe(stop);
  const hero = document.querySelector(".hero");
  if (hero) new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) { shown = ""; ticker.classList.remove("is-on"); } }, { rootMargin: "-45% 0px -45% 0px" }).observe(hero);
  const list = document.querySelector("#list");
  if (list) new IntersectionObserver((entries) => { for (const e of entries) ticker.classList.toggle("is-past", e.isIntersecting || e.boundingClientRect.top < 0); }, { rootMargin: "0px 0px -80% 0px" }).observe(list);
}

/** Reveal .reveal blocks and .statement lines as they enter the viewport, once each. */
function revealOnScroll() {
  const targets = [...document.querySelectorAll(".reveal, .statement")];
  if (!("IntersectionObserver" in window)) { for (const t of targets) t.classList.add("is-in"); return; }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
  for (const t of targets) io.observe(t);
}

/** Step the pinned ledger: the beat whose sentinel is nearest the middle of the screen wins. */
function pinStory() {
  const story = byId("how");
  const beats = [...document.querySelectorAll(".story-beats .beat")];
  const step = byId("story-step");
  const text = byId("story-text");
  const key = byId("story-key");
  const rail = byId("story-rail");
  if (!story || !beats.length) return;
  // A rail of step buttons in the caption: click one to scroll to that beat.
  const railButtons = rail ? beats.map((b, i) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(i + 1);
    btn.setAttribute("aria-label", `Step ${i + 1}: ${(b.dataset.step || "").split(" · ")[1] || ""}`.trim());
    btn.addEventListener("click", () => b.scrollIntoView({ behavior: scrollBehaviour(), block: "center" }));
    li.append(btn);
    return btn;
  }) : [];
  if (rail) rail.replaceChildren(...railButtons.map((btn) => btn.parentElement));
  const set = (n) => {
    if (story.dataset.beat === String(n)) return;
    story.dataset.beat = String(n);
    const beat = beats[n - 1];
    if (beat && step && text) { step.textContent = beat.dataset.step; text.textContent = beat.dataset.text; }
    if (key) { key.textContent = beat?.dataset.key || ""; key.hidden = !beat?.dataset.key; }
    beats.forEach((b, i) => b.classList.toggle("is-current", i === n - 1));
    railButtons.forEach((btn, i) => { if (i === n - 1) btn.setAttribute("aria-current", "step"); else btn.removeAttribute("aria-current"); });
  };
  // Phones read the story as a list under the finished ledger; no pinning, nothing hidden.
  const phone = media("(max-width: 860px)");
  if (phone || !("IntersectionObserver" in window)) { set(beats.length); return; }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) set(beats.indexOf(entry.target) + 1);
  }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
  for (const b of beats) io.observe(b);
  set(1);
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
    // The lane may be enlarged by the stage: place the slip in the lane's own units and keep it at reading size.
    const k = box.width / (scene.offsetWidth || box.width) || 1;
    const left = Math.max(0, Math.min(box.width - width, r.left - box.left + r.width / 2 - width / 2));
    slip.style.left = `${(left / k).toFixed(0)}px`;
    slip.style.top = `${((r.top - box.top + r.height * 0.34) / k).toFixed(0)}px`;
    slip.style.transformOrigin = "0 0";
    slip.style.scale = (1 / k).toFixed(4);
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
  const rows = [...grid.querySelectorAll("li[data-link]")];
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

/**
 * Section headlines arrive a word at a time, each rising out of its own mask, when the headline
 * scrolls into view. The words stay ordinary text in the heading; only the wrapping changes.
 */
function wordRise() {
  if (!("IntersectionObserver" in window) || media("(prefers-reduced-motion: reduce)")) return;
  const heads = document.querySelectorAll(".split h2, .problems h2, .uses h2, .cta h2, #list-heading, #board-heading, #assistant-heading, #receipt-heading");
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.2 });
  for (const head of heads) {
    let n = 0;
    for (const node of [...head.childNodes]) {
      if (node.nodeType !== 3 || !node.textContent.trim()) continue;
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(" "); continue; }
        const mask = document.createElement("span");
        mask.className = "w";
        const word = document.createElement("span");
        word.textContent = part;
        word.style.setProperty("--w", String(n++));
        mask.append(word);
        frag.append(mask);
      }
      node.replaceWith(frag);
    }
    head.classList.add("words");
    io.observe(head);
  }
}

/** The lane has a little depth: the trees and the tags drift a few pixels against the pointer. */
function heroDepth() {
  const hero = document.querySelector(".hero");
  const scene = byId("hero-scene");
  if (!hero || !scene || media("(prefers-reduced-motion: reduce)") || !media("(hover: hover) and (pointer: fine)")) return;
  let goal = 0;
  let now = 0;
  let raf = 0;
  const tick = () => {
    raf = 0;
    now += (goal - now) * 0.1;
    if (Math.abs(goal - now) < 0.003) now = goal;
    scene.style.setProperty("--mx", now.toFixed(3));
    if (now !== goal) raf = requestAnimationFrame(tick);
  };
  const aim = (value) => { goal = value; if (!raf) raf = requestAnimationFrame(tick); };
  hero.addEventListener("pointermove", (event) => aim((event.clientX / Math.max(1, innerWidth) - 0.5) * 2));
  hero.addEventListener("pointerleave", () => aim(0));
}

/**
 * The hero as a stage. On a screen with room for it the hero pins under the header and scrolling
 * plays the scene instead of moving the page: the headline lifts away a line at a time, the lane
 * grows to fill the screen, and the list, the quotes and the split play out as the reader scrolls
 * (the stylesheet scrubs the lane's own animations with --hp, set in scrollfx.js). This only
 * decides whether there is room and measures where the lane should grow to. Phones, short
 * windows and reduced motion keep the plain hero, which plays the same sequence on a timer.
 */
function heroStage() {
  const root = document.documentElement;
  const hero = document.querySelector(".hero");
  const pin = hero?.querySelector(".hero-pin");
  const scene = byId("hero-scene");
  const lines = hero?.querySelector(".hero-lines");
  const legend = hero?.querySelector(".hero-legend");
  const bar = document.querySelector(".topbar");
  if (!hero || !pin || !scene || !lines || !("requestAnimationFrame" in window)) return;
  const measure = () => {
    const on = !media("(prefers-reduced-motion: reduce)") && innerWidth >= 861 && innerHeight >= 720;
    root.classList.toggle("has-stage", on);
    if (!on) return;
    root.style.setProperty("--bar", `${bar ? bar.offsetHeight : 64}px`);
    // offset* sizes ignore transforms, so these are the resting boxes whatever the scroll position.
    const restH = scene.offsetHeight || 1;
    const restW = Math.min(scene.offsetWidth, restH * (1200 / 540));
    const top = lines.offsetTop + lines.offsetHeight + 24;
    const bottom = pin.clientHeight - (legend ? legend.offsetHeight : 0) - 84;
    const zoom = Math.max(1, Math.min((bottom - top) / restH, (pin.clientWidth - 64) / restW, 2.6));
    const lift = top + Math.max(0, (bottom - top - restH * zoom) / 2) - scene.offsetTop;
    hero.style.setProperty("--zoom", zoom.toFixed(3));
    hero.style.setProperty("--lift", `${lift.toFixed(1)}px`);
  };
  measure();
  addEventListener("resize", measure);
  document.fonts?.ready?.then(measure);
}

/**
 * "Scroll to continue": a small prompt at the foot of the screen through the home half. Its ring
 * fills with the reader's progress to the list; it steps aside while the page is moving and
 * returns when it rests; a click (or Enter) goes on to the next stop. Gone once the list is reached.
 */
function scrollCue() {
  const cue = byId("scroll-cue");
  const list = byId("list");
  const hero = document.querySelector(".hero");
  if (!cue || !list) return;
  const root = document.documentElement;
  const top = (node) => node.getBoundingClientRect().top + scrollY;
  const stops = () => {
    const out = [];
    const barH = parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 64;
    if (hero && root.classList.contains("has-stage")) {
      const span = hero.offsetHeight - (innerHeight - barH);
      for (const k of [0.36, 0.56, 0.94]) out.push(top(hero) - barH + span * k);
    }
    for (const node of document.querySelectorAll(".split, .problems, .story-beats .beat, .uses, .cta")) {
      const r = node.getBoundingClientRect();
      out.push(node.classList.contains("beat") ? r.top + scrollY + r.height / 2 - innerHeight / 2 : r.top + scrollY - barH + 1);
    }
    out.push(top(list) - barH + 1);
    return out.sort((a, b) => a - b);
  };
  cue.addEventListener("click", () => {
    const next = stops().find((y) => y > scrollY + 24);
    if (next !== undefined) scrollTo({ top: next, behavior: scrollBehaviour() });
  });
  let idle = 0;
  const update = () => {
    const end = top(list) - innerHeight * 0.6;
    const past = scrollY >= end;
    cue.style.setProperty("--cue", Math.max(0, Math.min(1, scrollY / Math.max(1, end))).toFixed(3));
    cue.classList.toggle("is-past", past);
    cue.classList.toggle("is-deep", scrollY > innerHeight * 0.6); // phones show the prompt at the top only
    cue.tabIndex = past ? -1 : 0;
  };
  const rest = () => cue.classList.remove("is-moving");
  addEventListener("scroll", () => {
    update();
    cue.classList.add("is-moving");
    clearTimeout(idle);
    idle = setTimeout(rest, 420);
  }, { passive: true });
  addEventListener("resize", update);
  update();
  cue.classList.add("is-on");
}

/** When the lane's stamp lands (5.2s into the hero sequence), the ticket in the copy answers it. */
function ticketLands() {
  const ticket = byId("hero-ticket");
  if (!ticket || media("(prefers-reduced-motion: reduce)")) return;
  setTimeout(() => ticket.classList.add("is-landed"), 5200);
}

function start() {
  document.documentElement.classList.add("has-story");
  ticketLands();
  mountScenes();
  revealOnScroll();
  basketTicker();
  pinStory();
  laneHover();
  receiptLinks();
  themeToggle();
  wordRise();
  heroDepth();
  heroStage();
  scrollCue();
  startScrollFx();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
