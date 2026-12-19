// Original line-art scenes for the CornerNet home page: a Lakeview Layout lane with the three
// fictional shops, the shopkeeper's ledger that draws itself as you scroll, a basket still life,
// the street for the use cases, the problem icons and the outlined wordmark. Everything is
// hand-written SVG in ink (currentColor) with marigold (--accent) for the marks, hatched with
// patterns for shade. No photos, no real brands.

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

/** A marigold annotation square with a mono number, like a surveyor's tag. */
function tag(x, y, n, leader) {
  const line = leader ? `<path d="M${x + 10} ${y + 20} L${leader[0]} ${leader[1]}" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="3 3"/>` : "";
  return `<g class="scene-tag" data-shop="${n}">${line}<rect x="${x}" y="${y}" width="20" height="20" fill="var(--accent)"/><text x="${x + 10}" y="${y + 14}" text-anchor="middle" font-family="var(--font-mono)" font-size="10" font-weight="700" fill="var(--on-accent)">${n}</text></g>`;
}

/** A striped awning over a shopfront. */
function awning(x, y, w, drop = 26, stripes = 7) {
  const sw = w / stripes;
  let out = `<path d="M${x} ${y} h${w} l-8 ${drop} H${x + 8} Z" fill="var(--paper)" ${S} stroke-width="1.6"/>`;
  for (let i = 0; i < stripes; i += 2) out += `<path d="M${x + i * sw + 2} ${y + 1} h${sw - 1} l-2 ${drop - 2} h-${sw - 3} Z" fill="url(#lane-h)" stroke="none"/>`;
  for (let i = 0; i <= stripes; i += 1) out += `<circle cx="${x + 8 + i * ((w - 16) / stripes)}" cy="${y + drop + 4}" r="3" ${S} stroke-width="1.2"/>`;
  return out;
}

/** A gunny sack with a mono label. */
function sack(x, y, w, h, label) {
  return `<path d="M${x} ${y + h} v-${h * 0.55} q0 -${h * 0.45} ${w / 2} -${h * 0.45} q${w / 2} 0 ${w / 2} ${h * 0.45} v${h * 0.55} Z" fill="var(--paper)" ${S} stroke-width="1.5"/>
  <path d="M${x + 4} ${y + h - 2} v-${h * 0.5}" fill="url(#lane-h)" stroke="none"/>
  <rect x="${x + 2}" y="${y + h * 0.55}" width="${w * 0.35}" height="${h * 0.42}" fill="url(#lane-h)" stroke="none"/>
  <path d="M${x + w * 0.22} ${y + 6} q${w * 0.28} -8 ${w * 0.56} 0" ${S} stroke-width="1.4"/>
  <text x="${x + w / 2}" y="${y + h * 0.72}" text-anchor="middle" font-family="var(--font-mono)" font-size="8" fill="currentColor" opacity="0.8">${label}</text>`;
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

/** The hero: a Lakeview Layout lane with Ravi's, Green Leaf's stall and Daily Bake, annotated. */
export function lane() {
  const a = defs("lane");
  // Ground and paving in soft perspective.
  let g = `<path d="M0 420 H1200" ${S} stroke-width="1.6"/>`;
  for (let i = 0; i <= 12; i += 1) g += `<path d="M${i * 100} 420 L${600 + (i * 100 - 600) * 1.9} 540" ${S} stroke-width="0.7" opacity="0.5"/>`;
  for (const y of [440, 462, 488, 518]) g += `<path d="M0 ${y} H1200" ${S} stroke-width="0.7" opacity="0.45"/>`;
  g += `<rect x="0" y="420" width="1200" height="8" fill="url(#lane-dots)" stroke="none"/>`;

  // Ravi Kirana Stores (left): deep shopfront, awning, sacks and jars.
  const ravi = `
    <rect x="70" y="120" width="330" height="300" fill="var(--paper)" ${S} stroke-width="1.8"/>
    <rect x="70" y="120" width="330" height="14" fill="url(#lane-hd)" stroke="none"/>
    <rect x="96" y="150" width="278" height="52" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <text x="235" y="184" text-anchor="middle" font-family="var(--font-heading)" font-weight="800" font-size="24" letter-spacing="2" fill="currentColor">RAVI KIRANA</text>
    <text x="235" y="197" text-anchor="middle" font-family="var(--font-mono)" font-size="8" letter-spacing="1" fill="currentColor" opacity="0.7">SINCE 1994 · STAPLES · OILS · SOAP</text>
    ${awning(84, 214, 302, 30, 9)}
    <rect x="110" y="256" width="110" height="164" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <rect x="110" y="256" width="110" height="164" fill="url(#lane-x)" stroke="none" opacity="0.5"/>
    <path d="M118 256 v164 M126 256 v164 M134 256 v164 M142 256 v164 M150 256 v164 M158 256 v164 M166 256 v164 M174 256 v164 M182 256 v164 M190 256 v164 M198 256 v164 M206 256 v164 M214 256 v164" ${S} stroke-width="0.6" opacity="0.4"/>
    <rect x="236" y="256" width="138" height="100" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <path d="M236 290 h138 M236 324 h138" ${S} stroke-width="1"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${246 + i * 32}" y="266" width="22" height="18" rx="3" fill="var(--paper)" ${S} stroke-width="1.1"/><rect x="${248 + i * 32}" y="272" width="18" height="10" fill="url(#lane-h)" stroke="none"/>`).join("")}
    ${[0, 1, 2, 3].map((i) => `<rect x="${246 + i * 32}" y="298" width="22" height="20" rx="2" fill="var(--paper)" ${S} stroke-width="1.1"/><path d="M${249 + i * 32} 304 h16 M${249 + i * 32} 309 h16" ${S} stroke-width="0.8"/>`).join("")}
    ${[0, 1, 2, 3].map((i) => `<path d="M${248 + i * 32} 350 v-14 a9 9 0 0 1 18 0 v14 Z" fill="var(--paper)" ${S} stroke-width="1.1"/>`).join("")}
    ${sack(240, 366, 44, 54, "DAL")}${sack(290, 366, 44, 54, "RICE")}${sack(340, 372, 40, 48, "ATTA")}
    <rect x="236" y="356" width="138" height="8" fill="url(#lane-hd)" stroke="none"/>`;

  // Green Leaf Vegetables (middle): an open stall under a parasol with crates.
  const greenleaf = `
    <path d="M470 124 L620 92 L770 124 Z" fill="var(--paper)" ${S} stroke-width="1.8"/>
    <path d="M470 124 h300" ${S} stroke-width="1.4"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${470 + i * 50} 124 L620 92" ${S} stroke-width="0.8" opacity="0.6"/>`).join("")}
    <path d="M498 118 L620 96 L742 118 Z" fill="url(#lane-h)" stroke="none"/>
    <path d="M620 124 v120" ${S} stroke-width="2"/>
    <rect x="520" y="150" width="200" height="40" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <text x="620" y="171" text-anchor="middle" font-family="var(--font-heading)" font-weight="800" font-size="18" letter-spacing="1.5" fill="currentColor">GREEN LEAF</text>
    <text x="620" y="184" text-anchor="middle" font-family="var(--font-mono)" font-size="7.5" letter-spacing="1" fill="currentColor" opacity="0.7">PICKED THIS MORNING · PRICED TODAY</text>
    <path d="M470 300 h300 v12 H470 Z" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <rect x="470" y="300" width="300" height="12" fill="url(#lane-hd)" stroke="none"/>
    <path d="M484 312 v108 M756 312 v108 M620 312 v108" ${S} stroke-width="1.6"/>
    <path d="M484 420 h272" ${S} stroke-width="1.2"/>
    <rect x="484" y="330" width="272" height="90" fill="url(#lane-x)" stroke="none" opacity="0.35"/>
    ${crate(486, 270, 84, 30, 8)}${crate(584, 270, 84, 30, 8)}${crate(682, 270, 76, 30, 8)}
    ${crate(500, 236, 70, 26, 4)}${crate(592, 236, 70, 26, 4)}
    <path d="M700 230 q10 -24 26 -10 q6 -16 18 2 q8 -8 10 8" ${S} stroke-width="1.3"/>
    <path d="M704 232 l6 -10 M716 226 l4 -12 M730 228 l6 -10" ${S} stroke-width="1"/>
    <rect x="690" y="236" width="68" height="26" fill="var(--paper)" ${S} stroke-width="1.4"/>
    <rect x="693" y="248" width="62" height="12" fill="url(#lane-h)" stroke="none"/>`;

  // Daily Bake & Dairy (right): a glass counter, loaves and a cake stand, a milk crate.
  const dailybake = `
    <rect x="830" y="110" width="300" height="310" fill="var(--paper)" ${S} stroke-width="1.8"/>
    <rect x="830" y="110" width="300" height="12" fill="url(#lane-hd)" stroke="none"/>
    <rect x="852" y="140" width="256" height="48" rx="24" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <text x="980" y="166" text-anchor="middle" font-family="var(--font-heading)" font-weight="800" font-size="19" letter-spacing="1.5" fill="currentColor">DAILY BAKE &amp; DAIRY</text>
    <text x="980" y="180" text-anchor="middle" font-family="var(--font-mono)" font-size="7.5" letter-spacing="1" fill="currentColor" opacity="0.7">FRESH BREAD · EGGS · MILK · 7 AM</text>
    ${awning(840, 200, 280, 24, 7)}
    <rect x="852" y="246" width="256" height="110" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <path d="M852 246 L1108 356 M852 356 L1108 246" ${S} stroke-width="0.6" opacity="0.35"/>
    <path d="M852 300 h256" ${S} stroke-width="1"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${866 + i * 48} 292 q0 -16 18 -16 q18 0 18 16 Z" fill="var(--paper)" ${S} stroke-width="1.2"/><path d="M${872 + i * 48} 282 q6 -6 12 0 M${880 + i * 48} 280 q6 -6 12 0" ${S} stroke-width="0.8"/>`).join("")}
    ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${884 + i * 48}" cy="340" rx="16" ry="9" fill="var(--paper)" ${S} stroke-width="1.2"/><rect x="${868 + i * 48}" y="322" width="32" height="18" fill="var(--paper)" ${S} stroke-width="1.2"/><rect x="${870 + i * 48}" y="330" width="28" height="9" fill="url(#lane-h)" stroke="none"/>`).join("")}
    <rect x="852" y="356" width="256" height="64" fill="var(--paper)" ${S} stroke-width="1.6"/>
    <rect x="852" y="356" width="256" height="64" fill="url(#lane-h)" stroke="none" opacity="0.6"/>
    <rect x="860" y="376" width="60" height="44" fill="var(--paper)" ${S} stroke-width="1.3"/>
    <path d="M860 388 h60 M860 400 h60 M860 412 h60 M875 376 v44 M890 376 v44 M905 376 v44" ${S} stroke-width="0.8"/>
    ${[0, 1, 2].map((i) => `<path d="M${868 + i * 18} 374 v-14 l4 -6 h6 l4 6 v14 Z" fill="var(--paper)" ${S} stroke-width="1.1"/>`).join("")}
    <circle cx="1060" cy="388" r="14" fill="var(--paper)" ${S} stroke-width="1.2"/><path d="M1046 388 h28 M1060 402 v18 M1050 420 h20" ${S} stroke-width="1.2"/>
    <path d="M1048 384 q12 -14 24 0" fill="url(#lane-h)" ${S} stroke-width="1"/>`;

  // Trees behind the shops; a parked bicycle and the annotations in front.
  const trees = `
    <path d="M28 420 v-120" ${S} stroke-width="2"/><circle cx="28" cy="270" r="40" fill="var(--paper)" ${S} stroke-width="1.5"/><circle cx="28" cy="270" r="40" fill="url(#lane-dots)" stroke="none"/><circle cx="14" cy="284" r="22" fill="var(--paper)" ${S} stroke-width="1.2"/><circle cx="44" cy="290" r="18" fill="var(--paper)" ${S} stroke-width="1.2"/>
    <path d="M1172 420 v-110" ${S} stroke-width="2"/><circle cx="1172" cy="282" r="36" fill="var(--paper)" ${S} stroke-width="1.5"/><circle cx="1172" cy="282" r="36" fill="url(#lane-dots)" stroke="none"/>`;
  const extras = `
    <g class="lane-cycle"><circle cx="430" cy="404" r="16" ${S} stroke-width="1.4"/><circle cx="470" cy="404" r="16" ${S} stroke-width="1.4"/><path d="M430 404 l16 -22 h20 l4 22 M446 382 l-8 -6 M450 382 h12 M466 382 l4 -8" ${S} stroke-width="1.3"/></g>
    ${tag(120, 88, "01", [160, 150])}${tag(560, 60, "02", [600, 118])}${tag(1056, 80, "03", [1040, 140])}
    <text x="600" y="520" text-anchor="middle" font-family="var(--font-mono)" font-size="10" letter-spacing="1.5" fill="currentColor" opacity="0.7">LAKEVIEW LAYOUT · 3 SHOPS · 1 LIST · 0 MIDDLEMEN</text>`;

  // The app in between: a dark card hanging over the lane, struck through, that lifts off as the page scrolls.
  const app = `
    <g class="lane-app"><g class="lane-app-in">
      <rect x="250" y="150" width="700" height="150" rx="6" fill="var(--ink)" stroke="none"/>
      <rect x="250" y="150" width="700" height="34" rx="6" fill="var(--ink)" stroke="var(--paper)" stroke-width="0.8" opacity="0.9"/>
      <circle cx="272" cy="167" r="5" fill="var(--paper)" opacity="0.5"/><circle cx="290" cy="167" r="5" fill="var(--paper)" opacity="0.3"/><circle cx="308" cy="167" r="5" fill="var(--paper)" opacity="0.2"/>
      <text x="600" y="172" text-anchor="middle" font-family="var(--font-mono)" font-size="11" letter-spacing="3" fill="var(--paper)" opacity="0.8">THE APP IN BETWEEN</text>
      <text x="600" y="226" text-anchor="middle" font-family="var(--font-heading)" font-size="30" font-weight="800" letter-spacing="-0.5" fill="var(--paper)">A CUT OF EVERY BASKET</text>
      <text x="600" y="262" text-anchor="middle" font-family="var(--font-mono)" font-size="11" letter-spacing="1.6" fill="var(--paper)" opacity="0.75">ON MANY APPS: FEES AT CHECKOUT · ONE SHOP PER ORDER · YOUR LIST KEPT</text>
      <path class="lane-app-strike" d="M268 290 L930 160" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" pathLength="1"/>
      <path class="lane-app-strike" d="M268 160 L930 290" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" pathLength="1"/>
    </g></g>`;
  // Then the answer, played out on the lane: a list writes itself, its items fly to the shops that
  // sell them, each shop answers with a price, and the best split is stamped on the paving.
  const list = `
    <g class="lane-list">
      <rect x="330" y="6" width="214" height="96" fill="var(--paper)" ${S} stroke-width="1.4"/>
      <path d="M330 6 h214 v16 H330 Z" fill="url(#lane-h)" stroke="none"/>
      <text x="344" y="18" font-family="var(--font-mono)" font-size="7.5" letter-spacing="1.5" fill="currentColor">YOUR LIST · SAT · BY 7 PM</text>
      ${[["toor dal", "1 kg"], ["onion", "2 kg"], ["tomato", "1 kg"], ["milk", "1 L"]].map(([n, q], i) => `<text x="344" y="${39 + i * 17}" font-family="var(--font-heading)" font-size="11" font-weight="600" fill="currentColor">${n}</text><text x="530" y="${39 + i * 17}" text-anchor="end" font-family="var(--font-mono)" font-size="8" fill="currentColor" opacity="0.75">${q}</text><path class="lane-list-write" d="M344 ${42 + i * 17} h${150 + (i * 23) % 40}" ${S} stroke-width="0.6" opacity="0.4" pathLength="1" style="--i:${i}"/>`).join("")}
    </g>`;
  const fly = [["DAL", "M330 38 C 270 44, 230 96, 236 140", 236, 140], ["ONION", "M544 55 C 590 56, 600 100, 585 136", 585, 136], ["TOMATO", "M544 72 C 640 64, 672 102, 655 136", 655, 136], ["MILK", "M544 89 C 700 66, 880 76, 930 128", 930, 128]]
    .map(([n, d, ex, ey], i) => `<g class="lane-fly" style="--i:${i}; --path: path('${d}'); --ex:${ex}px; --ey:${ey}px"><rect x="-26" y="-8" width="52" height="16" fill="var(--accent)"/><text x="0" y="4" text-anchor="middle" font-family="var(--font-mono)" font-size="8" font-weight="700" letter-spacing="1" fill="var(--on-accent)">${n}</text></g>`).join("");
  const price = (x, y, main, sub, i, struck) => `
    <g class="lane-price${struck ? " is-struck" : ""}" style="--i:${i}">
      <rect x="${x - 58}" y="${y - 14}" width="116" height="30" fill="var(--paper)" stroke="var(--accent)" stroke-width="1.8" transform="rotate(-2 ${x} ${y})"/>
      <text x="${x}" y="${y - 2}" text-anchor="middle" font-family="var(--font-heading)" font-size="12.5" font-weight="800" fill="currentColor" transform="rotate(-2 ${x} ${y})">${main}</text>
      <text x="${x}" y="${y + 10}" text-anchor="middle" font-family="var(--font-mono)" font-size="6.5" letter-spacing="1" fill="currentColor" opacity="0.75" transform="rotate(-2 ${x} ${y})">${sub}</text>
      ${struck ? `<path class="lane-price-x" d="M${x - 54} ${y + 12} L${x + 54} ${y - 10}" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" pathLength="1"/>` : ""}
    </g>`;
  const prices = price(235, 236, "₹476 · 3 ITEMS", "DELIVERS 2–4 PM", 0) + price(620, 212, "₹140 · 4 ITEMS", "DELIVERS 5–7 PM", 1) + price(980, 236, "₹132 · 2 ITEMS", "DELIVERS 2:30–3 PM", 2);
  const stamp = `
    <g class="lane-stamp">
      <rect x="470" y="438" width="260" height="46" fill="var(--paper)" stroke="var(--accent)" stroke-width="2.2" transform="rotate(-2 600 461)"/>
      <text x="600" y="455" text-anchor="middle" font-family="var(--font-mono)" font-size="8" letter-spacing="2" fill="currentColor" opacity="0.75" transform="rotate(-2 600 461)">BEST SPLIT · 3 SHOPS · ALL BY 7 PM</text>
      <text x="600" y="476" text-anchor="middle" font-family="var(--font-heading)" font-size="19" font-weight="800" letter-spacing="-0.3" fill="currentColor" transform="rotate(-2 600 461)">₹748 · ₹66 cheaper</text>
    </g>`;
  return `<svg class="scene scene-lane" viewBox="0 0 1200 540" role="img" aria-label="A line drawing of a Lakeview Layout lane: Ravi Kirana Stores with sacks of dal and rice, Green Leaf's vegetable stall under a parasol, and Daily Bake and Dairy's bread counter, each tagged 01, 02, 03. A dark card labelled 'the app in between: a cut of every basket' hangs over the lane, is struck through and lifts away. Then a shopping list writes itself, its items fly to the shops that sell them, each shop answers with a price after your OK, and the best split across all three shops is stamped on the paving: ₹748, ₹66 cheaper.">${a}<g class="lane-back">${g}${trees}</g><g class="lane-shop" data-shop="01">${ravi}</g><g class="lane-shop" data-shop="02">${greenleaf}</g><g class="lane-shop" data-shop="03">${dailybake}</g><g class="lane-front">${extras}</g>${app}${list}<g class="lane-flight">${fly}</g><g class="lane-prices">${prices}</g>${stamp}</svg>`;
}

/**
 * The scroll story: a shopkeeper's ledger page on the left and three shop columns on the right.
 * Groups carry data-beat so the page can reveal them as the visitor scrolls (see story.js).
 */
export function ledger() {
  const a = defs("led");
  const items = [["toor dal", "1 kg", "R"], ["rice", "5 kg", "R"], ["onion", "2 kg", "RG"], ["tomato", "1 kg", "G"], ["potato", "1 kg", "RG"], ["coriander", "1 bunch", "G"], ["milk", "1 L", "D"], ["eggs", "6", "RD"], ["bread", "1 loaf", "D"]];
  const colX = { R: 760, G: 920, D: 1080 };
  const rowY = (i) => 150 + i * 36;

  // The notebook page.
  let page = `<rect x="80" y="70" width="520" height="440" fill="var(--paper)" ${S} stroke-width="1.8"/>
    <path d="M80 70 h520 v26 H80 Z" fill="url(#led-h)" stroke="none"/>
    <path d="M130 96 v414" stroke="var(--accent)" stroke-width="1.2"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M80 ${118 + i * 36} h520" ${S} stroke-width="0.7" opacity="0.4"/>`).join("")}
    ${Array.from({ length: 9 }, (_, i) => `<circle cx="66" cy="${100 + i * 46}" r="6" ${S} stroke-width="1.2"/>`).join("")}
    <text x="140" y="88" font-family="var(--font-mono)" font-size="11" letter-spacing="2" fill="currentColor">SHOPPING LIST · SAT · 560034 · BY 7 PM</text>`;

  // Handwritten-feel lines: each item drawn as a stroke that writes itself.
  let lines = "";
  items.forEach(([name, qty, who], i) => {
    const y = rowY(i);
    lines += `<g class="led-item" data-beat="1" style="--i:${i}">
      <text x="142" y="${y}" font-family="var(--font-heading)" font-size="19" font-weight="600" fill="currentColor">${name}</text>
      <text x="420" y="${y}" font-family="var(--font-mono)" font-size="12" fill="currentColor" opacity="0.75">${qty}</text>
      <path class="led-write" d="M140 ${y + 6} h${200 + (i * 37) % 120}" ${S} stroke-width="0.6" opacity="0.35"/>
    </g>`;
    // Routes from each item to the shops that sell it.
    for (const shop of who) {
      const x = colX[shop];
      lines += `<path class="led-route" data-beat="2" style="--i:${i}" d="M560 ${y - 5} C 660 ${y - 5}, 640 ${rowY(i) - 5}, ${x - 46} ${y - 5}" stroke="var(--accent)" stroke-width="1.4" fill="none" stroke-dasharray="4 4"/>`;
    }
  });

  // The three shop columns: a card each, with a consent stamp, then quote lines, then totals.
  const col = (x, id, name, short, beatQuote, lines2, total, note) => `
    <g class="led-col" data-beat="2">
      <rect x="${x - 60}" y="96" width="140" height="414" fill="var(--paper)" ${S} stroke-width="1.6"/>
      <rect x="${x - 60}" y="96" width="140" height="30" fill="currentColor" stroke="none"/>
      <text x="${x + 10}" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="11" letter-spacing="1.5" fill="var(--paper)">${name}</text>
      <text x="${x + 10}" y="142" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="currentColor" opacity="0.7">${short}</text>
    </g>
    <g class="led-consent" data-beat="3">
      <rect x="${x - 48}" y="154" width="116" height="40" fill="var(--paper)" stroke="var(--accent)" stroke-width="1.6" transform="rotate(-3 ${x + 10} 174)"/>
      <text x="${x + 10}" y="170" text-anchor="middle" font-family="var(--font-mono)" font-size="9" letter-spacing="1" fill="var(--accent)" transform="rotate(-3 ${x + 10} 174)">YOUR OK · ${id}</text>
      <text x="${x + 10}" y="185" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="currentColor" transform="rotate(-3 ${x + 10} 174)">${note}</text>
    </g>
    <g class="led-quote" data-beat="${beatQuote}">
      ${lines2.map(([t, v], i) => `<text x="${x - 48}" y="${222 + i * 24}" font-family="var(--font-mono)" font-size="12.5" fill="currentColor">${t}</text><text x="${x + 70}" y="${222 + i * 24}" text-anchor="end" font-family="var(--font-mono)" font-size="12.5" fill="currentColor">${v}</text><path d="M${x - 48} ${228 + i * 24} h118" ${S} stroke-width="0.6" stroke-dasharray="1 3" opacity="0.6"/>`).join("")}
      <path d="M${x - 48} ${230 + lines2.length * 24} h118" ${S} stroke-width="1.2"/>
      <text x="${x - 48}" y="${252 + lines2.length * 24}" font-family="var(--font-heading)" font-size="13" font-weight="700" fill="currentColor">Total</text>
      <text x="${x + 70}" y="${252 + lines2.length * 24}" text-anchor="end" font-family="var(--font-heading)" font-size="16" font-weight="800" fill="currentColor">${total}</text>
    </g>`;

  const cols = col(760, "01", "RAVI'S", "staples · 2–4 pm", 4, [["dal 1kg", "139"], ["rice 5kg", "295"], ["onion 2kg", "96"], ["potato", "44"], ["eggs ×6", "42"], ["delivery", "free"]], "₹616", "5 items · 560xxx")
    + col(920, "02", "GREEN LEAF", "produce · 5–7 pm", 4, [["onion 2kg", "64"], ["tomato", "34"], ["potato", "30"], ["coriander", "out"], ["mint", "12"], ["delivery", "free"]], "₹140", "4 items · 560xxx")
    + col(1080, "03", "DAILY BAKE", "bakery · 2:30 pm", 4, [["milk 1L", "64"], ["eggs ×6", "54"], ["bread", "48"], ["packing", "5"], ["delivery", "15"]], "₹186", "3 items · 560xxx");

  // The split: strike what is cheaper elsewhere, underline the three chosen, stamp the total on the page.
  const split = `
    <g class="led-split" data-beat="5">
      <path class="led-mark" style="--i:0" d="M706 266 l112 -3 M706 290 l112 -3" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" pathLength="1"/>
      <path class="led-mark" style="--i:1" d="M1026 242 l112 -3" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" pathLength="1"/>
      <path class="led-mark" style="--i:2" d="M706 ${262 + 6 * 24 + 8} q56 10 112 0 M866 ${262 + 6 * 24 + 8} q56 10 112 0 M1026 ${262 + 5 * 24 + 8} q56 10 112 0" stroke="var(--accent)" stroke-width="2.4" fill="none" stroke-linecap="round" pathLength="1"/>
      <g class="led-stamp">
      <rect x="150" y="440" width="300" height="56" fill="var(--paper)" stroke="var(--accent)" stroke-width="2.2" transform="rotate(-2 300 468)"/>
      <text x="300" y="462" text-anchor="middle" font-family="var(--font-mono)" font-size="10" letter-spacing="2" fill="var(--accent)" transform="rotate(-2 300 468)">BEST SPLIT · 3 SHOPS · ALL BY 7 PM</text>
      <text x="300" y="487" text-anchor="middle" font-family="var(--font-heading)" font-size="24" font-weight="800" letter-spacing="-0.5" fill="currentColor" transform="rotate(-2 300 468)">₹748 · ₹66 cheaper</text>
      </g>
    </g>`;

  return `<svg class="scene scene-ledger" viewBox="0 0 1200 540" role="img" aria-label="A ledger page with a nine-item shopping list. Dashed lines route each item to the shops that sell it. Each shop column gets a stamp marked Your OK, then its quote, and the page stamps the best split: ₹748, ₹66 cheaper.">${a}${page}${lines}${cols}${split}</svg>`;
}

/** The intro still life: a jute bag with the day's staples and a marigold price tag. */
export function stillLife() {
  const a = defs("sl");
  return `<svg class="scene scene-still" viewBox="0 0 600 520" role="img" aria-label="A line drawing of a jute shopping bag with dal, rice, milk, eggs, bread and vegetables, and a marigold price tag.">${a}
    <g class="sl-tag" style="--k:7.5"><rect x="60" y="30" width="150" height="150" fill="var(--accent)" stroke="none" transform="rotate(-8 135 105)"/>
    <text x="135" y="98" text-anchor="middle" font-family="var(--font-mono)" font-size="12" letter-spacing="2" fill="var(--on-accent)" transform="rotate(-8 135 105)">9 ITEMS</text>
    <text x="135" y="128" text-anchor="middle" font-family="var(--font-heading)" font-size="30" font-weight="800" fill="var(--on-accent)" transform="rotate(-8 135 105)">₹748</text></g>
    <path d="M150 450 l20 -230 h260 l20 230 Z" fill="var(--paper)" ${S} stroke-width="2"/>
    <path d="M154 446 l19 -222 h26 l-18 222 Z" fill="url(#sl-hd)" stroke="none"/>
    <rect x="170" y="220" width="260" height="230" fill="url(#sl-x)" stroke="none" opacity="0.28"/>
    <path d="M210 220 q0 -70 50 -70 q50 0 50 70 M290 220 q0 -70 50 -70 q50 0 50 70" ${S} stroke-width="2.4"/>
    <path d="M170 246 h260" ${S} stroke-width="1.2"/>
    <text x="300" y="360" text-anchor="middle" font-family="var(--font-heading)" font-size="22" font-weight="800" letter-spacing="3" fill="currentColor">LAKEVIEW</text>
    <path d="M250 370 h100" stroke="var(--accent)" stroke-width="3"/>
    <g class="sl-item" style="--k:0">${sack(186, 150, 60, 72, "DAL").replace(/lane-/g, "sl-")}</g>
    <g class="sl-item" style="--k:1"><rect x="252" y="128" width="40" height="92" rx="4" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M252 150 h40 M262 128 v-10 h20 v10" ${S} stroke-width="1.2"/><rect x="256" y="156" width="32" height="40" fill="url(#sl-h)" stroke="none"/><text x="272" y="210" text-anchor="middle" font-family="var(--font-mono)" font-size="8" fill="currentColor">MILK</text></g>
    <g class="sl-item" style="--k:2"><path d="M300 220 v-50 q0 -14 14 -14 h60 q14 0 14 14 v50" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M300 190 h88" ${S} stroke-width="1"/>
    ${[0, 1, 2].map((i) => `<ellipse cx="${318 + i * 26}" cy="206" rx="9" ry="11" fill="var(--paper)" ${S} stroke-width="1.2"/>`).join("")}</g>
    <g class="sl-item" style="--k:3"><path d="M396 222 q-4 -40 30 -40 q34 0 30 40 Z" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M404 196 q8 -8 16 0 M420 192 q8 -8 16 0" ${S} stroke-width="1"/></g>
    <g class="sl-item" style="--k:4"><path d="M318 148 q-6 -40 10 -56 q20 -8 24 30 q6 -34 24 -26 q10 24 -10 54" fill="var(--paper)" ${S} stroke-width="1.5"/></g>
    <g class="sl-item" style="--k:5"><circle cx="372" cy="146" r="18" fill="var(--paper)" ${S} stroke-width="1.5"/><path d="M372 128 q-4 -10 6 -14" ${S} stroke-width="1.5"/><circle cx="372" cy="146" r="18" fill="url(#sl-dots)" stroke="none" opacity="0.6"/></g>
    <g class="sl-item" style="--k:6"><circle cx="410" cy="160" r="14" fill="var(--paper)" ${S} stroke-width="1.5"/><path d="M396 160 q14 -8 28 0" ${S} stroke-width="0.9"/></g>
    <text x="300" y="502" text-anchor="middle" font-family="var(--font-mono)" font-size="10" letter-spacing="1.5" fill="currentColor" opacity="0.7">THREE SHOPS · THREE SMALL DELIVERIES · ALL BY 7 PM</text>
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
    <rect x="54" y="150" width="50" height="60" fill="var(--paper)" ${S} stroke-width="1.2"/><rect class="st-lit" x="55" y="151" width="48" height="58" fill="var(--accent)" stroke="none"/><path d="M79 150 v60 M54 180 h50" ${S} stroke-width="0.9"/><rect x="56" y="152" width="46" height="26" fill="url(#st-h)" stroke="none" opacity="0.6"/>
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
    <text x="515" y="160" text-anchor="middle" font-family="var(--font-mono)" font-size="9" letter-spacing="2" fill="currentColor">CORNER SHOP</text>`;
  // The cycle faces the house and rides in from the corner shop as the scene scrolls past
  // (the stylesheet moves .st-ride and turns .st-wheel); the tick lands when it arrives.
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

/** Problem icons: commission, hidden fees, one shop, the leaky list. Mono-weight line icons. */
export function problemIcon(kind) {
  const base = (inner) => `<svg class="scene scene-icon" viewBox="0 0 160 160" aria-hidden="true">${defs(`pi-${kind}`)}${inner}</svg>`;
  switch (kind) {
    case "commission":
      return base(`<circle cx="80" cy="80" r="46" ${S} stroke-width="1.6"/><circle cx="80" cy="80" r="46" fill="url(#pi-commission-dots)" stroke="none" opacity="0.5"/><text x="80" y="92" text-anchor="middle" font-family="var(--font-heading)" font-size="40" font-weight="800" fill="currentColor">₹</text><path d="M118 42 l28 -28 M138 14 h8 v8" stroke="var(--accent)" stroke-width="2" fill="none"/><path d="M60 140 h40" ${S} stroke-width="1.2" stroke-dasharray="2 4"/>`);
    case "hidden":
      return base(`<rect x="36" y="22" width="88" height="116" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M50 44 h60 M50 60 h44 M50 76 h52 M50 92 h36" ${S} stroke-width="1.6"/><rect x="50" y="104" width="60" height="12" fill="url(#pi-hidden-hd)" stroke="none"/><path d="M48 122 h64" stroke="var(--accent)" stroke-width="2.2"/><text x="114" y="134" text-anchor="end" font-family="var(--font-mono)" font-size="13" font-weight="700" fill="var(--accent)">+ FEES?</text>`);
    case "oneshop":
      return base(`<rect x="34" y="60" width="92" height="70" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M26 60 h108 l-8 -24 H34 Z" fill="url(#pi-oneshop-h)" ${S} stroke-width="1.6"/><rect x="66" y="92" width="28" height="38" fill="var(--paper)" ${S} stroke-width="1.3"/><path d="M12 140 h136" ${S} stroke-width="1"/><path d="M110 24 l-6 -6 m6 6 l6 -6 M110 24 v-14" stroke="var(--accent)" stroke-width="2" fill="none"/><circle cx="130" cy="36" r="10" fill="none" stroke="var(--accent)" stroke-width="2"/><path d="M124 36 h12 M130 30 v12" stroke="var(--accent)" stroke-width="1.6"/>`);
    case "leaky":
      return base(`<path d="M40 30 h60 l20 20 v80 H40 Z" fill="var(--paper)" ${S} stroke-width="1.6"/><path d="M100 30 v20 h20" ${S} stroke-width="1.6"/><path d="M54 66 h50 M54 82 h40 M54 98 h46 M54 114 h30" ${S} stroke-width="1.5"/><path d="M118 92 l30 0 M140 84 l8 8 -8 8" stroke="var(--accent)" stroke-width="2.2" fill="none"/><path d="M118 108 l30 0 M140 100 l8 8 -8 8" stroke="var(--accent)" stroke-width="2.2" fill="none" opacity="0.6"/><path d="M118 124 l30 0 M140 116 l8 8 -8 8" stroke="var(--accent)" stroke-width="2.2" fill="none" opacity="0.35"/>`);
    default:
      return base("");
  }
}

/** The footer wordmark: outlined letters that draw themselves as the footer scrolls in. */
export function wordmark() {
  return `<svg class="scene scene-wordmark" viewBox="0 0 1200 200" role="img" aria-label="CornerNet, set as an outlined signboard.">
    <text x="600" y="176" text-anchor="middle" font-family="var(--font-heading)" font-size="200" font-weight="800" fill="var(--paper)" stroke="currentColor" stroke-width="3" paint-order="stroke">CORNERNET</text>
  </svg>`;
}
