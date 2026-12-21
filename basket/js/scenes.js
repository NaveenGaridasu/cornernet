// Original scenes for the CornerNet home page: the three fictional shops' fronts for the hero (filled, v2),
// the shopkeeper's ledger for "how it works", a basket still life, the street
// for the use cases, the problem icons and the outlined wordmark. Everything is hand-written SVG
// in ink (currentColor), black and white: a shop's marks (--shop-*) are filled ink with a white number,
// and the three shops are told apart by those numbers (01, 02, 03), never by colour.
// Every drawing is complete as drawn: nothing here waits on a script or on scrolling. The build
// writes them into the page (build.mjs), so they are there with scripts off. No photos, no real brands.
const SHOP = { "01": "ravi", "02": "greenleaf", "03": "dailybake" };
// Small print inside a drawing: hidden on narrow screens, where the drawing is too small to read it (the page's own text says the same).
const T = 'class="fine" font-family="var(--font-body)"';

/** Shared defs: hatch patterns in the current ink, unique per scene so several can share a page. */
function defs(id) {
  return `<defs>
    <pattern id="${id}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" stroke-width="0.9" opacity="0.55"/></pattern>
    <pattern id="${id}-hd" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" stroke-width="1.1" opacity="0.75"/></pattern>
    <pattern id="${id}-x" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0M-1 1l2-2M6 8l2-2" stroke="currentColor" stroke-width="0.7" opacity="0.5"/><path d="M0 0l7 7" stroke="currentColor" stroke-width="0.7" opacity="0.5"/></pattern>
    <pattern id="${id}-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="0.7" fill="currentColor" opacity="0.6"/></pattern>
  </defs>`;
}

const S = 'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none"';

/** A round numbered tag: filled ink, the shop's number in white. */
function tag(x, y, n, leader) {
  const fill = SHOP[n] ? `var(--shop-${SHOP[n]})` : "var(--primary)";
  const ink = SHOP[n] ? "var(--on-shop)" : "var(--on-primary)";
  const line = leader ? `<path d="M${x + 10} ${y + 20} L${leader[0]} ${leader[1]}" stroke="${fill}" stroke-width="1.2" stroke-dasharray="3 3"/>` : "";
  return `<g class="scene-tag" data-shop="${n}">${line}<circle cx="${x + 10}" cy="${y + 10}" r="13" fill="${fill}"/><text x="${x + 10}" y="${y + 14.5}" text-anchor="middle" font-family="var(--font-body)" font-size="12" font-weight="700" fill="${ink}">${n}</text></g>`;
}

/** A striped awning over a shopfront. */
function awning(x, y, w, drop = 26, stripes = 7) {
  const sw = w / stripes;
  let out = `<path d="M${x} ${y} h${w} l-8 ${drop} H${x + 8} Z" fill="var(--paper)" ${S} stroke-width="1.6"/>`;
  for (let i = 0; i < stripes; i += 2) out += `<path d="M${x + i * sw + 2} ${y + 1} h${sw - 1} l-2 ${drop - 2} h-${sw - 3} Z" fill="url(#lane-h)" stroke="none"/>`;
  for (let i = 0; i <= stripes; i += 1) out += `<circle cx="${x + 8 + i * ((w - 16) / stripes)}" cy="${y + drop + 4}" r="3" ${S} stroke-width="1.2"/>`;
  return out;
}

/** A gunny sack with its label. */
function sack(x, y, w, h, label) {
  return `<path d="M${x} ${y + h} v-${h * 0.55} q0 -${h * 0.45} ${w / 2} -${h * 0.45} q${w / 2} 0 ${w / 2} ${h * 0.45} v${h * 0.55} Z" fill="var(--paper)" ${S} stroke-width="1.5"/>
  <path d="M${x + 4} ${y + h - 2} v-${h * 0.5}" fill="url(#lane-h)" stroke="none"/>
  <rect x="${x + 2}" y="${y + h * 0.55}" width="${w * 0.35}" height="${h * 0.42}" fill="url(#lane-h)" stroke="none"/>
  <path d="M${x + w * 0.22} ${y + 6} q${w * 0.28} -8 ${w * 0.56} 0" ${S} stroke-width="1.4"/>
  <text x="${x + w / 2}" y="${y + h * 0.72}" text-anchor="middle" ${T} font-size="15" font-weight="600" fill="currentColor">${label}</text>`;
}

/** A crate of round produce, tilted toward the lane. */
function crate(x, y, w, h, count) {
  let out = `<path d="M${x} ${y} h${w} l6 ${h} H${x - 6} Z" fill="var(--paper)" ${S} stroke-width="1.5"/><path d="M${x + 3} ${y + 4} h${w - 6}" ${S} stroke-width="1"/><path d="M${x - 3} ${y + h - 6} h${w + 6}" ${S} stroke-width="1"/>`;
  for (let i = 0; i < count; i += 1) {
    const cx = x + 10 + (i % 4) * ((w - 20) / 3);
    const cy = y - 4 + Math.floor(i / 4) * -9;
    out += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="var(--paper)" ${S} stroke-width="1.3"/><path d="M${cx - 4} ${cy + 2} a5 5 0 0 0 7 1" ${S} stroke-width="0.8" opacity="0.7"/>`;
  }
  return out;
}

/**
 * A shop front for the hero (v2, "Morning market"): filled shapes, not lines. A striped awning and sign in the
 * shop's colour (--shop-*), a lit window with its goods, morning light from the top left. The walls, light and
 * stripes come from the page's tokens (styles.css, .front), so the evening theme turns the lights on.
 * kind: "ravi" (sacks and a tin), "greenleaf" (a crate of produce), "dailybake" (loaves and a milk bottle).
 */
export function shopFront(kind) {
  const c = `var(--shop-${kind})`;
  const stripes = Array.from({ length: 8 }, (_, i) => `<rect x="${12 + i * 17}" y="52" width="8.5" height="16" class="f-stripe"/>`).join("");
  const scallop = Array.from({ length: 8 }, (_, i) => `<circle cx="${16.25 + i * 17}" cy="68" r="8.5" fill="${c}"/>`).join("");
  let goods = "";
  if (kind === "ravi") goods = [["#D8B47A", 0], ["#E6CB98", 1], ["#CFA569", 2]].map(([f, i]) => `<path d="M${34 + i * 32} 112 q-2 -22 6 -26 h14 q8 4 6 26 Z" fill="${f}"/><path d="M${40 + i * 32} 88 h14" stroke="#9C7A48" stroke-width="2"/>`).join("") + `<rect x="128" y="80" width="18" height="32" rx="3" fill="#E9C46A"/><rect x="128" y="80" width="18" height="8" fill="${c}"/>`;
  if (kind === "greenleaf") goods = `<rect x="24" y="96" width="112" height="18" rx="3" fill="#B98A55"/><path d="M24 104 h112" stroke="#9A6F40" stroke-width="1.5"/>` + [["#D9573B", 34], ["#E46B44", 46], ["#7DAE4E", 62], ["#5F9B3F", 74], ["#9B5A8C", 92], ["#B06B9C", 104], ["#E2B04A", 120]].map(([f, x], i) => `<circle cx="${x}" cy="${92 - (i % 2) * 3}" r="7.5" fill="${f}"/>`).join("") + `<path d="M58 84 q4 -8 10 -4" stroke="#4E7D3A" stroke-width="2" fill="none"/>`;
  if (kind === "dailybake") goods = `<rect x="22" y="80" width="116" height="34" rx="4" class="f-shelf"/>` + [30, 56, 82, 108].map((x) => `<ellipse cx="${x + 10}" cy="98" rx="11" ry="7" fill="#D69A55"/><path d="M${x + 4} 96 l4 -3 M${x + 10} 97 l4 -3 M${x + 16} 98 l3 -2" stroke="#B87A3C" stroke-width="1.4"/>`).join("") + `<rect x="126" y="84" width="8" height="22" rx="3" fill="#FFFFFF" stroke="${c}" stroke-width="1.5"/>`;
  return `<svg class="front" viewBox="0 0 160 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="160" height="128" class="f-sky"/>
    <rect x="8" y="22" width="144" height="106" class="f-wall"/><rect x="8" y="22" width="144" height="6" class="f-wall2"/>
    <rect x="30" y="30" width="100" height="18" rx="4" fill="${c}"/>
    <rect x="36" y="37" width="44" height="4" rx="2" class="f-sign"/><rect x="84" y="37" width="20" height="4" rx="2" class="f-sign" opacity=".6"/>
    <rect x="18" y="68" width="124" height="60" class="f-win"/>
    ${goods}
    <rect x="8" y="52" width="144" height="16" fill="${c}"/>${stripes}${scallop}
    <rect x="8" y="122" width="144" height="6" class="f-step"/>
  </svg>`;
}

/**
 * How it works: a shopkeeper's ledger page on the left and three shop columns on the right, each
 * marked with its shop's numbered badge. Drawn complete: the list, a dot for each shop that sells an item,
 * each shop's "Your OK" note and quote, and the split. A line that is cheaper at another shop is
 * greyed, never crossed out.
 */
export function ledger() {
  const a = defs("led");
  const items = [["toor dal", "1 kg", "R"], ["rice", "5 kg", "R"], ["onion", "2 kg", "RG"], ["tomato", "1 kg", "G"], ["potato", "1 kg", "RG"], ["coriander", "1 bunch", "G"], ["milk", "1 L", "D"], ["eggs", "6", "RD"], ["bread", "1 loaf", "D"]];
  const W = 200;
  const colL = { R: 540, G: 760, D: 980 };
  const colShop = { R: "ravi", G: "greenleaf", D: "dailybake" };
  const dotX = { R: 396, G: 420, D: 444 };
  const rowY = (i) => 150 + i * 34;

  // The notebook page.
  const page = `<rect x="40" y="62" width="430" height="456" rx="8" fill="var(--paper)" ${S} stroke-width="1.8"/>
    <path d="M90 100 v418" ${S} stroke-width="1" opacity="0.3"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M40 ${124 + i * 34} h430" ${S} stroke-width="0.7" opacity="0.3"/>`).join("")}
    ${Array.from({ length: 9 }, (_, i) => `<circle cx="26" cy="${100 + i * 46}" r="6" ${S} stroke-width="1.2"/>`).join("")}
    <text x="102" y="94" ${T} font-size="17.5" font-weight="600" fill="currentColor">Shopping list · Sat · by 7 pm</text>`;

  let lines = "";
  items.forEach(([name, qty, who], i) => {
    const y = rowY(i);
    lines += `<g class="led-item">
      <text x="102" y="${y}" font-family="var(--font-heading)" font-size="19" font-weight="600" fill="currentColor">${name}</text>
      <text x="300" y="${y}" ${T} font-size="17.5" fill="currentColor" opacity="0.8">${qty}</text>
    </g>`;
    // A numbered mark (1, 2 or 3) for every shop that sells the item, in that shop's place.
    for (const shop of who) lines += `<g class="led-dot scene-tag"><circle cx="${dotX[shop]}" cy="${y - 6}" r="10.5" fill="var(--shop-${colShop[shop]})"/><text x="${dotX[shop]}" y="${y - 1.5}" text-anchor="middle" font-family="var(--font-body)" font-size="13" font-weight="700" fill="var(--on-shop)">${{ R: 1, G: 2, D: 3 }[shop]}</text></g>`;
  });

  // The three shop columns: a head with the shop's numbered badge, the "Your OK" note, the quote, the total.
  const col = (L, id, shop, name, short, lines2, total, note) => `
    <g class="led-col">
      <rect x="${L}" y="62" width="${W}" height="456" rx="8" fill="var(--paper)" ${S} stroke-width="1.6"/>
      <path d="M${L} 98 h${W}" ${S} stroke-width="1" opacity="0.4"/>
      <g class="scene-badge"><circle cx="${L + 30}" cy="80" r="16.5" fill="var(--shop-${shop})"/><text x="${L + 30}" y="86" text-anchor="middle" font-family="var(--font-body)" font-size="16.5" font-weight="700" fill="var(--on-shop)">${id}</text></g>
      <text x="${L + 56}" y="86" ${T} font-size="17.5" font-weight="700" fill="currentColor">${name}</text>
      <text x="${L + W / 2}" y="122" text-anchor="middle" ${T} font-size="17.5" fill="currentColor" opacity="0.8">${short}</text>
    </g>
    <g class="led-consent">
      <rect x="${L + 14}" y="136" width="${W - 28}" height="56" rx="8" fill="var(--paper)" ${S} stroke-width="1.4"/>
      <text x="${L + W / 2}" y="159" text-anchor="middle" ${T} font-size="17.5" font-weight="700" fill="currentColor">Your OK · ${id}</text>
      <text x="${L + W / 2}" y="181" text-anchor="middle" ${T} font-size="17.5" fill="currentColor" opacity="0.8">${note}</text>
    </g>
    <g class="led-quote">
      ${lines2.map(([t, v, off], i) => `<g><text x="${L + 16}" y="${226 + i * 30}" ${T} font-size="17.5" fill="${off ? "var(--muted)" : "currentColor"}">${t}</text><text x="${L + W - 16}" y="${226 + i * 30}" text-anchor="end" ${T} font-size="17.5" font-weight="${off ? 400 : 700}" fill="${off ? "var(--muted)" : "currentColor"}">${v}</text></g><path d="M${L + 16} ${235 + i * 30} h${W - 32}" ${S} stroke-width="0.6" opacity="0.3"/>`).join("")}
      <text x="${L + 16}" y="494" font-family="var(--font-heading)" font-size="17.5" font-weight="700" fill="currentColor">Total</text>
      <text x="${L + W - 16}" y="494" text-anchor="end" font-family="var(--font-heading)" font-size="21" font-weight="700" fill="currentColor">${total}</text>
    </g>`;

  // The third value marks a line the split does not use (cheaper at another shop, or out of stock): set in the
  // muted colour at normal weight, which still reads at 4.5:1 in both themes. The lines the split uses are bold.
  const cols = col(colL.R, "01", "ravi", "Ravi's", "staples · 2–4 pm", [["dal 1 kg", "139"], ["rice 5 kg", "295"], ["onion 2 kg", "96", true], ["potato", "44", true], ["eggs ×6", "42"], ["delivery", "free"]], "₹616", "5 items · 560xxx")
    + col(colL.G, "02", "greenleaf", "Green Leaf", "produce · 5–7 pm", [["onion 2 kg", "64"], ["tomato", "34"], ["potato", "30"], ["coriander", "out", true], ["mint", "12"], ["delivery", "free"]], "₹140", "4 items · 560xxx")
    + col(colL.D, "03", "dailybake", "Daily Bake", "bakery · 2:30 pm", [["milk 1 L", "64"], ["eggs ×6", "54", true], ["bread", "48"], ["packing", "5"], ["delivery", "15"]], "₹186", "3 items · 560xxx");

  // The split: the total, marked on the page with a heavy outline.
  const split = `
    <g class="led-split">
      <rect x="62" y="446" width="386" height="62" rx="10" fill="var(--paper)" stroke="var(--accent)" stroke-width="2.6"/>
      <text x="255" y="469" text-anchor="middle" ${T} font-size="17.5" fill="currentColor" opacity="0.8">Best split · 3 shops · all by 7 pm</text>
      <text x="255" y="496" text-anchor="middle" font-family="var(--font-heading)" font-size="23" font-weight="700" fill="currentColor">₹748 for all 9</text>
    </g>`;

  return `<svg class="scene scene-ledger" viewBox="0 48 1200 484" role="img" aria-label="A ledger page with a nine-item shopping list. A small number (1, 2 or 3) beside each item marks the shops that sell it. Each shop's column shows a note marked Your OK, then its quote; lines that are cheaper at another shop are greyed. The page marks the best split: ₹748 for all nine items.">${a}${page}${lines}${cols}${split}</svg>`;
}

/** The closing still life: a jute bag with the day's staples and its price tag. */
export function stillLife() {
  const a = defs("sl");
  return `<svg class="scene scene-still" viewBox="0 0 600 520" role="img" aria-label="A line drawing of a jute shopping bag with dal, rice, milk, eggs, bread and vegetables, and a price tag: 9 items, ₹748.">${a}
    <g class="sl-tag"><rect x="60" y="30" width="150" height="150" rx="14" fill="currentColor" stroke="none" transform="rotate(-8 135 105)"/>
    <text x="135" y="96" text-anchor="middle" ${T} font-size="24" font-weight="600" fill="var(--paper)" transform="rotate(-8 135 105)">9 items</text>
    <text x="135" y="134" text-anchor="middle" font-family="var(--font-heading)" font-size="34" font-weight="700" fill="var(--paper)" transform="rotate(-8 135 105)">₹748</text></g>
    <path d="M150 450 l20 -230 h260 l20 230 Z" fill="var(--paper)" ${S} stroke-width="2"/>
    <path d="M154 446 l19 -222 h26 l-18 222 Z" fill="url(#sl-hd)" stroke="none"/>
    <rect x="170" y="220" width="260" height="230" fill="url(#sl-x)" stroke="none" opacity="0.28"/>
    <path d="M210 220 q0 -70 50 -70 q50 0 50 70 M290 220 q0 -70 50 -70 q50 0 50 70" ${S} stroke-width="2.4"/>
    <path d="M170 246 h260" ${S} stroke-width="1.2"/>
    <text x="300" y="360" text-anchor="middle" font-family="var(--font-heading)" font-size="23" font-weight="800" letter-spacing="3" fill="currentColor">LAKEVIEW</text>
    <path d="M250 372 h100" stroke="currentColor" stroke-width="2" opacity="0.5"/>
    <g class="sl-item" style="--k:0">${sack(186, 150, 60, 72, "").replace(/lane-/g, "sl-")}</g>
    <g class="sl-item" style="--k:1"><rect x="252" y="128" width="40" height="92" rx="4" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M252 150 h40 M262 128 v-10 h20 v10" ${S} stroke-width="1.2"/><rect x="256" y="156" width="32" height="40" fill="url(#sl-h)" stroke="none"/></g>
    <g class="sl-item" style="--k:2"><path d="M300 220 v-50 q0 -14 14 -14 h60 q14 0 14 14 v50" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M300 190 h88" ${S} stroke-width="1"/>
    ${[0, 1, 2].map((i) => `<ellipse cx="${318 + i * 26}" cy="206" rx="9" ry="11" fill="var(--paper)" ${S} stroke-width="1.2"/>`).join("")}</g>
    <g class="sl-item" style="--k:3"><path d="M396 222 q-4 -40 30 -40 q34 0 30 40 Z" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M404 196 q8 -8 16 0 M420 192 q8 -8 16 0" ${S} stroke-width="1"/></g>
    <g class="sl-item" style="--k:4"><path d="M318 148 q-6 -40 10 -56 q20 -8 24 30 q6 -34 24 -26 q10 24 -10 54" fill="var(--paper)" ${S} stroke-width="1.5"/></g>
    <g class="sl-item" style="--k:5"><circle cx="372" cy="146" r="18" fill="var(--paper)" ${S} stroke-width="1.5"/><path d="M372 128 q-4 -10 6 -14" ${S} stroke-width="1.5"/><circle cx="372" cy="146" r="18" fill="url(#sl-dots)" stroke="none" opacity="0.6"/></g>
    <g class="sl-item" style="--k:6"><circle cx="410" cy="160" r="14" fill="var(--paper)" ${S} stroke-width="1.5"/><path d="M396 160 q14 -8 28 0" ${S} stroke-width="0.9"/></g>
    <text x="300" y="502" text-anchor="middle" ${T} font-size="23" fill="currentColor" opacity="0.8">Three shops · three small deliveries · all by 7 pm</text>
  </svg>`;
}

/** The use-cases scene: a lane in perspective, a cycle with a crate, a doorstep. */
export function street() {
  const a = defs("st");
  let paving = "";
  for (let i = 0; i <= 10; i += 1) paving += `<path d="M${-40 + i * 68} 520 L${300 + (i * 68 - 340) * 0.22} 300" ${S} stroke-width="0.8" opacity="0.5"/>`;
  for (const y of [320, 346, 378, 418, 466, 520]) paving += `<path d="M0 ${y} H600" ${S} stroke-width="0.8" opacity="0.5"/>`;
  const houses = `
    <path d="M0 300 h600" ${S} stroke-width="1.6"/>
    <rect x="30" y="120" width="170" height="180" fill="var(--paper)" ${S} stroke-width="1.6"/><rect x="30" y="120" width="170" height="12" fill="url(#st-hd)" stroke="none"/>
    <rect x="54" y="150" width="50" height="60" fill="var(--paper)" ${S} stroke-width="1.2"/><rect class="st-lit" x="55" y="151" width="48" height="58" fill="var(--primary)" stroke="none" opacity="0.22"/><path d="M79 150 v60 M54 180 h50" ${S} stroke-width="0.9"/><rect x="56" y="152" width="46" height="26" fill="url(#st-h)" stroke="none" opacity="0.6"/>
    <rect x="130" y="150" width="50" height="60" fill="var(--paper)" ${S} stroke-width="1.2"/><path d="M155 150 v60 M130 180 h50" ${S} stroke-width="0.9"/>
    <rect x="94" y="226" width="44" height="74" fill="var(--paper)" ${S} stroke-width="1.4"/><circle cx="130" cy="264" r="2" fill="currentColor"/>
    <circle cx="160" cy="236" r="8" fill="var(--paper)" ${S} stroke-width="1.4"/><path d="M160 244 v30 M160 252 l-10 12 M160 252 l10 10 M160 274 l-7 26 M160 274 l7 26" ${S} stroke-width="1.6"/><path d="M170 262 l12 -2 v10" ${S} stroke-width="1.4"/><rect x="88" y="300" width="56" height="6" fill="url(#st-hd)" stroke="none"/>
    <path d="M30 120 l85 -40 l85 40" ${S} stroke-width="1.6"/><path d="M40 118 l75 -34 l75 34 Z" fill="url(#st-h)" stroke="none"/>
    <rect x="240" y="80" width="150" height="220" fill="var(--paper)" ${S} stroke-width="1.6"/>
    ${[0, 1, 2].map((r) => [0, 1].map((c) => `<rect x="${262 + c * 66}" y="${104 + r * 60}" width="40" height="44" fill="var(--paper)" ${S} stroke-width="1.1"/><path d="M${282 + c * 66} ${104 + r * 60} v44" ${S} stroke-width="0.8"/><rect x="${264 + c * 66}" y="${106 + r * 60}" width="36" height="20" fill="url(#st-h)" stroke="none" opacity="0.6"/>`).join("")).join("")}
    <rect x="240" y="80" width="150" height="10" fill="url(#st-hd)" stroke="none"/>
    <rect x="430" y="140" width="170" height="160" fill="var(--paper)" ${S} stroke-width="1.6"/><rect x="430" y="140" width="170" height="12" fill="url(#st-hd)" stroke="none"/>
    ${awning(440, 170, 150, 22, 5).replace(/lane-/g, "st-")}
    <rect x="456" y="212" width="118" height="88" fill="var(--paper)" ${S} stroke-width="1.3"/><rect x="456" y="212" width="118" height="88" fill="url(#st-x)" stroke="none" opacity="0.4"/>
    <text x="515" y="162" text-anchor="middle" ${T} font-size="16.5" font-weight="600" fill="currentColor">Corner shop</text>`;
  // The cycle has arrived at the doorstep, the window is lit and the tick is on the crate.
  const spokes = (cx, turn) => [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${cx} 60 l${(Math.cos(i * 1.047 + turn) * 26).toFixed(1)} ${(Math.sin(i * 1.047 + turn) * 26).toFixed(1)}" ${S} stroke-width="0.8" opacity="0.6"/>`).join("");
  const wheel = (cx, turn) => `<g class="st-wheel"><circle cx="${cx}" cy="60" r="28" ${S} stroke-width="1.8"/>${spokes(cx, turn)}</g><circle cx="${cx}" cy="60" r="4" fill="currentColor"/>`;
  const cycle = `
    <g class="st-ride">
      <g transform="translate(376 400) scale(-0.8 0.8)">
        ${wheel(0, 0)}${wheel(96, 0.5)}
        <path d="M0 60 L40 10 L96 60 M40 10 L30 60 M40 10 h30 l26 50 M70 10 l-8 -14 h18 M30 60 l-10 -6 h20" ${S} stroke-width="1.8"/>
        <path d="M-30 30 h30 M-30 30 v-6 M0 30 v-6 M-26 24 h22" ${S} stroke-width="1.8"/>
        <rect x="-36" y="-14" width="56" height="38" fill="var(--paper)" ${S} stroke-width="1.6"/>
        <rect x="-33" y="-11" width="50" height="32" fill="url(#st-x)" stroke="none" opacity="0.5"/>
      </g>
      <g class="st-done">${tag(372, 352, "✓")}</g>
    </g>`;
  return `<svg class="scene scene-street" viewBox="0 0 600 520" role="img" aria-label="A line drawing of a Lakeview Layout street: houses, a corner shop with an awning, and a delivery cycle with a crate on the back.">${a}${paving}${houses}${cycle}</svg>`;
}

/**
 * The four "old way" icons, one style: 1.8 px ink outlines on a 160 box, one filled part that carries
 * the meaning, nothing crossed out. Commission: a coin with a slice taken. Hidden fees: a receipt
 * with an extra charge added at the foot. One shop: three bags, three separate orders. Your data:
 * your list with an eye on it.
 */
export function problemIcon(kind) {
  const base = (inner) => `<svg class="scene scene-icon" viewBox="0 0 160 160" aria-hidden="true">${inner}</svg>`;
  const P = 'stroke="var(--primary)" stroke-linecap="round" stroke-linejoin="round"';
  switch (kind) {
    case "commission":
      // A ₹ coin (centre 74,88, radius 46) with a 60° slice lifted out toward the top right.
      return base(`<path d="M85.9 43.6 L74 88 L118.4 76.1 A46 46 0 1 1 85.9 43.6 Z" fill="var(--paper)" ${S} stroke-width="1.8"/>
        <text x="62" y="107" text-anchor="middle" font-family="var(--font-heading)" font-size="38" font-weight="700" fill="currentColor">₹</text>
        <path d="M86 74 L97.9 29.6 A46 46 0 0 1 130.4 62.1 Z" fill="var(--primary)" ${P} stroke-width="1.8"/>`);
    case "hidden":
      // A receipt with a torn foot; the last line is an added charge.
      return base(`<path d="M40 22 h80 v112 l-10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 Z" fill="var(--paper)" ${S} stroke-width="1.8"/>
        <path d="M54 44 h34 M54 60 h26 M54 76 h30 M100 44 h8 M100 60 h8 M100 76 h8" ${S} stroke-width="1.8"/>
        <rect x="50" y="90" width="60" height="22" rx="6" fill="var(--primary)" stroke="none"/>
        <path d="M60 101 h10 M65 96 v10" stroke="var(--on-primary)" stroke-width="2" stroke-linecap="round" fill="none"/>
        <text x="103" y="106.5" text-anchor="end" font-family="var(--font-heading)" font-size="15" font-weight="700" fill="var(--on-primary)">₹</text>`);
    case "oneshop": {
      // Three bags side by side: three separate orders. The middle one is filled.
      const bag = (x, fill, ink) => `<path d="M${x} 72 h34 l4 58 h-42 Z" fill="${fill}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${x + 9} 72 v-8 a8 8 0 0 1 16 0 v8" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
      return base(`${bag(15, "var(--paper)", "currentColor")}${bag(63, "var(--primary)", "var(--primary)")}${bag(111, "var(--paper)", "currentColor")}
        <text x="32" y="110" text-anchor="middle" font-family="var(--font-heading)" font-size="20" font-weight="700" fill="currentColor">1</text>
        <text x="80" y="110" text-anchor="middle" font-family="var(--font-heading)" font-size="20" font-weight="700" fill="var(--on-primary)">2</text>
        <text x="128" y="110" text-anchor="middle" font-family="var(--font-heading)" font-size="20" font-weight="700" fill="currentColor">3</text>
        <path d="M12 142 h136" ${S} stroke-width="1.2" opacity="0.5"/>`);
    }
    case "leaky":
      // Your list, with an eye resting on its corner.
      return base(`<rect x="34" y="24" width="78" height="104" rx="8" fill="var(--paper)" ${S} stroke-width="1.8"/>
        <path d="M48 46 h50 M48 62 h38 M48 78 h46 M48 94 h22" ${S} stroke-width="1.8"/>
        <path d="M70 112 q28 -30 56 0 q-28 30 -56 0 Z" fill="var(--paper)" ${P} stroke-width="2.2"/>
        <circle cx="98" cy="112" r="9" fill="var(--primary)" stroke="none"/>`);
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
