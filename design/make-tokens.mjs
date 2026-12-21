#!/usr/bin/env node
// Writes design/tokens.css from the palette table below (the brief's section 4, exact values).
// Edit PALETTES here, then: node design/make-tokens.mjs. design/check-contrast.mjs reads the
// same table and the written CSS. Semantic tints are 7% mixes into white, borders 30%; the
// 9-step neutral scale runs from each site's paper toward its ink.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PALETTES = {
  // CornerNet v2, "Morning market" (owner's pick, Dec 21): warm ivory paper and a warm near-black ink, Fraunces for
  // headlines and Inter for everything else. One action colour (the ink) and one accent, saffron, for savings and
  // success; saffron is a surface (pills, bars, the stamp), never text. The three shops get their colours back on
  // CornerNet (CN_SHOPS, below) for avatars, dots, chips and drawings; never on prices.
  cornernet: { name: "CornerNet", mood: "Morning market: warm paper, soft daylight", ink: "#2A2119", primary: "#2A2119", accent: "#F2B33D", onAccent: "#2A2119", paper: "#F7F1E6", card: "#FFFCF6", muted: "#6B5E50",
    action: "#2A2119", onAction: "#FFF8EC",
    fontBody: '"Inter", "Inter Variable", system-ui, -apple-system, "Segoe UI", Arial, sans-serif', fontHeading: '"Fraunces", "Iowan Old Style", "Palatino", Georgia, serif',
    fontMono: '"Geist Mono", ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace', radius: 16 },
  ravi: { name: "Ravi Kirana Stores", mood: "Turmeric & terracotta", ink: "#2A1810", primary: "#9C3D24", accent: "#E0A52C", paper: "#FBF5EC", muted: "#6B5446",
    fontBody: '"Inter", "Inter Variable", system-ui, sans-serif', fontHeading: '"Fraunces", "Iowan Old Style", "Palatino", Georgia, serif', radius: 8 },
  greenleaf: { name: "Green Leaf Vegetables", mood: "Morning garden", ink: "#13261A", primary: "#2C6236", accent: "#B5D35A", paper: "#F3F7EE", muted: "#4F6354",
    fontBody: '"Nunito", "Manrope", ui-rounded, "Inter", system-ui, sans-serif', fontHeading: '"Nunito", "Manrope", ui-rounded, "Inter", system-ui, sans-serif', radius: 16 },
  dailybake: { name: "Daily Bake & Dairy", mood: "Berry & butter", ink: "#2A1520", primary: "#8A2846", accent: "#F2C14E", paper: "#FFF8EC", muted: "#6A5260",
    fontBody: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif', fontHeading: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif', radius: 20 },
};
export const SEMANTIC = { success: "#1B7346", warning: "#A35F0C", danger: "#B42318", info: "#1D5BA6" };
// CornerNet's dark theme (the header button; light is the default): "evening", the same warm paper turned down.
export const DARK = { name: "CornerNet evening", ink: "#F6EEE2", primary: "#F6EEE2", accent: "#F2B33D", paper: "#1E1813", card: "#2A221B", muted: "#B9AB99", onPrimary: "#1E1813", onAccent: "#1E1813", action: "#F6EEE2", onAction: "#1E1813" };
// The shops on CornerNet: mark (avatars, dots, chips, drawings), ink (the shop's colour as text: names, never prices)
// and tint (a soft surface), per theme. The letter on a mark is onMark.
export const CN_SHOPS = {
  light: { onMark: "#FFFFFF", tintOver: PALETTES.cornernet.card, shops: { ravi: { mark: "#B4532F", ink: "#9A4325" }, greenleaf: { mark: "#4C7A3A", ink: "#3D6630" }, dailybake: { mark: "#973A58", ink: "#8A3350" } } },
  dark: { onMark: DARK.paper, tintOver: DARK.card, shops: { ravi: { mark: "#E08A63", ink: "#E08A63" }, greenleaf: { mark: "#8DBB74", ink: "#8DBB74" }, dailybake: { mark: "#D9809D", ink: "#D9809D" } } },
};
// CornerNet's statuses. Success is saffron's deep brown on a saffron tint, so a saving and an "ok" read as one family.
export const CN_SEMANTIC = {
  light: { success: "#6E4E00", warning: "#8F4A0E", danger: "#A2311E", info: "#2E5878" },
  dark: { success: "#F2B33D", warning: "#F0A35E", danger: "#F2907E", info: "#93BBDA" },
};
export const cnTint = (theme, c) => mix(theme === "dark" ? DARK.card : PALETTES.cornernet.card, c, theme === "dark" ? 0.16 : 0.12);
// A status's soft surface; success sits on saffron (the saving colour).
export const statusTint = (theme, k, c) => (k === "success" ? mix(CN_SHOPS[theme].tintOver, PALETTES.cornernet.accent, theme === "dark" ? 0.16 : 0.26) : cnTint(theme, c));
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
const shopVars = (theme) => { const t = CN_SHOPS[theme]; return [...Object.entries(t.shops).map(([k, c]) => `  --shop-${k}: ${c.mark};\n  --shop-${k}-ink: ${c.ink};\n  --shop-${k}-tint: ${cnTint(theme, c.mark)};`), `  --on-shop: ${t.onMark};`].join("\n"); };
const statusVars = (theme) => Object.entries(CN_SEMANTIC[theme]).map(([k, c]) => `  --${k}: ${c};\n  --${k}-tint: ${statusTint(theme, k, c)};\n  --${k}-border: ${mix(CN_SHOPS[theme].tintOver, c, 0.32)};`).join("\n");
const darkBlock = (p) => [`  color-scheme: dark;`, siteBlock("dark", p), statusVars("dark"), lines(lineTokens(p, true)), shopVars("dark")].join("\n");

const css = `/* CornerNet design tokens. Generated by design/make-tokens.mjs from the brief's palettes;
   edit that file, not this one. Every site loads this file; a shop sets data-site on <html>
   to take its own palette, type and shape. Semantic colours are shared. */

:root {
  color-scheme: light;
${siteBlock("cornernet", PALETTES.cornernet)}

  /* Semantic (shared): text colour, 7% tint surface, 30% border. */
${Object.entries(SEMANTIC).map(([k, c]) => `  --${k}: ${c};\n  --${k}-tint: ${mix("#FFFFFF", c, 0.07)};\n  --${k}-border: ${mix("#FFFFFF", c, 0.3)};`).join("\n")}

  /* The shops' colours on CornerNet (avatars, dots, chips, drawings; never prices). */
${shopVars("light")}

  /* Type scale 12/14/16/18/22/28/40/56/80/104 (36, 48 and 64 stay for older rules until they move over). */
  --fs-12: 0.75rem; --fs-14: 0.875rem; --fs-16: 1rem; --fs-18: 1.125rem; --fs-22: 1.375rem;
  --fs-28: 1.75rem; --fs-40: 2.5rem; --fs-56: 3.5rem; --fs-80: 5rem; --fs-104: 6.5rem;
  --fs-36: 2.25rem; --fs-48: 3rem; --fs-64: 4rem;
  --lh-tight: 1.1; --lh-snug: 1.3; --lh-body: 1.5; --lh-display: 1.02; --track-display: -0.025em;

  /* 8 pt grid (with 4 px half steps); sections breathe 72-96 on a phone and 120-160 on a desktop. */
  --section: clamp(72px, 10vw, 152px); --grid-max: 1200px;
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px; --s-8: 32px; --s-10: 40px; --s-12: 48px; --s-16: 64px;
  --radius-full: 999px;

  /* Radius 10/16/24/32. */
  --r-10: 10px; --r-16: 16px; --r-24: 24px; --r-32: 32px;

  /* Three elevations, warm and layered (a contact shadow, a soft one and a long one). */
  --shadow-1: 0 1px 2px rgba(92, 60, 24, 0.08), 0 2px 6px rgba(92, 60, 24, 0.05);
  --shadow-2: 0 1px 2px rgba(92, 60, 24, 0.08), 0 4px 10px rgba(92, 60, 24, 0.06), 0 16px 32px -14px rgba(92, 60, 24, 0.22);
  --shadow-3: 0 1px 2px rgba(92, 60, 24, 0.08), 0 2px 6px rgba(92, 60, 24, 0.06), 0 28px 56px -20px rgba(92, 60, 24, 0.32);

  /* Motion (design/motion.css and motion.js use these): durations, easings, stagger. */
  --dur-instant: 100ms; --dur-quick: 180ms; --dur-base: 260ms; --dur-smooth: 400ms; --dur-story: 750ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1); --ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1); --ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15);
  --stagger: 45ms;
  --dur-fast: var(--dur-quick); --dur: var(--dur-base); --dur-slow: var(--dur-smooth); --ease: var(--ease-standard);

  --wrap: 1160px;

  /* Rules, head bands, hard shadows. */
${lines(lineTokens(PALETTES.cornernet, false))}
}

/* CornerNet only (the shops keep the shared semantic colours): its own warm statuses. */
[data-site="cornernet"] {
${statusVars("light")}
}

/* CornerNet's dark theme, "evening" (data-theme="dark" on <html>, from the header button; light is the default). */
[data-theme="dark"] {
${darkBlock(DARK)}
  --shadow-1: 0 1px 2px rgba(0, 0, 0, 0.4);
  --shadow-2: 0 1px 2px rgba(0, 0, 0, 0.4), 0 16px 32px -14px rgba(0, 0, 0, 0.6);
  --shadow-3: 0 1px 2px rgba(0, 0, 0, 0.4), 0 28px 56px -20px rgba(0, 0, 0, 0.7);
}

${Object.entries(PALETTES).filter(([k]) => k !== "cornernet").map(([k, p]) => `/* ${p.name}: ${p.mood}. */\n[data-site="${k}"] {\n${siteBlock(k, p)}\n}`).join("\n\n")}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 0ms; --dur: 0ms; --dur-slow: 0ms; --dur-quick: 120ms; --dur-base: 150ms; --dur-smooth: 150ms; --dur-story: 150ms; --stagger: 0ms; }
}
`;

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await writeFile(path.join(here, "tokens.css"), css);
  console.log("wrote design/tokens.css");
}
