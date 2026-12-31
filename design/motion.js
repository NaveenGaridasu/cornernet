// The motion layer for CornerNet and the shops (rules in design/MOTION.md). Every moment means something (an item
// going to its shop, a shop answering, a total arriving), plays once per event, never blocks input, and becomes
// an instant state change when motion is reduced, by the system setting or by the footer's own switch.
// Movement is transform and opacity. The page as written is always the final state: animations run towards it.
const SPRING = "linear(0, 0.0469, 0.1562, 0.2924, 0.4326, 0.5631, 0.6766, 0.7706, 0.8451, 0.9017, 0.9432, 0.9723, 0.9915, 1.0035, 1.0102, 1.0132, 1.0138, 1.013, 1.0114, 1.0095, 1.0075, 1.0058, 1.0042, 1.003, 1)";
const ENTER = "cubic-bezier(0.05, 0.7, 0.1, 1)";
// A browser without linear() would refuse the whole animation, so it gets the enter curve instead.
const springEase = typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)") ? SPRING : ENTER;
const MOTION_KEY = "cornernet.motion";
const systemReduces = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const Motion = {
  /** The v2 tokens, for scripts (the same values as tokens.css and motion.css). */
  dur: { instant: 100, quick: 180, base: 260, smooth: 400, story: 750, spring: 500 },
  ease: { standard: "cubic-bezier(0.2, 0, 0, 1)", enter: "cubic-bezier(0.05, 0.7, 0.1, 1)", exit: "cubic-bezier(0.3, 0, 0.8, 0.15)", spring: springEase },
  stagger: 40,

  reduced() {
    // Outside a browser (the tests' DOM stub) every moment is an instant state change.
    if (typeof matchMedia !== "function" || typeof requestAnimationFrame !== "function") return true;
    return systemReduces() || document.documentElement?.dataset?.motion === "reduce";
  },

  /** The brief's name for the same question, the other way round. */
  motionOK() { return !Motion.reduced(); },

  /**
   * The footer's "Reduce motion" switch ([data-motion-toggle], hidden in the HTML so it is not there without
   * scripts). The choice is kept in this browser only. Where the system already reduces motion there is nothing to
   * switch, so it stays hidden. Listeners hear "motionchange" on the document.
   */
  mountToggle() {
    const root = document.documentElement;
    try { if (localStorage.getItem(MOTION_KEY) === "reduce") root.dataset.motion = "reduce"; } catch { /* private mode: the default */ }
    for (const button of document.querySelectorAll("[data-motion-toggle]")) {
      button.hidden = systemReduces();
      const show = () => button.setAttribute("aria-pressed", String(root.dataset.motion === "reduce"));
      show();
      button.addEventListener("click", () => {
        if (root.dataset.motion === "reduce") delete root.dataset.motion; else root.dataset.motion = "reduce";
        try { localStorage.setItem(MOTION_KEY, root.dataset.motion || "full"); } catch { /* private mode: this visit only */ }
        show();
        document.dispatchEvent(new Event("motionchange"));
      });
    }
  },

  /**
   * A link to one part of the page (#publish, #shopkeepers) must still show that part once the scripts above it have
   * drawn: the shop's products and the assistant arrive late and push it down. While the page grows in the first
   * seconds the part is kept in view; the visitor's first move ends that, and a reload keeps its own place.
   */
  holdLanding() {
    const id = location.hash.slice(1);
    const target = /^[\w-]+$/.test(id) ? document.getElementById(id) : null;
    if (!target || typeof ResizeObserver !== "function" || performance.getEntriesByType("navigation")[0]?.type !== "navigate") return;
    const moves = ["wheel", "touchstart", "pointerdown", "keydown"];
    const watch = new ResizeObserver(() => target.scrollIntoView({ block: "start", behavior: "instant" }));
    const stop = () => { watch.disconnect(); clearTimeout(timer); for (const move of moves) removeEventListener(move, stop, true); };
    const timer = setTimeout(stop, 5000);
    for (const move of moves) addEventListener(move, stop, { capture: true, passive: true });
    watch.observe(document.body);
  },

  /** `node.animate` on the house spring (stiffness 260, damping 26). Returns the animation, or null when still. */
  spring(node, frames, { duration = Motion.dur.spring, delay = 0 } = {}) {
    if (!node || Motion.reduced() || typeof node.animate !== "function") return null;
    return node.animate(frames, { duration, delay, easing: springEase, fill: "backwards" });
  },

  /** The delay of the i-th item of a list: 40 ms apart, and no later than the eighth. */
  staggerAt(i) { return Math.min(i, 7) * Motion.stagger; },

  /**
   * A shared-element flight: `ghost` (already in `layer`, a positioned box that moves with the page) travels from
   * the middle of `from` to the middle of `to`, both rects from getBoundingClientRect. Across and down run on
   * different curves, which is what bends the path. Returns the animations, for the caller to finish or cancel.
   */
  flip(ghost, layer, from, to, { delay = 0, duration = 620, shrink = 0.6 } = {}) {
    const box = layer.getBoundingClientRect();
    const mid = (r) => [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    const [x0, y0] = mid(from);
    const [x1, y1] = mid(to);
    const inner = ghost.firstElementChild;
    const run = (node, frames, easing) => node.animate(frames, { duration, delay, easing, fill: "both" });
    return [
      run(ghost, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], "cubic-bezier(0.5, 0, 0.2, 1)"),
      run(inner, [{ transform: `translate(-50%, ${y0}px) translateY(-50%) scale(1)` }, { transform: `translate(-50%, ${y1}px) translateY(-50%) scale(${shrink})` }], "cubic-bezier(0.3, 0.1, 0.2, 1)"),
      run(inner, [{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], "linear"),
    ];
  },

  /** Pop a list of nodes in with a 40 ms stagger (the "list comes alive" moment). */
  popIn(nodes) {
    if (Motion.reduced()) return;
    let i = 0;
    for (const node of nodes) {
      if (node.dataset.popped) continue;
      node.dataset.popped = "1";
      node.style.setProperty("--i", String(i++));
      node.classList.add("pop");
    }
  },

  /** Wiggle a node once (an unknown line). */
  wiggle(node) {
    if (Motion.reduced() || node.dataset.wiggled) return;
    node.dataset.wiggled = "1";
    node.classList.add("wiggle");
  },

  /** Rise a card into place once per key (the reveal). */
  rise(node, key) {
    if (!node || node.dataset.risen === key) return;
    node.dataset.risen = key;
    if (Motion.reduced()) return;
    node.classList.remove("rise");
    void node.offsetWidth;
    node.classList.add("rise");
  },

  /** Shimmer a badge once per key (the savings badge, the "free delivery unlocked" bar). */
  shimmer(node, key) {
    if (!node || node.dataset.shimmered === key) return;
    node.dataset.shimmered = key;
    if (Motion.reduced()) return;
    node.classList.remove("shimmer-once");
    void node.offsetWidth;
    node.classList.add("shimmer-once");
  },

  /** Flash a node's background once (a live update in the privacy panel). */
  flash(node) {
    if (!node || Motion.reduced()) return;
    node.classList.remove("flash");
    void node.offsetWidth;
    node.classList.add("flash");
  },

  /**
   * Fly a copy of `from` to `to` along a gentle arc (an item chip gliding to the shop that
   * will be asked about it; a product illustration arcing into the cart). Transform and
   * opacity only; the copy is removed when it lands. `delay` staggers a batch.
   */
  fly(from, to, { delay = 0, duration = 520, shrink = 0.35, fromRect, onLand } = {}) {
    if (Motion.reduced() || !from || !to || typeof from.getBoundingClientRect !== "function" || typeof from.animate !== "function") { onLand?.(); return; }
    const a = fromRect || from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    if (!a.width || !b.width) { onLand?.(); return; }
    const ghost = from.cloneNode(true);
    ghost.setAttribute("aria-hidden", "true");
    ghost.classList.add("fly-ghost");
    ghost.classList.remove("pop", "rise", "is-hot");
    // The copy waits unseen until its turn (opacity 0 through the delay), and never wraps: it may
    // have been measured while its source was still popping in at a smaller scale.
    Object.assign(ghost.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, minWidth: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 60, pointerEvents: "none", willChange: "transform, opacity", opacity: 0, whiteSpace: "nowrap" });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const lift = -Math.min(120, Math.max(40, Math.abs(dx) * 0.18));
    const animation = ghost.animate([
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + lift}px) scale(${1 - (1 - shrink) * 0.4})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${shrink})`, opacity: 0.1, offset: 1 },
    ], { duration, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
    animation.onfinish = () => { ghost.remove(); onLand?.(); };
    animation.oncancel = () => ghost.remove();
  },

  /**
   * Hold these nodes at the first frame of their animations until `watch` shows on screen, then play them. For things
   * that arrive while you are looking elsewhere on the page. `moves`: [node, frames, timing]. Returns a stop function
   * that leaves everything as written.
   */
  whenSeen(watch, moves, onPlay) {
    if (Motion.reduced() || typeof watch?.animate !== "function") { onPlay?.(); return () => {}; }
    const held = moves.map(([node, frames, timing]) => {
      const move = node.animate(frames, { duration: Motion.dur.base, easing: Motion.ease.enter, fill: "backwards", ...timing });
      move.pause();
      return move;
    });
    const stop = Motion.onceVisible(watch, () => { for (const move of held) move.play(); onPlay?.(); }, 0.01);
    return () => { stop(); for (const move of held) move.cancel(); };
  },

  /** A count that has just changed: 1, 1.15, 1. */
  bump(node) {
    if (!node || Motion.reduced() || typeof node.animate !== "function") return;
    node.animate([{ transform: "scale(1)" }, { transform: "scale(1.15)", offset: 0.4 }, { transform: "scale(1)" }], { duration: Motion.dur.base, easing: Motion.ease.standard });
  },

  /**
   * Change the page inside one cross-fade (a same-page View Transition). A browser without them changes at once and
   * fades `node` in; with motion reduced it just changes. `update` always runs. `as` is a class the page wears while
   * the fade runs, for its own timing; pressing again starts a new fade, and only the last one takes the class off.
   */
  crossfade(update, node, as) {
    if (Motion.reduced()) { update(); return; }
    const root = document.documentElement;
    if (as) root.classList.add(as);
    if (typeof document.startViewTransition !== "function") {
      update();
      node?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: Motion.dur.base, easing: Motion.ease.enter });
      if (as) requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove(as))); // every part changes in the same frame
      return;
    }
    const fade = document.startViewTransition(update);
    Motion.fading = fade;
    fade.finished.catch(() => {}).then(() => { if (as && Motion.fading === fade) root.classList.remove(as); });
  },

  /**
   * Depth under a mouse: the `picture` of the `card` under the pointer leans up to 3 px towards it, and settles back
   * when the pointer leaves. One listener on `area`, so cards may be redrawn. Never on touch, never with motion reduced.
   */
  parallax(area, card, picture, reach = 3) {
    if (!area || typeof matchMedia !== "function") return;
    let art = null;
    let event = null;
    const rest = () => { if (art) art.style.translate = ""; art = null; event = null; };
    const lean = () => {
      if (!event) return;
      const over = event.target.closest?.(card);
      const next = over?.querySelector(picture) || null;
      if (next !== art) { const move = event; rest(); event = move; art = next; art?.classList.add("has-depth"); }
      if (art) {
        const r = over.getBoundingClientRect();
        const at = (v, start, size) => (Math.min(1, Math.max(-1, ((v - start) / size) * 2 - 1)) * reach).toFixed(1);
        art.style.translate = `${at(event.clientX, r.left, r.width)}px ${at(event.clientY, r.top, r.height)}px`;
      }
      event = null;
    };
    area.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || Motion.reduced()) return;
      if (!event) requestAnimationFrame(lean);
      event = e;
    });
    area.addEventListener("pointerleave", rest);
    document.addEventListener("motionchange", rest);
  },

  /** The header clock has switched between demo and live time: the new time drops the last 6 px into place, its dot follows. */
  tick(clock) {
    const time = clock?.querySelector?.("b");
    if (!time || Motion.reduced() || typeof time.animate !== "function") return;
    const swing = { duration: Motion.dur.base, easing: Motion.ease.enter, fill: "backwards" };
    clock.querySelector(".clock-text").animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], swing);
    clock.animate([{ transform: "scale(1)" }, { transform: "scale(1.6)", offset: 0.4 }, { transform: "scale(1)" }], { ...swing, delay: 80, pseudoElement: "::before" });
  },

  /** Glow a node once (the better-value pack when the smaller one is picked). */
  glow(node) {
    if (!node || Motion.reduced()) return;
    node.classList.remove("glow");
    void node.offsetWidth;
    node.classList.add("glow");
  },

  /** The page's own layer for flights that cross sections: it moves with the page, so a scroll does not lose them. */
  air() {
    let layer = document.querySelector(".air.is-page");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "air is-page";
      layer.setAttribute("aria-hidden", "true");
      document.body.append(layer);
    }
    return layer;
  },

  /** Put `inner` in the air and run `fly(ghost, layer)`; it leaves the page when it lands, or at the next press or key. */
  launch(inner, colour, fly, onLand) {
    const ghost = document.createElement("span");
    if (colour) inner.style.setProperty("--shop", colour);
    ghost.append(inner);
    const layer = Motion.air();
    layer.append(ghost);
    const moves = fly(ghost, layer);
    const skip = () => { for (const move of moves) move.finish(); };
    document.addEventListener("pointerdown", skip, true);
    document.addEventListener("keydown", skip, true);
    document.addEventListener("motionchange", skip);
    Promise.all(moves.map((move) => move.finished)).catch(() => {}).then(() => {
      document.removeEventListener("pointerdown", skip, true);
      document.removeEventListener("keydown", skip, true);
      document.removeEventListener("motionchange", skip);
      ghost.remove();
      onLand?.();
    });
  },

  /** Fly `inner` across the page from one rect to another. When motion is reduced it has simply landed. */
  send(inner, from, to, { colour, onLand, ...how } = {}) {
    if (Motion.reduced()) { onLand?.(); return; }
    Motion.launch(inner, colour, (ghost, layer) => Motion.flip(ghost, layer, from, to, how), onLand);
  },

  /** Fold a sheet the size of `at` down into its own middle. */
  fold(inner, at, { colour, duration = 340 } = {}) {
    if (Motion.reduced()) return;
    Motion.launch(inner, colour, (ghost, layer) => {
      const box = layer.getBoundingClientRect();
      const place = `translate(${at.left - box.left}px, ${at.top - box.top}px)`;
      return [
        inner.animate([{ transform: `${place} scale(1)` }, { transform: `${place} scale(${Math.min(1, 110 / at.width)}, ${Math.min(1, 34 / at.height)})` }], { duration, easing: Motion.ease.standard, fill: "both" }),
        inner.animate([{ opacity: 0 }, { opacity: 0.96, offset: 0.2 }, { opacity: 0.96, offset: 0.7 }, { opacity: 0 }], { duration, fill: "both" }),
      ];
    });
  },

  /**
   * Run `play` once, the first time `node` is at least `share` on screen (or fills that share of a short
   * screen). Without IntersectionObserver it runs at once. Never tied to the scroll position.
   * Returns a function that stops waiting.
   */
  onceVisible(node, play, share = 0.35) {
    if (!node) return () => {};
    if (typeof IntersectionObserver !== "function") { play(); return () => {}; }
    const seen = (e) => e.isIntersecting && (e.intersectionRatio >= share || e.intersectionRect.height >= innerHeight * share);
    const io = new IntersectionObserver((entries) => {
      if (!entries.some(seen)) return;
      io.disconnect();
      play();
    }, { threshold: [0, share, 0.5, 1] });
    io.observe(node);
    return () => io.disconnect();
  },

  /**
   * Roll an amount up to `finalText` ("₹748", "9"), ease-out, tabular figures in CSS. While it rolls, a screen
   * reader still finds the final amount (`say`): the moving digits are a copy marked aria-hidden. It runs on an
   * animation's clock, so it slows, pauses and finishes with everything else. Nothing changes until `delay` is over.
   * Returns a stop function that jumps to the end.
   */
  countTo(node, finalText, { duration = 900, delay = 0, from = 0, say = finalText } = {}) {
    if (!node) return () => {};
    const match = /^(\D*)([\d,]+)(.*)$/.exec(finalText);
    if (Motion.reduced() || !match || typeof node.animate !== "function") { node.textContent = say; return () => {}; }
    const target = Number(match[2].replace(/,/g, ""));
    const clock = node.animate(null, { duration, delay, fill: "forwards" });
    let digits = null;
    let over = false;
    let drawn = null;
    const show = (value) => {
      if (!digits || digits.parentNode !== node) {
        drawn = null;
        const said = document.createElement("span");
        said.className = "roll-said";
        said.textContent = say;
        digits = document.createElement("span");
        digits.setAttribute("aria-hidden", "true");
        node.replaceChildren(said, digits);
      }
      const text = `${match[1]}${Math.round(value).toLocaleString("en-IN")}${match[3]}`;
      if (text !== drawn) { digits.textContent = text; drawn = text; }
    };
    const end = () => {
      if (over) return;
      over = true;
      clock.cancel();
      if (say === finalText) node.textContent = finalText; else show(target);
    };
    const tick = () => {
      if (over) return;
      const t = clock.effect.getComputedTiming().progress;
      if (t === 1) { end(); return; }
      if (t !== null) show(from + (target - from) * (1 - (1 - t) ** 3));
      requestAnimationFrame(tick);
    };
    // Until its turn comes nothing is asked of the page: a loop through the wait made it redraw on every frame.
    const wait = setTimeout(() => requestAnimationFrame(tick), Math.max(0, delay - 40));
    clock.finished.then(end, () => {}); // also where frames are not drawn: a tab in the background
    return () => { over = true; clearTimeout(wait); clock.cancel(); node.textContent = say; };
  },
};

// In a browser only: the tests' page stand-in has no matchMedia and no footer to search.
if (typeof matchMedia === "function") { Motion.mountToggle(); Motion.holdLanding(); }
