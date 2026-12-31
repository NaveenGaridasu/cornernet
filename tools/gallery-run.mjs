#!/usr/bin/env node
// The gallery's run pictures: the states only a run reaches (a consent card, the Best basket, the baskets
// per shop, the data receipt), 2160×1440 each, into shots/gallery/stand-ins/.
// Usage: node tools/gallery-run.mjs [--env prod|local] [--out <dir>]   (default prod, into shots/gallery/stand-ins)
// No key is used. The run is CornerNet's own no-key run: the scripted test model answers inside the browser,
// and the page labels it "Scripted test run". The pictures show that label, so they are honest stand-ins.
// They are still stand-ins: the gallery's final run pictures come from a run with a real AI key.
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const CONFIG = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"));
const SITES = CONFIG[arg("--env", "prod")];
const OUT = path.resolve(ROOT, arg("--out", "shots/gallery/stand-ins"));
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
// Reduced motion: every picture shows the finished page, never a drawing part-way through building itself.
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1.5, colorScheme: "light", reducedMotion: "reduce" });
page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
const settle = (ms = 900) => page.waitForTimeout(ms);
/** Put an element's top `offset` px below the top of the window, without smooth scrolling. */
const bring = async (selector, offset = 84) => {
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(([sel, off]) => {
      const el = document.querySelector(sel);
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: "instant" });
    }, [selector, offset]);
    await settle();
  }
};
const save = async (name) => {
  const file = path.join(OUT, `${name}.scripted.png`);
  await page.mouse.move(1, 1); // off the buttons, so nothing is drawn in its hover state
  await page.waitForTimeout(250);
  await page.screenshot({ path: file });
  console.log(file);
};
const turnOver = () => page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });

await page.goto(`${SITES.cornernet}/`);
await page.waitForSelector("#demo-clock[data-mounted] b");
await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
await page.click("#list-example");
await page.fill("#list-pin", "560034");
await page.dispatchEvent("#list-pin", "change");
await settle(1500);
await page.fill("#ns-input", "get quotes for my list");
await page.click("#ns-send"); // a click, not Enter: after a key press the card's title is drawn with the keyboard focus ring

// The consent cards, one by one. The first is photographed while it waits for an answer.
for (let i = 0; i < 3; i += 1) {
  const card = page.locator(".ns-consent").nth(i);
  await card.waitFor({ timeout: 30000 });
  await settle(700);
  if (i === 0) {
    await bring("#agent-app", 240); // the card and the agents list in the middle of the picture, the page's own ground all round
    await save("03-consent-card");
  }
  await card.locator('button[data-d="allow"]').click();
}
await page.waitForFunction(() => !document.querySelector("#board-winner").hidden, null, { timeout: 60000 });
await turnOver();
await settle(2500);

await bring("#assistant", 50);
await save("03b-assistant-and-agents");
await bring("#board", 76);
await save("04-best-basket");
await bring("#board-winner", 72); // the shop rows above stay under the header
await save("04b-best-basket-winner");
await bring("#board-options", 92);
await save("05-baskets-per-shop");
await bring("#receipt", 76);
await save("07-data-receipt");

const seen = await page.evaluate(() => ({
  total: document.querySelector("#board-winner .winner-total")?.textContent,
  label: document.querySelector("#board-winner .pill-scripted")?.textContent,
  receipt: document.querySelector("#receipt-model")?.hidden === false,
  status: document.querySelector("#assistant-status")?.textContent,
}));
console.log(`run shown: ${seen.total}, label "${seen.label}", receipt label ${seen.receipt ? "shown" : "hidden"}, status "${seen.status}"`);
await browser.close();
if (seen.total !== "₹748" || seen.label !== "Scripted test run" || !seen.receipt) { console.error("The run did not end as expected: do not use these pictures."); process.exit(1); }
