#!/usr/bin/env node
// The hero story, frame by frame.
//  1. Stopped at set moments (its animations paused at that time), on a desktop and a phone: the picture must read,
//     so the list's shops and cards are all there and no traveller has left the picture. Pictures in shots/story/.
//  2. Frame times: a Chrome trace of the whole story with the CPU slowed 4x. No main-thread task over 16 ms while it
//     plays, once it has been set up (the one task that measures and starts it is reported on its own).
// Needs the local CornerNet server. Usage: node tools/story-check.mjs [--basket http://localhost:8084]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const OUT = path.join(ROOT, "shots/story");
const MOMENTS = [80, 500, 1350, 1850, 2450, 2900, 3350, 3650, 4000, 4900];
const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const FRAME_MS = 16;
await mkdir(OUT, { recursive: true });
let failures = 0;
const check = (ok, label, detail = "") => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`); };
const browser = await chromium.launch();

const telling = (page) => page.waitForFunction(() => document.querySelector(".hero-stage").classList.contains("is-telling"), null, { timeout: 4000 });
const ready = async (size) => {
  const page = await browser.newPage({ viewport: SIZES[size], reducedMotion: "no-preference" });
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector(".hero-stage").scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(200);
  // The story tells itself only when the picture is on screen as the page opens (a desktop). On a phone the picture
  // sits under the words, so the first telling is started here: every size is then measured on a second telling.
  // "Play again" also brings the picture to its place under the header, so every measurement starts from there.
  await page.keyboard.press("Shift");
  await page.evaluate(() => document.querySelector(".hero-again").click()); // no pointer is left resting on the button
  await telling(page);
  await page.keyboard.press("Escape"); // ends a telling that was asked for
  return page;
};

// Someone scrolls down to the button and presses it, the trackpad still coasting: the story must play where they can see it.
for (const size of Object.keys(SIZES)) {
  const page = await browser.newPage({ viewport: SIZES[size], reducedMotion: "no-preference" });
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  await page.keyboard.press("Shift");
  await page.evaluate(() => { const b = document.querySelector(".hero-again").getBoundingClientRect(); scrollTo({ top: scrollY + b.top - 200, behavior: "instant" }); });
  await page.waitForTimeout(200);
  await page.click(".hero-again");
  const began = await telling(page).then(() => true, () => false);
  const at = await page.evaluate(() => { const r = document.querySelector(".hero-phone").getBoundingClientRect(); return [r.x + r.width / 2, r.y + 300]; });
  await page.mouse.click(at[0], at[1]); // the second half of a double press
  await page.mouse.wheel(0, 60);
  await page.waitForTimeout(1500);
  await page.mouse.wheel(0, -60);
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => { const r = document.querySelector(".hero-best").getBoundingClientRect(); return { on: r.top >= 0 && r.bottom <= innerHeight, telling: document.querySelector(".hero-stage").classList.contains("is-telling"), top: Math.round(r.top) }; });
  check(began && seen.on && seen.telling, `${size}: "Play again" brings the picture into view and plays it`, JSON.stringify({ began, ...seen }));
  await page.close();
}

for (const size of Object.keys(SIZES)) {
  const page = await ready(size);
  await page.click(".hero-again");
  await telling(page);
  const bad = [];
  for (const at of MOMENTS) {
    await page.evaluate((t) => { for (const a of document.getAnimations()) if (a.effect?.target?.closest?.(".hero-stage")) { a.pause(); a.currentTime = t; } }, at);
    await page.waitForTimeout(80);
    const off = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth > innerWidth;
      const faded = [".hero-list", ".hero-shop", ".hero-best", ".hero-shop-name", ".lane"].filter((s) => [...document.querySelectorAll(s)].some((n) => getComputedStyle(n).opacity !== "1"));
      const out = [...document.querySelectorAll(".air > * > *")].filter((n) => { const r = n.getBoundingClientRect(); return getComputedStyle(n).opacity > 0 && (r.left < 0 || r.right > innerWidth); }).map((n) => n.textContent);
      return [...(wide ? ["page wider than the screen"] : []), ...faded, ...out];
    });
    if (off.length) bad.push(`${at} ms: ${off.join(", ")}`);
    await page.locator(".hero-stage").screenshot({ path: path.join(OUT, `${size}-${String(at).padStart(4, "0")}.png`) });
  }
  check(bad.length === 0, `${size}: the picture reads at each of ${MOMENTS.length} stopped moments`, bad.join("; "));
  await page.close();
}

for (const size of Object.keys(SIZES)) {
  const page = await ready(size);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.waitForTimeout(1200);
  const events = [];
  cdp.on("Tracing.dataCollected", ({ value }) => events.push(...value));
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["toplevel", "devtools.timeline", "blink.user_timing", "disabled-by-default-devtools.timeline"] } });
  await page.evaluate(() => { performance.mark("story-in"); document.querySelector(".hero-again").click(); return (async () => { for (let i = 0; i < 50 && !document.querySelector(".is-telling"); i++) await Promise.resolve(); performance.mark("story-set"); })(); });
  const frames = await page.evaluate(() => new Promise((resolve) => { const at = []; const t0 = performance.now(); const f = (n) => { at.push(n); if (n - t0 < 5700) requestAnimationFrame(f); else resolve(at.slice(1).map((v, i) => v - at[i])); }; requestAnimationFrame(f); }));
  await cdp.send("Tracing.end"); await done;
  const mark = (name) => events.find((e) => e.name === name);
  const { ts: from, dur = 0, pid, tid } = mark("story-in"); const set = mark("story-set").ts;
  const tasks = events.filter((e) => e.pid === pid && e.tid === tid && /RunTask/.test(e.name) && e.ts + e.dur > from + dur && e.dur);
  const setup = tasks.filter((e) => e.ts <= set).reduce((m, e) => Math.max(m, e.dur / 1000), 0);
  const after = tasks.filter((e) => e.ts > set && e.ts < from + 5.7e6).map((e) => e.dur / 1000).sort((a, b) => b - a);
  const slow = after.filter((d) => d > FRAME_MS);
  const late = frames.filter((d) => d > 34).length;
  check(slow.length === 0, `${size}, CPU slowed 4x: no main-thread task over ${FRAME_MS} ms while the story plays`, `longest ${after[0]?.toFixed(1)} ms${slow.length ? `, ${slow.length} over` : ""}; set-up ${setup.toFixed(0)} ms; ${late} of ${frames.length} frames late`);
  await page.close();
}
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : `\nall checks passed (pictures in ${path.relative(ROOT, OUT)}/)`);
process.exit(failures ? 1 : 0);
