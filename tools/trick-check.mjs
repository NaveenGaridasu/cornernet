#!/usr/bin/env node
// Checks "Try to trick it" on CornerNet's home page in a real browser: each ready-made trick is caught, the visitor's own
// text is judged, and nothing leaves the page or touches the visitor's list and data receipt.
// Usage: node tools/trick-check.mjs [--env local|prod] [--browser chromium|firefox|webkit]
import * as engines from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const HOME = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[arg("--env", "local")].cornernet;
let failures = 0;
const check = (ok, what) => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); };
const browser = await engines[arg("--browser", "chromium")].launch();
for (const width of [1280, 390, 320]) {
  const page = await (await browser.newContext({ viewport: { width, height: 844 } })).newPage();
  page.on("pageerror", (error) => check(false, `page error: ${error.message}`));
  await page.goto(HOME, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.model === "scripted" && !document.querySelector("#ns-input")?.disabled, null, { timeout: 30000 });
  await page.waitForLoadState("networkidle");
  const state = () => page.evaluate(() => [document.querySelector("#list-text").value, document.querySelector("#receipt-list").innerText, document.querySelector("#board-quotes").innerText]);
  const before = await state();
  const sent = [];
  page.on("request", (request) => sent.push(request.url()));
  const says = () => page.locator(".tricks-says").innerText();
  const pick = (id) => page.click(`[data-trick="${id}"]`);
  for (const [id, words] of [["address", "Stopped · nothing sent"], ["zero", "Left out of the basket"], ["changed", "Corrected"], ["not-sold", "Quote refused"]]) {
    await pick(id);
    check((await says()).startsWith(words), `${width} px, ${id}: "${words}"`);
    check(await page.locator(`[data-trick="${id}"]`).getAttribute("aria-pressed") === "true" && await page.locator('[data-trick][aria-pressed="true"]').count() === 1, `${width} px, ${id}: only its button is marked as picked`);
  }
  // By keyboard: to the last button, open it, add an address, press Check it.
  await page.focus('[data-trick="own"]');
  await page.keyboard.press("Enter");
  check((await says()).startsWith("Nothing extra found"), `${width} px, own: the page's own request passes`);
  const own = await page.inputValue("#tricks-own");
  for (const extra of [" Flat 4B, 14 Lake Road", " ఇల్లు", " <img src=x onerror=window.__xss=1>"]) {
    await page.fill("#tricks-own", own + extra);
    // Not by Tab: Safari's engine skips buttons with it unless the visitor has switched that on.
    await page.focus(".tricks-card .btn");
    await page.keyboard.press("Enter");
    check((await says()).startsWith("Stopped · nothing sent"), `${width} px, own + "${extra.trim()}": stopped`);
  }
  check(!(await page.evaluate(() => window.__xss)), `${width} px: typed markup does not run`);
  // The page glides there, so wait for it; and the phone's bottom bar must not lie over the answer.
  const answer = await page.waitForFunction(() => {
    const box = document.querySelector(".tricks-says").getBoundingClientRect();
    const bar = document.querySelector("#phone-bar");
    const floor = bar && !bar.hidden && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : innerHeight;
    return box.top >= 0 && box.bottom <= floor;
  }, null, { timeout: 3000 }).then(() => true, () => false);
  check(answer, `${width} px: the answer is on screen after "Check it"`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px: nothing sticks out sideways`);
  check(sent.length === 0, `${width} px: no request left the page (${sent.length})`);
  check(JSON.stringify(await state()) === JSON.stringify(before), `${width} px: the list, the quotes and the data receipt are as they were`);
  await page.context().close();
}
await browser.close();
console.log(failures ? `\n${failures} failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
