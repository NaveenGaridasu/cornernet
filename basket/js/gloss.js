// The shine (Dec 30): what a glossy page does when a mouse moves over it, and the one flourish of its headlines.
//  - The light on a glass card follows the pointer, and the hero's phone and shops lean towards it.
//  - A headline's letters turn over into something from the shop as the pointer crosses them, then turn back.
//    Nothing turns by itself: at rest a headline is only its words.
// All of it is decoration on a finished page: with scripts off, on a touch screen or with motion reduced nothing is
// missing. A headline keeps its words for a screen reader (aria-label), and nothing here changes the page's layout.
import { Motion } from "./motion.js";
import { good, GOOD_KINDS } from "./goods.js";

const HOLD = 640; // how long a turned letter stays

/** One listener for the whole page: the card under the mouse gets the light, where the mouse is. */
function light() {
  let lit = null;
  let last = null;
  const place = () => {
    const event = last;
    last = null;
    if (!event) return;
    const card = event.target.closest?.(".gloss") || null;
    if (card !== lit) { lit?.classList.remove("is-lit"); lit = card; lit?.classList.add("is-lit"); }
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--gx", `${Math.round(event.clientX - box.left)}px`);
    card.style.setProperty("--gy", `${Math.round(event.clientY - box.top)}px`);
  };
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    if (!last) requestAnimationFrame(place);
    last = event;
  }, { passive: true });
}

/** The hero's picture leans towards the mouse: --tx and --ty run from -1 to 1 (lane.css decides how far each part goes). */
function lean() {
  const hero = document.querySelector(".hero");
  const stage = document.querySelector(".hero-stage");
  if (!hero || !stage) return;
  let last = null;
  const set = (x, y) => { stage.style.setProperty("--tx", x.toFixed(3)); stage.style.setProperty("--ty", y.toFixed(3)); };
  hero.addEventListener("pointermove", (event) => {
    // While the story is told the parts stand still: its flights were measured once.
    if (event.pointerType !== "mouse" || Motion.reduced() || stage.classList.contains("is-telling")) return;
    if (!last) requestAnimationFrame(() => { const e = last; last = null; set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); });
    last = event;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => set(0, 0));
  document.addEventListener("motionchange", () => set(0, 0));
}

/** Put every letter of a headline in a box of its own, with room for a picture behind it. The words do not change. */
function lettered(head) {
  head.setAttribute("aria-label", head.innerText.replace(/\s+/g, " ").trim());
  const texts = [];
  const walk = document.createTreeWalker(head, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const text of texts) {
    const parts = document.createDocumentFragment();
    for (const word of text.textContent.split(/(\s+)/)) {
      if (!word) continue;
      if (/^\s+$/.test(word)) { parts.append(" "); continue; }
      const box = document.createElement("span");
      box.className = "hw";
      box.setAttribute("aria-hidden", "true");
      for (const letter of word) {
        const cell = document.createElement("span");
        cell.className = "hc";
        const glyph = document.createElement("span");
        glyph.className = "hg";
        glyph.textContent = letter;
        cell.append(glyph);
        box.append(cell);
      }
      parts.append(box);
    }
    text.replaceWith(parts);
  }
}

let turn = 0;
/** Turn one letter over: it becomes the next thing on the list, then a letter again. */
function flip(cell, hold = HOLD) {
  if (cell.classList.contains("is-on") || Motion.reduced()) return;
  let picture = cell.querySelector(".ho");
  if (!picture) { picture = document.createElement("span"); picture.className = "ho"; cell.append(picture); }
  turn += 1;
  picture.innerHTML = good(GOOD_KINDS[(turn * 4) % GOOD_KINDS.length]);
  cell.style.setProperty("--r", `${((turn * 37) % 15) - 7}deg`);
  void picture.offsetWidth;
  cell.classList.add("is-on");
  setTimeout(() => cell.classList.remove("is-on"), hold);
}

function headlines() {
  const heads = [...document.querySelectorAll("[data-flip]")];
  for (const head of heads) {
    lettered(head);
    head.addEventListener("pointerover", (event) => {
      if (event.pointerType !== "mouse") return;
      const cell = event.target.closest?.(".hc");
      if (cell && head.contains(cell)) flip(cell);
    });
  }
}

light();
lean();
headlines();
