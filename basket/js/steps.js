// How it works: one picture, five steps. The same nine items sit in the list, go to the shops that sell them, get a
// yes, get a price and end in the cheapest mix. The page is written at the last step with all five steps in words, so
// with scripts off nothing is missing. Here each step becomes a button, and the picture plays through once, the first
// time it is well on screen. It waits at step 3: the shops' shutters are down until the visitor says OK to each, as in a
// real run. A press on a step, or on Pause, stops it there. Movement is lane.css (translate, opacity). It is a picture:
// no shop is contacted from here.
import { Motion } from "./motion.js";

const HOLD = 2800; // how long a step stays before the next
const LAST = 5;
const ASK = 3; // the step that waits for the visitor
const ICON = {
  play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>',
};

function startSteps() {
  const root = document.getElementById("story-scene");
  const stage = root?.querySelector(".steps-stage");
  if (!stage) return;
  const steps = [...root.querySelectorAll(".lane-step")];
  const list = root.querySelector(".steps-list");
  let now = LAST;
  let playing = false;
  let timer = 0;
  let bar = null;
  let picked = false; // the visitor chose a step: the picture does not start by itself any more

  const goButtons = steps.map((step, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "step-go";
    button.setAttribute("aria-label", `Step ${i + 1}: ${step.querySelector("h3").textContent}`);
    button.addEventListener("click", () => { picked = true; stop(); show(i + 1); });
    step.prepend(button);
    return button;
  });
  const play = document.createElement("button");
  play.type = "button";
  play.className = "steps-play";
  play.addEventListener("click", () => { picked = true; playing ? stop() : run(now === LAST ? 1 : now === ASK ? ASK + 1 : now); });
  root.querySelector(".steps-side").append(play);

  // One "Say OK" for each shop. The third one lets the picture go on.
  const stalls = [...stage.querySelectorAll(".stall")];
  const okButtons = stalls.map((stall) => {
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "stall-ok";
    ok.textContent = "Say OK";
    ok.setAttribute("aria-label", `Say OK to ${stall.querySelector(".stall-name").textContent} (example)`);
    ok.addEventListener("click", () => {
      stall.classList.add("is-ok");
      const left = okButtons.find((button, i) => !stalls[i].classList.contains("is-ok"));
      if (left) { left.focus({ preventScroll: true }); return; }
      goButtons[ASK - 1].focus({ preventScroll: true });
      clearTimeout(timer);
      timer = setTimeout(() => { if (now !== ASK) return; if (Motion.reduced()) show(ASK + 1); else run(ASK + 1); }, 900);
    });
    stall.querySelector(".stall-foot").append(ok);
    return ok;
  });

  function label() {
    play.innerHTML = playing ? `${ICON.pause}Pause` : `${ICON.play}${now === LAST ? "Play again" : "Play"}`;
    play.hidden = Motion.reduced();
    root.classList.toggle("is-playing", playing);
  }
  function show(n) {
    if (n <= ASK) for (const stall of stalls) stall.classList.remove("is-ok");
    now = n;
    stage.dataset.step = String(n);
    list.style.setProperty("--at", String(n)); // the glass behind the step slides here (lane.css)
    steps.forEach((step, i) => {
      step.classList.toggle("is-on", i + 1 === n);
      if (i + 1 === n) goButtons[i].setAttribute("aria-current", "step"); else goButtons[i].removeAttribute("aria-current");
    });
    label();
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    bar?.cancel(); bar = null;
    label();
  }
  function run(from) {
    if (Motion.reduced()) return;
    playing = true;
    const next = (n) => {
      show(n);
      if (n === LAST || n === ASK) { stop(); return; }
      // The line under the step fills while it waits.
      const line = steps[n - 1].querySelector(".step-line");
      bar?.cancel();
      bar = line.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: HOLD, easing: "linear" });
      timer = setTimeout(() => next(n + 1), HOLD);
    };
    next(from);
  }

  for (const step of steps) { const line = document.createElement("i"); line.className = "step-line"; line.setAttribute("aria-hidden", "true"); step.append(line); }
  root.classList.add("is-live");
  document.addEventListener("motionchange", stop);
  // Leaving the picture behind stops it: nothing plays where nobody is looking.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && playing) stop(); }).observe(stage);
  }
  show(1);
  Motion.onceVisible(stage, () => { if (!picked) run(1); }, 0.6);
}

startSteps();
