// Original drawings for the CornerNet home page ("Night lane", Dec 29): white lines on black, seen from above and to the
// side. shopFront (design/index.html only) is the older flat style.
// The three made-up shops and the lane they stand on (the hero and the five steps), a bag of shopping (the closing
// call), the four "old way" icons and the footer wordmark. The page's own tones come from the f-* classes in
// styles.css, so the evening theme changes them too; goods keep their own colours.
// Every drawing is complete as drawn: nothing here waits on a script or on scrolling. The build writes them into
// the page (build.mjs), so they are there with scripts off. No photos, no real brands.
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

// ---------------------------------------------------------------- the lane, in lines
// Two plain numbers per unit: right-and-down along the shop's front, right-and-up along its side.
const C = 0.866;
const S = 0.5;
const n1 = (v) => Number(v.toFixed(1));
const at = (points) => points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join(" L");

/** What each shop has in its window (drawn flat, then laid on the front wall). */
const GOODS = {
  // Jars on a shelf, two sacks under it.
  ravi: `<path d="M18 86 h72" class="i-line"/>${[24, 39, 54, 69].map((x) => `<rect x="${x}" y="72" width="10" height="13" rx="2" class="i-fill"/>`).join("")}
    <path d="M22 118 q-3 -22 7 -24 h12 q9 2 7 24 Z M55 118 q-3 -22 7 -24 h12 q9 2 7 24 Z" class="i-fill"/>`,
  // Two crates of round vegetables.
  greenleaf: `${[25, 37, 49, 61, 73, 84].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 80 : 83}" r="6" class="i-fill"/>`).join("")}<path d="M18 87 h72 v10 h-72 Z" class="i-box"/>
    ${[25, 37, 49, 61, 73, 84].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 105 : 102}" r="5" class="i-fill"/>`).join("")}<path d="M18 108 h72 v10 h-72 Z" class="i-box"/>`,
  // Loaves on a shelf, bottles of milk under it.
  dailybake: `<path d="M18 88 h72" class="i-line"/>${[30, 54, 78].map((x) => `<ellipse cx="${x}" cy="81" rx="10" ry="6" class="i-fill"/>`).join("")}
    ${[22, 38, 54, 70].map((x) => `<path d="M${x} 118 v-15 l3 -5 v-4 h5 v4 l3 5 v15 Z" class="i-fill"/>`).join("")}`,
};

/** The inside of one shop's drawing; its near bottom corner sits at (ox, oy). */
function isoShop(kind, no, ox = 0, oy = 0) {
  const W = 150; const H = 132; const D = 92;
  const F = (u, v) => [ox + (u - W) * C, oy + (u - W) * S - (H - v)]; // on the front wall
  const R = (d, v) => [ox + d * C, oy - d * S - (H - v)]; // on the side wall
  const roof = (d) => [F(0, 0)[0] + d * C, F(0, 0)[1] - d * S];
  const out = ([x, y]) => [x - 21, y + 12]; // the awning comes toward you
  const STRIPES = 10;
  const awning = Array.from({ length: STRIPES }, (_, i) => {
    const a = (W / STRIPES) * i; const b = a + W / STRIPES;
    return `<path d="M${at([F(a, 38), F(b, 38), out(F(b, 56)), out(F(a, 56))])} Z" class="${i % 2 ? "i-dark" : "i-light"}"/>`;
  }).join("");
  const front = `matrix(${C} ${S} 0 1 ${n1(F(0, 0)[0])} ${n1(F(0, 0)[1])})`;
  const side = `matrix(${C} ${-S} 0 1 ${n1(ox)} ${n1(oy - H)})`;
  return `<path d="M${at([F(0, H), F(W, H), R(D, H), R(D, 0), roof(D), F(0, 0)])} Z" class="i-wall"/>
    <path d="M${at([F(W, 0), R(D, 0), R(D, H), F(W, H)])} Z" class="i-side"/>
    <path d="M${at([F(0, 0), F(W, 0), R(D, 0), roof(D)])} Z" class="i-roof"/>
    <path d="M${at([F(12, 5), F(W - 6, 5), R(D - 14, 5), [roof(D - 14)[0] + 12 * C, roof(D - 14)[1] + 12 * S + 5]])} Z" class="i-inner"/>
    <g transform="${side}"><text x="${D / 2}" y="98" text-anchor="middle" class="i-no">${no}</text></g>
    <g transform="${front}">
      <rect x="12" y="10" width="${W - 24}" height="20" class="i-sign"/><path d="M20 20 h${W - 62} M${W - 34} 20 h14" class="i-signline"/>
      <rect x="12" y="60" width="84" height="60" class="i-window"/>${GOODS[kind]}<path d="M8 121 h92" class="i-sill"/>
      <rect x="106" y="60" width="32" height="72" class="i-door"/><rect x="112" y="72" width="20" height="26" class="i-window"/><path d="M131 104 v7" class="i-line"/>
      <g class="shutter"><rect x="8" y="50" width="134" height="82" class="i-shutter"/>${Array.from({ length: 12 }, (_, i) => `<path d="M8 ${56 + i * 6.4} h134" class="i-slat"/>`).join("")}<path d="M66 128 h18" class="i-line"/></g>
    </g>
    ${awning}<path d="M${at([F(0, 38), F(W, 38), out(F(W, 56)), out(F(0, 56))])} Z" class="i-edge"/><path d="M${at([F(W, 38), out(F(W, 56)), F(W, 58)])} Z" class="i-wall"/>`;
}
const NO = { ravi: "01", greenleaf: "02", dailybake: "03" };

/** One shop on its plot (the hero's three rows, and the five steps). Its name is real text beside it, set by the page. */
export function laneShop(kind) {
  return `<svg class="lane-shop iso" viewBox="-160 -258 260 282" aria-hidden="true" focusable="false"><path d="M-156 -68 L-10 16 L96 -45" class="i-plot"/>${isoShop(kind, NO[kind])}</svg>`;
}

/** The three shops side by side on one lane, for the closing call. */
export function stillLife() {
  const shop = (kind, i) => isoShop(kind, NO[kind], i * 196, i * 113);
  return `<svg class="scene scene-still iso" viewBox="-190 -262 700 580" role="img" aria-label="Three shops side by side on one lane.">
    <path d="M-190 -40 L400 300 M-128 -78 L-190 -42 M-240 -10 L340 325" class="i-plot"/><path d="M-180 8 L330 302" class="i-road"/>
    ${["ravi", "greenleaf", "dailybake"].map(shop).join("")}
  </svg>`;
}

/** The streets around the lane, from above: plots as thin outlines, the three shops lit. A quiet ground for the hero. */
export function laneBack() {
  const plots = [];
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const lit = { "2:4": 1, "3:7": 1, "1:9": 1 };
  for (let row = 0; row < 7; row += 1) {
    let x = -40; let col = 0;
    const y = row * 132 + (row > 2 ? 46 : 0) + (row > 4 ? 30 : 0);
    while (x < 1640) {
      const w = 54 + Math.round(next() * 5) * 14; const split = next() > 0.55;
      const cls = lit[`${row}:${col}`] ? ' class="is-lit"' : next() > 0.86 ? ' class="is-solid"' : "";
      if (split) plots.push(`<path d="M${x} ${y} h${w} v50 h${-w} Z"${cls}/><path d="M${x} ${y + 58} h${w} v50 h${-w} Z"/>`);
      else plots.push(`<path d="M${x} ${y} h${w} v108 h${-w} Z"${cls}/>`);
      x += w + (col % 5 === 3 ? 44 : 8); col += 1;
    }
  }
  return `<svg class="lane-back" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g transform="rotate(-11 800 500) translate(-60 -40) scale(1.12)">${plots.join("")}</g></svg>`;
}

/** The four "old way" pictures, in the same lines. */
export function problemIcon(kind) {
  const base = (inner) => `<svg class="scene scene-icon iso" viewBox="0 0 160 160" aria-hidden="true">${inner}</svg>`;
  switch (kind) {
    case "commission": // a coin with a slice lifted out
      return base(`<path d="M88 40 L76 88 L124 76 A50 50 0 1 1 88 40 Z" class="i-wall"/><path d="M90 74 L103 26 A50 50 0 0 1 138 61 Z" class="i-light"/><path d="M50 74 h26 M50 86 h26 M54 74 q18 0 18 10 q0 12 -18 12 l16 18" class="i-line"/>`);
    case "hidden": // a bill with a torn foot; its last line is an added charge
      return base(`<path d="M38 18 h84 v120 l-10.5 -9 -10.5 9 -10.5 -9 -10.5 9 -10.5 -9 -10.5 9 -10.5 -9 -10.5 9 Z" class="i-wall"/><path d="M52 40 h34 M52 56 h26 M52 72 h30 M102 40 h8 M102 56 h8 M102 72 h8" class="i-line"/><rect x="48" y="88" width="64" height="24" class="i-light"/><path d="M60 100 h12 M66 94 v12 M96 100 h8" class="i-cut"/>`);
    case "oneshop": { // three bags: three separate orders
      const bag = (x, y, cls) => `<path d="M${x + 10} ${y} v-12 a9 9 0 0 1 18 0 v12" class="i-line"/><path d="M${x} ${y} h38 l4 60 h-46 Z" class="${cls}"/>`;
      return base(bag(12, 74, "i-wall") + bag(61, 60, "i-light") + bag(110, 74, "i-wall"));
    }
    case "leaky": // your list, with an eye on it
      return base(`<path d="M30 18 h84 v112 h-84 Z" class="i-wall"/><path d="M46 40 h48 M46 56 h34 M46 72 h42" class="i-line"/><path d="M62 112 q38 -42 76 0 q-38 42 -76 0 Z" class="i-light"/><circle cx="100" cy="112" r="13" class="i-dark"/>`);
    default:
      return base("");
  }
}

/** The footer wordmark: outlined letters. */
export function wordmark() {
  return `<svg class="scene scene-wordmark" viewBox="0 0 1200 176" role="img" aria-label="CornerNet, set as an outlined signboard.">
    <text x="600" y="150" text-anchor="middle" textLength="1180" lengthAdjust="spacingAndGlyphs" font-family="var(--font-heading)" font-size="190" font-weight="700" fill="var(--paper)" stroke="currentColor" stroke-width="2" paint-order="stroke">CORNERNET</text>
  </svg>`;
}
