// Original SVG illustrations, one per shared item code, reused by every shop and by CornerNet's chips. Simple shapes,
// no brand packaging, no photos. illustrationFor(code) returns an SVG string (40×40 viewBox); unknown codes get the
// paper bag. Every filled shape is lit from the top left: `gloss` swaps a flat colour for a gradient of the same
// colour, and glossDefs() gives the build those gradients to put once at the top of the page.
const P = {
  sack: "#D9B98A", sackDark: "#B8945E", grain: "#F3E6CC", oil: "#F2C94C", glass: "#EAF2F6", glassEdge: "#8FA7B8",
  jar: "#F5EFE3", lid: "#7A5C3A", red: "#D64A3B", redDark: "#A83225", green: "#5A9E4B", greenDark: "#2F6B32",
  leaf: "#79B65E", onion: "#C98A5A", onionDark: "#8F5A32", potato: "#C9A26B", potatoDark: "#9A7245", carrot: "#EE8A3C",
  cream: "#FFF4DC", milk: "#FFFFFF", blue: "#2E6DB4", bread: "#D9A25F", crust: "#B57A3C", egg: "#F3E2C4", eggEdge: "#CBB08A",
  yellow: "#F2C14E", brown: "#8B5A2B", ink: "#2A2A2A", pink: "#E7A1B0", purple: "#8D5B9E", box: "#E8DCC2", boxDark: "#B9A27A", white: "#FFFFFF",
};
const svg = (inner) => `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">${inner}</svg>`;

const BAG = svg(`<path d="M9 14h22l-2 20H11z" fill="${P.sack}"/><path d="M9 14h22l-1 4H10z" fill="${P.sackDark}"/><path d="M15 14v-3a5 5 0 0 1 10 0v3" fill="none" stroke="${P.sackDark}" stroke-width="2"/>`);
/** An open sack, heaped with what is in it. `grain` draws a few pieces on the heap. */
const sack = (heap, grain, band = P.greenDark) => svg(`<path d="M7 17c0-5 6-9 13-9s13 4 13 9z" fill="${heap}"/>${[[13, 14], [17.5, 11.6], [22, 11.2], [26.6, 13.8], [15.4, 16], [20, 14.6], [24.6, 16.2]].map(([x, y], i) => (grain === "long" ? `<path d="M${x - 1.6} ${y}l3.2 ${i % 2 ? -1 : 0.6}" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>` : grain === "flake" ? `<ellipse cx="${x}" cy="${y}" rx="2.300" ry="1.300" transform="rotate(${i * 37} ${x} ${y})" fill="#fff" opacity=".7"/>` : grain === "round" ? `<circle cx="${x}" cy="${y}" r="1.900" fill="${heap}"/><circle cx="${x - 0.6}" cy="${y - 0.7}" r=".6" fill="#fff" opacity=".8"/>` : `<circle cx="${x}" cy="${y}" r=".7" fill="#fff" opacity=".55"/>`)).join("")}<path d="M7.500 18h25c2.500 5 2.500 12 .5 15-1 1.600-2.500 2-4.500 2h-17c-2 0-3.500-.4-4.500-2-2-3-2-10 .5-15z" fill="${P.sack}"/><rect x="5.500" y="15.500" width="29" height="4.600" rx="2.300" fill="${P.sackDark}"/><rect x="13" y="24" width="14" height="6.500" rx="3.200" fill="${band}"/>`);
const bottle = (fill, cap) => svg(`<path d="M15 6h10v4l3 5v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V15l3-5z" fill="${P.glass}" stroke="${P.glassEdge}"/><path d="M13 18h14v14a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z" fill="${fill}"/><rect x="14.5" y="4" width="11" height="3.5" rx="1.2" fill="${cap}"/>`);
const jar = (fill) => svg(`<rect x="10" y="12" width="20" height="23" rx="4" fill="${P.jar}" stroke="${P.boxEdge || P.boxDark}"/><rect x="12" y="18" width="16" height="12" rx="2" fill="${fill}"/><rect x="11" y="7" width="18" height="6" rx="2" fill="${P.lid}"/>`);
const box = (fill, band) => svg(`<rect x="8" y="9" width="24" height="26" rx="3" fill="${fill}"/><rect x="8" y="17" width="24" height="8" fill="${band}"/><rect x="8" y="9" width="24" height="26" rx="3" fill="none" stroke="${P.boxDark}"/>`);
const bunch = (leaf, dark) => svg(`<path d="M20 34c-1-8 2-16 10-22-5 8-6 14-6 22z" fill="${leaf}"/><path d="M20 34c1-8-2-16-10-22 5 8 6 14 6 22z" fill="${dark}"/><path d="M20 34V12" stroke="${dark}" stroke-width="1.5"/><path d="M20 24c3-4 6-6 9-7M20 20c-3-4-6-6-9-7" stroke="${dark}" stroke-width="1.4" fill="none"/><rect x="15" y="31" width="10" height="4" rx="2" fill="${P.sackDark}"/>`);

export const ILLUSTRATIONS = {
  rice: sack("#F1E7D0", "long"), "basmati-rice": sack("#F8EFCB", "long", P.blue), atta: sack("#EBD3A6", "fine", "#B5542E"), "toor-dal": sack("#F3B52F", "round", P.redDark), "moong-dal": sack("#F6DD7C", "round", P.green), "chana-dal": sack("#E58F1F", "round", P.brown), rava: sack("#F6E9C4", "fine", P.purple), poha: sack("#EFE6D2", "flake", P.crust),
  "sunflower-oil": bottle(P.oil, P.greenDark), "groundnut-oil": bottle("#E0A93B", P.brown), ghee: jar(P.yellow),
  salt: jar("#F7F7F2"), turmeric: jar("#E0A52C"), "chilli-powder": jar(P.redDark), "mustard-seeds": jar("#5A4A2A"), cumin: jar("#8B6B3A"),
  tea: box("#B04A3C", "#F2C14E"), coffee: box("#5A3A2A", "#E8DCC2"), sugar: sack("#F4F6FA", "fine", P.pink),
  biscuits: box("#E9C46A", "#B8743A"), mixture: box("#E27D3C", "#F7E3B5"),
  "bath-soap": svg(`<rect x="8" y="13" width="24" height="15" rx="7" fill="${P.pink}"/><rect x="12" y="17" width="16" height="7" rx="3.5" fill="${P.white}" opacity=".6"/>`),
  detergent: box("#3B6FB6", "#F2F2F2"), "dish-soap": svg(`<rect x="8" y="14" width="24" height="12" rx="3" fill="${P.green}"/><rect x="12" y="17" width="16" height="6" rx="2" fill="${P.yellow}"/>`),
  onion: svg(`<path d="M11 22c0-7 5-14 9-14s9 7 9 14-4 11-9 11-9-4-9-11z" fill="${P.onion}"/><path d="M20 8c2 4 2 9 0 14M15 10c0 5 0 9 2 12M25 10c0 5 0 9-2 12" stroke="${P.onionDark}" stroke-width="1.5" fill="none"/><path d="M19 8c0-3 1-5 1-5s1 2 1 5" stroke="${P.greenDark}" stroke-width="1.6" fill="none"/>`),
  tomato: svg(`<circle cx="20" cy="23" r="11" fill="${P.red}"/><path d="M14 20c2-4 7-6 12-4" stroke="${P.white}" stroke-width="1.6" opacity=".55" fill="none"/><path d="M20 12l-4-3M20 12l4-3M20 12v-4" stroke="${P.greenDark}" stroke-width="2" stroke-linecap="round"/>`),
  potato: svg(`<path d="M9 22c0-7 6-11 12-11s10 4 10 10-4 10-11 10S9 29 9 22z" fill="${P.potato}"/><circle cx="16" cy="19" r="1.2" fill="${P.potatoDark}"/><circle cx="24" cy="24" r="1.2" fill="${P.potatoDark}"/><circle cx="20" cy="27" r="1" fill="${P.potatoDark}"/>`),
  carrot: svg(`<path d="M12 32l12-18 5 4-15 15z" fill="${P.carrot}"/><path d="M24 14l2-7M24 14l6-4M24 14l-5-5" stroke="${P.green}" stroke-width="2.2" stroke-linecap="round"/><path d="M15 27l4 1M18 23l4 1" stroke="#C9672A" stroke-width="1.2"/>`),
  beans: svg(`<path d="M8 27c6-8 14-12 24-11-2 7-10 13-24 11z" fill="${P.green}"/><path d="M10 26c6-6 12-9 20-9" stroke="${P.greenDark}" stroke-width="1.4" fill="none"/>`),
  cucumber: svg(`<rect x="7" y="16" width="26" height="9" rx="4.5" fill="${P.green}"/><path d="M11 20h18" stroke="${P.leaf}" stroke-width="2" stroke-dasharray="2 3"/>`),
  capsicum: svg(`<path d="M12 18c0-4 3-7 8-7s8 3 8 7v9c0 4-3 7-8 7s-8-3-8-7z" fill="${P.green}"/><path d="M16 12c0-3 2-5 4-5s4 2 4 5" stroke="${P.greenDark}" stroke-width="1.6" fill="none"/><path d="M20 12v22" stroke="${P.greenDark}" stroke-width="1.2" opacity=".4"/>`),
  ginger: svg(`<path d="M9 24c2-6 6-6 9-9 3-4 8-2 10 1 2 4 0 7-4 8s-5 6-9 7-8-2-6-7z" fill="${P.potato}"/>`),
  garlic: svg(`<path d="M13 24c0-6 4-10 7-13 3 3 7 7 7 13s-3 9-7 9-7-3-7-9z" fill="#F4EFE6"/><path d="M20 11v22M16 16c1 5 1 11 1 17M24 16c-1 5-1 11-1 17" stroke="${P.purple}" stroke-width="1.1" opacity=".5" fill="none"/>`),
  "green-chilli": svg(`<path d="M10 30c6 0 14-8 18-18 1-2 0-3-2-2C16 14 10 22 10 30z" fill="${P.green}"/><path d="M27 10l3-4" stroke="${P.greenDark}" stroke-width="2" stroke-linecap="round"/>`),
  lemon: svg(`<ellipse cx="20" cy="22" rx="10" ry="8" fill="${P.yellow}"/><path d="M30 22l3-1M10 22l-3-1" stroke="#C9A227" stroke-width="2" stroke-linecap="round"/>`),
  coriander: bunch(P.leaf, P.greenDark), mint: bunch("#5FB36A", "#2F7A3A"), "curry-leaves": bunch("#3E7F3A", "#255A2A"), spinach: bunch("#4E9A3F", "#2F6B32"),
  banana: svg(`<path d="M9 16c4 10 12 15 22 12-6 4-18 4-24-6z" fill="${P.yellow}"/><path d="M31 28l3-1" stroke="${P.brown}" stroke-width="2" stroke-linecap="round"/>`),
  apple: svg(`<path d="M20 13c-6-4-11 1-11 8 0 7 5 12 8 12 1 0 2-1 3-1s2 1 3 1c3 0 8-5 8-12 0-7-5-12-11-8z" fill="${P.red}"/><path d="M20 13c0-3 1-5 3-6" stroke="${P.brown}" stroke-width="1.8" fill="none"/>`),
  papaya: svg(`<path d="M14 9c8 0 14 7 14 15 0 6-5 10-9 10S9 30 9 24c0-7 2-15 5-15z" fill="#F0A860"/><path d="M15 12c4 3 7 8 8 14" stroke="#D97A2F" stroke-width="1.3" fill="none"/>`),
  milk: svg(`<path d="M12 10h16v22a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="${P.milk}" stroke="${P.glassEdge}"/><rect x="12" y="18" width="16" height="9" fill="${P.blue}"/><path d="M12 10l3-5h10l3 5" fill="${P.glass}" stroke="${P.glassEdge}"/>`),
  curd: svg(`<path d="M9 14h22l-3 19H12z" fill="${P.white}" stroke="${P.glassEdge}"/><rect x="8" y="11" width="24" height="4" rx="2" fill="${P.blue}"/><path d="M14 22c3 2 9 2 12 0" stroke="${P.cream}" stroke-width="2"/>`),
  paneer: svg(`<path d="M8 20l12-6 12 6-12 6z" fill="${P.white}" stroke="${P.eggEdge}"/><path d="M8 20v7l12 6v-7M32 20v7l-12 6" fill="${P.cream}" stroke="${P.eggEdge}"/>`),
  butter: svg(`<rect x="8" y="16" width="24" height="12" rx="2" fill="${P.yellow}"/><path d="M8 20l4-6h24l-4 6" fill="#F7D36B"/>`),
  cheese: svg(`<path d="M8 24l24-10v12H8z" fill="${P.yellow}"/><circle cx="16" cy="22" r="1.6" fill="#D9A53A"/><circle cx="24" cy="20" r="1.2" fill="#D9A53A"/>`),
  eggs: svg(`<ellipse cx="14" cy="23" rx="6" ry="8" fill="${P.egg}" stroke="${P.eggEdge}"/><ellipse cx="26" cy="23" rx="6" ry="8" fill="${P.egg}" stroke="${P.eggEdge}"/>`),
  bread: svg(`<path d="M7 19c0-4 4-7 13-7s13 3 13 7v12H7z" fill="${P.bread}"/><path d="M7 19c0-4 4-7 13-7s13 3 13 7" fill="#EFC98A"/><path d="M12 24h16" stroke="${P.crust}" stroke-width="1.2" opacity=".5"/>`),
  "brown-bread": svg(`<path d="M7 19c0-4 4-7 13-7s13 3 13 7v12H7z" fill="#A9733F"/><path d="M7 19c0-4 4-7 13-7s13 3 13 7" fill="#C98F55"/>`),
  buns: svg(`<ellipse cx="14" cy="24" rx="7" ry="6" fill="${P.bread}"/><ellipse cx="26" cy="24" rx="7" ry="6" fill="${P.bread}"/><ellipse cx="14" cy="22" rx="5" ry="3" fill="#EFC98A"/><ellipse cx="26" cy="22" rx="5" ry="3" fill="#EFC98A"/>`),
  cake: svg(`<rect x="8" y="18" width="24" height="14" rx="2" fill="#7A4B2E"/><rect x="8" y="16" width="24" height="5" rx="2" fill="${P.pink}"/><path d="M20 9v6" stroke="${P.red}" stroke-width="2"/><circle cx="20" cy="8" r="1.5" fill="${P.yellow}"/>`),
  rusk: svg(`<path d="M9 24l10-12h12l-8 14H11z" fill="#D9A25F"/><path d="M11 26h12" stroke="${P.crust}" stroke-width="1.2" opacity=".5"/>`),
};

// ---------------------------------------------------------------- the light
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.length === 4 ? hex[(i + 1) / 2].repeat(2) : hex.slice(i, i + 2), 16));
const toward = (hex, to, share) => `#${rgb(hex).map((v, i) => Math.round(v + (rgb(to)[i] - v) * share).toString(16).padStart(2, "0")).join("")}`;
const LIT = new Set();
const gloss = (markup) => markup.replace(/<(path|rect|ellipse|circle)\b([^>]*?) fill="(#[0-9A-Fa-f]{6})"/g, (match, shape, rest, hex) => {
  LIT.add(hex.toUpperCase());
  return `<${shape}${rest} fill="url(#lit-${hex.slice(1).toUpperCase()})"`;
}).replace("</svg>", `<ellipse cx="14.500" cy="15" rx="3.600" ry="1.300" transform="rotate(-32 14.500 15)" fill="#fff" opacity=".45"/></svg>`);
// The flat, long things fill little of the square: they are shown closer.
const CLOSER = { beans: "7 8 26 26", cucumber: "6 7.500 28 26", ginger: "6 9.500 26 26", cheese: "7 6.500 26 26", carrot: "7 5 30 30", butter: "7 8 26 26", paneer: "6 9 28 28", curd: "5 6 30 30", garlic: "6 7 30 30", capsicum: "6 6 30 30", lemon: "6 8 28 28", "green-chilli": "5 4 30 30" };
for (const code of Object.keys(ILLUSTRATIONS)) ILLUSTRATIONS[code] = gloss(ILLUSTRATIONS[code]).replace("0 0 40 40", CLOSER[code] || "3 3 34 34");
const LIT_BAG = gloss(BAG);

/** The gradients the pictures are filled with. Every page that shows a picture carries them once (build.mjs). */
export function glossDefs() {
  return [...LIT].map((hex) => `<radialGradient id="lit-${hex.slice(1)}" cx=".32" cy=".2" r="1"><stop offset="0" stop-color="${toward(hex, "#FFFFFF", 0.62)}"/><stop offset=".42" stop-color="${hex}"/><stop offset="1" stop-color="${toward(hex, "#2A1408", 0.3)}"/></radialGradient>`).join("");
}

export function illustrationFor(code) {
  return ILLUSTRATIONS[code] || LIT_BAG;
}

/** The empty-list bag with a face of a shopping list, for empty states. */
export const EMPTY_BAG = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 22h36l-3 32H17z" fill="${P.sack}"/><path d="M14 22h36l-1 6H15z" fill="${P.sackDark}"/><path d="M24 22v-5a8 8 0 0 1 16 0v5" fill="none" stroke="${P.sackDark}" stroke-width="2.5"/><path d="M24 36h16M24 42h12M24 48h14" stroke="${P.white}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/></svg>`;
/** A closed shutter for a declined shop. */
export const SHUTTER = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 9h18M3 13h18M3 17h18" stroke="currentColor" stroke-width="1.4"/></svg>`;
