// "How it works", pinned. On a large screen with motion allowed, the section becomes a tall track
// and its stage (the five steps and the ledger) sticks under the header. Scrolling through the track
// picks the step: 1 the list, 2 which shop sells what, 3 your OK to each shop, 4 the quotes, 5 the
// split. Each step shows one more part of the ledger (styles.css, .has-story). This is the one place on
// the page tied to the scroll position; the page still scrolls natively and nothing is scrubbed
// except the thin progress bar. Phones, short windows, reduced motion and scripts off get the five
// steps and the finished ledger as written.
const STEPS = 5;

export function startHowStory() {
  const root = document.documentElement;
  const how = document.getElementById("how");
  const track = document.getElementById("how-track");
  const stage = track?.querySelector(".how-stage");
  if (!how || !track || !stage || typeof matchMedia !== "function" || !("requestAnimationFrame" in window)) return;
  const steps = [...how.querySelectorAll(".how-steps li")];
  const roomy = () => matchMedia("(min-width: 1001px) and (min-height: 780px)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;

  const show = (step) => {
    if (how.dataset.step === String(step)) return;
    how.dataset.step = String(step);
    steps.forEach((li, i) => {
      li.classList.toggle("is-done", i < step - 1);
      li.classList.toggle("is-now", i === step - 1);
      if (i === step - 1) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
  };
  const update = () => {
    raf = 0;
    if (!root.classList.contains("has-story")) return;
    const bar = document.querySelector(".topbar")?.offsetHeight || 64;
    how.style.setProperty("--bar", `${bar}px`);
    const box = track.getBoundingClientRect();
    const run = Math.max(1, box.height - stage.offsetHeight);
    const p = Math.min(1, Math.max(0, (bar - box.top) / run));
    how.style.setProperty("--ps", p.toFixed(3));
    show(Math.min(STEPS, Math.floor(p * STEPS) + 1));
  };
  const apply = () => {
    const on = roomy();
    root.classList.toggle("has-story", on);
    if (on) { update(); return; }
    delete how.dataset.step;
    how.style.removeProperty("--ps");
    for (const li of steps) { li.classList.remove("is-done", "is-now"); li.removeAttribute("aria-current"); }
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener("resize", apply);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", apply);
  apply();
}
