#!/usr/bin/env node
// Delight moments as frame sequences and GIFs (needs ffmpeg): items fly to their shops, the
// add-to-cart arc, the better-value glow, the printing receipt with its stamp, the board reveal.
// Usage: node tools/delight-frames.mjs [--out shots/redesign/delight]   (sites must be served)
import { chromium } from "playwright";
import { mkdir, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { quotes, CORNERNET } from "./fixtures.mjs";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const i = process.argv.indexOf("--out");
const OUT = path.join(ROOT, i > -1 ? process.argv[i + 1] : "shots/redesign/delight");
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const report = [];

/** Captures `frames` clips of `clip` every `every` ms into a folder, then assembles a GIF. */
async function capture(page, name, { clip, frames = 14, every = 90, fps = 10 }) {
  const dir = path.join(OUT, `${name}-frames`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const t0 = Date.now();
  for (let n = 0; n < frames; n += 1) {
    await page.screenshot({ path: path.join(dir, `f${String(n).padStart(2, "0")}.png`), clip });
    const due = t0 + (n + 1) * every;
    const wait = due - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  const gif = path.join(OUT, `${name}.gif`);
  try {
    await run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(dir, "f%02d.png"),
      "-vf", "scale=iw/2:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3", gif]);
    report.push(`${name}.gif`);
  } catch (e) {
    report.push(`${name}: frames only (${e.message.split("\n")[0]})`);
  }
}

const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
page.on("pageerror", (e) => console.log(`page error: ${e.message}`));

// 1. The list comes alive and the items fly to their shops.
await page.goto(`${CORNERNET}/`);
await page.waitForSelector("#demo-clock[data-mounted] b");
await page.locator("#list").scrollIntoViewIfNeeded();
await page.evaluate(() => window.scrollTo(0, document.querySelector("#list").offsetTop - 80));
await page.waitForTimeout(300);
const listBox = await page.locator("#list").boundingBox();
const clip = { x: 0, y: Math.max(0, listBox.y), width: 1280, height: Math.min(860, 860) };
const flyCount = page.evaluate(() => new Promise((resolve) => {
  let seen = 0;
  const obs = new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.firstElementChild?.classList.contains("air-item")) seen += 1; });
  obs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { obs.disconnect(); resolve(seen); }, 2600);
}));
await page.click("#list-example");
await capture(page, "items-fly", { clip, frames: 18, every: 100 });
report.push(`items flown: ${await flyCount}`);

// 2. The board reveal with count-up and the delivery timeline.
await page.fill("#list-pin", "560034");
await page.dispatchEvent("#list-pin", "change");
await page.evaluate(() => window.scrollTo(0, document.querySelector("#board").offsetTop - 60));
await page.waitForTimeout(200);
const reveal = page.evaluate(async (qs) => {
  const { BasketPage } = await import("/js/basket-page.js");
  const { PARTNERS } = await import("/js/partners.js");
  // The page takes a quote only from a shop the visitor allowed, and uses it only once the shop's own
  // price tool confirms it. These frames stand in for both: an "allowed" line, then a tool that agrees.
  const real = BasketPage.page.verifier;
  for (const q of qs) {
    const shop = PARTNERS.find((partner) => partner.id === q.shop);
    BasketPage.page.logContact({ shop: shop.name, host: new URL(shop.origin).host, what: "asked its assistant", decision: "allowed" });
    BasketPage.page.verifier = { read: async () => ({ ok: true, quote: q }) };
    await BasketPage.page.recordQuote(q);
  }
  BasketPage.page.verifier = real;
}, quotes());
await page.waitForTimeout(60);
await capture(page, "board-reveal", { clip: { x: 0, y: 0, width: 1280, height: 860 }, frames: 16, every: 110 });
await reveal;

// 3. Ravi: the add-to-cart arc, the better-value glow, then the printing receipt.
await page.goto("http://127.0.0.1:8081/#cart=toor-dal:1kg,rice:5kg,milk:1L,eggs:x6,bread:x1");
await page.reload();
await page.waitForSelector("#demo-clock[data-mounted] b");
await page.evaluate(() => window.scrollTo(0, document.querySelector("#prices").offsetTop - 70));
await page.waitForTimeout(300);
const arcCount = page.evaluate(() => new Promise((resolve) => {
  let seen = 0;
  const obs = new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.classList && n.classList.contains("fly-ghost")) seen += 1; });
  obs.observe(document.body, { childList: true });
  setTimeout(() => { obs.disconnect(); resolve(seen); }, 1200);
}));
await page.click('#prices .product:nth-of-type(2) button[data-delta="1"], #prices .product:nth-of-type(2) .btn');
await capture(page, "add-to-cart-arc", { clip: { x: 0, y: 0, width: 1280, height: 860 }, frames: 10, every: 80 });
report.push(`arc ghosts created: ${await arcCount}`);

const packChips = page.locator("#prices .product .pack");
if (await packChips.count() > 1) {
  await packChips.nth(1).click();
  const glowing = await page.evaluate(() => Boolean(document.querySelector(".pack.glow")));
  report.push(`better-value glow after switching pack: ${glowing}`);
  await capture(page, "better-value-glow", { clip: { x: 0, y: 0, width: 1280, height: 860 }, frames: 8, every: 120 });
}

await page.evaluate(() => window.scrollTo(0, document.querySelector("#cart").offsetTop - 70));
await page.click("#order-submit");
const slot = page.locator("#slot-list input[type=radio]").first();
if (await slot.count()) await slot.check();
await page.fill("#order-name", "Priya Menon");
await page.fill("#order-phone", "9876543210");
await page.fill("#order-address", "12, 3rd Cross, Lakeview Layout");
await page.fill("#order-pin", "560034");
await page.click("#order-submit");
await page.waitForSelector("#order-result:not([hidden])");
await page.evaluate(() => { const r = document.querySelector("#order-result"); if (r) window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 70); });
report.push(`order placed: ${await page.evaluate(() => Boolean(document.querySelector("#order-result .order-stamp")))}`);
await capture(page, "receipt-prints", { clip: { x: 0, y: 0, width: 1280, height: 860 }, frames: 16, every: 110 });

await browser.close();
console.log(report.join("\n"));
console.log(`Delight frames in ${path.relative(ROOT, OUT)}/`);
