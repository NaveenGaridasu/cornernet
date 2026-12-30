#!/usr/bin/env node
// Accessibility scan with axe-core (the engine behind Lighthouse's accessibility score, with all of its rules on) of the
// four sites in the states a visitor reaches without an AI key: each page as it loads, with every fold-out opened,
// CornerNet with the example list filled in and in its dark theme, and a shop with a full cart and after an order.
// Desktop and phone. The states that need a run (consent card, best basket, receipt) are scanned by
//   node tools/e2e-mock.mjs ... --axe
// Usage: node tools/axe-check.mjs [--env local|prod] [--json <file>]
// Fails on any "serious" or "critical" finding. "Moderate" and "minor" ones are listed and do not fail the check.
// axe only sees what a machine can test (about a third of the rules people check by hand); it is not a screen-reader test.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AXE = path.join(ROOT, "node_modules/axe-core/axe.min.js");
let source = null;

/**
 * Scan the page a Playwright `page` is showing. Returns findings as plain rows: {impact, id, help, count, where}.
 * The engine is evaluated in the page, not added as a script tag, so the sites' content security policy stays as it is.
 */
export async function axeScan(page) {
  source ||= await readFile(AXE, "utf8");
  // Read the settled page: text part-way through fading in measures as low contrast (a consent card's second line
  // read 3.08:1 mid-fade on a busy machine; settled, it is 5.59:1).
  await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity), null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(`${source}; void 0`);
  return page.evaluate(async () => {
    // target-size (WCAG 2.2) is off in axe's default run but on in Lighthouse: PageSpeed caught two stacked footer
    // links on Dec 23 that this scan had passed. It is on here too now.
    const result = await window.axe.run(document, { resultTypes: ["violations", "incomplete"], rules: { "target-size": { enabled: true } } });
    const rows = (list) => list.map((v) => ({
      impact: v.impact || "unrated", id: v.id, help: v.help, count: v.nodes.length,
      where: v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")}${n.any?.[0]?.message ? ` (${n.any[0].message})` : n.all?.[0]?.message ? ` (${n.all[0].message})` : ""}`),
    }));
    // axe leaves a text's contrast to "a person's eye" when a gradient or a drawing lies anywhere behind it, even under a
    // button with a solid colour of its own. That hid white text on the shops' bright "See today's prices" button until
    // Dec 28. So every button and button-like link that paints its own solid background is measured here as well.
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (css) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = css; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
    const light = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const buttons = { measured: 0, low: [] };
    for (const el of document.querySelectorAll("a, button, [role=button]")) {
      const style = getComputedStyle(el), text = el.textContent.trim();
      if (!text || el.disabled || el.getAttribute("aria-disabled") === "true" || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const back = rgba(style.backgroundColor), front = rgba(style.color);
      if (back[3] < 255 || style.backgroundImage !== "none") continue;
      const shown = front.slice(0, 3).map((v, i) => (v * front[3] + back[i] * (255 - front[3])) / 255);
      const [hi, lo] = [light(shown), light(back)].sort((a, b) => b - a), ratio = (hi + 0.05) / (lo + 0.05);
      const size = parseFloat(style.fontSize), large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      buttons.measured += 1;
      if (ratio < (large ? 3 : 4.5)) buttons.low.push(`"${text.slice(0, 40)}" ${ratio.toFixed(2)}:1`);
    }
    return { version: window.axe.version, passes: result.passes.length, violations: rows(result.violations), review: rows(result.incomplete), buttons };
  });
}

/** Serious and critical findings fail; the rest are reported. `check(ok, what)` is the caller's own. */
export function axeReport(state, result, check, notes = []) {
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const soft = result.violations.filter((v) => !bad.includes(v));
  const line = (v) => `${v.impact} ${v.id} (${v.help}) ×${v.count}: ${v.where.join(" ; ")}`;
  check(bad.length === 0, `${state}: no serious or critical finding (${result.passes} rules passed)${bad.length ? `: ${bad.map(line).join(" | ")}` : ""}`);
  check(result.buttons.low.length === 0, `${state}: ${result.buttons.measured} buttons with a solid background are readable${result.buttons.low.length ? `, except ${result.buttons.low.join(", ")}` : ""}`);
  for (const v of soft) notes.push(`${state}: ${line(v)}`);
  for (const v of result.review) notes.push(`${state}: needs a person's eye, ${v.id} (${v.help}) ×${v.count}: ${v.where.slice(0, 2).join(" ; ")}`);
  return notes;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
  const ENV = arg("--env", "local");
  const SITES = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[ENV];
  const failures = [];
  const notes = [];
  const all = [];
  const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failures.push(what); };
  const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

  const browser = await chromium.launch();
  const open = async (url, size, theme) => {
    // Motion reduced: every scan reads the finished page, never an element part-way through arriving.
    const context = await browser.newContext({ viewport: SIZES[size], isMobile: size === "phone", hasTouch: size === "phone", reducedMotion: "reduce", colorScheme: "light" });
    const page = await context.newPage();
    page.on("pageerror", (e) => check(false, `page error on ${url}: ${e.message}`));
    await page.goto(url, { waitUntil: "load" });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    if (theme === "dark") { await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; }); await page.waitForTimeout(400); }
    // Walk the page once so anything that waits to be scrolled to has arrived, then return to the top.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo({ top: 0, behavior: "instant" });
    });
    await page.waitForTimeout(300);
    return { context, page };
  };
  const scan = async (page, state) => {
    const result = await axeScan(page);
    all.push({ state, ...result });
    axeReport(state, result, check, notes);
  };
  const openFolds = (page) => page.evaluate(() => { for (const d of document.querySelectorAll("details")) if (!d.hidden && d.offsetParent) d.open = true; });

  // CornerNet: as it loads, everything opened, the example list filled in; both themes, both sizes.
  for (const theme of ["light", "dark"]) {
    for (const size of ["desktop", "phone"]) {
      const { context, page } = await open(`${SITES.cornernet}/`, size, theme);
      const label = `CornerNet, ${theme}, ${size}`;
      await scan(page, `${label}, as it loads`);
      await page.locator("#hero-example").click();
      await page.waitForFunction(() => document.querySelectorAll("#list-parsed li, #list-parsed tr, #list-parsed .item").length > 0 || (document.getElementById("list-text")?.value || "").length > 0, null, { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(600);
      await openFolds(page);
      await page.waitForTimeout(300);
      await scan(page, `${label}, example list filled and every fold-out open`);
      await context.close();
    }
  }

  // The questions page, both themes and both sizes.
  for (const theme of ["light", "dark"]) {
    for (const size of ["desktop", "phone"]) {
      const { context, page } = await open(`${SITES.cornernet}/questions/`, size, theme);
      await scan(page, `Questions page, ${theme}, ${size}`);
      await context.close();
    }
  }

  // The shops: as they load, with a full cart, and after an order.
  for (const [id, name] of [["ravi", "Rajwada"], ["greenleaf", "Green Leaf"], ["dailybake", "Daily Bake"]]) {
    for (const size of ["desktop", "phone"]) {
      const { context, page } = await open(`${SITES[id]}/`, size, "light");
      const label = `${name}, ${size}`;
      await scan(page, `${label}, as it loads`);
      for (let i = 0; i < 3; i += 1) { await page.locator("#product-grid .add").nth(i).click(); await page.waitForTimeout(150); }
      await page.locator("#slot-list input").first().check();
      await openFolds(page);
      // Stand where "Go to cart" lands. Anywhere else, whatever happens to be half under the sticky header counts as too small to press.
      await page.evaluate(() => document.querySelector("#cart").scrollIntoView({ block: "start", behavior: "instant" }));
      await page.waitForTimeout(500);
      await scan(page, `${label}, three items in the cart`);
      for (const [field, value] of [["name", "Test Visitor"], ["phone", "9876543210"], ["address", "1 Test Street"], ["pin", "560034"]]) await page.fill(`#order-${field}`, value);
      await page.click("#order-submit");
      await page.waitForFunction(() => !document.getElementById("order-result").hidden, null, { timeout: 8000 });
      await page.waitForTimeout(600);
      await scan(page, `${label}, order placed`);
      await context.close();
    }
  }
  await browser.close();

  const unique = [...new Set(notes.map((n) => n.replace(/^[^:]+: /, "")))];
  if (unique.length) {
    console.log(`\nNot failing the check (${unique.length} kinds across ${all.length} scans):`);
    for (const u of unique) console.log(`     ${u} [in ${notes.filter((n) => n.endsWith(u)).length} scans]`);
  }
  const out = arg("--json", "");
  if (out) await writeFile(path.resolve(out), JSON.stringify(all, null, 2));
  console.log(failures.length ? `\n${failures.length} check(s) failed` : `\nall checks passed (${all.length} scans, axe-core ${all[0]?.version})`);
  process.exit(failures.length ? 1 : 0);
}
