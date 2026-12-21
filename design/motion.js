// Small motion utilities for CornerNet and the shops. Every moment is 150–400 ms, means
// something (a chip recognised, a shop answering, a total arriving), never blocks input,
// never plays twice for the same event, and becomes an instant state change under
// prefers-reduced-motion. Transform and opacity only.
const SPRING = "linear(0, 0.0469, 0.1562, 0.2924, 0.4326, 0.5631, 0.6766, 0.7706, 0.8451, 0.9017, 0.9432, 0.9723, 0.9915, 1.0035, 1.0102, 1.0132, 1.0138, 1.013, 1.0114, 1.0095, 1.0075, 1.0058, 1.0042, 1.003, 1)";

export const Motion = {
  /** The v2 tokens, for scripts (the same values as tokens.css and motion.css). */
  dur: { instant: 100, quick: 180, base: 260, smooth: 400, story: 750, spring: 500 },
  ease: { standard: "cubic-bezier(0.2, 0, 0, 1)", enter: "cubic-bezier(0.05, 0.7, 0.1, 1)", exit: "cubic-bezier(0.3, 0, 0.8, 0.15)", spring: SPRING },
  stagger: 45,

  reduced() {
    // Outside a browser (the tests' DOM stub) every moment is an instant state change.
    if (typeof matchMedia !== "function" || typeof requestAnimationFrame !== "function") return true;
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  /**
   * Count a rupee amount up to its final text over ~400 ms (or `duration`). The final text is always the
   * page's own string (never a rounded animation value).
   */
  countUp(node, finalText, key, duration = 400) {
    if (!node) return;
    node.textContent = finalText;
    if (Motion.reduced() || node.dataset.counted === key) return;
    node.dataset.counted = key;
    const match = /^(₹)([\d,]+)(.*)$/.exec(finalText);
    if (!match) return;
    const target = Number(match[2].replace(/,/g, ""));
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      node.textContent = t < 1 ? `${match[1]}${Math.round(target * eased).toLocaleString("en-IN")}${match[3]}` : finalText;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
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

  /** Glow a node once (the better-value pack when the smaller one is picked). */
  glow(node) {
    if (!node || Motion.reduced()) return;
    node.classList.remove("glow");
    void node.offsetWidth;
    node.classList.add("glow");
  },

  /**
   * Run `play` once, the first time `node` is at least `share` on screen (or fills that share of a short
   * screen). Without IntersectionObserver it runs at once. Never tied to the scroll position.
   */
  onceVisible(node, play, share = 0.35) {
    if (!node) return;
    if (typeof IntersectionObserver !== "function") { play(); return; }
    const seen = (e) => e.isIntersecting && (e.intersectionRatio >= share || e.intersectionRect.height >= innerHeight * share);
    const io = new IntersectionObserver((entries) => {
      if (!entries.some(seen)) return;
      io.disconnect();
      play();
    }, { threshold: [0, share, 0.5, 1] });
    io.observe(node);
  },

  /**
   * A scene (data-scene) plays its parts (.sc-part, motion.css) once when 35% of it is on screen. While it
   * waits below the fold its parts are hidden (.is-waiting); one already on screen at load plays straight
   * away. Reduced motion: a 150 ms fade. The classes go when the last part lands, leaving the page as written.
   */
  scene(node, { share = 0.35, total = 1600 } = {}) {
    if (!node || node.dataset.played) return;
    const r = node.getBoundingClientRect?.();
    const below = r && r.top > innerHeight * 0.9;
    if (below && !Motion.reduced()) node.classList.add("is-waiting");
    Motion.onceVisible(node, () => {
      node.dataset.played = "1";
      node.classList.remove("is-waiting");
      node.classList.add("is-playing");
      setTimeout(() => node.classList.remove("is-playing"), Motion.reduced() ? 200 : total);
    }, share);
  },

  /**
   * Roll an amount up like an odometer: from zero to `finalText` ("₹748", "9"), ease-out, tabular figures
   * in CSS. The node ends on the page's own string. Returns a stop function that jumps to the end.
   */
  countTo(node, finalText, { duration = 900, delay = 0 } = {}) {
    if (!node) return () => {};
    const match = /^(\D*)([\d,]+)(.*)$/.exec(finalText);
    if (Motion.reduced() || !match || typeof requestAnimationFrame !== "function") { node.textContent = finalText; return () => {}; }
    const target = Number(match[2].replace(/,/g, ""));
    let raf = 0; let start = 0;
    node.textContent = `${match[1]}0${match[3]}`;
    const tick = (now) => {
      if (!start) start = now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - (1 - t) ** 3;
      node.textContent = t < 1 ? `${match[1]}${Math.round(target * eased).toLocaleString("en-IN")}${match[3]}` : finalText;
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); node.textContent = finalText; };
  },
};
