#!/usr/bin/env node
// Judge QA baseline: full-page pictures of the four sites at four widths in both themes, plus how long each
// page takes to show and how much it weighs.
// Usage: node tools/judge-baseline.mjs [--env prod|local] [--out qa/judge/before]
// Pictures are JPEG and emulate reduced motion, so each shows the finished page (the fast-scroll test,
// tools/scroll-check.mjs, is the one that looks at motion). Timings come from a fresh browser context per
// load (cold cache), desktop size, no throttling: they compare before with after, they are not Lighthouse.
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const CONFIG = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"));
const SITES = CONFIG[arg("--env", "prod")];
const OUT = path.resolve(ROOT, arg("--out", "qa/judge/before"));
await mkdir(path.join(OUT, "pages"), { recursive: true });
const WIDTHS = [[1440, 900], [1024, 768], [390, 844], [360, 740]];
const browser = await chromium.launch();
const lines = [];

for (const [id, origin] of Object.entries(SITES)) {
  for (const theme of ["light", "dark"]) {
    for (const [width, height] of WIDTHS) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500, reducedMotion: "reduce", colorScheme: theme });
      await context.addInitScript((t) => { try { localStorage.setItem("cornernet.theme", t); localStorage.setItem("shop.theme", t); } catch { /* storage may be refused */ } }, theme);
      const page = await context.newPage();
      await page.goto(`${origin}/`);
      await page.waitForSelector("#demo-clock[data-mounted] b");
      await page.waitForTimeout(1200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      await page.screenshot({ path: path.join(OUT, "pages", `${id}-${width}-${theme}.jpg`), fullPage: true, type: "jpeg", quality: 72 });
      if (overflow) lines.push(`SIDEWAYS SCROLL ${id} ${width} ${theme}`);
      await context.close();
    }
  }
  // Timing and weight: three cold loads, the middle one kept.
  const runs = [];
  for (let i = 0; i < 3; i += 1) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
    const page = await context.newPage();
    let bytes = 0, requests = 0; const hosts = new Set();
    page.on("response", async (r) => { requests += 1; hosts.add(new URL(r.url()).host); const s = await r.request().sizes().catch(() => null); if (s) bytes += s.responseBodySize + s.responseHeadersSize; });
    await page.addInitScript(() => { window.__lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); });
    await page.goto(`${origin}/`, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const t = await page.evaluate(() => ({ fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0, lcp: window.__lcp, load: performance.getEntriesByType("navigation")[0].loadEventEnd }));
    runs.push({ ...t, bytes, requests, hosts: [...hosts] });
    await context.close();
  }
  runs.sort((a, b) => a.lcp - b.lcp);
  const m = runs[1];
  lines.push(`${id.padEnd(10)} first paint ${Math.round(m.fcp)} ms · largest paint ${Math.round(m.lcp)} ms · load ${Math.round(m.load)} ms · ${m.requests} requests · ${(m.bytes / 1024).toFixed(0)} KB over the wire · hosts: ${m.hosts.join(", ")}`);
}
await browser.close();
const text = `Page timing and weight (Chromium, 1440×900, cold cache, no throttling, middle of three loads)\n${lines.join("\n")}\n`;
await writeFile(path.join(OUT, "..", `00-timing-weight-${path.basename(OUT)}.txt`), text);
console.log(text);
