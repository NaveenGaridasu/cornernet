// The hero's story, under 6 seconds, played once if the picture is on screen as the page opens, and on "Play again":
// the example list writes itself on the phone; you say OK; each item lifts off the phone and flies to the one shop that
// is asked about it; that shop's shutter rolls up and its price springs in; the three prices fly back into the total,
// which rolls up to ₹748 as they land. The cards never leave, so the picture reads at every frame, and the page as
// written is the final state (scripts off, motion reduced, or the story over). Any press on the page, any key, or
// scrolling on, jumps to the end; a telling asked for with the button plays through while it is on screen.
import { Motion } from "./motion.js";
import { good, GOOD_OF } from "./goods.js";

const E = Motion.ease;
// The clock, in milliseconds. One shop at a time, so there is one thing to follow.
const T = { write: 160, ok: 760, items: 1150, shopEvery: 520, flight: 700, prices: 3100, priceEvery: 240, priceFlight: 620, save: 4640 };
const LAND = 0.78; // how far through a flight it reads as landed
const CLEAR = 160; // what will arrive steps out first, rather than blinking out
const SCROLL_AWAY = 48; // px of wheel travel that ends the story

export function startHeroStory() {
  const stage = document.querySelector(".hero-stage");
  if (!stage || typeof stage.animate !== "function") return;
  const one = (s) => stage.querySelector(s);
  const q = (s) => [...stage.querySelectorAll(s)];
  const total = one(".hero-best-total .num-accent");
  const count = one(".hero-count [data-count]");
  const save = one(".hero-best-save");
  const okCard = one(".hero-ok");
  const pay = one(".hero-pay");
  const shops = q(".hero-shop");
  // Which shop each line goes to is already in the page: the dot in front of it wears that shop's colour.
  const colour = (node) => node.style.getPropertyValue("--shop").trim();
  const bars = q(".hero-best-bar i");
  const lines = q(".hero-list li").map((li) => ({ li, name: li.children[1], shop: colour(li.children[0]) }));
  let running = [];
  let stops = [];
  let layer = null;
  let turned = 0; // how far the wheel has turned since the story began
  let coming = false; // "Play again" is bringing the picture into view
  let asked = false; // this telling was asked for with "Play again", so a stray press or a little scrolling does not end it

  const finish = () => {
    for (const stop of stops) stop();
    for (const a of running) a.cancel(); // nothing is held at an end state: without them the page is as written
    running = []; stops = [];
    layer?.remove(); layer = null;
    save.classList.remove("shimmer-once");
    stage.classList.remove("is-telling");
  };

  const go = (node, frames, { at = 0, dur = Motion.dur.base, ease = E.enter } = {}) => {
    const a = node.animate(frames, { duration: dur, delay: at, easing: ease, fill: "backwards" });
    running.push(a);
    return a;
  };
  /** Bring a part in at `at`; until then it is away, after a short fade out (the later animation wins). */
  const arrive = (node, frames, options) => {
    const a = go(node, frames, options);
    go(node, [{ opacity: 1, transform: "none", clipPath: "none" }, { opacity: 0, transform: "none", clipPath: "none" }], { dur: CLEAR, ease: "linear" });
    return a;
  };
  /** A traveller for the air: an unsized box (across) holding what is seen (down, size, fade). */
  const traveller = (className, text, shop) => {
    const outer = document.createElement("span");
    const inner = document.createElement("span");
    inner.className = className;
    inner.textContent = text;
    if (GOOD_OF[text]) inner.insertAdjacentHTML("afterbegin", good(GOOD_OF[text])); // the thing itself, with its name
    inner.style.setProperty("--shop", shop);
    outer.append(inner);
    layer.append(outer);
    return outer;
  };

  const play = (byRequest = false) => {
    finish();
    if (Motion.reduced()) return;
    asked = byRequest;
    turned = 0;
    stage.classList.add("is-telling");
    layer = document.createElement("div");
    layer.className = "air";
    layer.setAttribute("aria-hidden", "true");
    stage.append(layer);

    // Measure once, where everything will be: a part still rising or leaning is put at its end for the measuring only.
    stage.style.setProperty("--tx", "0"); stage.style.setProperty("--ty", "0");
    const moving = stage.getAnimations({ subtree: true }).map((a) => [a, a.currentTime, a.effect.getComputedTiming().endTime]);
    for (const [a, , end] of moving) a.currentTime = end;
    const box = (node) => node.getBoundingClientRect();
    const flights = [];
    shops.forEach((shop, s) => {
      const key = colour(bars[s]);
      const front = box(shop.querySelector(".hero-front"));
      const mine = lines.filter((line) => line.shop === key);
      // They land side by side on the shop's front, not on top of each other.
      const spot = (i) => ({ left: front.left + (i - (mine.length - 1) / 2) * 34, top: front.top + 14 + (i % 2 ? 16 : -10), width: front.width, height: front.height });
      mine.forEach((line, i) => flights.push({ from: box(line.name), to: spot(i), at: T.items + s * T.shopEvery + Motion.staggerAt(i), text: line.name.textContent, shop: key, kind: "air-item", dur: T.flight, shrink: 0.55 }));
      const price = shop.querySelector(".hero-shop-price");
      flights.push({ from: box(price), to: box(bars[s]), at: T.prices + s * T.priceEvery, text: price.textContent, shop: key, kind: "air-price", dur: T.priceFlight, shrink: 0.7 });
    });
    for (const [a, was] of moving) a.currentTime = was;
    for (const f of flights) f.ghost = traveller(f.kind, f.text, f.shop);

    // The list writes itself, a line at a time.
    // Below 900 px the list sits under the first screen: someone scrolling past must never meet it half-written.
    if (matchMedia("(min-width: 900px)").matches) lines.forEach(({ li }, i) => arrive(li, [{ clipPath: "inset(0 100% 0 0)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { clipPath: "inset(0 0 0 0)", opacity: 1 }], { at: T.write + Motion.staggerAt(i), dur: Motion.dur.smooth, ease: E.standard }));
    stops.push(Motion.countTo(count, count.dataset.count, { duration: 600, delay: T.write }));

    // You say OK, and only then does anything leave the phone.
    arrive(okCard, [{ opacity: 0, transform: "translateY(18px) scale(0.92)" }, { opacity: 1, transform: "none" }], { at: T.ok, dur: Motion.dur.spring, ease: E.spring });
    go(okCard.querySelector(".tile"), [{ transform: "scale(0.4) rotate(-40deg)" }, { transform: "none" }], { at: T.ok + 90, dur: 620, ease: E.spring });

    // Each item flies to its shop. As the first lands the shop gives a soft pulse, then its price comes up.
    for (const f of flights) running.push(...Motion.flip(f.ghost, layer, f.from, f.to, { delay: f.at, duration: f.dur, shrink: f.shrink }));
    shops.forEach((shop, s) => {
      const leaves = T.items + s * T.shopEvery;
      const lands = leaves + T.flight * LAND;
      go(shop, [{ transform: "none" }, { transform: "scale(1.03)", offset: 0.35 }, { transform: "none" }], { at: lands, dur: 460, ease: E.standard });
      // The shutter is down until the first item gets there.
      const shutter = shop.querySelector(".shutter");
      if (shutter) { go(shutter, [{ transform: "none" }, { transform: "scaleY(0)" }], { at: lands - 60, dur: 680, ease: E.enter }); }
      arrive(shop.querySelector(".hero-shop-price"), [{ opacity: 0, transform: "translateY(16px) scale(0.7)" }, { opacity: 1, transform: "none" }], { at: lands + 160, dur: Motion.dur.spring, ease: E.spring });
    });

    // The three prices fly into the total card, each to its own share of the bar, which waits there faintly. The
    // total starts with the first and rolls on with each one that lands.
    const amount = (text) => Number(text.replace(/\D/g, ""));
    const prices = shops.map((shop) => amount(shop.querySelector(".hero-shop-price").textContent));
    let sum = 0;
    prices.forEach((price, s) => {
      const leaves = T.prices + s * T.priceEvery;
      const lands = leaves + T.priceFlight * LAND;
      if (s === 0) arrive(total, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { at: lands, dur: Motion.dur.base });
      const last = s === prices.length - 1;
      stops.push(Motion.countTo(total, `₹${sum + price}`, { from: sum, delay: lands, duration: last ? 520 : T.priceEvery, say: total.dataset.say }));
      go(bars[s], [{ opacity: 1 }, { opacity: 0.22 }], { dur: CLEAR, ease: "linear" });
      go(bars[s], [{ opacity: 0.22 }, { opacity: 1 }], { at: lands, dur: Motion.dur.smooth, ease: E.standard });
      if (pay) go(pay, [{ transform: "none" }, { transform: "scale(1.035)", offset: 0.35 }, { transform: "none" }], { at: lands, dur: 420, ease: E.standard });
      sum += price;
    });

    // The saving settles, with one shimmer; then the delivery line.
    const settled = arrive(save, [{ opacity: 0, transform: "scale(0.9)" }, { opacity: 1, transform: "none" }], { at: T.save, dur: Motion.dur.spring, ease: E.spring });
    settled.finished.then(() => { if (running.includes(settled)) save.classList.add("shimmer-once"); }, () => {});
    const when = arrive(one(".hero-best-when"), [{ opacity: 0 }, { opacity: 1 }], { at: T.save + 120, dur: Motion.dur.smooth });
    const all = running;
    Promise.all([when.finished, settled.finished]).then(() => {
      if (running !== all) return;
      layer?.remove(); layer = null;
      stage.classList.remove("is-telling");
    }, () => {});
  };

  /** Scroll so the phone stands just under the header, unless all of it is on screen; resolves when the page is still. */
  const inView = () => new Promise((done) => {
    const picture = one(".hero-phone").getBoundingClientRect();
    const header = Math.max(0, document.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 0); // on a phone it scrolls away
    if (picture.top >= header && picture.bottom <= innerHeight) return done();
    const by = Math.round(picture.top - header - 16);
    if (Math.abs(by) < 2) return done();
    const timer = setTimeout(end, 1200);
    function end() { clearTimeout(timer); removeEventListener("scrollend", end); done(); }
    addEventListener("scrollend", end);
    scrollBy({ top: by, behavior: "smooth" });
  });

  total.dataset.say = total.textContent;
  // "Play again": made here, so it is not there with scripts off or where the system reduces motion.
  if (!Motion.reduced() || document.documentElement.dataset.motion === "reduce") {
    const again = document.createElement("button");
    again.type = "button";
    again.className = "hero-again";
    again.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z"/></svg>Play again';
    // The button sits under the picture, so whoever presses it has often scrolled the picture off the top. Bring the
    // picture back under the header first, and tell the story once it is there to be seen.
    again.addEventListener("click", async () => {
      if (coming) return;
      coming = true;
      await inView();
      coming = false;
      play(true);
    });
    stage.append(again);
  }
  // Interruptible: a press anywhere, any key, a scroll, or the switch to reduced motion jumps to the end.
  // A telling the visitor asked for is theirs: a double press or a nudge of the page must not end it before it is
  // seen. That one ends with Escape, with reduced motion, or when the picture leaves the screen.
  const cut = () => { if (stage.classList.contains("is-telling")) finish(); };
  document.addEventListener("pointerdown", () => { if (!asked) cut(); });
  document.addEventListener("keydown", (event) => { if (!asked || event.key === "Escape") cut(); });
  document.addEventListener("motionchange", cut);
  if (typeof IntersectionObserver === "function") new IntersectionObserver(([entry]) => { if (asked && !entry.isIntersecting) cut(); }).observe(one(".hero-phone"));
  // A visitor who scrolls on is not watching the story: everything is in place at once, so no part of the
  // picture is still on its way when it is half off the screen. The wheel (or trackpad) says so; a touch or
  // a key already ends it above. A few pixels of drift do not count, and the page's position is never read.
  addEventListener("wheel", (event) => { if (asked) return; turned += Math.abs(event.deltaY); if (turned > SCROLL_AWAY) cut(); }, { passive: true });

  stage.dataset.story = "ready";
  // The story tells itself only if the picture is on screen as the page opens. A picture the visitor reaches by
  // scrolling (on a phone it sits under the words) is already complete and stays so: a story that began then would
  // leave the total blank for its first seconds. "Play again" tells it there.
  if (typeof IntersectionObserver !== "function") return;
  const io = new IntersectionObserver((entries) => {
    io.disconnect();
    const first = entries[0];
    const onScreen = first.isIntersecting && (first.intersectionRatio >= 0.35 || first.intersectionRect.height >= innerHeight * 0.35);
    if (onScreen) play();
  }, { threshold: [0, 0.35] });
  io.observe(stage);
}
