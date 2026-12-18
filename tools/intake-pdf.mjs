#!/usr/bin/env node
// Prints real-shop/INTAKE.md as an A4 PDF (real-shop/INTAKE.pdf) for the shop visit.
// Usage: node tools/intake-pdf.mjs [input.md] [output.pdf]
// A small Markdown subset is enough for the sheet: headings, paragraphs, tables, bullet lists,
// "[ ]" tick boxes, runs of underscores as writing lines, **bold**, `code` and <!-- pagebreak -->.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const input = path.resolve(process.argv[2] || path.join(ROOT, "real-shop/INTAKE.md"));
const output = path.resolve(process.argv[3] || input.replace(/\.md$/, ".pdf"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\[ \]/g, '<span class="box"></span>')
  .replace(/_{6,}/g, (m) => `<span class="line" style="width:${Math.min(100, m.length * 0.9)}%"></span>`);

const lines = (await readFile(input, "utf8")).split("\n");
let html = "";
let i = 0;
while (i < lines.length) {
  const line = lines[i];
  if (/^<!-- pagebreak -->/.test(line)) { html += '<div class="break"></div>'; i += 1; continue; }
  const heading = /^(#{1,3}) (.*)$/.exec(line);
  if (heading) { html += `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`; i += 1; continue; }
  if (/^\|/.test(line)) {
    const rows = [];
    while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i += 1; }
    const cells = (row) => row.replace(/^\||\|\s*$/g, "").split("|").map((c) => c.trim());
    const head = cells(rows[0]);
    const body = rows.slice(2).map(cells);
    const plain = head.every((c) => c === "");
    html += `<table class="${plain ? "form" : head[0] === "Sells" ? "grid ticks" : head.includes("Yes") ? "grid yesno" : "grid"}">${plain ? "" : `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`}<tbody>${body.map((r) => `<tr${r.filter(Boolean).length === 1 && /^\*\*.*\*\*$/.test(r.find(Boolean)) ? ' class="cat"' : ""}>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    continue;
  }
  if (/^- /.test(line)) {
    html += "<ul>";
    while (i < lines.length && /^- /.test(lines[i])) { html += `<li>${inline(lines[i].slice(2))}</li>`; i += 1; }
    html += "</ul>";
    continue;
  }
  if (line.trim() === "") { i += 1; continue; }
  const para = [];
  while (i < lines.length && lines[i].trim() !== "" && !/^(#|\||- |<!--)/.test(lines[i])) { para.push(lines[i]); i += 1; }
  html += `<p>${inline(para.join(" "))}</p>`;
}
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>CornerNet real shop intake sheet</title><style>
@page { size: A4; margin: 14mm 13mm 15mm; }
body { font: 10pt/1.35 "Helvetica Neue", Arial, sans-serif; color: #111; }
h1 { font-size: 17pt; margin: 0 0 4pt; } h2 { font-size: 12.5pt; margin: 14pt 0 5pt; border-bottom: 1.2pt solid #111; padding-bottom: 2pt; break-after: avoid; }
p { margin: 5pt 0; } ul { margin: 5pt 0; padding: 0; list-style: none; } li { margin: 5pt 0; padding-left: 20pt; text-indent: -20pt; }
table { width: 100%; border-collapse: collapse; margin: 4pt 0 8pt; break-inside: auto; } tr { break-inside: avoid; }
th, td { border: 0.6pt solid #555; padding: 2.5pt 5pt; text-align: left; vertical-align: middle; }
th { font-size: 8.5pt; background: #eee; } td { height: 12.5pt; } table.form td { height: 17pt; }
tr.cat td { background: #eee; height: 10pt; padding: 2pt 5pt; font-size: 9pt; }
table.ticks td:nth-child(2) { width: 27%; } table.ticks td:nth-child(3) { width: 24%; }
table.form td:first-child { width: 46%; } table.ticks td:first-child, table.grid td:last-child { width: 9%; text-align: center; }
table.yesno td:first-child { width: 70%; } table.yesno td { text-align: center; } table.yesno td:first-child { text-align: left; }
p > b:only-child { display: block; margin-top: 8pt; break-after: avoid; }
code { font: 8.5pt ui-monospace, Menlo, monospace; color: #444; }
.box { display: inline-block; width: 9pt; height: 9pt; border: 0.9pt solid #111; vertical-align: -1pt; margin-right: 3pt; }
.line { display: inline-block; border-bottom: 0.7pt solid #111; height: 13pt; min-width: 80pt; vertical-align: bottom; }
.break { break-after: page; }
</style><body>${html}</body></html>`;
const browser = await chromium.launch();
const tab = await browser.newPage();
await tab.setContent(page);
await tab.pdf({ path: output, format: "A4", printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: '<div style="font:7pt Arial;width:100%;text-align:center;color:#555">CornerNet real shop intake sheet · private, never published · page <span class="pageNumber"></span> of <span class="totalPages"></span></div>' });
if (process.argv.includes("--png")) {
  await tab.setViewportSize({ width: 794, height: 1123 });
  await tab.screenshot({ path: output.replace(/\.pdf$/, ".preview.png"), fullPage: true });
}
await browser.close();
console.log(`wrote ${path.relative(ROOT, output)}`);
