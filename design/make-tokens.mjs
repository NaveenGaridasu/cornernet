#!/usr/bin/env node
// Writes design/tokens.css from the palette table below (the brief's section 4, exact values).
// Edit PALETTES here, then: node design/make-tokens.mjs. design/check-contrast.mjs reads the
// same table and the written CSS. Semantic tints are 7% mixes into white, borders 30%; the
// 9-step neutral scale runs from each site's paper toward its ink.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PALETTES = {
  // CornerNet: warm paper, deep ink, teal for every action and link; marigold is kept for savings alone. The type is
  // the system face (San Francisco on Apple devices) with Inter, which the site hosts itself, everywhere else.
  cornernet: { name: "CornerNet", mood: "Ivory paper, deep ink, teal; marigold for savings", ink: "#0F1B24", primary: "#0F5C56", accent: "#E2A93B", paper: "#F7F4EE", muted: "#5B6770",
    action: "#0F5C56", onAction: "#FFFFFF",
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
// CornerNet's dark theme (the header button; warm light is the default): charcoal paper, soft white ink, a lifted teal
// for actions and links, marigold for savings alone. The shops keep their own light palettes. Semantic colours are
// lifted so they carry text on dark.
export const DARK = { name: "CornerNet dark", ink: "#F1F1EE", primary: "#6FC7BD", accent: "#E2A93B", paper: "#101010", card: "#181818", muted: "#A0A09C", onPrimary: "#0F1B24", onAccent: "#0F1B24", action: "#6FC7BD", onAction: "#0F1B24" };
// Each shop's identity colour as text on CornerNet's dark sheet (on the light sheet the shop's own primary carries text).
export const SHOP_INK_DARK = { ravi: "#E79A7E", greenleaf: "#8CCB8F", dailybake: "#E58FAE" };
export const SEMANTIC_DARK = { success: "#5CCB95", warning: "#E9B061", danger: "#FF8D7D", info: "#82B9FF" };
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

  /* The shops' primaries, for avatars and marks on CornerNet. */
${Object.entries(PALETTES).filter(([k]) => k !== "cornernet").map(([k, p]) => `  --shop-${k}: ${p.primary};\n  --shop-${k}-ink: ${p.primary};\n  --shop-${k}-tint: ${mix("#FFFFFF", p.primary, 0.09)};`).join("\n")}
  --on-shop: #FFFFFF;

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

/* CornerNet's dark theme (data-theme="dark" on <html>, from the header button; light, the sheet above, is the default). */
[data-theme="dark"] {
  color-scheme: dark;
${siteBlock("dark", DARK)}
${Object.entries(SEMANTIC_DARK).map(([k, c]) => `  --${k}: ${c};\n  --${k}-tint: ${mix(DARK.card, c, 0.12)};\n  --${k}-border: ${mix(DARK.card, c, 0.4)};`).join("\n")}
${lines(lineTokens(DARK, true))}
${Object.entries(SHOP_INK_DARK).map(([k, c]) => `  --shop-${k}-ink: ${c};\n  --shop-${k}-tint: ${mix(DARK.card, PALETTES[k].primary, 0.3)};`).join("\n")}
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
