#!/usr/bin/env node
// A lab speed check in the spirit of Lighthouse's mobile run, with nothing to install: Playwright's Chromium on a
// 412 x 823 phone, the CPU slowed 4x and the network slowed to Lighthouse's "slow 4G" (150 ms round trip,
// 1.6 Mbit/s down, 750 kbit/s up). It loads each page fresh, three times, and reports the median of:
//   LCP (largest contentful paint), CLS (layout shift, after the hero story has played) and TBT (blocking time).
// Gates from the v2 brief: LCP under 2.0 s and CLS under 0.02 (TBT under 200 ms is Lighthouse's own good mark).
// This is not Lighthouse's score; run PageSpeed Insights on the live sites for that.
// By default it serves the built sites itself, brotli-compressed as Cloudflare Pages serves them (the local dev
// servers send every file uncompressed, which no visitor ever gets). --basket / --shops measure other addresses.
// Usage: node tools/perf-check.mjs [--basket URL] [--shops URL,URL,...] [--runs 3]
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { brotliCompressSync, constants } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp", ".txt": "text/plain", ".hocon": "text/plain" };
const servers = [];
function serve(site, port) {
  const dir = path.join(ROOT, "sites", site);
  const server = createServer(async (req, res) => {
    let file = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (file.endsWith("/")) file += "index.html";
    const full = path.join(dir, file);
    if (!full.startsWith(dir)) { res.writeHead(403).end(); return; }
    try {
      let body = await readFile(full);
      const type = TYPES[path.extname(full)] || "application/octet-stream";
      const headers = { "content-type": type, "cache-control": "no-cache", "access-control-allow-origin": "*" };
      if (/text|json|javascript|svg/.test(type)) { body = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }); headers["content-encoding"] = "br"; }
      res.writeHead(200, headers).end(body);
    } catch { res.writeHead(404).end(); }
  });
  servers.push(server);
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(`http://127.0.0.1:${port}`)));
}

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const OWN = !process.argv.includes("--basket");
const BASKET = (OWN ? await serve("cornernet", 8194) : arg("--basket")).replace(/\/$/, "");
const SHOPS = OWN ? await Promise.all(["ravi", "greenleaf", "dailybake"].map((site, i) => serve(site, 8191 + i))) : arg("--shops", "").split(",").filter(Boolean);
const RUNS = Number(arg("--runs", "3"));
const GATE = { lcp: 2000, cls: 0.02, tbt: 200 };

const browser = await chromium.launch();
const median = (values) => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)];
let failed = 0;

async function measure(url) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, tbt: 0, shifts: [] };
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__perf.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__perf.cls += e.value;
        window.__perf.shifts.push(`${e.value.toFixed(3)} on ${(e.sources || []).map((s) => s.node?.id || s.node?.className || s.node?.nodeName).join(", ")}`);
      }
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__perf.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(7000); // the hero story and any late font swap
  const result = await page.evaluate(() => window.__perf);
  await context.close();
  return result;
}

for (const url of [`${BASKET}/`, ...SHOPS.map((s) => `${s.replace(/\/$/, "")}/`)]) {
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await measure(url));
  const lcp = median(runs.map((r) => r.lcp));
  const cls = median(runs.map((r) => r.cls));
  const tbt = median(runs.map((r) => r.tbt));
  const ok = lcp < GATE.lcp && cls < GATE.cls && tbt < GATE.tbt;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${url}  LCP ${Math.round(lcp)} ms · CLS ${cls.toFixed(3)} · TBT ${Math.round(tbt)} ms`);
  if (cls >= GATE.cls) for (const s of runs.flatMap((r) => r.shifts).slice(0, 6)) console.log(`       shift ${s}`);
}
await browser.close();
for (const server of servers) server.close();
console.log(failed ? `\n${failed} page(s) over the gate (LCP < ${GATE.lcp} ms, CLS < ${GATE.cls}, TBT < ${GATE.tbt} ms)` : "\nall pages inside the gate");
process.exit(failed ? 1 : 0);
