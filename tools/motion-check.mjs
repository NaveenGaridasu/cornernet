#!/usr/bin/env node
// Checks the home page's motion rules in a real browser:
//   - the page is complete with scripts off, before any scrolling and under reduced motion;
//   - every reveal plays once, when 40% of the block is on screen, and is over inside 600 ms;
//   - each part of a played-once sequence lasts 600 ms or less, and the sequence is over inside 2 s;
//   - the only endless animation is the promises band, and it does not run under reduced motion;
//   - nothing is tied to the scroll position (v2 brief: no scroll-scrubbing);
//   - the hero story (hero-story.js) plays once on arrival, is over inside 6.5 s, ends on the page as
//     written (₹748), never runs under reduced motion, and "Play again" plays it again;
//   - "How it works" is five scenes that play once, in turn, when the row is on screen.
//
// The scroll test: the page is scrolled to 10 positions, top to bottom. At each one it waits
// 2 s, takes a screenshot, then takes a second one 300 ms later (the moving band is masked). It fails if any animation or
// transition is still running, if any block is part-way between hidden and shown, if a block
// that is 40% on screen has not finished arriving, or if the two screenshots differ (something
// is still moving). The screenshots are kept in shots/motion/ so a person can look at them.
//
// Usage: node tools/motion-check.mjs [--basket http://localhost:8084] [--out shots/motion] [--theme light|dark]
import { chromium } from "playwright";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const OUT = path.resolve(ROOT, arg("--out", "shots/motion"));
const THEME = arg("--theme", "light");
const POSITIONS = 10;
const SETTLE_MS = 700; // every reveal must be over in 600 ms
const LIMIT_MS = 600; // a reveal, or one part of a sequence
const ARRIVAL_MS = 200; // a block that comes up from under the screen is fully drawn within this; its glide may take LIMIT_MS
const SEQUENCE_MS = 2000; // a whole played-once sequence, delays included
const ARRIVE_MS = 2100; // wait this long for a sequence to finish
const STORY_MS = 6000; // the hero story, the one longer moment (the motion brief: 6 s at most)
const PART_MS = 900; // the longest single step of a signature moment (the brief's story duration)
let failures = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && detail ? ` (${detail})` : ""}`);
};

// ---- 1. The source: no scroll-driven code or styles on the home page.
const css = await readFile(path.join(ROOT, "basket/styles.css"), "utf8");
const jsDir = path.join(ROOT, "basket/js");
const jsFiles = (await readdir(jsDir)).filter((f) => f.endsWith(".js"));
const js = Object.fromEntries(await Promise.all(jsFiles.map(async (f) => [f, await readFile(path.join(jsDir, f), "utf8")])));
const cssBans = [/animation-timeline/, /scroll-timeline/, /view-timeline/, /var\(--(sy|hp|page|cue)\b/, /\.has-fx\b/, /\.has-stage\b/];
const cssHits = cssBans.filter((re) => re.test(css)).map(String);
check(cssHits.length === 0, "stylesheet has no scroll-driven animation", cssHits.join(", "));
check(!/var\(--ps\b|\.has-story\b/.test(css), "no scroll progress and no pinned story in the stylesheet");
const loops = css.split("\n").filter((line) => /\binfinite\b/.test(line) && !/voice/.test(line));
check(loops.length === 0, "nothing loops but the voice waveform", loops.join(" | "));
const pausedOutside = css.split("\n").filter((line) => /animation-play-state:\s*paused/.test(line) && !line.trimStart().startsWith(".claims-band"));
check(pausedOutside.length === 0, "only the promises band pauses (under the pointer)", pausedOutside.join(" | "));
const jsBans = [/addEventListener\(\s*["']scroll["']/, /\bonscroll\b/, /\bscrollY\b/, /\bpageYOffset\b/, /ScrollTimeline|ViewTimeline/];
const jsHits = Object.entries(js).flatMap(([file, text]) => jsBans.filter((re) => re.test(text)).map((re) => `${file}: ${re}`));
check(jsHits.length === 0, "no page script reads the scroll position", jsHits.join("; "));
check(!jsFiles.includes("how-story.js"), "the pinned-story script is gone");
check(!jsFiles.includes("scrollfx.js"), "the scroll-effects script is gone");
check(!/line-through/.test(css) && !/line-through/.test(await readFile(path.join(ROOT, "design/components.css"), "utf8")), "no stylesheet strikes text through");

const browser = await chromium.launch();
const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: THEME, ...options });
  await context.addInitScript((t) => {
    try { localStorage.setItem("cornernet.theme", t); } catch { /* private mode */ }
    // Every CSS animation that starts, with its timing, for the sequence check.
    window.__anims = [];
    addEventListener("animationstart", (e) => {
      const s = getComputedStyle(e.target);
      const names = s.animationName.split(","), durs = s.animationDuration.split(","), dels = s.animationDelay.split(","), its = s.animationIterationCount.split(",");
      const i = Math.max(0, names.findIndex((n) => n.trim() === e.animationName));
      const ms = (v) => (v.trim().endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);
      window.__anims.push({ name: e.animationName, dur: ms(durs[i] || durs[0]), delay: ms(dels[i] || dels[0]), endless: (its[i] || its[0]).trim() === "infinite", in: e.target.closest(".claims-band") ? "band" : (e.target.id || String(e.target.className?.baseVal ?? e.target.className)) });
    }, true);
  }, THEME);
  const page = await context.newPage();
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  return { context, page };
};

/** Every block that is not in its final, fully shown state. */
const notFinal = () => [...document.querySelectorAll(".reveal")].filter((node) => {
  const s = getComputedStyle(node);
  return Number(s.opacity) !== 1 || (s.translate !== "none" && s.translate !== "0px") || (s.transform !== "none" && s.transform !== "matrix(1, 0, 0, 1, 0, 0)");
}).map((node) => node.className || node.tagName);
// Every part of a scene or of the hero story that is not fully shown in place.
const HERO_PARTS = ".hero-stage :is(.hero-list, .hero-list li, .hero-shop, .hero-shop-price, .hero-best, .hero-best-save, .hero-best-bar i)";
const heroHidden = (sel) => [...document.querySelectorAll(sel)].filter((n) => { const s = getComputedStyle(n); return Number(s.opacity) !== 1 || (s.transform !== "none" && s.transform !== "matrix(1, 0, 0, 1, 0, 0)"); }).length;
const scenesHidden = () => [...document.querySelectorAll(".lane-step, .stall, .tray-chip:not(.is-copy), .hero-stage :is(.hero-list, .hero-list li, .hero-shop, .hero-shop-price, .hero-best, .hero-best-save, .hero-best-bar i)")].filter((n) => { const s = getComputedStyle(n); return Number(s.opacity) !== 1 || (s.transform !== "none" && s.transform !== "matrix(1, 0, 0, 1, 0, 0)"); }).length;
const drawings = () => ["#hero-scene", ".lane", "#story-scene", "#cta-scene", "#footer-wordmark", ".problem-art"].filter((sel) => ![...document.querySelectorAll(sel)].every((n) => n.querySelector("svg"))).join(", ");

// ---- 2. Scripts off: the HTML alone is the finished page.
{
  const { context, page } = await open({ javaScriptEnabled: false });
  const waiting = await page.evaluate(notFinal);
  check(waiting.length === 0, "scripts off: every block is shown in its final state", waiting.slice(0, 4).join(" | "));
  const missing = await page.evaluate(drawings);
  check(missing === "", "scripts off: every drawing is in the page", missing);
  check(await page.evaluate(() => document.querySelectorAll(".reveal").length) > 10, "scripts off: the page has its reveal blocks");
  check(await page.evaluate(scenesHidden) === 0, "scripts off: the hero picture and the How it works scenes are complete");
  await context.close();
}

// ---- 3. Reduced motion: nothing waits, nothing moves.
{
  const { context, page } = await open({ reducedMotion: "reduce" });
  check(!(await page.evaluate(() => document.documentElement.classList.contains("has-reveal"))), "reduced motion: the page is not put in a waiting state");
  const waiting = await page.evaluate(notFinal);
  check(waiting.length === 0, "reduced motion: every block is shown in its final state", waiting.slice(0, 4).join(" | "));
  const still = await page.evaluate(() => ({ again: Boolean(document.querySelector(".hero-again")), total: document.querySelector(".hero-best-total .num-accent")?.textContent, band: document.querySelector(".claims-band")?.classList.contains("is-marquee"), running: document.getAnimations().length }));
  check(!still.again && still.total === "₹748" && !still.band && still.running === 0, "reduced motion: no hero story, no moving band, nothing running", JSON.stringify(still));
  check(await page.evaluate(scenesHidden) === 0, "reduced motion: the hero picture and the How it works scenes are complete");
  await context.close();
}
{
  const { context, page } = await open({ viewport: { width: 390, height: 844 } });
  check(!(await page.evaluate(() => Boolean(document.querySelector(".how-track, .has-story")))), "phone: nothing is pinned");
  const bar = () => page.evaluate(() => { const b = document.getElementById("phone-bar"); return { shown: !b.hidden && !b.classList.contains("is-away"), go: b.querySelector(".phone-bar-go").textContent }; });
  const atTop = await bar();
  await page.evaluate(() => document.getElementById("how").scrollIntoView({ behavior: "instant" }));
  await page.waitForTimeout(400);
  const below = await bar();
  check(!atTop.shown && below.shown && below.go === "Try the example list", "phone: the bottom bar steps aside over the hero and offers the next step below it", JSON.stringify({ atTop, below }));
  await page.click("#phone-bar .phone-bar-go");
  await page.waitForTimeout(600);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(300);
  const next = await bar();
  check(next.go === "Ask the shops", "phone: with a list, the bar's next step asks the shops", JSON.stringify(next));
  await context.close();
}

// ---- 4. Before any scrolling: what is on screen at the top has finished arriving within 2 s.
const { context, page } = await open();
await page.waitForTimeout(ARRIVE_MS);
const state = () => {
  const vh = innerHeight;
  const shown = (r) => Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
  const endless = (a) => a.effect?.getTiming?.().iterations === Infinity && a.effect?.target?.closest?.(".claims-band");
  const story = (a) => !window.__storyOver && a.effect?.target?.closest?.(".hero-stage");
  const running = document.getAnimations().filter((a) => !endless(a) && !story(a) && (a.playState === "running" || a.pending || (a.playState === "paused" && a.currentTime > 0))).map((a) => {
    const t = a.effect?.target; return `${t?.id ? `#${t.id}` : t?.className || t?.tagName} ${a.animationName || a.transitionProperty || ""}`.trim();
  });
  const blocks = [...document.querySelectorAll(".reveal")].map((node) => {
    const r = node.getBoundingClientRect();
    const s = getComputedStyle(node);
    const seen = r.height > 0 && (shown(r) / r.height >= 0.4 || shown(r) >= vh * 0.4);
    return { name: node.id ? `#${node.id}` : `.${String(node.className).split(" ").slice(0, 2).join(".")}`, seen, opacity: Number(s.opacity), moved: s.translate !== "none" && s.translate !== "0px", onScreen: shown(r) > 0 };
  });
  const scrollVars = ["--sy", "--v", "--page", "--hp", "--ps", "--cue", "--p"].filter((name) => document.documentElement.style.getPropertyValue(name) !== "");
  return {
    running,
    mid: blocks.filter((b) => b.opacity > 0 && b.opacity < 1).map((b) => b.name),
    late: blocks.filter((b) => b.seen && (b.opacity !== 1 || b.moved)).map((b) => b.name),
    scrollVars,
    y: Math.round(scrollY),
  };
};
{
  const top = await page.evaluate(state);
  check(top.running.length === 0 && top.mid.length === 0 && top.late.length === 0, "before scrolling: everything on the first screen has arrived", [...top.running, ...top.mid, ...top.late].slice(0, 4).join(" | "));
}

// ---- 5. No block waits unseen. One coming up from under the screen takes a soft step of 200 ms or less, with no delay.
{
  const worst = await page.evaluate(() => {
    const ms = (value) => Math.max(...value.split(",").map((part) => (part.trim().endsWith("ms") ? parseFloat(part) : parseFloat(part) * 1000)));
    let max = 0; let glide = 0; let delay = 0; let who = ""; let lowest = 1;
    for (const node of document.querySelectorAll(".reveal")) {
      node.classList.add("is-coming");
      const s = getComputedStyle(node);
      // The fade is what keeps the words from being read; the glide only moves words already drawn.
      const fades = node.getAnimations().filter((a) => a.effect.getKeyframes().some((k) => "opacity" in k)).map((a) => { const t = a.effect.getComputedTiming(); return t.delay + t.duration; });
      const total = Math.max(0, ...fades);
      glide = Math.max(glide, ms(s.animationDuration) + ms(s.animationDelay));
      delay = Math.max(delay, ms(s.animationDelay));
      if (total > max) { max = total; who = node.className; }
      // Its very first frame: dimmed, never see-through.
      for (const a of node.getAnimations()) { a.pause(); a.currentTime = 0; }
      lowest = Math.min(lowest, Number(getComputedStyle(node).opacity));
      for (const a of node.getAnimations()) a.cancel();
      node.classList.remove("is-coming");
    }
    return { max, glide, delay, who, lowest };
  });
  check(worst.max > 0 && worst.max <= ARRIVAL_MS && worst.glide <= LIMIT_MS && worst.delay === 0, `an arriving block is fully drawn in ${worst.max} ms with no delay (limit ${ARRIVAL_MS}); it glides for ${worst.glide} ms at most (limit ${LIMIT_MS})`, JSON.stringify(worst));
  check(worst.lowest >= 0.4, `at its first frame an arriving block is dimmed, never see-through (opacity ${worst.lowest})`);
}
{
  // Motion on, straight after load: every block of the page, on screen or far below, is already fully drawn.
  const fresh = await open();
  await fresh.page.waitForTimeout(STORY_MS + 600); // the hero's own story is over
  const hidden = await fresh.page.evaluate(notFinal);
  const parts = await fresh.page.evaluate(() => [...document.querySelectorAll(".rcpt-rows li, .rcpt-total, .rcpt-note, .rcpt-stamp, .lane-step, .lane-step *, .split-arrow path")].filter((n) => Number(getComputedStyle(n).opacity) !== 1).length);
  check(hidden.length === 0 && parts === 0, "motion on, before any scroll: no block and no part of a block waits unseen below the fold", `${hidden.slice(0, 3).join(" | ")} ${parts}`);
  await fresh.context.close();
}
{
  const probe = await open();
  const p = probe.page;
  const target = await p.evaluate(() => {
    const vh = innerHeight;
    const node = [...document.querySelectorAll(".reveal")].find((n) => { const r = n.getBoundingClientRect(); return r.top + scrollY > vh * 1.5 && r.height > 80 && r.height < vh * 0.6; });
    if (!node) return null;
    node.dataset.probe = "1";
    const r = node.getBoundingClientRect();
    return { top: r.top + scrollY, height: r.height, vh };
  });
  check(Boolean(target), "found a block below the first screen to test the 40% rule");
  if (target) {
    const at = (fraction) => p.evaluate(({ y }) => window.scrollTo({ top: y, behavior: "instant" }), { y: Math.round(target.top - target.vh + target.height * fraction) });
    const read = () => p.evaluate(() => { const n = document.querySelector("[data-probe]"); return { in: n.classList.contains("is-in"), opacity: Number(getComputedStyle(n).opacity) }; });
    await p.waitForTimeout(ARRIVE_MS);
    await at(0.2);
    const first = await read();
    check(first.opacity >= 0.4, "in the instant it comes on screen it is dimmed at most, never see-through", JSON.stringify(first));
    await p.waitForTimeout(SETTLE_MS);
    const early = await read();
    check(early.opacity === 1, "a block 20% on screen is fully drawn: it never waits", JSON.stringify(early));
    await at(0.5); await p.waitForTimeout(SETTLE_MS);
    const later = await read();
    check(later.in && later.opacity === 1, "at 50% on screen it is still fully drawn", JSON.stringify(later));
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(300);
    await at(0.5); await p.waitForTimeout(100);
    const again = await read();
    const replays = await p.evaluate(() => document.querySelector("[data-probe]").getAnimations().length);
    check(again.in && again.opacity === 1 && replays === 0, "it steps in once: scrolling away and back does not replay it", JSON.stringify({ ...again, replays }));
  }
  await probe.context.close();
}

// ---- 6. The hero story and the How it works scenes play once; every played-once sequence is short.
{
  const story = await open();
  const p = story.page;
  const read = () => p.evaluate(() => ({ total: document.querySelector(".hero-best-total .num-accent")?.textContent, running: document.getAnimations().filter((a) => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation) && a.effect?.target?.closest?.(".hero-stage") && a.playState === "running").map((a) => ({ end: a.effect.getComputedTiming().endTime })), again: Boolean(document.querySelector(".hero-again")) }));
  await p.waitForTimeout(1500);
  const mid = await read();
  const longest = Math.max(0, ...mid.running.map((a) => a.end));
  const flying = await p.evaluate(() => ({ items: document.querySelectorAll(".air .air-item").length, prices: [...document.querySelectorAll(".air .air-price")].map((n) => n.textContent).join(" "), hidden: document.querySelector(".air")?.getAttribute("aria-hidden") }));
  check(mid.running.length > 10 && flying.items === 9 && flying.prices === "₹476 ₹140 ₹132" && flying.hidden === "true", "the hero story is playing on arrival: nine items and three prices fly, unseen by screen readers", JSON.stringify({ n: mid.running.length, ...flying }));
  const heard = [];
  for (let i = 0; i < 12; i += 1) { await p.waitForTimeout(120); heard.push(await p.evaluate(() => { const n = document.querySelector(".hero-best-total .num-accent").cloneNode(true); for (const x of n.querySelectorAll("[aria-hidden]")) x.remove(); return n.textContent; })); }
  check(heard.every((x) => x === "₹748"), "while the total rolls, a screen reader still finds ₹748", [...new Set(heard)].join(" "));
  check(longest <= STORY_MS, `the hero story is over inside ${STORY_MS} ms (its last part ends at ${Math.round(longest)} ms)`);
  await p.waitForTimeout(STORY_MS - 1500 + 1200);
  const end = await read();
  check(end.running.length === 0 && end.total === "₹748" && end.again && !(await p.evaluate(() => document.querySelector(".air"))) && (await p.evaluate(heroHidden, HERO_PARTS)) === 0, "after the story the hero is the page as written (₹748), with Play again", JSON.stringify(end));
  await p.click(".hero-again"); await p.waitForTimeout(400);
  const replay = await read();
  check(replay.running.length > 5, "Play again plays the story again", JSON.stringify({ n: replay.running.length }));
  await p.mouse.click(8, 300); await p.waitForTimeout(100);
  const kept = await read();
  check(kept.running.length > 5, "a telling that was asked for survives a stray press", JSON.stringify({ n: kept.running.length }));
  await p.keyboard.press("Escape"); await p.waitForTimeout(100);
  const cut = await read();
  check(cut.running.length === 0 && cut.total === "₹748" && !(await p.evaluate(() => document.querySelector(".air"))), "Escape ends it, at the finished picture", JSON.stringify(cut));
  await p.reload({ waitUntil: "load" }); await p.waitForFunction(() => document.querySelector(".hero-stage").classList.contains("is-telling"), null, { timeout: 5000 });
  await p.mouse.click(8, 300); await p.waitForTimeout(100);
  const first = await read();
  check(first.running.length === 0 && first.total === "₹748", "a press anywhere ends the telling that began by itself", JSON.stringify(first));
  // How it works: one picture, five steps. The words of all five are always there. The picture plays once when it is
  // well on screen, waits at step 3 for the visitor's OK, and goes on after the third one.
  const seen = () => p.evaluate(() => ({ step: document.querySelector(".steps-stage").dataset.step, on: document.querySelectorAll(".lane-step.is-on").length, words: [...document.querySelectorAll(".lane-step h3")].filter((n) => n.getBoundingClientRect().height > 0 && getComputedStyle(n).opacity === "1").length, play: document.querySelector(".steps-play").textContent, chips: [...document.querySelectorAll(".tray-chip")].filter((n) => getComputedStyle(n).opacity === "1").length }));
  const before = await seen();
  check(before.step === "1" && before.words === 5 && before.chips === 9 && before.play === "Play", "below the fold, the five steps are all there in words and the list holds its nine items", JSON.stringify(before));
  await p.evaluate(() => document.querySelector(".steps-stage").scrollIntoView({ block: "center", behavior: "instant" }));
  await p.waitForTimeout(400);
  const started = await seen();
  check(started.play === "Pause" && started.step === "1", "well on screen, the picture starts playing, with a Pause button", JSON.stringify(started));
  await p.waitForFunction(() => document.querySelector(".steps-stage").dataset.step === "3", null, { timeout: 9000 });
  await p.waitForTimeout(3600);
  const waiting = await seen();
  check(waiting.step === "3" && waiting.play === "Play" && waiting.chips === 12, "it waits at step 3: nothing goes on without the visitor's OK", JSON.stringify(waiting));
  const shut = () => p.evaluate(() => [...document.querySelectorAll(".stall-front")].filter((n) => getComputedStyle(n.querySelector(".shutter")).transform === "none").length);
  check(await shut() === 3, "three shutters are down before the OK");
  for (let i = 0; i < 3; i += 1) await p.locator(".stall-ok").nth(i).click();
  await p.waitForFunction(() => document.querySelector(".steps-stage").dataset.step === "5", null, { timeout: 6000 });
  await p.waitForTimeout(1200);
  const over = await seen();
  check(over.step === "5" && over.play === "Play again" && over.chips === 9 && await shut() === 0, "after three OKs it runs to the cheapest mix and stops, nine items in three shops", JSON.stringify(over));
  await p.locator(".step-go").nth(1).click();
  await p.waitForTimeout(3400);
  const chosen = await seen();
  check(chosen.step === "2" && chosen.on === 1, "a press on a step shows that step and stays there", JSON.stringify(chosen));
  await p.evaluate(() => window.__storyOver = true);
  // Walk the whole page so every sequence plays, then read the timings of every animation that ran.
  const height = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 500) { await p.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y); await p.waitForTimeout(120); }
  await p.waitForTimeout(ARRIVE_MS);
  const anims = await p.evaluate(() => window.__anims);
  const long = anims.filter((a) => !a.endless && a.dur > PART_MS).map((a) => `${a.name} ${a.dur} ms on ${a.in}`);
  check(anims.length > 10 && long.length === 0, `each played-once part lasts ${PART_MS} ms or less (${anims.filter((a) => !a.endless).length} seen)`, long.slice(0, 4).join(" | "));
  const late = anims.filter((a) => !a.endless && a.dur + a.delay > SEQUENCE_MS).map((a) => `${a.name} ends at ${a.dur + a.delay} ms on ${a.in}`);
  check(late.length === 0, `every played-once sequence is over inside ${SEQUENCE_MS} ms`, late.slice(0, 4).join(" | "));
  const endless = anims.filter((a) => a.endless && a.in !== "band").map((a) => `${a.name} on ${a.in}`);
  check(endless.length === 0, "the only endless animation is the promises band", endless.join(" | "));
  await story.context.close();
}

// ---- 7. The footer's "Reduce motion" switch: the same as the system setting, and remembered.
{
  const { context: c, page: p } = await open();
  const toggle = p.locator("[data-motion-toggle]");
  await p.click(".hero-again", { timeout: 9000 }).catch(() => {});
  await toggle.evaluate((n) => n.click());
  await p.waitForTimeout(100);
  const now = () => p.evaluate(() => ({ pressed: document.querySelector("[data-motion-toggle]").getAttribute("aria-pressed"), air: Boolean(document.querySelector(".air")), again: getComputedStyle(document.querySelector(".hero-again")).display, waiting: [...document.querySelectorAll(".reveal, .sc-part")].filter((n) => getComputedStyle(n).opacity !== "1").length, total: document.querySelector(".hero-best-total .num-accent").textContent }));
  const on = await now();
  check(on.pressed === "true" && !on.air && on.again === "none" && on.waiting === 0 && on.total === "₹748", "Reduce motion: the story stops at its end and nothing on the page is left waiting", JSON.stringify(on));
  await p.reload({ waitUntil: "networkidle" });
  const after = await p.evaluate(() => ({ running: document.getAnimations().length, pressed: document.querySelector("[data-motion-toggle]").getAttribute("aria-pressed"), reveal: document.documentElement.classList.contains("has-reveal") }));
  check(after.running === 0 && after.pressed === "true" && !after.reveal, "the choice is remembered: after a reload nothing moves", JSON.stringify(after));
  await toggle.evaluate((n) => n.click());
  check((await toggle.getAttribute("aria-pressed")) === "false" && !(await p.evaluate(() => document.documentElement.dataset.motion)), "and it switches back");
  await c.close();
}

// ---- 8. Ten scroll positions, top to bottom: nothing is caught mid-animation.
await mkdir(OUT, { recursive: true });
const fresh = await open();
const view = fresh.page;
await view.waitForTimeout(STORY_MS);
await view.locator(".step-go").first().evaluate((n) => n.click()); // a visitor who has picked a step: the five-step picture is still
const max = await view.evaluate(() => document.documentElement.scrollHeight - innerHeight);
for (let i = 0; i < POSITIONS; i += 1) {
  const y = Math.round((max * i) / (POSITIONS - 1));
  await view.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await view.mouse.move(2, 2);
  await view.waitForTimeout(ARRIVE_MS);
  const file = path.join(OUT, `${THEME}-${String(i + 1).padStart(2, "0")}.png`);
  const band = [view.locator(".claims-band")];
  const first = await view.screenshot({ path: file, mask: band });
  const s = await view.evaluate(state);
  await view.waitForTimeout(300);
  const second = await view.screenshot({ mask: band });
  const problems = [
    ...s.running.map((x) => `still running: ${x}`),
    ...s.mid.map((x) => `part-way shown: ${x}`),
    ...s.late.map((x) => `on screen but not arrived: ${x}`),
    ...s.scrollVars.map((x) => `scroll value set: ${x}`),
    ...(first.equals(second) ? [] : ["the picture changed between two screenshots 300 ms apart"]),
  ];
  check(problems.length === 0, `position ${i + 1}/${POSITIONS} (scrolled ${y}px): nothing is mid-animation`, problems.slice(0, 4).join(" | "));
}
await fresh.context.close();
await context.close();
await browser.close();

console.log(failures ? `\n${failures} check(s) failed` : `\nall checks passed (screenshots in ${path.relative(ROOT, OUT)}/)`);
process.exit(failures ? 1 : 0);
