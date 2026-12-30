// The player for "Watch a test run", over the page itself, so the visitor stays where they are. It tells the run in six
// simple pictures (test-run-scenes.js), about 20 seconds in all; "See the real screens" turns to the recorded screens of
// the same run (test-run-steps.js). Play and pause, back and next, a line for each step that can be pressed, and "Play
// again" at the end. Space and the arrow keys work too; Escape closes it. Nothing is sent while it plays.
// With reduced motion it does not run by itself: Next moves it on. With scripts off, the fold in the page still opens
// to the short clip.
import { Motion } from "./motion.js";
import { SCENES, SCENES_NOTE } from "./test-run-scenes.js";
import { RUN_NOTE, RUN_STEPS } from "./test-run-steps.js";

const HOLD = { simple: 3600, real: 3400 }; // ms for each step
const STEPS = { simple: SCENES, real: RUN_STEPS };
const ICON = {
  play: '<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>',
  pause: '<path d="M8 6v12M16 6v12"/>',
  again: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v3.5H8"/>',
  back: '<path d="M14.5 6 8.5 12l6 6"/>',
  next: '<path d="m9.5 6 6 6-6 6"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

class TestRun {
  constructor() {
    this.now = 0;
    this.playing = false;
    this.clock = null;
    this.box = document.createElement("dialog");
    this.box.className = "run-player";
    this.box.setAttribute("aria-labelledby", "run-player-title");
    this.box.innerHTML = `
      <div class="run-head"><p class="run-count"></p><button type="button" class="run-btn" data-do="close" aria-label="Close">${icon("close")}</button></div>
      <div class="run-words" aria-live="polite"><h2 id="run-player-title"></h2><p class="run-line"></p></div>
      <div class="run-screen"></div>
      <div class="run-foot">
        <div class="run-lines"></div>
        <div class="run-buttons">
          <button type="button" class="run-btn" data-do="back" aria-label="Back">${icon("back")}</button>
          <button type="button" class="run-btn run-main" data-do="toggle"></button>
          <button type="button" class="run-btn" data-do="next" aria-label="Next">${icon("next")}</button>
          <button type="button" class="run-btn run-try" data-do="try">Try it yourself</button>
        </div>
        <p class="run-note"><span></span> <button type="button" class="run-turn" data-do="turn"></button></p>
      </div>`;
    this.one = (s) => this.box.querySelector(s);
    document.body.append(this.box);
    this.main = this.box.querySelector(".run-main");
    this.box.addEventListener("click", (event) => this.press(event));
    this.box.addEventListener("keydown", (event) => this.key(event));
    this.box.addEventListener("close", () => { this.pause(); document.documentElement.classList.remove("has-run-player"); this.from?.focus({ preventScroll: true }); });
    document.addEventListener("motionchange", () => { if (Motion.reduced()) this.pause(); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.pause(); });
  }

  open() {
    if (this.box.open) return;
    this.from = document.activeElement;
    this.box.showModal();
    document.documentElement.classList.add("has-run-player");
    this.main.focus({ preventScroll: true });
    this.fill("simple");
  }

  /** Lay out one of the two tellings, the simple pictures or the recorded screens, and start it from the top. */
  fill(kind) {
    this.pause();
    this.clock?.cancel();
    this.clock = null;
    this.ended = false;
    this.kind = kind;
    this.steps = STEPS[kind];
    this.box.dataset.kind = kind;
    this.one(".run-screen").innerHTML = this.steps.map((step, i) => (kind === "simple"
      ? `<div class="run-picture run-scene" aria-hidden="true"><div>${step.art}</div></div>`
      : `<picture class="run-picture"><source media="(max-width: 640px)" data-srcset="media/run/phone-${i + 1}.webp"><img data-src="media/run/wide-${i + 1}.webp" alt="${step.alt.replace(/"/g, "&quot;")}" width="1280" height="720" decoding="async"></picture>`)).join("");
    this.one(".run-lines").innerHTML = this.steps.map((_, i) => `<button type="button" data-step="${i}" aria-label="Step ${i + 1} of ${this.steps.length}"><i><b></b></i></button>`).join("");
    this.one(".run-note span").textContent = kind === "simple" ? SCENES_NOTE : RUN_NOTE;
    this.one(".run-turn").textContent = kind === "simple" ? "See the real screens" : "Back to the simple pictures";
    this.pictures = [...this.box.querySelectorAll(".run-picture")];
    this.lines = [...this.box.querySelectorAll(".run-lines button")];
    this.show(0);
    if (!Motion.reduced()) this.play();
  }

  /** Put a picture's address in place; pictures load only once the player is open, the next one ahead of its turn. */
  load(i) {
    const picture = this.pictures[i];
    if (!picture || this.kind === "simple") return Promise.resolve();
    const source = picture.firstElementChild;
    const img = picture.lastElementChild;
    if (!img.src) { source.srcset = source.dataset.srcset; img.src = img.dataset.src; }
    return img.decode().catch(() => {});
  }

  async show(i) {
    const { kind } = this;
    this.clock?.cancel();
    this.clock = null;
    this.now = i;
    this.lines.forEach((line, n) => { line.classList.toggle("is-done", n < i); if (n === i) line.setAttribute("aria-current", "step"); else line.removeAttribute("aria-current"); });
    this.one(".run-count").textContent = `Step ${i + 1} of ${this.steps.length}`;
    this.one("h2").textContent = this.steps[i].title;
    this.one(".run-line").textContent = this.steps[i].line || "";
    this.box.querySelector('[data-do="back"]').disabled = i === 0;
    this.box.querySelector('[data-do="next"]').disabled = i === this.steps.length - 1;
    this.label();
    await this.load(i);
    if (this.now !== i || this.kind !== kind) return;
    this.pictures.forEach((picture, n) => { picture.classList.toggle("is-on", n === i); if (this.kind === "real") picture.setAttribute("aria-hidden", String(n !== i)); });
    this.load(i + 1);
    if (this.playing) this.tick();
  }

  /** The line under the picture fills while its step is held; when it is full the next step comes. */
  tick() {
    this.clock?.cancel();
    const fill = this.lines[this.now].querySelector("b");
    const clock = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: HOLD[this.kind], easing: "linear", fill: "both" });
    this.clock = clock;
    clock.finished.then(() => {
      if (this.clock !== clock) return;
      if (this.now < this.steps.length - 1) this.show(this.now + 1);
      else { this.playing = false; this.ended = true; this.label(); }
    }, () => {});
  }

  play() {
    this.playing = true;
    if (this.ended) { this.ended = false; this.show(0); return; }
    if (this.clock) { this.clock.play(); this.label(); return; }
    this.label();
    if (this.pictures[this.now].classList.contains("is-on")) this.tick(); // else show() starts it when the picture is there
  }

  pause() {
    this.playing = false;
    if (this.clock?.playState === "running") this.clock.pause();
    this.label();
  }

  go(i) {
    this.ended = false;
    this.show(Math.max(0, Math.min(this.steps.length - 1, i)));
  }

  label() {
    this.box.classList.toggle("is-playing", this.playing);
    this.box.classList.toggle("is-over", Boolean(this.ended));
    this.box.classList.toggle("is-still", Motion.reduced());
    const [name, words] = this.playing ? ["pause", "Pause"] : this.ended ? ["again", "Play again"] : ["play", "Play"];
    if (this.main.dataset.is === words) return;
    this.main.dataset.is = words;
    this.main.innerHTML = `${icon(name)}<span>${words}</span>`;
  }

  press(event) {
    if (event.target === this.box) return this.box.close(); // the dimmed page around it
    const button = event.target.closest("button");
    if (!button) return undefined;
    if (button.dataset.step) return this.go(Number(button.dataset.step));
    return { close: () => this.box.close(), toggle: () => (this.playing ? this.pause() : this.play()), back: () => this.go(this.now - 1), next: () => this.go(this.now + 1), turn: () => this.fill(this.kind === "simple" ? "real" : "simple"), try: () => { this.from = null; this.box.close(); document.querySelector("#hero-example")?.click(); } }[button.dataset.do]();
  }

  key(event) {
    if (event.key === "ArrowRight") this.go(this.now + 1);
    else if (event.key === "ArrowLeft") this.go(this.now - 1);
    else if (event.key === " " && !event.target.closest("button")) { event.preventDefault(); this.playing ? this.pause() : this.play(); }
  }
}

const fold = document.querySelector("#run-first");
if (fold && typeof HTMLDialogElement === "function") {
  let player = null;
  fold.openPlayer = () => { player ??= new TestRun(); player.open(); };
  // The fold in the page opens the same player instead of the bare clip.
  fold.querySelector("summary").addEventListener("click", (event) => { event.preventDefault(); fold.openPlayer(); });
}
