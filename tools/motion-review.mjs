#!/usr/bin/env node
// Records the v2 signature moments for review (the brief's section 6), each at 1x and at 0.25x, into
// design/motion-review/ as MP4: the hero story, the How it works scenes, and a 1x walk from the hero into
// "Your list" with the example list. The 0.25x takes slow every CSS and script animation through the
// browser's animation clock; the number roll (a timer, not an animation) runs at its normal speed there.
// Needs the local CornerNet server and ffmpeg. No model and no key are used.
// Usage: node tools/motion-review.mjs [--basket http://localhost:8084]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const OUT = path.join(ROOT, "design/motion-review");
const TMP = path.join(OUT, ".raw");
const SIZE = { width: 1440, height: 900 };
await mkdir(TMP, { recursive: true });
const browser = await chromium.launch();

async function take(name, rate, act) {
  const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: TMP, size: { width: 1280, height: 800 } } });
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
  await take("01-hero-story", rate, async (page, wait) => { await page.goto(`${BASKET}/`); await wait(7200); });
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
await browser.close();
for (const f of await readdir(TMP)) await rm(path.join(TMP, f));
await rm(TMP, { recursive: true });
