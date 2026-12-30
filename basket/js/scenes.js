// Original drawings for the CornerNet home page ("Gloss", Dec 30). The things themselves are in goods.js; here they are
// placed: the three shops (the hero and the five steps), the goods around the closing call, the "old way" icons and the
// footer wordmark. shopFront (design/index.html only) is the older flat style.
// Every drawing is complete as drawn: nothing here waits on a script or on scrolling. The build writes them into
// the page (build.mjs), so they are there with scripts off. No photos, no real brands.
import { good, shopFront3d, tile } from "./goods.js";

/**
 * A shop front without its sky (v2, "Morning market"): filled shapes, not lines. A striped awning and sign in the
 * shop's colour (--shop-*), a lit window with its goods, morning light from the top left. The walls, light and
 * stripes come from the page's tokens (styles.css, .front), so the evening theme turns the lights on.
 * kind: "ravi" (sacks and a tin), "greenleaf" (a crate of produce), "dailybake" (loaves and a milk bottle).
 */
function frontShapes(kind) {
  const c = `var(--shop-${kind})`;
  const stripes = Array.from({ length: 8 }, (_, i) => `<rect x="${12 + i * 17}" y="52" width="8.5" height="16" class="f-stripe"/>`).join("");
  const scallop = Array.from({ length: 8 }, (_, i) => `<circle cx="${16.25 + i * 17}" cy="68" r="8.5" fill="${c}"/>`).join("");
  let goods = "";
  if (kind === "ravi") goods = [["#D8B47A", 0], ["#E6CB98", 1], ["#CFA569", 2]].map(([f, i]) => `<path d="M${34 + i * 32} 112 q-2 -22 6 -26 h14 q8 4 6 26 Z" fill="${f}"/><path d="M${40 + i * 32} 88 h14" stroke="#9C7A48" stroke-width="2"/>`).join("") + `<rect x="128" y="80" width="18" height="32" rx="3" fill="#E9C46A"/><rect x="128" y="80" width="18" height="8" fill="${c}"/>`;
  if (kind === "greenleaf") goods = `<rect x="24" y="96" width="112" height="18" rx="3" fill="#B98A55"/><path d="M24 104 h112" stroke="#9A6F40" stroke-width="1.5"/>` + [["#D9573B", 34], ["#E46B44", 46], ["#7DAE4E", 62], ["#5F9B3F", 74], ["#9B5A8C", 92], ["#B06B9C", 104], ["#E2B04A", 120]].map(([f, x], i) => `<circle cx="${x}" cy="${92 - (i % 2) * 3}" r="7.5" fill="${f}"/>`).join("") + `<path d="M58 84 q4 -8 10 -4" stroke="#4E7D3A" stroke-width="2" fill="none"/>`;
  if (kind === "dailybake") goods = `<rect x="22" y="80" width="116" height="34" rx="4" class="f-shelf"/>` + [30, 56, 82, 108].map((x) => `<ellipse cx="${x + 10}" cy="98" rx="11" ry="7" fill="#D69A55"/><path d="M${x + 4} 96 l4 -3 M${x + 10} 97 l4 -3 M${x + 16} 98 l3 -2" stroke="#B87A3C" stroke-width="1.4"/>`).join("") + `<rect x="126" y="84" width="8" height="22" rx="3" fill="#FFFFFF" stroke="${c}" stroke-width="1.5"/>`;
  return `<rect x="8" y="22" width="144" height="106" class="f-wall"/><rect x="8" y="22" width="144" height="6" class="f-wall2"/>
    <rect x="30" y="30" width="100" height="18" rx="4" fill="${c}"/>
    <rect x="36" y="37" width="44" height="4" rx="2" class="f-sign"/><rect x="84" y="37" width="20" height="4" rx="2" class="f-sign" opacity=".6"/>
    <rect x="18" y="68" width="124" height="60" class="f-win"/>
    ${goods}
    <rect x="8" y="52" width="144" height="16" fill="${c}"/>${stripes}${scallop}
    <rect x="8" y="122" width="144" height="6" class="f-step"/>`;
}

/** One shop's front, with its patch of sky, for the hero's shop cards. */
export function shopFront(kind) {
  return `<svg class="front flat" viewBox="0 0 160 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="160" height="128" class="f-sky"/>
    ${frontShapes(kind)}
  </svg>`;
}

/** One shop (the hero's cards, and the five steps). Its name is real text beside it, set by the page. */
export const laneShop = (kind) => shopFront3d(kind);

/** The closing call: the nine things on the example list, scattered round the card. Percent across, percent down, size, turn. */
const SCATTER = [["tomato", 13, 24, 96, -12], ["milk", 7, 56, 108, 10], ["onion", 15, 84, 84, -8], ["bread", 30, 87, 74, 14], ["coriander", 28, 12, 78, 12], ["eggs", 87, 20, 92, 10], ["dal", 71, 13, 84, -8], ["rice", 93, 54, 112, -10], ["potato", 83, 85, 80, 16]];
export function stillLife() {
  return SCATTER.map(([kind, x, y, size, turn], i) => `<span class="drop" style="--x: ${x}%; --y: ${y}%; --size: ${size}px; --turn: ${turn}deg; --i: ${i}">${good(kind)}</span>`).join("");
}


/** The footer wordmark: the name, large, fading into the page. */
export function wordmark() {
  return `<svg class="scene scene-wordmark" viewBox="0 0 1200 230" role="img" aria-label="CornerNet, set large.">
    <defs><linearGradient id="wm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
    <text x="600" y="210" text-anchor="middle" font-family="var(--font-heading)" font-size="290" fill="url(#wm)">CornerNet</text>
  </svg>`;
}
