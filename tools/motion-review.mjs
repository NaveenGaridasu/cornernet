#!/usr/bin/env node
// Records the v2 signature moments for review (the brief's section 6), each at 1x and at 0.25x, into
// design/motion-review/ as MP4 (and once at 1x on a phone): the hero story, the How it works scenes, a walk from
// the hero into "Your list", the items flying to their shops, the consent sheets, the asking rows, the Best basket's
// reveal, and the hand-off on a shop's own page. The asking takes need the scripted model:
// python3 tools/mock_llm.py 8091 (or --mock <port>). The 0.25x takes slow every CSS and script animation through the
// browser's animation clock; the number roll (a timer, not an animation) runs at its normal speed there.
// Needs the local CornerNet server and ffmpeg. No model and no key are used.
// Usage: node tools/motion-review.mjs [--basket http://localhost:8084] [--mock 8091] [--shop http://127.0.0.1:8081] [--only 01,04] [--rate 1] [--phone]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeScriptedModel } from "./scripted-model.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const MOCK = arg("--mock", "8091");
const SHOP = arg("--shop", "http://127.0.0.1:8081").replace(/\/$/, "");
const OUT = path.join(ROOT, "design/motion-review");
const TMP = path.join(OUT, `.raw-${process.pid}`);
const SIZE = { width: 1440, height: 900 };
await mkdir(TMP, { recursive: true });
const browser = await chromium.launch();

const still = (page) => page.mouse.move(2, 2); // off every linked row, so no shop is lit by the pointer
const goTo = (page, id, top = 90) => page.evaluate(([i, t]) => scrollTo({ top: document.getElementById(i).getBoundingClientRect().top + scrollY - t, behavior: "instant" }), [id, top]);

// 04: the example list writes itself and each item flies to every shop that will be asked about it.
async function itemsFly(page, wait) {
  await page.goto(`${BASKET}/`);
  await goTo(page, "list");
  await page.waitForTimeout(700);
  await page.click("#list-example");
  await still(page);
  await wait(4600);
}

// 05: each shop's consent sheet, answered with Allow; the seal leaves for the data receipt. Then the asking rows.
async function askAll(page, wait, onAllowed = async () => {}) {
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await page.locator("#ns-input").scrollIntoViewIfNeeded();
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  for (let i = 0; i < 3; i += 1) {
    const card = page.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 30000 });
    await card.scrollIntoViewIfNeeded();
    await wait(1500);
    await card.locator('button[data-d="allow"]').click();
    await still(page);
    await onAllowed(i);
  }
}
async function fillList(page) {
  await page.goto(`${BASKET}/`);
  await page.fill("#list-pin", "560034");
  await page.click("#list-example");
  await page.keyboard.press("Shift"); // any key finishes the typing
}
async function consent(page, wait) { await fillList(page); await askAll(page, wait, () => wait(1100)); await wait(600); }
async function asking(page, wait) {
  await fillList(page);
  await askAll(page, async () => {}, async (i) => { if (i === 0) { await goTo(page, "board-quotes", 260); await wait(900); } });
  await goTo(page, "board-quotes", 260);
  await wait(2600);
}
// 07: the answers are in; you come to the Best basket, and it is told once.
async function bestBasket(page, wait) {
  await fillList(page);
  await askAll(page, async () => {});
  await page.waitForFunction(() => document.querySelectorAll("#board-quotes :is(.is-answered, .is-corrected)").length === 3, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await goTo(page, "board-winner", 70);
  await wait(2800);
  await goTo(page, "board-baskets", 120);
  await wait(1500);
}

const SPEED = Number(arg("--rate", "0")); // only the takes at this speed
const ONLY = arg("--only", ""); // record just the takes whose name starts with this, such as 01
async function take(name, rate, act, { size = SIZE, mock = false } = {}) {
  if (process.argv.includes("--phone") && size.width > 600) return;
  if (!ONLY.split(",").some((start) => name.startsWith(start)) || (SPEED && rate !== SPEED)) return;
  const frame = size.width < 600 ? size : { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: TMP, size: frame } });
  if (mock) await routeScriptedModel(context, MOCK);
  const page = await context.newPage();
  if (rate !== 1) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: rate });
  }
  await act(page, (ms) => page.waitForTimeout(ms / rate));
  const video = page.video();
  await context.close();
  const raw = await video.path();
  const file = path.join(OUT, `${name}-${rate === 1 ? "1x" : "0.25x"}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-preset", "slow", "-movflags", "+faststart", file]);
  console.log(`wrote ${path.relative(ROOT, file)}`);
}

for (const rate of [1, 0.25]) {
  await take("01-hero-story", rate, async (page, wait) => { await page.goto(`${BASKET}/`); await wait(6600); });
  await take("01-hero-story-phone", rate, async (page, wait) => {
    await page.goto(`${BASKET}/`);
    await page.evaluate(() => document.querySelector(".hero-stage").scrollIntoView({ block: "center", behavior: "instant" }));
    await wait(6600);
  }, { size: { width: 390, height: 844 } });
  await take("02-how-it-works", rate, async (page, wait) => {
    await page.goto(`${BASKET}/`);
    await page.waitForTimeout(7000);
    const y = await page.$eval("#how", (n) => n.getBoundingClientRect().top + scrollY);
    await page.evaluate((top) => scrollTo({ top: top + 40, behavior: "instant" }), y);
    await wait(2600);
  });
}
await take("03-hero-to-list", 1, async (page) => {
  await page.goto(`${BASKET}/`);
  await page.waitForTimeout(6800);
  await page.mouse.move(720, 560); await page.waitForTimeout(400);
  await page.click("#hero-example");
  await page.waitForTimeout(4500);
  const privacy = page.locator(".privacy-more summary");
  await privacy.scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  await privacy.click(); await page.waitForTimeout(2200);
});
const PHONE = { width: 390, height: 844 };
const both = async (name, act) => {
  for (const rate of [1, 0.25]) await take(name, rate, act, { mock: true });
  await take(`${name}-phone`, 1, act, { mock: true, size: PHONE });
};
await both("04-items-fly", itemsFly);
await both("05-consent-sheet", consent);
await both("06-asking", asking);
await both("07-best-basket", bestBasket);
await take("08-handoff", 1, async (page) => { await page.goto(`${SHOP}/#cart=toor-dal:1kg,rice:5kg,eggs:x6`); await page.waitForTimeout(2500); });
await browser.close();
for (const f of await readdir(TMP)) await rm(path.join(TMP, f));
await rm(TMP, { recursive: true });
