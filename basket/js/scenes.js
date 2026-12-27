// Original drawings for the CornerNet home page, all in one style: flat filled shapes, morning light, no outlines.
// The three made-up shops' fronts (hero), the lane they stand on ("Who it is for"), a bag of shopping (the closing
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

/** "Who it is for": the three made-up shops side by side on their lane, homes above them, a cycle with the shopping. */
export function street() {
  const home = (x, y, w) => {
    const windows = [];
    for (let row = y + 20; row + 34 < 168; row += 48) for (const col of [x + w * 0.2, x + w * 0.58]) windows.push(`<rect x="${col.toFixed(0)}" y="${row}" width="${(w * 0.22).toFixed(0)}" height="30" rx="3" class="${windows.length % 3 === 1 ? "f-lit" : "f-pane"}"/>`);
    return `<rect x="${x}" y="${y}" width="${w}" height="${190 - y}" class="f-home"/><rect x="${x - 4}" y="${y - 8}" width="${w + 8}" height="10" rx="2" class="f-wall2"/>${windows.join("")}`;
  };
  const shop = (kind, x) => `<g transform="translate(${x} 140) scale(1.15)">${frontShapes(kind)}</g>`;
  const tree = (x, y) => `<rect x="${x - 4}" y="${y}" width="8" height="56" rx="3" fill="${ROPE}"/><circle cx="${x}" cy="${y - 10}" r="28" fill="#7DAE4E"/><circle cx="${x + 14}" cy="${y + 6}" r="19" fill="#5F9B3F"/>`;
  const wheel = (x) => `<circle cx="${x}" cy="372" r="25" fill="none" class="f-ink-line" stroke-width="5"/><circle cx="${x}" cy="372" r="5" class="f-step"/>`;
  return `<svg class="scene scene-street flat" viewBox="0 0 600 420" role="img" aria-label="Three small shops side by side on a lane, with homes above them, and a delivery cycle carrying a crate of shopping.">
    <defs><clipPath id="lane-edge"><rect width="600" height="420" rx="28"/></clipPath></defs>
    <g clip-path="url(#lane-edge)"><rect width="600" height="420" class="f-sky"/>
    <circle cx="512" cy="62" r="30" class="f-sun"/>
    ${home(30, 78, 156)}${home(222, 46, 156)}${home(414, 104, 156)}
    ${shop("ravi", 16)}${shop("greenleaf", 208)}${shop("dailybake", 400)}
    <rect y="287" width="600" height="17" class="f-wall2"/><rect y="304" width="600" height="116" class="f-road"/>
    <path d="M24 350 h60 M130 350 h60 M430 350 h60 M536 350 h60" class="f-dash" stroke-width="6" stroke-linecap="round"/>
    ${tree(198, 232)}${tree(594, 232)}
    ${wheel(252)}${wheel(364)}
    <path d="M252 372 l34 -52 h50 l28 52 M286 320 l22 52 h-56 M308 372 l28 -52 M336 320 l-5 -20 h20 M286 320 v-10 M274 308 h24" fill="none" class="f-ink-line" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="238" cy="300" r="10" fill="#D9573B"/><circle cx="256" cy="298" r="11" fill="#7DAE4E"/><path d="M212 306 q-2 -22 10 -22 q12 0 10 22 Z" fill="#D69A55"/>
    <rect x="206" y="304" width="66" height="34" rx="4" fill="${WOOD}"/><path d="M206 320 h66" stroke="#9A6F40" stroke-width="3"/></g>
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
