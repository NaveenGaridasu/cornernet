#!/usr/bin/env node
// Fast-scroll check: does anything stay blank on screen after a visitor scrolls fast and stops?
// Usage: node tools/scroll-check.mjs [--env prod|local] [--site cornernet|ravi|greenleaf|dailybake] [--shots] [--out <dir>]
//        node tools/scroll-check.mjs --judge [...]   one screen every 400 ms, a screenshot of every step (a judge's speed)
// Motion is ON here (the other screenshot tools emulate reduced motion, which skips every waiting state).
// For each site, at a desktop and a phone size, the page is scrolled three ways:
//   steps   wheel jumps of a third of the screen, top to bottom, stopping after each
//   fling   ten wheel jumps 16 ms apart (about three screens in a sixth of a second), then a stop
//   jumps   End, Home, and each in-page link in the header
// After every stop it waits SETTLE ms (longer than any entrance on the page) and then looks for blocks that
// are on screen but still see-through: an element whose own opacity is under 0.5 with at least MIN_PX of
// its height inside the window. Such a block is a blank card to the visitor. (Opacity from 0.5 to 0.99 is
// listed as "dim", and does not fail: some labels are dimmed on purpose.) With --shots (and always for a
// failure) the screen is saved to shots/scroll/, or to --out.
// --judge does not wait for the page to settle: it scrolls one screen, waits 400 ms, takes the picture and
// looks. It also counts anything on screen whose entrance is still playing at that moment (half-drawn).
// One thing is counted apart: at the landing, before any scroll, the hero's story may still be telling itself
// (the picture wears .is-telling). Its parts that are yet to come are listed as "story", not as blank blocks.
// After any scroll the story is over, so the same parts would fail like everything else.
import { chromium } from "playwright";
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const ENV = arg("--env", "prod");
const ONLY = arg("--site", "");
const SHOTS = process.argv.includes("--shots");
const CONFIG = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"));
const SITES = Object.entries(CONFIG[ENV]).filter(([id]) => !ONLY || id === ONLY);
const JUDGE = process.argv.includes("--judge");
const OUT = path.resolve(ROOT, arg("--out", "shots/scroll"));
const SETTLE = 900; // ms after a stop; the longest entrance on the page is 320 ms plus a 240 ms stagger
const MIN_PX = 32;  // a sliver under this is not a blank card
const SIZES = [["desktop", { width: 1440, height: 900 }, false], ["phone", { width: 390, height: 844 }, true]];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
let failures = 0, stops = 0, shot = 0, halfDrawn = 0, telling = 0;
const dims = new Map();
const worst = new Map(); // selector -> { px, where }

/** Blocks on screen that are still see-through. */
const blanks = (page, minPx) => page.evaluate((min) => {
  const name = (el) => {
    const cls = typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/).join(".")}` : "";
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls}`.slice(0, 70);
  };
  const found = [];
  for (const el of document.querySelectorAll("body *")) {
    const style = getComputedStyle(el);
    if (Number(style.opacity) >= 0.99 || style.display === "none" || style.visibility === "hidden") continue;
    if ([...el.querySelectorAll("*")].length === 0 && !el.textContent.trim() && !/^(img|svg)$/i.test(el.tagName)) continue;
    if (el.closest("[hidden], [aria-hidden='true'], dialog:not([open])")) continue;
    const r = el.getBoundingClientRect();
    const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    const wide = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    if (seen < min || wide < min || !el.textContent.trim() && !el.querySelector("img, svg")) continue;
    found.push({ story: Boolean(el.closest(".hero-stage.is-telling")), el: name(el), opacity: Number(style.opacity).toFixed(2), px: Math.round(seen), of: Math.round(r.height), share: Math.round((seen / innerHeight) * 100) });
  }
  return found;
}, minPx);

for (const [id, origin] of SITES) {
  for (const [size, viewport, mobile] of SIZES) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference", colorScheme: "light" });
    const page = await context.newPage();
    page.on("pageerror", (e) => { console.log(`FAIL ${id} ${size}: page error ${e.message}`); failures += 1; });
    const label = `${id} ${size}`;
    const stop = async (how, wait = SETTLE, always = false, landing = false) => {
      await page.waitForTimeout(wait);
      stops += 1;
      const y = await page.evaluate(() => Math.round(scrollY));
      const all = await blanks(page, MIN_PX);
      // The landing, before any scroll: the hero's story may still be telling itself (under 6 s, and it ends the
      // moment the page is scrolled). Its parts that are still to come are counted on their own, not as blank blocks.
      // Anywhere else, and for anything outside the story, see-through is a failure.
      const told = landing && y === 0 ? all.filter((f) => f.story && Number(f.opacity) < 0.5) : [];
      if (told.length) { telling += 1; console.log(`story ${label}, at the landing: the hero's story is still being told, ${told.length} part(s) yet to come (${[...new Set(told.map((f) => f.el))].join(", ")})`); }
      const found = all.filter((f) => Number(f.opacity) < 0.5 && !told.includes(f));
      for (const f of all.filter((f) => Number(f.opacity) >= 0.5)) dims.set(`${id} ${f.el}`, f.opacity);
      if (JUDGE) {
        const playing = await page.evaluate((min) => document.getAnimations().filter((a) => {
          const el = a.effect?.target; const t = a.effect?.getComputedTiming?.();
          if (!el || a.playState !== "running" || !t || !Number.isFinite(t.endTime) || t.progress === null) return false;
          const r = el.getBoundingClientRect();
          return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= min && r.width >= min;
        }).length, MIN_PX);
        if (playing && told.length) console.log(`story ${label}, at the landing: ${playing} of the story's moves are in progress`);
        else if (playing) { halfDrawn += 1; console.log(`note ${label}, ${how}, at ${y}px: ${playing} entrance(s) still playing on screen 400 ms after the scroll`); }
      }
      if (found.length || SHOTS || always) {
        shot += 1;
        await page.screenshot({ path: path.join(OUT, `${String(shot).padStart(3, "0")}-${id}-${size}-${how.replace(/[^a-z0-9]+/gi, "-")}-y${y}${found.length ? "-BLANK" : ""}.png`) });
      }
      for (const f of found) {
        failures += 1;
        console.log(`FAIL ${label}, ${how}, stopped at ${y}px: ${f.el} is on screen (${f.px} of ${f.of}px, ${f.share}% of the window) but still see-through (opacity ${f.opacity})`);
        const before = worst.get(`${label} ${f.el}`);
        if (!before || before.px < f.px) worst.set(`${label} ${f.el}`, { px: f.px, share: f.share, how, y });
      }
    };
    const open = async () => {
      await page.goto(`${origin}/`);
      await page.waitForSelector("#demo-clock[data-mounted] b");
      await page.waitForTimeout(1500); // the hero's own entrance
      await page.mouse.move(viewport.width / 2, viewport.height / 2);
    };
    const height = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const wheel = (dy) => mobile ? page.evaluate((d) => window.scrollBy({ top: d, behavior: "instant" }), dy) : page.mouse.wheel(0, dy);

    if (JUDGE) {
      // A judge's scroll: one screen every 400 ms, a picture of every step.
      await open();
      await stop("judge scroll", 400, true, true);
      for (let y = 0, max = await height(); y < max; y += viewport.height) { await wheel(viewport.height); await stop("judge scroll", 400, true); }
      console.log(`     ${label}: checked`);
      await context.close();
      continue;
    }
    // 1. Steps of a third of the screen: every partial position a visitor can stop at.
    await open();
    const step = Math.round(viewport.height / 3);
    for (let y = 0, max = await height(); y < max; y += step) { await wheel(step); await stop("steps"); }

    // 2. Flings: about three screens in a sixth of a second, then a stop. From a fresh page each block is still waiting.
    await open();
    for (let n = 0, max = await height(); n * viewport.height * 3 < max; n += 1) {
      for (let i = 0; i < 10; i += 1) { await wheel(Math.round(viewport.height * 0.3)); await page.waitForTimeout(16); }
      await stop("fling");
    }

    // 3. Jumps: the end, the top, and each in-page link in the header.
    await open();
    await page.keyboard.press("End"); await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await stop("jump to the end");
    await page.keyboard.press("Home"); await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await stop("jump to the top");
    const links = await page.$$eval("header a[href^='#']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))].filter((h) => h.length > 1 && document.querySelector(h)));
    for (const href of links) {
      await page.evaluate((h) => { location.hash = ""; location.hash = h; }, href);
      await stop(`link ${href}`);
    }
    console.log(`     ${label}: checked`);
    await context.close();
  }
}
await browser.close();

if (worst.size) {
  console.log("\nBlocks that stayed blank on screen, at their worst:");
  for (const [key, w] of [...worst].sort((a, b) => b[1].px - a[1].px)) console.log(`  ${key}: ${w.px}px (${w.share}% of the window), ${w.how} at ${w.y}px`);
}
if (dims.size) console.log(`\nDim on purpose or mid-fade (not failing): ${[...dims].map(([k, v]) => `${k} (${v})`).join("; ")}`);
console.log(`\n${stops} stops on ${SITES.length} site(s), 2 sizes${JUDGE ? ", one screen every 400 ms" : ""}. ${failures ? `${failures} blank block(s) seen: screenshots in ${path.relative(ROOT, OUT)}/` : "nothing stayed blank on screen"}${JUDGE ? `; ${halfDrawn} step(s) with an entrance still playing; the hero's story still telling at ${telling} landing(s)` : ""}`);
process.exit(failures ? 1 : 0);
