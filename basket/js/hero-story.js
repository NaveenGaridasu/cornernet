// The hero's story, about 6 seconds, played once when the picture is first on screen and again on
// "Play again": the example list writes itself, the three shops answer with their prices, and the best basket
// arrives with its total rolling up to ₹748. Transform and opacity only; every animation fills backwards, so
// the page as written is the final state (scripts off, reduced motion, or the story over). Any press inside
// the picture, or a key, jumps to the end. Nothing here reads the scroll position.
import { Motion } from "./motion.js";

const E = Motion.ease;

export function startHeroStory() {
  const stage = document.querySelector(".hero-stage");
  if (!stage || typeof stage.animate !== "function") return;
  const q = (s) => [...stage.querySelectorAll(s)];
  const total = stage.querySelector(".hero-best-total .num-accent");
  const count = stage.querySelector(".hero-count [data-count]");
  let running = [];
  let stops = [];

  const finish = () => {
    for (const a of running) a.finish();
    for (const stop of stops) stop();
    running = []; stops = [];
    stage.classList.remove("is-telling");
  };
  const play = () => {
    finish();
    if (Motion.reduced()) return;
    stage.classList.add("is-telling");
    const go = (node, frames, { at = 0, dur = Motion.dur.base, ease = E.enter } = {}) => {
      if (!node) return;
      running.push(node.animate(frames, { duration: dur, delay: at, easing: ease, fill: "backwards" }));
    };
    const rise = (y = 24) => [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }];
    const fade = [{ opacity: 0 }, { opacity: 1 }];

    // 0.0 s: the list arrives and writes itself, a line at a time (the stagger stops growing after 8).
    go(stage.querySelector(".hero-list"), rise(28), { dur: 600 });
    q(".hero-list li").forEach((li, i) => go(li, [{ opacity: 0, transform: "translateX(-8px)" }, { opacity: 1, transform: "none" }], { at: 250 + Math.min(i, 7) * Motion.stagger }));
    stops.push(Motion.countTo(count, "9", { duration: 500, delay: 250 }));
    // 1.1 s: the list reaches out to the shops; each shop drops in on a spring, then its price lands.
    q(".hero-wires path").slice(0, 3).forEach((p, i) => go(p, fade, { at: 1100 + i * 90, dur: Motion.dur.base }));
    q(".hero-shop").forEach((shop, i) => go(shop, [{ opacity: 0, transform: "translateY(-28px)" }, { opacity: 1, transform: "none" }], { at: 1400 + i * 180, dur: 600, ease: E.spring }));
    q(".hero-shop-price").forEach((price, i) => go(price, [{ opacity: 0, transform: "scale(0.7)" }, { opacity: 1, transform: "none" }], { at: 2300 + i * 180, dur: Motion.dur.spring, ease: E.spring }));
    // 3.0 s: the answers travel on to the best basket, which rises; the total rolls up to ₹748.
    q(".hero-wires path").slice(3).forEach((p, i) => go(p, fade, { at: 3000 + i * 90 }));
    go(stage.querySelector(".hero-best"), [{ opacity: 0, transform: "translateY(28px) scale(0.97)" }, { opacity: 1, transform: "none" }], { at: 3400, dur: 700 });
    stops.push(Motion.countTo(total, "₹748", { duration: 1000, delay: 3800 }));
    // 4.8 s: the saving is stamped, the three shares of the total draw in, the delivery line settles.
    go(stage.querySelector(".hero-best-save"), [{ opacity: 0, transform: "scale(0.85)" }, { opacity: 1, transform: "none" }], { at: 4800, dur: Motion.dur.spring, ease: E.spring });
    q(".hero-best-bar i").forEach((bar, i) => go(bar, [{ transform: "scaleX(0)" }, { transform: "none" }], { at: 5000 + i * 90, dur: Motion.dur.smooth, ease: E.standard }));
    go(stage.querySelector(".hero-best-when"), fade, { at: 5400, dur: Motion.dur.smooth });
    Promise.all(running.map((a) => a.finished)).then(() => stage.classList.remove("is-telling"), () => {});
  };

  // "Play again": made here, so it is not there with scripts off or under reduced motion.
  if (!Motion.reduced()) {
    const again = document.createElement("button");
    again.type = "button";
    again.className = "hero-again";
    again.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z"/></svg>Play again';
    again.addEventListener("click", (e) => { e.stopPropagation(); play(); });
    stage.append(again);
  }
  // Interruptible: a press in the picture, or any key, jumps to the end.
  stage.addEventListener("pointerdown", (e) => { if (!e.target.closest(".hero-again")) finish(); });
  addEventListener("keydown", () => { if (stage.classList.contains("is-telling")) finish(); });

  stage.dataset.story = "ready";
  Motion.onceVisible(stage, play, 0.35);
}
