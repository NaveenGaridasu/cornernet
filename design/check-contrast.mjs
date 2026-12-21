#!/usr/bin/env node
// Checks the design tokens: every text/background pair in design/tokens.css passes WCAG AA
// (4.5:1), accent-on-primary is used only for large numbers, the savings ribbon and icons
// (never body text), tokens.css is what make-tokens.mjs would write, and each shop config's
// brand colours match its palette. Runs first in `npm test`. `--report` also writes
// design/CONTRAST.md.
// Usage: node design/check-contrast.mjs [--report]
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES, SEMANTIC, DARK, CN_SHOPS, CN_SEMANTIC, cnTint, statusTint, lineTokens, mix } from "./make-tokens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lum = (h) => { const c = h.replace("#", ""); const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const level = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large" : "fail");

const failures = [];
const rows = [];
function pair(site, name, fg, bg, need = 4.5) {
  const r = ratio(fg, bg);
  rows.push([site, name, fg, bg, r.toFixed(2), level(r)]);
  if (r < need) failures.push(`${site}: ${name} (${fg} on ${bg}) is ${r.toFixed(2)}:1, needs ${need}:1`);
}

// 1. Token pairs, per site.
for (const [site, p] of Object.entries(PALETTES)) {
  const card = p.card || "#FFFFFF";
  const primaryDeep = mix(p.primary, p.ink, 0.28);
  pair(site, "ink on paper", p.ink, p.paper);
  pair(site, "ink on card", p.ink, card);
  pair(site, "muted on paper", p.muted, p.paper);
  pair(site, "muted on card", p.muted, card);
  pair(site, "primary on paper (links)", p.primary, p.paper);
  pair(site, "primary on card", p.primary, card);
  pair(site, "white on primary", "#FFFFFF", p.primary);
  pair(site, "white on primary-deep (hover)", "#FFFFFF", primaryDeep);
  pair(site, "paper on primary (footer text)", p.paper, p.primary);
  pair(site, "on-accent on accent", p.onAccent || p.ink, p.accent);
  pair(site, "ink on accent-tint", p.ink, mix("#FFFFFF", p.accent, 0.14));
  pair(site, "ink on primary-tint", p.ink, mix("#FFFFFF", p.primary, 0.08));
  if (p.accent !== p.primary) pair(site, "accent on primary (large only)", p.accent, p.primary, 3);
  if (p.action) {
    pair(site, "on-action on action (buttons)", p.onAction, p.action);
    pair(site, "on-action on action-deep (hover)", p.onAction, mix(p.action, "#000000", 0.14));
    // The shops' colours on CornerNet: the letter on the mark, the shop's ink as text, ink and muted on its tint; the statuses.
    const t = CN_SHOPS.light;
    for (const [k, c] of Object.entries(t.shops)) {
      pair(site, `${k}'s letter on its mark (avatar, tag)`, t.onMark, c.mark);
      pair(site, `${k}'s ink as text on paper`, c.ink, p.paper);
      pair(site, `${k}'s ink as text on card`, c.ink, card);
      pair(site, `ink on ${k}'s tint`, p.ink, cnTint("light", c.mark));
      pair(site, `muted on ${k}'s tint`, p.muted, cnTint("light", c.mark));
      pair(site, `${k}'s mark against card (non-text)`, c.mark, card, 3);
    }
    for (const [k, c] of Object.entries(CN_SEMANTIC.light)) {
      pair(site, `${k} on its tint`, c, statusTint("light", k, c));
      pair(site, `${k} on paper`, c, p.paper);
      pair(site, `${k} on card`, c, card);
      pair(site, `ink on ${k}'s tint`, p.ink, statusTint("light", k, c));
    }
    pair(site, "muted on primary-tint", p.muted, mix(card, p.primary, 0.12));
  }
  if (site !== "cornernet") for (const [k, c] of Object.entries(SEMANTIC)) {
    pair(site, `${k} on its tint`, c, mix("#FFFFFF", c, 0.07));
    pair(site, `${k} on paper`, c, p.paper);
    pair(site, `${k} on card`, c, card);
  }
  // Neutral scale: n7+ must carry text on paper, n1..n3 are surfaces under ink.
  pair(site, "n7 on paper (secondary text)", mix(p.paper, p.ink, 0.68), p.paper);
  pair(site, "ink on n1", p.ink, mix(p.paper, p.ink, 0.04));
  pair(site, "ink on n2", p.ink, mix(p.paper, p.ink, 0.09));
}

// 1b. CornerNet's dark theme ("evening"): the same pairs on the dark sheet, plus the light button and the head band.
for (const [p, site, marker] of [[DARK, "cornernet-dark", '[data-theme="dark"] {']]) {
  const m = { tint: mix(p.card, p.primary, 0.12) };
  const t = lineTokens(p, true);
  pair(site, "ink on paper", p.ink, p.paper);
  pair(site, "ink on card", p.ink, p.card);
  pair(site, "muted on paper", p.muted, p.paper);
  pair(site, "muted on card", p.muted, p.card);
  pair(site, "primary on paper (links)", p.primary, p.paper);
  pair(site, "primary on card", p.primary, p.card);
  pair(site, "on-primary on primary", p.onPrimary, p.primary);
  pair(site, "paper on ink (the white button)", p.paper, p.ink);
  pair(site, "on-accent on accent", p.onAccent, p.accent);
  pair(site, "on-action on action (buttons)", p.onAction, p.action);
  pair(site, "on-action on action-deep (hover)", p.onAction, mix(p.action, "#000000", 0.14));
  for (const [k, c] of Object.entries(CN_SHOPS.dark.shops)) {
    pair(site, `${k}'s colour as text on paper`, c.ink, p.paper);
    pair(site, `${k}'s colour as text on card`, c.ink, p.card);
    pair(site, `ink on ${k}'s tint`, p.ink, cnTint("dark", c.mark));
    pair(site, `${k}'s letter on its mark (avatar, tag)`, CN_SHOPS.dark.onMark, c.mark);
  }
  pair(site, "ink on accent-tint", p.ink, mix(p.card, p.accent, 0.14));
  pair(site, "ink on primary-tint", p.ink, m.tint);
  pair(site, "muted on accent-tint (the consent card)", p.muted, m.tint);
  pair(site, "on-band on band", t.onBand, t.band);
  pair(site, "muted on band", p.muted, t.band);
  pair(site, "rule against paper (non-text)", t.line, p.paper, 1.3);
  for (const [k, c] of Object.entries(CN_SEMANTIC.dark)) {
    pair(site, `${k} on its tint`, c, statusTint("dark", k, c));
    pair(site, `muted on ${k}'s tint`, p.muted, statusTint("dark", k, c));
    pair(site, `${k} on paper`, c, p.paper);
    pair(site, `${k} on card`, c, p.card);
  }
  pair(site, "n7 on paper (secondary text)", mix(p.paper, p.ink, 0.68), p.paper);
  pair(site, "n7 on card", mix(p.paper, p.ink, 0.68), p.card);
  pair(site, "ink on n1", p.ink, mix(p.paper, p.ink, 0.04));
  pair(site, "ink on n2", p.ink, mix(p.paper, p.ink, 0.09));
  for (const [k, v] of [["ink", p.ink], ["primary", p.primary], ["paper", p.paper], ["card", p.card], ["muted", p.muted]]) {
    const block = ((await readFile(path.join(ROOT, "design/tokens.css"), "utf8")).split(marker)[1] || "").split("}")[0];
    if (!block.includes(`--${k}: ${v};`)) failures.push(`design/tokens.css: ${site} --${k} is not ${v}; run node design/make-tokens.mjs`);
  }
}

// 2. tokens.css is current.
const tokensCss = await readFile(path.join(ROOT, "design/tokens.css"), "utf8");
for (const [site, p] of Object.entries(PALETTES)) {
  for (const [k, v] of [["ink", p.ink], ["primary", p.primary], ["accent", p.accent], ["paper", p.paper], ["muted", p.muted]]) {
    const block = site === "cornernet" ? tokensCss.split("[data-site")[0] : (tokensCss.split(`[data-site="${site}"]`)[1] || "").split("}")[0];
    if (!block.includes(`--${k}: ${v};`)) failures.push(`design/tokens.css: ${site} --${k} is not ${v}; run node design/make-tokens.mjs`);
  }
}

// 3. Accent as a text colour only on allowlisted selectors (large numbers, the ribbon, icons).
// Any other rule that sets color: var(--accent) (or its hex) in the stylesheets fails.
const ALLOWED = /\.(ribbon|num-accent|icon-accent|hero-save|footer-mark)\b|\bsvg\b/;
const cssFiles = ["design/components.css", "basket/styles.css", "shop-kit/styles.css", "design/index.html"];
for (const file of cssFiles) {
  let text;
  try { text = await readFile(path.join(ROOT, file), "utf8"); } catch { continue; }
  const accents = new Set(Object.values(PALETTES).map((p) => p.accent.toLowerCase()));
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().split("\n").pop().trim();
    const body = m[2];
    const setsAccent = /(^|[\s;])color\s*:\s*(var\(--accent\)|#[0-9a-f]{6})/gi;
    for (const d of body.matchAll(setsAccent)) {
      const value = d[2].toLowerCase();
      if (value !== "var(--accent)" && !accents.has(value)) continue;
      if (!ALLOWED.test(selector)) failures.push(`${file}: "${selector}" sets text colour to the accent; the accent is for large numbers (.num-accent), the savings ribbon (.ribbon) and icons only`);
      else if (!/\bsvg\b|icon/.test(selector) && !/font-size\s*:\s*(var\(--fs-(28|36|48|64)\)|(2[4-9]|[3-9]\d)px|[2-9](\.\d+)?rem)/.test(body)) failures.push(`${file}: "${selector}" uses the accent as text but is not large (font-size 24px or more)`);
    }
  }
  // No raw hex colours outside tokens.css: everything comes from a token.
  if (file !== "design/index.html") {
    const raw = [...text.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((x) => x[0]);
    if (raw.length) failures.push(`${file}: ${raw.length} raw hex colour(s) (${[...new Set(raw)].slice(0, 5).join(", ")}); use tokens`);
  }
}

// 4. Shop configs carry the same palette (the build uses them for marks and the assistant).
for (const [site, p] of Object.entries(PALETTES)) {
  if (site === "cornernet") continue;
  const config = JSON.parse(await readFile(path.join(ROOT, `shops/${site}.config.json`), "utf8"));
  const b = config.brand;
  for (const [k, v] of [["primary", p.primary], ["accent", p.accent], ["ink", p.ink], ["paper", p.paper], ["muted", p.muted]]) {
    if (String(b[k]).toUpperCase() !== v) failures.push(`shops/${site}.config.json: brand.${k} is ${b[k]}, palette says ${v}`);
  }
}

if (process.argv.includes("--report")) {
  const md = `# Contrast report\n\nGenerated by \`node design/check-contrast.mjs --report\`. WCAG 2.1 ratios for every token pair; AA needs 4.5:1 (3:1 for large text and icons).\n\n| Site | Pair | Text | Background | Ratio | Level |\n| --- | --- | --- | --- | --- | --- |\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n\n${failures.length ? `## Failures\n\n${failures.map((f) => `- ${f}`).join("\n")}` : "All pairs pass. The accent sits on the primary only as large numbers, the savings ribbon and icons."}\n`;
  await writeFile(path.join(ROOT, "design/CONTRAST.md"), md);
}
if (failures.length) {
  console.error(`Contrast check: ${failures.length} failure(s)\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`Contrast check: ${rows.length} pairs pass; accent-as-text and raw-hex rules clean.`);
