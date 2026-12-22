#!/usr/bin/env node
// Records the v2 signature moments for review (the brief's section 6), each at 1x and at 0.25x, into
// design/motion-review/ as MP4: the hero story, the How it works scenes, and a 1x walk from the hero into
// "Your list" with the example list, the shops being asked (each consent sheet answered) through the Best basket
// reveal, the same on a phone, and the hand-off on a shop's own page. The asking takes need the scripted model:
// python3 tools/mock_llm.py 8091 (or --mock <port>). The 0.25x takes slow every CSS and script animation through the
// browser's animation clock; the number roll (a timer, not an animation) runs at its normal speed there.
// Needs the local CornerNet server and ffmpeg. No model and no key are used.
// Usage: node tools/motion-review.mjs [--basket http://localhost:8084] [--mock 8091] [--shop http://127.0.0.1:8081] [--only 01]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const MOCK = arg("--mock", "8091");
const SHOP = arg("--shop", "http://127.0.0.1:8081").replace(/\/$/, "");
const SCRIPTED = "https://scripted-model.test/v1";
const OUT = path.join(ROOT, "design/motion-review");
const TMP = path.join(OUT, ".raw");
const SIZE = { width: 1440, height: 900 };
await mkdir(TMP, { recursive: true });
const browser = await chromium.launch();

// Point this one browser at the scripted model, as tools/e2e-mock.mjs --route-mock does; nothing deployed changes.
async function routeMock(context) {
  await context.route("**/agent-manifest.json", async (route) => {
    const response = await route.fetch();
    const manifest = await response.json();
    manifest.llm_router = { base_url: SCRIPTED, publisher_funded: true, mock: false, byok_router: manifest.llm_router?.byok_router };
    await route.fulfill({ response, json: manifest });
  });
  await context.route(`${new URL(SCRIPTED).origin}/**`, async (route) => {
    const request = route.request();
    const answer = await fetch(`http://127.0.0.1:${MOCK}${new URL(request.url()).pathname}`, { method: request.method(), headers: { "content-type": "application/json" }, body: request.postData() ?? undefined });
    await route.fulfill({ status: answer.status, headers: { "content-type": answer.headers.get("content-type") || "text/event-stream", "access-control-allow-origin": "*" }, body: await answer.text() });
  });
}

// Fill the example list, ask for quotes, answer each shop's sheet with Allow, then watch the reveal.
async function askAndReveal(page, wait) {
  await page.goto(`${BASKET}/`);
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await page.click("#list-example");
  await page.locator("#ns-input").scrollIntoViewIfNeeded();
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  for (let i = 0; i < 3; i += 1) {
    const card = page.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 30000 });
    await card.scrollIntoViewIfNeeded();
    await wait(1100);
    await card.locator('button[data-d="allow"]').click();
  }
  await page.mouse.move(2, 2); // off every linked row, so no shop is lit by the pointer
  await page.locator("#board-winner").waitFor({ state: "visible", timeout: 30000 });
  await page.evaluate(() => document.getElementById("board").scrollIntoView({ block: "start", behavior: "instant" }));
  await wait(1200);
  await page.evaluate(() => document.getElementById("board-winner").scrollIntoView({ block: "start", behavior: "instant" }));
  await wait(2000);
}

const ONLY = arg("--only", ""); // record just the takes whose name starts with this, such as 01
async function take(name, rate, act, { size = SIZE, mock = false } = {}) {
  if (!name.startsWith(ONLY)) return;
  const frame = size.width < 600 ? size : { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: TMP, size: frame } });
  if (mock) await routeMock(context);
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
for (const rate of [1, 0.25]) await take("04-ask-and-reveal", rate, askAndReveal, { mock: true });
await take("05-phone-ask-and-reveal", 1, askAndReveal, { mock: true, size: { width: 390, height: 844 } });
await take("06-handoff", 1, async (page) => { await page.goto(`${SHOP}/#cart=toor-dal:1kg,rice:5kg,eggs:x6`); await page.waitForTimeout(2500); });
await browser.close();
for (const f of await readdir(TMP)) await rm(path.join(TMP, f));
await rm(TMP, { recursive: true });
