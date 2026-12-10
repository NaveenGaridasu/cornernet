#!/usr/bin/env node
// Proof of the home page's scroll-linked motion and pointer play: scrolls, hovers and clicks at
// 1440 and reports the CSS variables it finds, shoots the hover and rail states into
// shots/heron/, and records a scroll-through as frames plus a GIF (needs ffmpeg).
// Usage: node tools/scroll-proof.mjs   (the basket site must be served on [::1]:8084)
import { chromium } from "playwright";
import { mkdir, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "shots/heron");
const URL = "http://[::1]:8084/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(URL, { waitUntil: "networkidle" });
const settle = (ms = 700) => page.waitForTimeout(ms);
const vars = () => page.evaluate(() => {
  const g = (el, v) => el && getComputedStyle(el).getPropertyValue(v).trim();
  const root = document.documentElement;
  return { sy: g(root, "--sy"), v: g(root, "--v"), hasFx: root.classList.contains("has-fx"),
    split: g(document.querySelector(".split"), "--p"), count: document.querySelector("[data-count]")?.textContent, problems: g(document.querySelector(".problems"), "--p"),
    uses: g(document.getElementById("uses-scene"), "--p"), wordmark: g(document.getElementById("footer-wordmark"), "--p"),
    ps: g(document.getElementById("how"), "--ps"), beat: document.getElementById("how")?.dataset.beat };
});

const report = {};
report.top = await vars();
await page.evaluate(() => window.scrollTo(0, 400)); await settle();
report.scrolled400 = await vars();
await page.evaluate(() => document.querySelector(".split").scrollIntoView({ block: "center" })); await settle();
report.split = await vars();
await page.evaluate(() => { const how = document.getElementById("how"); window.scrollTo(0, how.offsetTop + how.offsetHeight * 0.5); }); await settle();
report.storyMid = await vars();
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await settle(900);
report.bottom = await vars();

// Hover a shop tag: the other shops dim and the legend line lights.
await page.evaluate(() => window.scrollTo(0, 0)); await settle(900);
const tagBox = await page.locator('.scene-tag[data-shop="02"] rect').boundingBox();
await page.mouse.move(tagBox.x + tagBox.width / 2, tagBox.y + tagBox.height / 2); await settle(400);
report.hoverTag02 = await page.evaluate(() => ({
  heroHot: document.querySelector(".hero").classList.contains("has-hot"),
  raviOpacity: getComputedStyle(document.querySelector('.lane-shop[data-shop="01"]')).opacity,
  greenOpacity: getComputedStyle(document.querySelector('.lane-shop[data-shop="02"]')).opacity,
  legendHot: document.querySelector('.legend-shop[data-shop="02"]').classList.contains("is-hot"),
  slip: document.querySelector(".hero .quote-slip.is-on .quote-slip-verdict")?.textContent || null,
  ticker: document.getElementById("ticker")?.classList.contains("is-on") || false }));
await page.locator(".hero").screenshot({ path: path.join(OUT, "desk-hero-hover-02.png") });
await page.mouse.move(5, 5);

// Click the legend line: the page scrolls to that shop's card in the intro. On the pinned hero the
// legend only appears once the lane has grown, so scroll part-way into the stage first.
await page.evaluate(() => { const hero = document.querySelector(".hero"); if (document.documentElement.classList.contains("has-stage")) window.scrollTo(0, (hero.offsetHeight - innerHeight) * 0.5); }); await settle(900);
report.heroStage = await page.evaluate(() => ({ on: document.documentElement.classList.contains("has-stage"), hp: document.querySelector(".hero").style.getPropertyValue("--hp"), line: [...document.querySelectorAll(".hero-line")].map((l) => getComputedStyle(l.firstElementChild).translate) }));
await page.locator(".hero-pin").screenshot({ path: path.join(OUT, "desk-hero-stage.png") });
await page.click('.legend-shop[data-shop="03"]'); await settle(1200);
report.clickLegend03 = await page.evaluate(() => {
  const card = document.querySelectorAll("#partner-list > li")[2];
  const r = card.getBoundingClientRect();
  return { flashed: card.classList.contains("is-flash"), onScreen: r.top > 0 && r.bottom < innerHeight };
});

// The rail: click step 4 and the ledger shows beat 4.
await page.evaluate(() => document.getElementById("how").scrollIntoView()); await settle(600);
await page.click('#story-rail button:nth-child(4), #story-rail li:nth-child(4) button'); await settle(1400);
report.rail4 = await page.evaluate(() => ({ beat: document.getElementById("how").dataset.beat, current: document.querySelector("#story-rail [aria-current]")?.textContent, step: document.getElementById("story-step").textContent }));
await page.locator(".story-stage").screenshot({ path: path.join(OUT, "desk-story-rail-4.png") });

console.log(JSON.stringify(report, null, 1));

// A scroll-through as frames and a GIF, at 1x in its own page to keep every frame quick.
await page.close();
const film = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await film.goto(URL, { waitUntil: "networkidle" });
const dir = path.join(OUT, "scroll-frames");
await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
const total = await film.evaluate(() => document.body.scrollHeight - innerHeight);
const stop = await film.evaluate(() => document.getElementById("how").offsetTop + document.getElementById("how").offsetHeight);
const frames = 36;
await film.evaluate(() => window.scrollTo(0, 0)); await film.waitForTimeout(900);
const timings = [];
for (let n = 0; n < frames; n += 1) {
  await film.evaluate((y) => window.scrollTo(0, y), Math.round((Math.min(stop, total) * n) / (frames - 1)));
  await film.waitForTimeout(120);
  const t = Date.now();
  await film.screenshot({ path: path.join(dir, `f${String(n).padStart(2, "0")}.png`), timeout: 15000, animations: "disabled" });
  timings.push(Date.now() - t);
  process.stderr.write(`frame ${n} ${timings[n]}ms\n`);
}
console.log("slowest frame ms:", Math.max(...timings));
try {
  await run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "8", "-i", path.join(dir, "f%02d.png"), "-vf", "scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3", path.join(OUT, "scroll-through.gif")]);
  console.log("gif: shots/heron/scroll-through.gif");
} catch (e) { console.log(`frames only: ${e.message.split("\n")[0]}`); }
await browser.close();
