// How the consent card arrives and leaves (the card itself, its words and its buttons are the runtime's).
// While it waits, the page behind it is softly out of focus. That never locks anything: scroll the card away, press
// or tab anywhere else, and the page is sharp again, so "Who sees what" can always be read before answering.
// On Allow the sheet folds into a small "Sent" seal, which flies to the data receipt (or towards it, off screen).
import { Motion } from "./motion.js";

let veil = null;
let release = () => {};

/** Put the page out of focus behind `card` for as long as the card is on screen and waiting. */
export function openSheet(card) {
  release();
  if (Motion.reduced() || typeof IntersectionObserver !== "function") return;
  if (!veil) {
    veil = document.createElement("div");
    veil.className = "sheet-veil";
    veil.setAttribute("aria-hidden", "true");
    document.body.append(veil);
  }
  const mine = veil;
  const watch = new IntersectionObserver(([entry]) => mine.classList.toggle("is-on", entry.intersectionRatio >= 0.5), { threshold: [0, 0.5, 1] });
  const elsewhere = (event) => { if (!card.contains(event.target)) release(); };
  release = () => {
    watch.disconnect();
    mine.classList.remove("is-on");
    document.removeEventListener("pointerdown", elsewhere, true);
    document.removeEventListener("focusin", elsewhere, true);
    document.removeEventListener("motionchange", release);
    card.classList.remove("is-sheet");
    release = () => {};
  };
  card.classList.add("is-sheet");
  watch.observe(card);
  document.addEventListener("pointerdown", elsewhere, true);
  document.addEventListener("focusin", elsewhere, true);
  document.addEventListener("motionchange", release);
}

/** The card is answered: the page comes back. */
export function closeSheet() { release(); }

/** Fold the allowed sheet into its seal and send that to `seal`, the one just added to the data receipt. */
export function sendSeal(card, seal, colour) {
  if (Motion.reduced() || !card || !seal) return;
  const from = card.getBoundingClientRect();
  if (from.bottom < 0 || from.top > innerHeight) return;
  const sheet = document.createElement("span");
  sheet.className = "air-sheet";
  sheet.style.width = `${from.width}px`;
  sheet.style.height = `${from.height}px`;
  Motion.fold(sheet, from, { colour });
  const copy = document.createElement("span");
  copy.className = "air-seal";
  copy.innerHTML = seal.querySelector("svg")?.outerHTML || "";
  copy.append("Sent");
  // The receipt is further down the page. When it is off screen, the seal leaves towards it at the screen's edge.
  const r = seal.getBoundingClientRect();
  const top = Math.min(Math.max(r.top, -30), innerHeight - 10);
  Motion.send(copy, from, { left: r.left, width: r.width, top, height: r.height }, { delay: 260, duration: 720, shrink: 0.85, colour });
}
