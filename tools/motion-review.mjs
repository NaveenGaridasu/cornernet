#!/usr/bin/env node
// Records the v2 signature moments for review (the brief's section 6), each at 1x and at 0.25x, into
// design/motion-review/ as MP4 (and once at 1x on a phone): the hero story, the How it works scenes, a walk from
// the hero into "Your list", the items flying to their shops, the consent sheets, the asking rows, the Best basket's
// reveal, the hand-off, the receipts, a shop's cart, its order and voice (with a stand-in for the speech service), and the
// craft details (13: buttons, focus rings, card pictures, the theme, the clock) with a drawn pointer, since a recording has none. The asking takes need the scripted model:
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
import { STAND_IN } from "./speech-stand-in.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const MOCK = arg("--mock", "8091");
const SHOP = arg("--shop", "http://127.0.0.1:8081").replace(/\/$/, "");
const GREEN = arg("--green", "http://127.0.0.1:8082").replace(/\/$/, "");
const CART = "#cart=toor-dal:1kg,rice:5kg,eggs:x6";
const OUT = path.join(ROOT, "design/motion-review");
const TMP = path.join(OUT, `.raw-${process.pid}`);
const SIZE = { width: 1440, height: 900 };
await mkdir(TMP, { recursive: true });
const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] }); // 12: a test tone, not a voice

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

// A recording shows no pointer, so take 13 draws one: a dot that follows the mouse. It is the recorder's, not the page's.
const POINTER = () => addEventListener("DOMContentLoaded", () => {
  const dot = document.createElement("div");
  dot.setAttribute("aria-hidden", "true");
  dot.style.cssText = "position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(0,0,0,.4);border:2px solid #fff;z-index:2147483647;pointer-events:none;view-transition-name:recorder-pointer";
  document.documentElement.append(dot);
  addEventListener("mousemove", (e) => { dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, true);
  addEventListener("mousedown", () => { dot.style.background = "rgba(0,0,0,.75)"; }, true);
  addEventListener("mouseup", () => { dot.style.background = "rgba(0,0,0,.4)"; }, true);
});
const SPEED = Number(arg("--rate", "0")); // only the takes at this speed
const ONLY = arg("--only", ""); // record just the takes whose name starts with this, such as 01
async function take(name, rate, act, { size = SIZE, mock = false, speech = false, pointer = false } = {}) {
  if (process.argv.includes("--phone") && size.width > 600) return;
  if (!ONLY.split(",").some((start) => name.startsWith(start)) || (SPEED && rate !== SPEED)) return;
  const frame = size.width < 600 ? size : { width: 1280, height: 800 };
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: TMP, size: frame }, permissions: speech ? ["microphone"] : [] });
  if (speech) await context.addInitScript(STAND_IN);
  if (pointer) await context.addInitScript(POINTER);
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
const both = async (name, act, more = {}) => {
  for (const rate of [1, 0.25]) await take(name, rate, act, { mock: true, ...more });
  await take(`${name}-phone`, 1, act, { mock: true, size: PHONE, ...more });
};
await both("04-items-fly", itemsFly);
await both("05-consent-sheet", consent);
await both("06-asking", asking);
await both("07-best-basket", bestBasket);
// Tier 2: the hand-off (08), the two receipts (09), a shop's Add and free-delivery bar (10), the order (11), voice (12).
await both("08-handoff", async (page, wait) => { await page.goto(`${SHOP}/${CART}`); await wait(2400); });
await both("09-receipts", async (page, wait) => {
  await page.goto(`${BASKET}/`);
  await page.waitForTimeout(700);
  const phone = page.viewportSize().width < 600;
  await page.evaluate((top) => scrollTo({ top: document.querySelector(".split-grid").getBoundingClientRect().top + scrollY - top, behavior: "instant" }), phone ? 90 : 130);
  await wait(phone ? 1700 : 2600);
  if (phone) { await page.evaluate(() => scrollTo({ top: document.querySelector(".rcpt-new").getBoundingClientRect().top + scrollY - 90, behavior: "instant" })); await wait(2000); return; }
  for (const link of ["veg", "delivery", "dairy"]) { await page.hover(`.rcpt-old li[data-link="${link}"]`); await wait(900); }
});
await both("10-shop-cart", async (page, wait) => {
  await page.goto(`${GREEN}/`);
  await goTo(page, "prices", 60);
  await page.waitForTimeout(600);
  const press = (selector) => page.locator(`#product-grid ${selector}`).first().click();
  await press(".add"); await wait(1100);
  await press(".add"); await wait(1100);
  await press('.step[data-delta="1"]'); await wait(1000);
  await press('.step[data-delta="-1"]'); await wait(700);
  await press(".add"); await wait(1100);
  await press(".add"); await wait(1100); // past free delivery
  await goTo(page, "cart", 90); await wait(1900);
});
await both("11-order", async (page, wait) => {
  await page.goto(`${SHOP}/${CART}`);
  await page.waitForTimeout(1500);
  await page.locator("#slot-list input").first().check();
  for (const [id, value] of [["name", "Test Visitor"], ["phone", "9876543210"], ["address", "1 Test Street"], ["pin", "560034"]]) await page.fill(`#order-${id}`, value);
  await page.click("#order-submit"); await still(page);
  await wait(3200);
});
await both("12-voice", async (page, wait) => {
  await page.goto(`${BASKET}/`);
  await goTo(page, "list-form", 90);
  await page.click("#voice-mic"); await page.click("#voice-ok"); await still(page);
  await wait(900);
  const words = "2 kg onion 1 litre milk half kg toor dal".split(" ");
  for (let i = 1; i <= words.length; i += 1) { await page.evaluate((text) => window.__speak(text, false), words.slice(0, i).join(" ")); await wait(230); }
  await page.evaluate((text) => window.__speak(text, true), words.join(" "));
  await wait(2600);
}, { speech: true });
// Tier 3: the craft details, on a desktop (a phone has no pointer to lift or lean under).
const over = async (page, selector, dx = 0.5, dy = 0.5) => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.move(box.x + box.width * dx, box.y + box.height * dy, { steps: 14 });
};
const centre = (page, selector) => page.locator(selector).first().evaluate((n) => n.scrollIntoView({ block: "center", behavior: "instant" }));
for (const rate of [1, 0.25]) {
  await take("13-craft", rate, async (page, wait) => {
    await page.goto(`${BASKET}/`);
    await page.waitForTimeout(900);
    await page.mouse.click(8, 300); // the hero story jumps to its end
    await page.mouse.move(1010, 470); await page.waitForTimeout(500);
    await over(page, "#hero-example"); await wait(500);
    await page.mouse.down(); await wait(350);
    await page.mouse.move(1010, 470, { steps: 10 }); await page.mouse.up(); await wait(400); // let go off the button: nothing is pressed
    for (let i = 0; i < 4; i += 1) { await page.keyboard.press("Tab"); await wait(420); } // focus rings
    await over(page, "#theme-toggle"); await page.mouse.down(); await page.mouse.up(); await wait(1100);
    await page.mouse.down(); await page.mouse.up(); await wait(900);
    await over(page, ".clock-toggle"); await page.mouse.down(); await page.mouse.up(); await wait(1000);
    await page.mouse.down(); await page.mouse.up(); await wait(800);
    await centre(page, ".problem-grid"); await page.mouse.move(640, 880); await page.waitForTimeout(1400);
    for (const n of [1, 2, 3]) { const tile = `.problem-grid li:nth-child(${n})`; await over(page, tile, 0.12, 0.12); await wait(350); await over(page, tile, 0.88, 0.5); await wait(350); await over(page, tile, 0.3, 0.9); await wait(350); }
    await page.mouse.move(640, 880, { steps: 10 }); await wait(500);
  }, { pointer: true });
  await take("13-craft-shop", rate, async (page, wait) => {
    await page.goto(`${GREEN}/`);
    await page.waitForTimeout(600);
    await over(page, ".hero-actions .btn-accent"); await wait(500);
    await over(page, ".hero-actions .btn-ghost"); await wait(500);
    await over(page, ".clock-toggle"); await page.mouse.down(); await page.mouse.up(); await wait(1000);
    await page.mouse.down(); await page.mouse.up(); await wait(800);
    await goTo(page, "prices", 60); await page.mouse.move(640, 820); await page.waitForTimeout(600);
    for (const n of [1, 2]) { const card = `#product-grid .product:nth-child(${n})`; await over(page, card, 0.1, 0.15); await wait(350); await over(page, card, 0.9, 0.5); await wait(350); await over(page, card, 0.5, 0.92); await wait(400); }
    await page.mouse.down(); await wait(300); await page.mouse.up(); await wait(900); // on Add
  }, { pointer: true });
}
await browser.close();
for (const f of await readdir(TMP)) await rm(path.join(TMP, f));
await rm(TMP, { recursive: true });
