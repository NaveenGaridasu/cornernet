// Small motion utilities for CornerNet and the shops. Every moment is 150–400 ms, means
// something (a chip recognised, a shop answering, a total arriving), never blocks input,
// never plays twice for the same event, and becomes an instant state change under
// prefers-reduced-motion. Transform and opacity only.
export const Motion = {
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
   * Count a rupee amount up to its final text over ~400 ms. The final text is always the
   * page's own string (never a rounded animation value).
   */
  countUp(node, finalText, key) {
    if (!node) return;
    node.textContent = finalText;
    if (Motion.reduced() || node.dataset.counted === key) return;
    node.dataset.counted = key;
    const match = /^(₹)([\d,]+)(.*)$/.exec(finalText);
    if (!match) return;
    const target = Number(match[2].replace(/,/g, ""));
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 400);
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
};
