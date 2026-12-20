#!/usr/bin/env node
// Checks the home page's motion rule in a real browser: nothing is tied to the scroll position,
// every reveal plays once and is over inside 600 ms, and the page is complete with scripts off,
// before any scrolling and under reduced motion.
//
// The scroll test: the page is scrolled to 10 positions, top to bottom. At each one it waits
// 700 ms, takes a screenshot, then takes a second one 300 ms later. It fails if any animation or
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
const LIMIT_MS = 600;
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
const cssBans = [/animation-timeline/, /scroll-timeline/, /view-timeline/, /animation-play-state:\s*paused/, /var\(--(sy|hp|ps|page|cue)\b/, /\.has-fx\b/, /\.has-stage\b/];
const cssHits = cssBans.filter((re) => re.test(css)).map(String);
check(cssHits.length === 0, "stylesheet has no scroll-driven or paused animation", cssHits.join(", "));
const jsBans = [/addEventListener\(\s*["']scroll["']/, /\bonscroll\b/, /\bscrollY\b/, /\bpageYOffset\b/, /ScrollTimeline|ViewTimeline/];
const jsHits = Object.entries(js).flatMap(([file, text]) => jsBans.filter((re) => re.test(text)).map((re) => `${file}: ${re}`));
check(jsHits.length === 0, "page scripts never read the scroll position", jsHits.join("; "));
check(!jsFiles.includes("scrollfx.js"), "the scroll-effects script is gone");
check(!/line-through/.test(css) && !/line-through/.test(await readFile(path.join(ROOT, "design/components.css"), "utf8")), "no stylesheet strikes text through");

const browser = await chromium.launch();
const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: THEME, ...options });
  await context.addInitScript((t) => { try { localStorage.setItem("cornernet.theme", t); } catch { /* private mode */ } }, THEME);
  const page = await context.newPage();
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  return { context, page };
};

/** Every block that is not in its final, fully shown state. */
const notFinal = () => [...document.querySelectorAll(".reveal")].filter((node) => {
  const s = getComputedStyle(node);
  return Number(s.opacity) !== 1 || (s.translate !== "none" && s.translate !== "0px") || (s.transform !== "none" && s.transform !== "matrix(1, 0, 0, 1, 0, 0)");
}).map((node) => node.className || node.tagName);
const drawings = () => ["#hero-scene", "#story-scene", "#uses-scene", "#cta-scene", "#footer-wordmark", ".problem-art"].filter((sel) => ![...document.querySelectorAll(sel)].every((n) => n.querySelector("svg"))).join(", ");

// ---- 2. Scripts off: the HTML alone is the finished page.
{
  const { context, page } = await open({ javaScriptEnabled: false });
  const waiting = await page.evaluate(notFinal);
  check(waiting.length === 0, "scripts off: every block is shown in its final state", waiting.slice(0, 4).join(" | "));
  const missing = await page.evaluate(drawings);
  check(missing === "", "scripts off: every drawing is in the page", missing);
  check(await page.evaluate(() => document.querySelectorAll(".reveal").length) > 10, "scripts off: the page has its reveal blocks");
  await context.close();
}

// ---- 3. Reduced motion: nothing waits, nothing moves.
{
  const { context, page } = await open({ reducedMotion: "reduce" });
  check(!(await page.evaluate(() => document.documentElement.classList.contains("has-reveal"))), "reduced motion: the page is not put in a waiting state");
  const waiting = await page.evaluate(notFinal);
  check(waiting.length === 0, "reduced motion: every block is shown in its final state", waiting.slice(0, 4).join(" | "));
  await context.close();
}

// ---- 4. Before any scrolling: what is on screen at the top is finished within 600 ms of loading.
const { context, page } = await open();
await page.waitForTimeout(SETTLE_MS);
const state = () => {
  const vh = innerHeight;
  const shown = (r) => Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
  const running = document.getAnimations().filter((a) => a.playState === "running" || a.pending || (a.playState === "paused" && a.currentTime > 0)).map((a) => {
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

// ---- 5. Each reveal is short, and waits for 40% of the block.
{
  const worst = await page.evaluate(() => {
    const ms = (value) => Math.max(...value.split(",").map((part) => (part.trim().endsWith("ms") ? parseFloat(part) : parseFloat(part) * 1000)));
    let max = 0; let who = "";
    for (const node of document.querySelectorAll(".reveal")) {
      node.classList.add("is-in");
      const s = getComputedStyle(node);
      const total = ms(s.transitionDuration) + ms(s.transitionDelay);
      if (total > max) { max = total; who = node.className; }
    }
    return { max, who };
  });
  check(worst.max > 0 && worst.max <= LIMIT_MS, `the longest reveal, with its delay, is ${worst.max} ms (limit ${LIMIT_MS})`, worst.who);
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
    await at(0.2); await p.waitForTimeout(SETTLE_MS);
    const early = await read();
    check(!early.in && early.opacity === 0, "a block 20% on screen is still waiting", JSON.stringify(early));
    await at(0.5); await p.waitForTimeout(SETTLE_MS);
    const later = await read();
    check(later.in && later.opacity === 1, "at 50% on screen it has arrived, inside 700 ms", JSON.stringify(later));
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(300);
    await at(0.5); await p.waitForTimeout(100);
    const again = await read();
    check(again.in && again.opacity === 1, "it plays once: scrolling away and back does not replay it", JSON.stringify(again));
  }
  await probe.context.close();
}

// ---- 6. Ten scroll positions, top to bottom: nothing is caught mid-animation.
await mkdir(OUT, { recursive: true });
const fresh = await open();
const view = fresh.page;
const max = await view.evaluate(() => document.documentElement.scrollHeight - innerHeight);
for (let i = 0; i < POSITIONS; i += 1) {
  const y = Math.round((max * i) / (POSITIONS - 1));
  await view.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await view.mouse.move(2, 2);
  await view.waitForTimeout(SETTLE_MS);
  const file = path.join(OUT, `${THEME}-${String(i + 1).padStart(2, "0")}.png`);
  const first = await view.screenshot({ path: file });
  const s = await view.evaluate(state);
  await view.waitForTimeout(300);
  const second = await view.screenshot();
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
