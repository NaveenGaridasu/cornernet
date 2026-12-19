// Scroll-linked motion for the home page. Nothing here hijacks scrolling: the page scrolls
// natively, and a smoothed copy of the scroll position drives CSS custom properties that the
// stylesheet turns into small parallax, marching route dashes and a wordmark that draws itself.
//   --sy on <html>: the smoothed scroll position in px      --v: eased scroll velocity, -1..1
//   --p on each [data-fx]: 0 as it enters from below, 1 as it leaves at the top
//     (data-fx="enter": 0 at the bottom edge, 1 once it is fully in view)
//   --ps on #how: progress through the pinned story, 0..1
//   --hp on .hero: progress through the pinned hero stage, 0..1 (only while <html> has .has-stage)
//   --page on <html>: how far down the whole page the reader is, 0..1
// Under prefers-reduced-motion nothing runs and every property keeps its resting default.
const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n);

export function startScrollFx() {
  const root = document.documentElement;
  if (!("requestAnimationFrame" in window)) return;
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = [...document.querySelectorAll("[data-fx]")];
  const story = document.getElementById("how");
  const hero = document.querySelector(".hero");
  const heroCopy = hero ? hero.querySelector(".hero-grid") : null;
  const heroLegend = hero ? hero.querySelector(".hero-legend") : null;
  let heroGone = false;
  let y = window.scrollY;
  let last = y;
  let vel = 0;
  let raf = 0;

  const frame = () => {
    raf = 0;
    const goal = window.scrollY;
    const vh = window.innerHeight || 1;
    y += (goal - y) * 0.14;
    if (Math.abs(goal - y) < 0.2) y = goal;
    const lag = goal - y; // how far the eased position trails the real one
    vel += (((y - last) / vh) * 6 - vel) * 0.2;
    last = y;
    root.style.setProperty("--sy", y.toFixed(1));
    root.style.setProperty("--v", Math.max(-1, Math.min(1, vel)).toFixed(3));
    root.style.setProperty("--page", clamp01(y / Math.max(1, root.scrollHeight - vh)).toFixed(4));
    for (const el of targets) {
      const r = el.getBoundingClientRect();
      const top = r.top + lag;
      const p = el.dataset.fx === "enter" ? (vh - top) / Math.max(1, r.height) : (vh - top) / (vh + r.height);
      el.style.setProperty("--p", clamp01(p).toFixed(4));
      for (const counter of el.querySelectorAll("[data-count]")) {
        // A number that runs from its first value to its second as it comes up from the foot of the
        // screen, and has landed on the true value by the time it is a third of the way up. The page's
        // own text is the true value, so with reduced motion or no script it is right from the start.
        const [from, to] = counter.dataset.count.split(",").map(Number);
        const k = clamp01(((vh - counter.getBoundingClientRect().top - lag) / vh - 0.04) / 0.26);
        const eased = 1 - (1 - k) * (1 - k);
        counter.textContent = `₹${Math.round(from + (to - from) * eased)}`;
      }
    }
    if (hero && root.classList.contains("has-stage")) {
      // The pinned hero: 0 as it pins under the header, 1 as it lets go. Its copy cannot be clicked or tabbed to once it has left.
      const r = hero.getBoundingClientRect();
      const bar = parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 64;
      const span = r.height - (vh - bar);
      const hp = clamp01(span > 0 ? -(r.top + lag - bar) / span : 0);
      hero.style.setProperty("--hp", hp.toFixed(4));
      if (heroCopy && heroGone !== hp > 0.14) { heroGone = hp > 0.14; heroCopy.inert = heroGone; }
      if (heroLegend) heroLegend.classList.toggle("is-waiting", hp < 0.04); // unseen until the lane grows, so not clickable either
    } else {
      if (heroCopy && heroGone) { heroGone = false; heroCopy.inert = false; }
      heroLegend?.classList.remove("is-waiting");
    }
    if (story) {
      const r = story.getBoundingClientRect();
      const span = r.height - vh;
      story.style.setProperty("--ps", clamp01(span > 0 ? -(r.top + lag) / span : 1).toFixed(4));
    }
    if (y !== goal || Math.abs(vel) > 0.002) raf = requestAnimationFrame(frame);
    else root.style.setProperty("--v", "0");
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  root.classList.add("has-fx");
  kick();
}
