#!/usr/bin/env node
// Writes design/tokens.css from the palette table below (the brief's section 4, exact values).
// Edit PALETTES here, then: node design/make-tokens.mjs. design/check-contrast.mjs reads the
// same table and the written CSS. Semantic tints are 7% mixes into white, borders 30%; the
// 9-step neutral scale runs from each site's paper toward its ink.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PALETTES = {
  // CornerNet: black and white (owner, Dec 20). Black ink on white cards over a light grey sheet, greys for the
  // secondary text and rules, and nothing else: actions, links, savings and the three shops are all black. The shops
  // are told apart by their numbered badges (01, 02, 03) and letters (R, G, D), never by colour. The type is the
  // system face (San Francisco on Apple devices) with Inter, which the site hosts itself, everywhere else.
  cornernet: { name: "CornerNet", mood: "Black and white", ink: "#111111", primary: "#111111", accent: "#111111", onAccent: "#FFFFFF", paper: "#F4F4F4", muted: "#595959",
    action: "#111111", onAction: "#FFFFFF",
    fontBody: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Inter Variable", "Helvetica Neue", "Segoe UI", Arial, sans-serif', fontHeading: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Inter Variable", "Helvetica Neue", "Segoe UI", Arial, sans-serif',
    fontMono: '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace', radius: 12 },
  ravi: { name: "Ravi Kirana Stores", mood: "Turmeric & terracotta", ink: "#2A1810", primary: "#9C3D24", accent: "#E0A52C", paper: "#FBF5EC", muted: "#6B5446",
    fontBody: '"Inter", "Inter Variable", system-ui, sans-serif', fontHeading: '"Fraunces", "Iowan Old Style", "Palatino", Georgia, serif', radius: 8 },
  greenleaf: { name: "Green Leaf Vegetables", mood: "Morning garden", ink: "#13261A", primary: "#2C6236", accent: "#B5D35A", paper: "#F3F7EE", muted: "#4F6354",
    fontBody: '"Nunito", "Manrope", ui-rounded, "Inter", system-ui, sans-serif', fontHeading: '"Nunito", "Manrope", ui-rounded, "Inter", system-ui, sans-serif', radius: 16 },
  dailybake: { name: "Daily Bake & Dairy", mood: "Berry & butter", ink: "#2A1520", primary: "#8A2846", accent: "#F2C14E", paper: "#FFF8EC", muted: "#6A5260",
    fontBody: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif', fontHeading: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif', radius: 20 },
};
export const SEMANTIC = { success: "#1B7346", warning: "#A35F0C", danger: "#B42318", info: "#1D5BA6" };
// CornerNet's dark theme (the header button; light is the default): the same black and white, reversed. The shops
// keep their own light palettes and the shared semantic colours.
export const DARK = { name: "CornerNet dark", ink: "#F2F2F2", primary: "#F2F2F2", accent: "#F2F2F2", paper: "#0D0D0D", card: "#1A1A1A", muted: "#A6A6A6", onPrimary: "#111111", onAccent: "#111111", action: "#F2F2F2", onAction: "#111111" };
// On CornerNet every shop mark and every status (success, warning, danger, info) is the ink: words and icons carry the
// meaning, not colour. These are the values CornerNet uses; the shops' own pages keep SEMANTIC.
export const CN_MONO = {
  light: { mark: PALETTES.cornernet.ink, onMark: "#FFFFFF", tint: "#E9E9E9" },
  dark: { mark: DARK.ink, onMark: "#111111", tint: "#2A2A2A" },
};
export const SHOP_INK_DARK = { ravi: DARK.ink, greenleaf: DARK.ink, dailybake: DARK.ink };
export const SEMANTIC_DARK = { success: DARK.ink, warning: DARK.ink, danger: DARK.ink, info: DARK.ink };
// Rules and head bands: hairlines and a soft strip on both sheets, so colour stays for teal and the shops.
export const lineTokens = (p, dark) => dark
  ? { line: mix(p.paper, p.ink, 0.2), band: mix(p.paper, p.ink, 0.07), onBand: p.ink, shade: mix(p.paper, p.ink, 0.1) }
  : { line: mix(p.paper, p.ink, 0.16), band: mix(p.paper, p.ink, 0.03), onBand: p.ink, shade: mix(p.paper, p.ink, 0.1) };

const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16));
export const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase();
const NEUTRAL_STEPS = [0.04, 0.09, 0.16, 0.25, 0.38, 0.52, 0.68, 0.84, 1];

function siteBlock(site, p) {
  const n = NEUTRAL_STEPS.map((t, i) => `  --n${i + 1}: ${mix(p.paper, p.ink, t)};`).join("\n");
  return [
    `  --ink: ${p.ink};`, `  --primary: ${p.primary};`, `  --primary-deep: ${mix(p.primary, p.ink, 0.28)};`, `  --primary-tint: ${mix(p.card || "#FFFFFF", p.primary, p.card ? 0.12 : 0.08)};`,
    `  --accent: ${p.accent};`, `  --accent-tint: ${mix(p.card || "#FFFFFF", p.accent, 0.14)};`, `  --paper: ${p.paper};`, `  --card: ${p.card || "#FFFFFF"};`, `  --muted: ${p.muted};`,
    `  --on-primary: ${p.onPrimary || "#FFFFFF"};`, `  --on-accent: ${p.onAccent || p.ink};`,
    ...(p.action ? [`  --action: ${p.action};`, `  --action-deep: ${mix(p.action, "#000000", 0.14)};`, `  --on-action: ${p.onAction};`] : []), n,
    ...(p.fontBody ? [`  --font-body: ${p.fontBody};`, `  --font-heading: ${p.fontHeading};`, `  --font-mono: ${p.fontMono || '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'};`] : []),
    ...(p.radius ? [`  --radius: ${p.radius}px;`, `  --radius-sm: ${Math.max(6, p.radius - 4)}px;`, `  --radius-lg: ${p.radius + 6}px;`, `  --radius-xl: ${p.radius + 12}px;`] : []),
  ].join("\n");
}

const lines = (t) => `  --line: ${t.line};\n  --band: ${t.band};\n  --on-band: ${t.onBand};\n  --shade: ${t.shade};`;

const css = `/* CornerNet design tokens. Generated by design/make-tokens.mjs from the brief's palettes;
   edit that file, not this one. Every site loads this file; a shop sets data-site on <html>
   to take its own palette, type and shape. Semantic colours are shared. */

:root {
  color-scheme: light;
${siteBlock("cornernet", PALETTES.cornernet)}

  /* Semantic (shared): text colour, 7% tint surface, 30% border. */
${Object.entries(SEMANTIC).map(([k, c]) => `  --${k}: ${c};\n  --${k}-tint: ${mix("#FFFFFF", c, 0.07)};\n  --${k}-border: ${mix("#FFFFFF", c, 0.3)};`).join("\n")}

  /* The shops' marks on CornerNet (avatars, tags, badges): black and white, told apart by number and letter. */
${Object.keys(PALETTES).filter((k) => k !== "cornernet").map((k) => `  --shop-${k}: ${CN_MONO.light.mark};\n  --shop-${k}-ink: ${CN_MONO.light.mark};\n  --shop-${k}-tint: ${CN_MONO.light.tint};`).join("\n")}
  --on-shop: ${CN_MONO.light.onMark};

  /* Type scale 12/14/16/18/22/28/36/48/64. */
  --fs-12: 0.75rem; --fs-14: 0.875rem; --fs-16: 1rem; --fs-18: 1.125rem; --fs-22: 1.375rem;
  --fs-28: 1.75rem; --fs-36: 2.25rem; --fs-48: 3rem; --fs-64: 4rem;
  --lh-tight: 1.1; --lh-snug: 1.3; --lh-body: 1.5;

  /* 4 px grid. */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px; --s-8: 32px; --s-10: 40px; --s-12: 48px; --s-16: 64px;
  --radius-full: 999px;

  /* Three elevations. */
  --shadow-1: 0 1px 2px rgba(15, 27, 36, 0.06);
  --shadow-2: 0 4px 14px rgba(15, 27, 36, 0.08);
  --shadow-3: 0 16px 40px rgba(15, 27, 36, 0.14);

  /* Motion: only for meaning. */
  --dur-fast: 150ms; --dur: 220ms; --dur-slow: 320ms; --ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  --wrap: 1160px;

  /* Rules, head bands, hard shadows. */
${lines(lineTokens(PALETTES.cornernet, false))}
}

/* CornerNet only (the shops keep the shared semantic colours): every status is the ink, on a grey tint. */
[data-site="cornernet"] {
${Object.keys(SEMANTIC).map((k) => `  --${k}: ${PALETTES.cornernet.ink};\n  --${k}-tint: ${CN_MONO.light.tint};\n  --${k}-border: ${mix("#FFFFFF", PALETTES.cornernet.ink, 0.3)};`).join("\n")}
}

/* CornerNet's dark theme (data-theme="dark" on <html>, from the header button; light, the sheet above, is the default). */
[data-theme="dark"] {
  color-scheme: dark;
${siteBlock("dark", DARK)}
${Object.entries(SEMANTIC_DARK).map(([k, c]) => `  --${k}: ${c};\n  --${k}-tint: ${mix(DARK.card, c, 0.12)};\n  --${k}-border: ${mix(DARK.card, c, 0.4)};`).join("\n")}
${lines(lineTokens(DARK, true))}
${Object.entries(SHOP_INK_DARK).map(([k, c]) => `  --shop-${k}: ${CN_MONO.dark.mark};\n  --shop-${k}-ink: ${c};\n  --shop-${k}-tint: ${CN_MONO.dark.tint};`).join("\n")}
  --on-shop: ${CN_MONO.dark.onMark};
  --shadow-1: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-2: 0 6px 20px rgba(0, 0, 0, 0.5);
  --shadow-3: 0 20px 50px rgba(0, 0, 0, 0.6);
}

${Object.entries(PALETTES).filter(([k]) => k !== "cornernet").map(([k, p]) => `/* ${p.name}: ${p.mood}. */\n[data-site="${k}"] {\n${siteBlock(k, p)}\n}`).join("\n\n")}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 0ms; --dur: 0ms; --dur-slow: 0ms; }
}
`;

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await writeFile(path.join(here, "tokens.css"), css);
  console.log("wrote design/tokens.css");
}
