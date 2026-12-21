#!/usr/bin/env node
// Checks CornerNet's type rules on the rendered page, in both themes, on a desktop and a phone:
//   1. every piece of page text is at least 14 px (a section eyebrow may be 13 px; it is sentence case and at most 22 px);
//   2. no mono type and no ALL-CAPS styling anywhere (Apple's way, owner, Dec 21);
//   3. every piece of text has a contrast of at least 4.5:1 against what is behind it;
//   4. nothing has a line through it.
// Text inside the line drawings scales with the drawing, so it is measured as drawn and reported
// (and must be at least 14 px on the desktop width; on a phone the small print is hidden).
//
// `auditPage` is also used by tools/e2e-mock.mjs --type-audit, on the finished board.
// Usage: node tools/type-check.mjs [--basket http://localhost:8084]
import { chromium } from "playwright";

/** Runs in the page. Returns { checked, failures: [{ rule, where, text, detail }], drawing: { count, min, small } }. */
export function auditPage() {
  const parse = (value) => {
    let m = value.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; }
    m = value.match(/^color\(srgb ([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1]; }
    return null;
  };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  const lum = (c) => { const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const behind = (node) => {
    const layers = [];
    let picture = false;
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none") picture = true;
      const c = parse(s.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let base = [255, 255, 255, 1];
    for (const layer of layers.reverse()) base = over(layer, base);
    return { colour: base, picture };
  };
  const where = (el) => { const cls = typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""; return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls}`; };
  const failures = [];
  const seen = new Set();
  const fail = (rule, el, text, detail) => { const key = `${rule}|${where(el)}|${detail}`; if (seen.has(key)) return; seen.add(key); failures.push({ rule, where: where(el), text: text.trim().slice(0, 40), detail }); };
  const drawing = { count: 0, min: Infinity, small: [] };
  let checked = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue;
    if (!text.trim()) continue;
    const el = node.parentElement;
    if (!el || el.closest("script, style, noscript, template, option, [hidden]")) continue;
    const s = getComputedStyle(el);
    const range = document.createRange(); range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width < 2 || box.height < 2 || s.visibility !== "visible" || s.display === "none") continue;
    if (el.closest(".sr-only") || (s.position === "absolute" && (s.clip !== "auto" || s.clipPath !== "none") && box.width <= 2)) continue;
    let alpha = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) alpha *= Number(getComputedStyle(n).opacity);
    if (alpha === 0) continue;
    const svg = el.closest("svg");
    if (svg && el instanceof SVGElement) {
      // Text in a drawing: measure it as drawn.
      const view = svg.viewBox?.baseVal;
      const scale = view && view.width ? svg.getBoundingClientRect().width / view.width : 1;
      const px = parseFloat(s.fontSize) * scale;
      if (svg.classList.contains("scene-wordmark") || el.closest(".scene-tag, .scene-icon")) continue; // the signboard wordmark, numbered tags and icon glyphs are marks, not reading text
      drawing.count += 1; drawing.min = Math.min(drawing.min, px);
      if (px < 13.95) drawing.small.push(`${text.trim().slice(0, 24)} (${px.toFixed(1)}px)`);
      if (/mono/i.test(s.fontFamily.split(",")[0])) fail("mono text", el, text, "in a drawing");
      // Ink or muted text in a drawing sits on the drawing's paper: it must reach 4.5:1 there, softening included.
      // (Text on a filled shape, such as a shop's name on its colour, is covered by the token contrast check.)
      const fill = parse(s.fill);
      const probe = (name) => { const i = document.createElement("i"); i.style.color = `var(${name})`; svg.parentElement.append(i); const c = parse(getComputedStyle(i).color); i.remove(); return c; };
      const paper = probe("--paper"); const ink = parse(getComputedStyle(svg).color); const muted = probe("--muted");
      const same = (a, b) => a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 3;
      if (fill && paper && (same(fill, ink) || same(fill, muted))) {
        const shown = over([fill[0], fill[1], fill[2], fill[3] * alpha], paper);
        const r = ratio(shown, paper);
        if (r < 4.5) fail("contrast under 4.5:1", el, text, `${r.toFixed(2)}:1 in a drawing`);
      }
      continue;
    }
    checked += 1;
    const eyebrow = Boolean(el.closest(".micro"));
    const mark = Boolean(el.closest(".tagn, .av, .how-steps li")) && text.trim().length <= 2; // a one- or two-character badge
    const px = parseFloat(s.fontSize);
    if (px < (eyebrow ? 13 : mark ? 12 : 14) - 0.01) fail("under 14 px", el, text, `${px}px`);
    const mono = /mono|menlo|consolas|courier/i.test(s.fontFamily.split(",")[0]);
    // Apple's way (owner, Dec 21): no mono and no set capitals anywhere; an eyebrow is sentence case, at most 22 px.
    if (mono && !el.closest("code, kbd, pre")) fail("mono text", el, text, s.fontFamily.split(",")[0]);
    if (s.textTransform === "uppercase") fail("set in capitals", el, text, "text-transform");
    if (eyebrow && px > 22) fail("eyebrow is too large", el, text, `${px}px`);
    if (s.textDecorationLine.includes("line-through")) fail("line through text", el, text, "text-decoration");
    if (el.closest("[disabled], [aria-disabled='true']")) continue;
    const colour = parse(s.color);
    const back = behind(el);
    if (!colour || back.picture) continue;
    const shown = over([colour[0], colour[1], colour[2], colour[3] * alpha], back.colour);
    const r = ratio(shown, back.colour);
    if (r < 4.5) fail("contrast under 4.5:1", el, text, `${r.toFixed(2)}:1`);
  }
  if (drawing.min === Infinity) drawing.min = null;
  return { checked, failures, drawing };
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop());
if (isMain) {
  const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
  const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
  let failed = 0;
  const browser = await chromium.launch();
  for (const theme of ["light", "dark"]) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, colorScheme: theme, reducedMotion: "reduce" });
      await context.addInitScript((t) => { try { localStorage.setItem("cornernet.theme", t); } catch { /* private mode */ } }, theme);
      const page = await context.newPage();
      await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
      await page.click("#list-example").catch(() => {});
      await page.waitForTimeout(500);
      const result = await page.evaluate(auditPage);
      const drawingBad = width >= 1200 ? result.drawing.small : [];
      const bad = result.failures.length + drawingBad.length;
      failed += bad;
      console.log(`${bad ? "FAIL" : "ok  "} ${theme} ${width}px: ${result.checked} pieces of text checked; drawing text ${result.drawing.count ? `${result.drawing.count} pieces, smallest ${result.drawing.min.toFixed(1)}px` : "hidden"}`);
      for (const f of result.failures) console.log(`       ${f.rule}: ${f.where} "${f.text}" (${f.detail})`);
      for (const d of drawingBad) console.log(`       drawing text under 14 px: ${d}`);
      await context.close();
    }
    // With motion on, on a large screen "How it works" is a pinned story: check its steps and drawing
    // as they look part-way through (step 3) and at the end (step 5).
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
    await context.addInitScript((t) => { try { localStorage.setItem("cornernet.theme", t); } catch { /* private mode */ } }, theme);
    const page = await context.newPage();
    await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
    for (const step of [3, 5]) {
      const ok = await page.evaluate((n) => {
        const track = document.getElementById("how-track");
        if (!document.documentElement.classList.contains("has-story") || !track) return false;
        const top = track.getBoundingClientRect().top + scrollY;
        const run = track.offsetHeight - track.querySelector(".how-stage").offsetHeight;
        scrollTo({ top: Math.round(top - 64 + (run * (n - 0.5)) / 5), behavior: "instant" });
        return true;
      }, step);
      await page.waitForTimeout(1800);
      const result = ok ? await page.evaluate(auditPage) : null;
      const shown = ok ? await page.evaluate(() => document.getElementById("how").dataset.step) : "none";
      const bad = !ok || shown !== String(step) ? 1 : result.failures.length + result.drawing.small.length;
      failed += bad;
      console.log(`${bad ? "FAIL" : "ok  "} ${theme} 1440px, How it works pinned at step ${shown}: ${ok ? `${result.checked} pieces of text checked` : "the story did not pin"}`);
      for (const f of result?.failures || []) console.log(`       ${f.rule}: ${f.where} "${f.text}" (${f.detail})`);
      for (const d of result?.drawing.small || []) console.log(`       drawing text under 14 px: ${d}`);
    }
    await context.close();
  }
  await browser.close();
  console.log(failed ? `\n${failed} problem(s)` : "\nall checks passed");
  process.exit(failed ? 1 : 0);
}
