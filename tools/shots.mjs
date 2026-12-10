#!/usr/bin/env node
// Full-page screenshots of every CornerNet site at 1440px and 390px wide (2x), into shots/.
// Usage: node tools/shots.mjs [--env local|prod]   (origins from deploy.config.json)
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envIndex = process.argv.indexOf("--env");
const ENV = envIndex > -1 ? process.argv[envIndex + 1] : "local";
const SITES = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[ENV];
const browser = await chromium.launch();
for (const [id, origin] of Object.entries(SITES)) {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(`${origin}/`, { waitUntil: "networkidle", timeout: 15000 });
    } catch (error) {
      console.log(`${id}: not served at ${origin} (${error.message.split("\n")[0]})`);
      await page.close();
      break;
    }
    await page.waitForTimeout(500);
    const file = path.join(ROOT, "shots", `page-${id}-${width}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(`${file}${errors.length ? `  PAGE ERRORS: ${errors.join(" | ")}` : ""}`);
    await page.close();
  }
}
await browser.close();
