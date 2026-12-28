// Original drawings for the CornerNet home page, all in one style: flat filled shapes, morning light, no outlines.
// The three made-up shops and the lane they stand on (the hero and the five steps), a bag of shopping (the closing
// call), the four "old way" icons and the footer wordmark. The page's own tones come from the f-* classes in
// styles.css, so the evening theme changes them too; goods keep their own colours.
// Every drawing is complete as drawn: nothing here waits on a script or on scrolling. The build writes them into
// the page (build.mjs), so they are there with scripts off. No photos, no real brands.
const JUTE = "#D8B47A";
const JUTE_DARK = "#CFA569";
const ROPE = "#9C7A48";
const WOOD = "#B98A55";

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

/** The closing still life: a jute bag with the day's shopping and its tag. */
export function stillLife() {
  return `<svg class="scene scene-still flat" viewBox="0 0 600 500" role="img" aria-label="A jute shopping bag with rice, milk, eggs, bread and vegetables, and a tag: 9 items, 3 shops.">
    <ellipse cx="300" cy="462" rx="190" ry="14" class="f-wall2"/>
    <g class="sl-tag"><rect x="60" y="30" width="150" height="150" rx="18" class="f-step" transform="rotate(-8 135 105)"/>
    <text x="135" y="98" text-anchor="middle" font-family="var(--font-heading)" font-size="32" font-weight="600" class="f-tagtext" transform="rotate(-8 135 105)">9 items</text>
    <text x="135" y="136" text-anchor="middle" font-family="var(--font-heading)" font-size="32" font-weight="600" class="f-tagtext" transform="rotate(-8 135 105)">3 shops</text></g>
    <path d="M318 170 q-26 -52 -4 -84 q20 -14 30 14 q12 -36 36 -20 q16 34 -8 90 Z" fill="#5F9B3F"/><path d="M330 170 q-8 -44 6 -66 M356 170 q2 -40 14 -62" stroke="#4E7D3A" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M182 240 v-54 q0 -38 34 -38 q34 0 34 38 v54 Z" fill="#E6CB98"/><path d="M196 158 q20 -12 40 0" stroke="${ROPE}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M254 240 v-92 q0 -10 8 -16 v-16 h22 v16 q8 6 8 16 v92 Z" fill="#FFFFFF"/><rect x="260" y="108" width="26" height="12" rx="3" fill="var(--shop-dailybake)"/><rect x="254" y="166" width="38" height="30" fill="var(--shop-dailybake)" opacity=".85"/>
    <circle cx="318" cy="190" r="26" fill="#D9573B"/><circle cx="360" cy="184" r="24" fill="#9B5A8C"/><path d="M318 166 q4 -8 12 -6" stroke="#4E7D3A" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M380 240 q-8 -66 32 -66 q42 0 34 66 Z" fill="#D69A55"/><path d="M392 196 l12 -9 M408 193 l12 -9 M424 196 l10 -8" stroke="#B87A3C" stroke-width="5" stroke-linecap="round"/>
    <path d="M146 456 l22 -240 h264 l22 240 Z" fill="${JUTE}"/><path d="M146 456 l22 -240 h44 l-16 240 Z" fill="${JUTE_DARK}"/>
    <rect x="166" y="214" width="268" height="16" rx="4" fill="${JUTE_DARK}"/>
    <path d="M240 230 q0 74 60 74 q60 0 60 -74" stroke="${ROPE}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <rect x="212" y="342" width="176" height="54" rx="10" fill="#FFFDF7"/><text x="300" y="378" text-anchor="middle" font-family="var(--font-heading)" font-size="24" font-weight="700" letter-spacing="1" fill="#2E2218">LAKEVIEW</text>
  </svg>`;
}

/**
 * A shop as it stands on the lane (the hero, and the five steps): no sky and no ground of its own, so it can stand on
 * the page's. The board over the awning is left bare: the shop's name is real text, set on it by lane.css.
 */
export function laneShop(kind) {
  const c = `var(--shop-${kind})`;
  const dark = `color-mix(in srgb, ${c} 78%, black)`;
  const w = 264 / 11;
  const awning = Array.from({ length: 11 }, (_, i) => {
    const top = 18 + i * w; const low = 6 + i * (288 / 11); const step = 288 / 11;
    const paint = i % 2 ? 'class="f-stripe"' : `fill="${c}"`;
    return `<path d="M${top.toFixed(1)} 84 h${w.toFixed(1)} L${(low + step).toFixed(1)} 122 a${(step / 2).toFixed(1)} 12 0 0 1 -${step.toFixed(1)} 0 Z" ${paint}/>`;
  }).join("");
  const sack = (x, fill, y = 0) => `<path d="M${x} ${212 - y} q-3 -34 8 -40 h20 q11 6 8 40 Z" fill="${fill}"/><path d="M${x + 7} ${173 - y} h22" stroke="${ROPE}" stroke-width="3" stroke-linecap="round"/><ellipse cx="${x + 18}" cy="${172 - y}" rx="12" ry="4" fill="#FFF3D6"/>`;
  const jar = (x, fill) => `<rect x="${x}" y="142" width="16" height="20" rx="4" fill="${fill}"/><rect x="${x + 1}" y="138" width="14" height="5" rx="2" fill="${dark}"/>`;
  const veg = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const crate = (x, y, width) => `<rect x="${x}" y="${y}" width="${width}" height="20" rx="3" fill="${WOOD}"/><path d="M${x} ${y + 10} h${width}" stroke="#9A6F40" stroke-width="2"/>`;
  const loaf = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="9" fill="#D69A55"/><path d="M${x - 8} ${y - 1} l5 -5 M${x - 1} ${y} l5 -5 M${x + 6} ${y + 1} l4 -4" stroke="#B87A3C" stroke-width="2" stroke-linecap="round"/>`;
  const bottle = (x, y) => `<path d="M${x} ${y} v-20 l4 -7 v-6 h7 v6 l4 7 v20 Z" fill="#FFFFFF" stroke="${c}" stroke-width="1.5"/><rect x="${x + 3}" y="${y - 37}" width="9" height="5" rx="2" fill="${c}"/><rect x="${x}" y="${y - 15}" width="15" height="8" fill="${c}" opacity=".85"/>`;
  const plank = (y) => `<rect x="30" y="${y}" width="160" height="4" fill="${WOOD}"/>`;
  const goods = {
    ravi: plank(162) + [["#E9C46A", 40], ["#D9573B", 62], ["#7DAE4E", 84], ["#E2B04A", 106], ["#B87A3C", 128], ["#E9C46A", 150]].map(([f, x]) => jar(x, f)).join("") + sack(38, "#D8B47A") + sack(90, "#E6CB98") + sack(142, "#CFA569"),
    greenleaf: [["#E46B44", 42], ["#D9573B", 60], ["#E46B44", 78], ["#D9573B", 96]].map(([f, x], i) => veg(x, 162 - (i % 2) * 5, 10, f)).join("") + crate(32, 166, 74) + [["#B06B9C", 126], ["#9B5A8C", 144], ["#B06B9C", 162], ["#9B5A8C", 178]].map(([f, x], i) => veg(x, 162 - (i % 2) * 5, 10, f)).join("") + crate(116, 166, 72)
      + [40, 56, 72, 90].map((x, i) => veg(x, 200 - (i % 2) * 4, 9, i % 2 ? "#DDB067" : "#CFA15A")).join("") + [122, 134, 147, 160, 174].map((x, i) => `<path d="M${x} 206 q-9 -14 0 -25 q9 11 0 25 Z" fill="${i % 2 ? "#7DAE4E" : "#5F9B3F"}"/>`).join("") + crate(32, 204, 74) + crate(116, 204, 72),
    dailybake: plank(168) + plank(210) + loaf(50, 158) + loaf(82, 158) + loaf(114, 158) + loaf(50, 200) + loaf(82, 200) + bottle(108, 209) + bottle(130, 209) + bottle(152, 209) + `<rect x="138" y="146" width="40" height="21" rx="4" fill="#E9C46A"/><path d="M138 156 h40" stroke="#CFA569" stroke-width="2"/>`,
  }[kind];
  return `<svg class="lane-shop flat" viewBox="0 0 300 260" aria-hidden="true" focusable="false">
    <rect x="12" y="26" width="276" height="234" class="f-wall"/><rect x="4" y="18" width="292" height="12" rx="3" class="f-wall2"/>
    <rect x="34" y="36" width="232" height="40" rx="8" fill="${dark}"/><rect x="34" y="34" width="232" height="38" rx="8" fill="${c}"/>
    <rect x="30" y="118" width="160" height="104" class="f-win"/><rect x="24" y="220" width="172" height="10" rx="2" fill="${dark}"/><rect x="30" y="230" width="160" height="30" fill="${c}"/><path d="M62 230 v30 M94 230 v30 M126 230 v30 M158 230 v30" stroke="${dark}" stroke-width="2"/>
    ${goods}
    <rect x="208" y="118" width="64" height="142" fill="${dark}"/><rect x="215" y="118" width="50" height="142" fill="${c}"/><rect x="221" y="132" width="38" height="58" rx="4" class="f-win"/><path d="M240 132 v58" stroke="${c}" stroke-width="3"/><circle cx="258" cy="206" r="3.5" class="f-sign"/>
    <rect x="18" y="80" width="264" height="6" fill="${dark}"/>${awning}
  </svg>`;
}

/** The homes, trees and morning sun behind the shops. As wide as the screen: the picture is cut at its sides. */
export function laneBack() {
  const home = (x, w, h) => {
    const windows = [];
    for (let y = 420 - h + 26; y < 300; y += 56) for (let at = x + 20; at + 26 <= x + w - 14; at += 48) windows.push(`<rect x="${at}" y="${y}" width="26" height="34" rx="3" class="${(windows.length * 7 + x) % 5 === 1 ? "f-lit" : "f-pane"}"/>`);
    return `<rect x="${x}" y="${420 - h}" width="${w}" height="${h}" class="f-far"/><rect x="${x - 5}" y="${420 - h - 9}" width="${w + 10}" height="11" rx="2" class="f-far2"/>${windows.join("")}`;
  };
  const tree = (x, r) => `<rect x="${x - 4}" y="350" width="8" height="70" rx="3" fill="${ROPE}"/><circle cx="${x}" cy="${350 - r * 0.6}" r="${r}" fill="#7DAE4E"/><circle cx="${x + r * 0.5}" cy="${350 - r * 0.1}" r="${r * 0.68}" fill="#5F9B3F"/>`;
  const homes = [[-10, 170, 190], [176, 150, 260], [340, 190, 212], [546, 160, 290], [722, 180, 236], [918, 150, 300], [1084, 200, 220], [1300, 150, 272], [1466, 170, 200]];
  return `<svg class="lane-back flat" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${homes.map(([x, w, h]) => home(x, w, h)).join("")}${tree(60, 40)}${tree(516, 34)}${tree(1068, 36)}${tree(1540, 44)}</svg>`;
}

/** The delivery cycle, with a crate of shopping. */
export function cycle() {
  const wheel = (x) => `<circle cx="${x}" cy="93" r="25" fill="none" class="f-ink-line" stroke-width="5"/><circle cx="${x}" cy="93" r="5" class="f-step"/>`;
  return `<svg class="lane-cycle-art flat" viewBox="0 0 190 122" aria-hidden="true" focusable="false">${wheel(50)}${wheel(162)}
    <path d="M50 93 l34 -52 h50 l28 52 M84 41 l22 52 h-56 M106 93 l28 -52 M134 41 l-5 -20 h20 M84 41 v-10 M72 29 h24" fill="none" class="f-ink-line" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="36" cy="21" r="10" fill="#D9573B"/><circle cx="54" cy="19" r="11" fill="#7DAE4E"/><path d="M10 27 q-2 -22 10 -22 q12 0 10 22 Z" fill="#D69A55"/>
    <rect x="4" y="25" width="66" height="34" rx="4" fill="${WOOD}"/><path d="M4 41 h66" stroke="#9A6F40" stroke-width="3"/></svg>`;
}

/** What looks out of the top of the shopping bag; the bag itself, with the total on it, is the page's own card. */
export function bagTop() {
  return `<svg class="bag-top flat" viewBox="0 0 280 104" aria-hidden="true" focusable="false">
    <path d="M152 104 q-14 -56 6 -92 q18 40 10 92 Z" fill="#5F9B3F"/><path d="M168 104 q0 -56 30 -84 q8 50 -14 84 Z" fill="#7DAE4E"/><path d="M158 30 v70 M190 40 l-12 60" stroke="#4E7D3A" stroke-width="2.5" fill="none"/>
    <path d="M30 104 q-4 -44 10 -54 h34 q14 10 10 54 Z" fill="#E6CB98"/><path d="M38 52 h38" stroke="${ROPE}" stroke-width="4" stroke-linecap="round"/>
    <path d="M94 104 v-54 l10 -16 v-14 h18 v14 l10 16 v54 Z" fill="#FFFFFF"/><rect x="101" y="12" width="24" height="10" rx="3" fill="var(--shop-dailybake)"/><rect x="94" y="64" width="38" height="20" fill="var(--shop-dailybake)" opacity=".85"/>
    <circle cx="150" cy="86" r="20" fill="#D9573B"/><path d="M143 68 q7 6 14 0" stroke="#4E7D3A" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M196 104 q-4 -46 26 -50 q32 0 32 50 Z" fill="#D69A55"/><path d="M208 72 l12 -8 M222 72 l12 -8 M236 76 l8 -6" stroke="#B87A3C" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

/**
 * The four "old way" icons, flat like the rest, one dark part each that carries the meaning, nothing crossed out.
 * Commission: a coin with a slice taken. Hidden fees: a receipt with a charge added at the foot. One shop: three
 * bags, three separate orders. Your data: your list with an eye on it.
 */
export function problemIcon(kind) {
  const base = (inner) => `<svg class="scene scene-icon flat" viewBox="0 0 160 160" aria-hidden="true">${inner}</svg>`;
  const words = 'font-family="var(--font-heading)" font-weight="700"';
  const line = 'class="f-bar" stroke-width="6" stroke-linecap="round" fill="none"';
  switch (kind) {
    case "commission":
      // A ₹ coin (centre 74,88, radius 46) with a 60° slice lifted out toward the top right.
      return base(`<path d="M85.9 43.6 L74 88 L118.4 76.1 A46 46 0 1 1 85.9 43.6 Z" fill="#E9B949"/>
        <text x="60" y="106" text-anchor="middle" ${words} font-size="38" fill="#2E2218">₹</text>
        <path d="M86 74 L97.9 29.6 A46 46 0 0 1 130.4 62.1 Z" class="f-step"/>`);
    case "hidden":
      // A receipt with a torn foot; the last line is an added charge.
      return base(`<path d="M40 22 h80 v112 l-10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 Z" class="f-sheet"/>
        <path d="M54 42 h30 M54 58 h22 M54 74 h26 M102 42 h5 M102 58 h5 M102 74 h5" ${line}/>
        <rect x="50" y="88" width="60" height="26" rx="8" class="f-step"/>
        <path d="M61 101 h10 M66 96 v10" class="f-tagline" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <text x="102" y="107" text-anchor="end" ${words} font-size="16" class="f-tagtext">₹</text>`);
    case "oneshop": {
      // Three bags side by side: three separate orders. The middle one is dark.
      const bag = (x, n, fill, handle, ink) => `<path d="M${x + 9} 74 v-10 a8 8 0 0 1 16 0 v10" fill="none" ${handle} stroke-width="4" stroke-linecap="round"/><path d="M${x} 72 h34 l4 58 h-42 Z" ${fill}/><text x="${x + 17}" y="110" text-anchor="middle" ${words} font-size="20" ${ink}>${n}</text>`;
      const jute = [`fill="${JUTE}"`, `stroke="${ROPE}"`, 'fill="#2E2218"'];
      return base(`${bag(15, 1, ...jute)}${bag(63, 2, 'class="f-step"', 'class="f-ink-line"', 'class="f-tagtext"')}${bag(111, 3, ...jute)}`);
    }
    case "leaky":
      // Your list, with an eye resting on its corner.
      return base(`<rect x="34" y="24" width="78" height="104" rx="8" class="f-sheet"/>
        <path d="M50 46 h44 M50 62 h32 M50 78 h40 M50 94 h12" ${line}/>
        <path d="M66 112 q32 -36 64 0 q-32 36 -64 0 Z" class="f-step"/>
        <circle cx="98" cy="112" r="11" class="f-eye"/><circle cx="98" cy="112" r="5" class="f-step"/>`);
    default:
      return base("");
  }
}

/** The footer wordmark: outlined letters. */
export function wordmark() {
  return `<svg class="scene scene-wordmark" viewBox="0 0 1200 200" role="img" aria-label="CornerNet, set as an outlined signboard.">
    <text x="600" y="176" text-anchor="middle" font-family="var(--font-heading)" font-size="200" font-weight="800" fill="var(--paper)" stroke="currentColor" stroke-width="3" paint-order="stroke">CORNERNET</text>
  </svg>`;
}
