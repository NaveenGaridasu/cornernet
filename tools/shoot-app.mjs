#!/usr/bin/env node
// Shoots the product part of the CornerNet home (list, board, assistant, data receipt) with the
// hero quotes filled in from fixtures, at 1440 and 390, 2x. No model needed.
// Usage: node tools/shoot-app.mjs [--out shots/app] [--classes]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { quotes, CORNERNET } from "./fixtures.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const OUT = path.resolve(ROOT, arg("--out", "shots/app"));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const errors = [];
for (const [name, width, height] of [["desk", 1440, 900], ["phone", 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${CORNERNET}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: "header { position: static !important; }" });
  await page.locator("#list").screenshot({ path: path.join(OUT, `${name}-list-empty.png`) });
  await page.locator("#board").screenshot({ path: path.join(OUT, `${name}-board-empty.png`) });
  await page.click("#list-example");
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  await page.waitForTimeout(700);
  await page.locator("#list").screenshot({ path: path.join(OUT, `${name}-list.png`) });
  await page.locator("#board").screenshot({ path: path.join(OUT, `${name}-board-waiting.png`) });
  await page.evaluate(async (qs) => {
    const { BasketPage } = await import("/js/basket-page.js");
    const sharing = (BasketPage.page.getState().sharing || {}).shops || [];
    const text = (id) => (sharing.find((s) => s.shop === id) || {}).request || "";
    BasketPage.page.logContact({ shop: "Ravi Kirana Stores", host: "127.0.0.1:8081", what: "asked its assistant", request: text("ravi"), decision: "allowed" });
    BasketPage.page.logContact({ shop: "Green Leaf Vegetables", host: "localhost:8082", what: "asked its assistant", request: text("greenleaf"), decision: "allowed" });
    BasketPage.page.logContact({ shop: "Daily Bake & Dairy", host: "127.0.0.1:8083", what: "asked its assistant", request: text("dailybake"), decision: "allowed" });
    for (const q of qs) await BasketPage.page.recordQuote(q);
  }, quotes());
  await page.waitForTimeout(1200);
  for (const id of ["board", "assistant", "receipt"]) await page.locator(`#${id}`).screenshot({ path: path.join(OUT, `${name}-${id}.png`) });
  await page.locator("header").first().screenshot({ path: path.join(OUT, `${name}-header.png`) });
  await page.locator("footer").first().screenshot({ path: path.join(OUT, `${name}-footer.png`) });
  if (name === "desk" && process.argv.includes("--classes")) {
    const tree = await page.evaluate(() => {
      const seen = new Map();
      for (const root of ["header", "#list", "#board", "#assistant", "#receipt"]) {
        for (const n of document.querySelector(root).querySelectorAll("*")) {
          if (n.closest("svg") && n.tagName !== "svg") continue;
          const cs = getComputedStyle(n);
          const key = `${root} ${n.tagName.toLowerCase()}${n.id ? "#" + n.id : ""}${typeof n.className === "string" && n.className ? "." + n.className.trim().split(/\s+/).join(".") : ""}`;
          if (!seen.has(key)) seen.set(key, `${cs.borderRadius} | ${cs.fontFamily.split(",")[0]} ${cs.fontSize}/${cs.fontWeight} | bg ${cs.backgroundColor} | bd ${cs.borderTopWidth} ${cs.borderTopColor} | sh ${cs.boxShadow === "none" ? "-" : "yes"}`);
        }
      }
      return [...seen].map(([k, v]) => `${k}  →  ${v}`);
    });
    console.log(tree.join("\n"));
  }
  await page.close();
}
await browser.close();
console.log(`shots in ${path.relative(ROOT, OUT)}/ errors: ${JSON.stringify(errors)}`);
