// CornerNet's glossy drawings (Dec 30): the nine things on the example list, the three shop fronts and the icon tiles.
// Original artwork in plain SVG: no photos, no emoji fonts, no real brands. Each thing is one <symbol> in a sprite the
// build puts at the top of the page, so it is drawn once and used many times. The light always falls from the top left.
// Everything here is decoration: the words beside it say the same thing.

const stops = (list) => list.map(([at, colour, alpha]) => `<stop offset="${at}" stop-color="${colour}"${alpha === undefined ? "" : ` stop-opacity="${alpha}"`}/>`).join("");
/** A round, lit surface: bright where the light lands, deep at the far edge. */
const ball = (id, list, cx = 0.34, cy = 0.26, r = 0.86) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
/** A flat surface, lit from above. */
const fall = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const shine = (cx, cy, rx, ry, turn, alpha = 0.6) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${cx} ${cy})" fill="#fff" opacity="${alpha}"/>`;

// ---------------------------------------------------------------- the goods, on a 48 unit square
const GOODS = {
  dal: [
    fall("gd-dal", [[0, "#8FB2FF"], [0.5, "#4A78EE"], [1, "#2748AE"]]) + ball("gd-dal2", [[0, "#FFE38A"], [0.6, "#F6B62C"], [1, "#C9800F"]]),
    `<ellipse cx="24" cy="21" rx="18" ry="9" fill="url(#gd-dal2)"/>
     ${[[13, 19], [19, 15.5], [26, 14.5], [32, 17], [36, 20.5], [17, 22], [23.5, 19.5], [30, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#FFD65F"/><circle cx="${x - 1}" cy="${y - 1.1}" r="1.1" fill="#fff" opacity=".7"/>`).join("")}
     <path d="M4 22.500c0-1.400 1-2 2.300-1.600 5 2.600 30.400 2.600 35.400 0 1.300-.4 2.300.2 2.300 1.600C44 34 36.500 42 24 42S4 34 4 22.500Z" fill="url(#gd-dal)"/>
     <path d="M8 27c1.500 5.500 4.500 8.700 8.500 10.300" stroke="#fff" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".6"/>`],
  rice: [
    ball("gd-rice", [[0, "#FFFFFF"], [0.5, "#F4EBD6"], [1, "#BDA878"]]) + fall("gd-rice2", [[0, "#6FDD9C"], [1, "#1F8F52"]]),
    `<path d="M15 12.500h18c6 6 9 13 9 19.500 0 7.500-5 10.500-18 10.500S6 39.500 6 32c0-6.500 3-13.500 9-19.500Z" fill="url(#gd-rice)"/>
     <path d="M15 12.800C13 10 12 7.500 12.500 5.500c3 1.800 5.500.2 7.500-.4 2.500-.8 5.500-.8 8 0 2 .600 4.500 2.200 7.500.4.5 2-.5 4.500-2.500 7.300Z" fill="url(#gd-rice)"/>
     <rect x="14" y="10.800" width="20" height="4" rx="2" fill="url(#gd-rice2)"/>
     <circle cx="24" cy="28.500" r="8" fill="url(#gd-rice2)"/><path d="M20.500 30.500l1.500-4M24 32l0-5M27.500 30.500l-1.500-4" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>
     ${shine(14, 24, 2.200, 5.500, 24, 0.9)}`],
  onion: [
    ball("gd-onion", [[0, "#FFD3E8"], [0.4, "#D868AC"], [1, "#6E1D5C"]]),
    `<path d="M22 11c-.8-3-1.800-5-3.500-6.800M25 11c.3-3 .8-5.300 2.500-7.300" stroke="#C99A5C" stroke-width="2.200" stroke-linecap="round" fill="none"/>
     <path d="M23.500 8.500c1.300 3.800 3.500 6 7.500 8.300 6.300 3.700 9.500 8 9.500 13.200C40.500 37 33.500 42 23.500 42S7 37 7 30c0-5.200 3-9.500 9-13.200 4-2.300 6.200-4.500 7.500-8.300Z" fill="url(#gd-onion)"/>
     <path d="M23.500 11c-7 8-9 19-5.500 30M24 11c7.500 8 10 18.500 6.500 29.500" stroke="#fff" stroke-width="1.300" fill="none" opacity=".35"/>
     <path d="M19 42.500l-1 2.500M23.500 42.500V45M28 42.500l1 2.500" stroke="#C99A5C" stroke-width="1.600" stroke-linecap="round"/>
     ${shine(14, 25, 3, 5.500, 28)}`],
  tomato: [
    ball("gd-tom", [[0, "#FFB09E"], [0.4, "#F4493A"], [1, "#9E140F"]]) + fall("gd-leaf", [[0, "#8BE07A"], [1, "#2A8A3C"]]),
    `<path d="M24 13c3.500-2.500 9-3.500 13-1 5.500 3.500 6.500 10.500 5 16.500C40 36.500 32.500 42.500 24 42.500S8 36.500 6 28.500C4.500 22.500 5.500 15.500 11 12c4-2.500 9.500-1.500 13 1Z" fill="url(#gd-tom)"/>
     <path d="M24 15c-3-1.800-7.500-1.300-11 1.500 1.600-4 5-6 8.500-5.900-.4-2.600.3-5 2.500-7.100 1.300 2 2 4.500 1.700 7.100 3.600-.1 7.500 1.700 9.300 5.900-3.500-2.800-8-3.300-11-1.500Z" fill="url(#gd-leaf)"/>
     ${shine(14.500, 23, 5, 3, -38)}`],
  potato: [
    ball("gd-pot", [[0, "#FCE4B8"], [0.45, "#DFAA62"], [1, "#855420"]]),
    `<path d="M11.500 16.500C17 9 28.500 6.500 36 12c7.500 5.500 8.500 15.500 4 22.500-4.200 6.500-13.500 8.300-22 6.500C9.500 39 4 32.500 5 25.500c.500-3.800 4-5.700 6.500-9Z" fill="url(#gd-pot)"/>
     <g fill="#7A4B1B" opacity=".5"><ellipse cx="29" cy="18" rx="2.200" ry="1.200" transform="rotate(20 29 18)"/><ellipse cx="22" cy="31" rx="2.200" ry="1.200" transform="rotate(-14 22 31)"/><ellipse cx="35" cy="28" rx="1.800" ry="1" transform="rotate(30 35 28)"/><circle cx="15" cy="27" r="1"/></g>
     ${shine(17, 19, 5.500, 2.800, -34)}`],
  coriander: [
    ball("gd-herb", [[0, "#C5F58F"], [0.5, "#4FB84A"], [1, "#176B34"]]),
    `<path d="M24 20v22M23 31C18 30 15 27 13.500 24M25 31c5-1 8-4 9.500-7" stroke="#3E9B45" stroke-width="2.400" stroke-linecap="round" fill="none"/>
     ${[[24, 14, 0, 1.150], [12.500, 22, -34, 0.950], [35.500, 22, 34, 0.950]].map(([x, y, turn, size]) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M0-10.500c3 0 4.500 2.300 3.800 4.800 2.800-1 5.700.600 5.700 3.600S6.700 2 4.300 1.300C4 4.500 2 6.500 0 6.500s-4-2-4.300-5.200C-6.700 2-9.500.900-9.500-2.100s2.900-4.600 5.700-3.600C-4.500-8.200-3-10.500 0-10.500Z" fill="url(#gd-herb)"/><path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M0-6.500V5M0 0l-4-2.500M0 0l4-2.500" stroke="#fff" stroke-width="1.100" stroke-linecap="round" fill="none" opacity=".45"/>`).join("")}
     <path d="M20 38.500h8" stroke="#F0862E" stroke-width="3" stroke-linecap="round"/>`],
  milk: [
    fall("gd-milk", [[0, "#FFFFFF"], [0.6, "#F1F6FF"], [1, "#BFD0EC"]]) + fall("gd-cap", [[0, "#7FB0FF"], [1, "#2459D3"]]),
    `<path d="M18.500 7h11v4.500c0 3.500 5.500 5.500 5.500 11.500v16a4.500 4.500 0 0 1-4.500 4.500h-13A4.500 4.500 0 0 1 13 39V23c0-6 5.500-8 5.500-11.500Z" fill="url(#gd-milk)" stroke="#AFC3E2" stroke-width="1"/>
     <rect x="17" y="3.500" width="14" height="6" rx="2.500" fill="url(#gd-cap)"/><path d="M13.500 26.500h21v9h-21Z" fill="url(#gd-cap)"/>
     <path d="M24 28.200c1.500 1.900 2.300 3 2.300 4a2.300 2.300 0 0 1-4.600 0c0-1 .8-2.100 2.300-4Z" fill="#fff"/>
     <path d="M17 20.500v19" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/>`],
  eggs: [
    ball("gd-egg", [[0, "#FFFBF3"], [0.5, "#F7DDBB"], [1, "#C08A55"]]) + ball("gd-egg2", [[0, "#FFFFFF"], [0.55, "#F6EDE2"], [1, "#BFA88F"]]),
    `<path d="M31 9.500c6.300 0 11.500 9 11.500 17a11.500 11.500 0 0 1-23 0c0-8 5.200-17 11.500-17Z" fill="url(#gd-egg2)"/>
     <path d="M18 14c6.500 0 12 9.300 12 17a12 12 0 0 1-24 0c0-7.700 5.500-17 12-17Z" fill="url(#gd-egg)"/>
     ${shine(13.500, 23.500, 2.600, 4.800, 24, 0.85)}${shine(33, 16.500, 2, 3.400, -20, 0.8)}`],
  bread: [
    fall("gd-crust", [[0, "#F8C478"], [0.5, "#D88A35"], [1, "#96551A"]]) + ball("gd-crumb", [[0, "#FFF6DF"], [0.7, "#FBDDA2"], [1, "#E9B565"]]),
    `<path d="M7 16.500C7 9.500 14 6 24 6s17 3.500 17 10.500c0 3.500-1.800 5.700-4 7V38a4.500 4.500 0 0 1-4.500 4.500h-17A4.500 4.500 0 0 1 11 38V23.500c-2.200-1.300-4-3.500-4-7Z" fill="url(#gd-crust)"/>
     <path d="M11 16.800C11 12 16 9.700 24 9.700s13 2.300 13 7.100c0 2.700-1.500 4-3.700 5v15.400a2 2 0 0 1-2 2H16.700a2 2 0 0 1-2-2V21.800c-2.200-1-3.700-2.300-3.700-5Z" fill="url(#gd-crumb)"/>
     <g fill="#D99A45" opacity=".55"><circle cx="20" cy="25" r="1.100"/><circle cx="28" cy="21" r="1.300"/><circle cx="26.500" cy="32" r="1.100"/><circle cx="20.500" cy="33.500" r=".9"/></g>
     ${shine(18, 14.200, 4.200, 1.900, -10, 0.85)}`],
};
/** The words on the example list, and the drawing each one wears. */
export const GOOD_OF = { "toor dal": "dal", rice: "rice", onion: "onion", tomato: "tomato", potato: "potato", coriander: "coriander", mint: "coriander", milk: "milk", eggs: "eggs", bread: "bread" };
export const GOOD_KINDS = Object.keys(GOODS);
/** The same drawings by an item's code (item-vocabulary.js). The rest of the 53 items keep their flat picture. */
const GOOD_BY_CODE = { "toor-dal": "dal", "moong-dal": "dal", "chana-dal": "dal", rice: "rice", "basmati-rice": "rice", onion: "onion", tomato: "tomato", potato: "potato", coriander: "coriander", mint: "coriander", milk: "milk", eggs: "eggs", bread: "bread" };
export const goodByCode = (code) => (GOOD_BY_CODE[code] ? good(GOOD_BY_CODE[code]) : null);

/** One thing, by its drawing's name. */
export const good = (kind, cls = "good") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#good-${kind}"/></svg>`;

// ---------------------------------------------------------------- icon tiles: a glossy rounded square, a white line glyph
const TILES = {
  list: [["#A9B8CE", "#55657D"], `<path d="M8.500 6.500H19M8.500 12H19M8.500 17.500H15M5 6.500h.01M5 12h.01M5 17.500h.01"/>`],
  sort: [["#C9A2FF", "#7A4DF0"], `<path d="M12 4v16M5 20v-3.500q0-4 4-4h6q4 0 4 4V20"/><circle cx="12" cy="4.500" r="1.800"/>`],
  ok: [["#6FE3A2", "#1F9D5B"], `<path d="m5.500 12.500 4.500 4.500 9-10"/>`],
  price: [["#FFD45C", "#EE8D10"], `<path d="M4 11.500V4.500h7l9 9-7 7z"/><path d="M8.200 8.200h.01"/>`],
  basket: [["#6FB4FF", "#2F6BF0"], `<path d="M4 10h16l-1.800 9.500H5.800zM8 10l3-6M16 10l-3-6"/>`],
  cut: [["#FF9C84", "#D9412B"], `<path d="M6 18 18 6"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>`],
  bill: [["#FFD45C", "#EE8D10"], `<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8h6M9 12h3M15 12h.01"/>`],
  bags: [["#C9A2FF", "#7A4DF0"], `<path d="M4 9.500h8.500V20H4zM6 9.500V8a2.200 2.200 0 0 1 4.400 0v1.500M12.500 13H20v7h-7.500M14.300 13v-1.200a2 2 0 0 1 4 0V13"/>`],
  eye: [["#A9B8CE", "#55657D"], `<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>`],
  family: [["#FFB38A", "#EC5A2B"], `<circle cx="8.500" cy="8" r="3"/><circle cx="16.500" cy="9.500" r="2.300"/><path d="M3 19c0-3.500 2.300-6 5.500-6s5.500 2.500 5.500 6M15 14.500c3.500-.8 6 1.300 6 4.500"/>`],
  shop: [["#6FE3A2", "#1F9D5B"], `<path d="M4 10.500V20h16v-9.500M3 8l1.800-4h14.400L21 8a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5"/>`],
  lock: [["#6FB4FF", "#2F6BF0"], `<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2"/>`],
  code: [["#C9A2FF", "#7A4DF0"], `<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>`],
};
export const TILE_KINDS = Object.keys(TILES);
/** One icon tile: a glossy square with a white line glyph. */
export const tile = (kind) => `<svg class="tile" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#tile-${kind}"/></svg>`;

// ---------------------------------------------------------------- the shop fronts, on 220 by 190
const SHOP = {
  ravi: { hue: ["#FFC978", "#E8801A", "#A84C08"], sign: "dal", window: ["rice", "dal", "eggs"] },
  greenleaf: { hue: ["#86E6A8", "#2AA25D", "#0F6434"], sign: "tomato", window: ["onion", "tomato", "potato"] },
  dailybake: { hue: ["#CDB4FF", "#8157EA", "#4C29AC"], sign: "bread", window: ["milk", "bread", "milk"] },
};
const shopDefs = Object.entries(SHOP).map(([kind, { hue }]) => fall(`sh-${kind}`, [[0, hue[0]], [0.5, hue[1]], [1, hue[2]]])).join("")
  + fall("sh-wall", [[0, "#FFFFFF"], [1, "#DDE1EA"]]) + fall("sh-white", [[0, "#FFFFFF"], [0.6, "#F3F5F9"], [1, "#C9CFDC"]])
  + fall("sh-inside", [[0, "#FFE9B8"], [1, "#FFC97A"]]) + fall("sh-metal", [[0, "#EEF1F6"], [0.5, "#CBD2DE"], [1, "#A6AFBF"]]) + fall("sh-glass", [[0, "#EAF4FF"], [1, "#A9CBF5"]]);

/**
 * One shop, complete: a glossy awning in its colour, its best-known thing over the door, its goods in a lit window.
 * Its shutter (.shutter) is rolled up as drawn; a page may roll it down and up again. The name is real text beside it.
 */
export function shopFront3d(kind, own = null) {
  // A shop CornerNet has no drawing for yet: its brand colour, and goods it sells ({ hue: [light, mid, deep], items }).
  const drawn = [...new Set((own?.items || []).map((code) => GOOD_BY_CODE[code]).filter(Boolean))];
  const pick = (i) => drawn[i % drawn.length] || "tomato";
  const { sign, window: goods } = SHOP[kind] || { sign: pick(0), window: [pick(0), pick(1), pick(2)] };
  const hue = `url(#sh-${kind})`;
  const stripes = Array.from({ length: 8 }, (_, i) => `<path d="M${14 + i * 24} ${i ? "62" : "70a8 8 0 0 1 8-8"}${i === 7 ? "h16a8 8 0 0 1 8 8v17" : i ? "h24v25" : "h16v25"}a12 12 0 0 1-24 0Z" fill="${i % 2 ? "url(#sh-white)" : hue}"/>`).join("");
  return `<svg class="lane-shop" viewBox="0 0 220 190" aria-hidden="true" focusable="false">${SHOP[kind] || !own ? "" : `<defs>${fall(`sh-${kind}`, [[0, own.hue[0]], [0.5, own.hue[1]], [1, own.hue[2]]])}</defs>`}
    <ellipse cx="110" cy="180" rx="96" ry="8" fill="#0B1020" opacity=".13"/>
    <rect x="24" y="44" width="172" height="136" rx="14" fill="url(#sh-wall)"/>
    <rect x="38" y="98" width="92" height="60" rx="10" fill="url(#sh-inside)"/>
    ${goods.map((name, i) => `<use href="#good-${name}" x="${42 + i * 28}" y="118" width="28" height="28"/>`).join("")}
    <rect x="38" y="145" width="92" height="7" rx="3.500" fill="#C98B45"/><path d="M50 98h22l-26 60h-8v-34Z" fill="#fff" opacity=".28"/>
    <rect x="38" y="98" width="92" height="60" rx="10" fill="none" stroke="#fff" stroke-width="5"/>
    <rect x="142" y="96" width="42" height="84" rx="10" fill="${hue}"/><rect x="149" y="104" width="28" height="42" rx="7" fill="url(#sh-glass)"/><path d="M155 104h12l-14 42h-4v-24Z" fill="#fff" opacity=".5"/><circle cx="175" cy="156" r="3.200" fill="#fff"/>
    <g class="shutter"><rect x="30" y="84" width="160" height="96" rx="8" fill="url(#sh-metal)"/><path d="${Array.from({ length: 9 }, (_, i) => `M34 ${98 + i * 9}h152`).join("")}" fill="none" stroke="#fff" stroke-width="2" stroke-opacity=".7"/><path d="${Array.from({ length: 9 }, (_, i) => `M34 ${100 + i * 9}h152`).join("")}" fill="none" stroke="#7F8AA0" stroke-width="1" stroke-opacity=".55"/><rect x="96" y="168" width="28" height="6" rx="3" fill="#7F8AA0"/></g>
    <path d="M24 84h172v16q-86 8-172 0Z" fill="#0B1020" opacity=".12"/>
    ${stripes}<path d="M22 62h176q8 0 8 8v1q-96 9-192 0v-1q0-8 8-8Z" fill="#fff" opacity=".38"/>
    <rect x="34" y="32" width="152" height="34" rx="13" fill="${hue}"/><path d="M47 35h126a10 10 0 0 1 10 9q-73 8-146 0a10 10 0 0 1 10-9Z" fill="#fff" opacity=".4"/>
    <circle cx="110" cy="33" r="25" fill="#0B1020" opacity=".14"/><circle cx="110" cy="32" r="24" fill="url(#sh-white)"/><use href="#good-${sign}" x="93" y="15" width="34" height="34"/>
  </svg>`;
}

/** Every drawing once, at the top of the page. It takes no room, and it is never `display: none` (that would drop the gradients). */
export function sprite(more = "") {
  const goods = Object.entries(GOODS);
  const tiles = Object.entries(TILES);
  return `<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>${goods.map(([, [defs]]) => defs).join("")}${shopDefs}${tiles.map(([kind, [[from, to]]]) => fall(`tl-${kind}`, [[0, from], [1, to]])).join("")}${fall("tl-shine", [[0, "#fff", 0.55], [1, "#fff", 0.04]])}${more}</defs>
    ${goods.map(([kind, [, art]]) => `<symbol id="good-${kind}" viewBox="0 0 48 48">${art}</symbol>`).join("")}
    ${tiles.map(([kind, [, glyph]]) => `<symbol id="tile-${kind}" viewBox="0 0 24 24"><rect width="24" height="24" rx="7.200" fill="url(#tl-${kind})"/><path d="M0 7.200A7.200 7.200 0 0 1 7.200 0h9.600A7.200 7.200 0 0 1 24 7.200v2.600Q12 14 0 9.800Z" fill="url(#tl-shine)"/><g transform="translate(4.300 4.300) scale(.642)" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></symbol>`).join("")}</svg>`;
}

/** The empty states' picture: a glossy shopping bag with a few of the goods looking out. */
export const EMPTY_ART = `<svg viewBox="0 0 84 84" aria-hidden="true" focusable="false">
  <use href="#good-bread" x="14" y="10" width="34" height="34"/><use href="#good-coriander" x="34" y="4" width="34" height="34"/><use href="#good-tomato" x="44" y="20" width="26" height="26"/>
  <defs><linearGradient id="bag-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DB6FF"/><stop offset="1" stop-color="#2A5FE0"/></linearGradient></defs>
  <path d="M12 36h60l-4.500 38a7 7 0 0 1-7 6H23.500a7 7 0 0 1-7-6Z" fill="url(#bag-face)"/><path d="M12 36h60l-1.200 9q-29 6-57.600 0Z" fill="#fff" opacity=".34"/>
  <path d="M31 47v4a11 11 0 0 0 22 0v-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M20 50l2.400 21" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>
</svg>`;
