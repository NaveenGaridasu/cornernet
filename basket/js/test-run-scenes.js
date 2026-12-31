// The test run told in six pictures, for someone who has never seen anything like it: one idea and one short sentence
// each. The words are the story; the drawings repeat it (they are hidden from screen readers). Every figure is one the
// example run really gives: tools/run-player-check.mjs compares them with the shops' own price lists.
// Each part arrives with a short entrance (--at is when, in ms); as written, every picture is complete.
import { good, shopFront3d, tile } from "./goods.js";

const SHOPS = [["ravi", "Rajwada"], ["greenleaf", "Green Leaf"], ["dailybake", "Daily Bake"]];
const at = (ms) => `style="--at:${ms}ms"`;
const thing = (kind, name, ms, more = "") => `<li class="in" ${at(ms)}>${good(kind)}<b>${name}</b>${more ? `<span>${more}</span>` : ""}</li>`;
const shop = (i, ms, inside = "") => `<div class="rs-shop in" data-kind="${SHOPS[i][0]}" ${at(ms)}>${shopFront3d(SHOPS[i][0])}<b>${SHOPS[i][1]}</b>${inside}</div>`;
// A shopping bag in the shop's colour, with that shop's own part of the list looking out.
const bag = (kind, goods) => `<svg class="rs-bag-art" viewBox="0 0 84 84">${goods.map((g, i) => `<use href="#good-${g}" x="${[8, 42, 25][i]}" y="${[12, 12, 2][i]}" width="34" height="34"/>`).join("")}<path d="M12 36h60l-4.5 38a7 7 0 0 1-7 6H23.5a7 7 0 0 1-7-6Z" fill="url(#sh-${kind})"/><path d="M12 36h60l-1.2 9q-29 6-57.6 0Z" fill="#fff" opacity=".34"/><path d="M31 47v4a11 11 0 0 0 22 0v-4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
const tick = `<svg class="rs-tick" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="m7 12.5 3.5 3.5L17 9"/></svg>`;

export const SCENES = [
  {
    title: "You write your shopping list.",
    line: "Type it or say it, any way you like.",
    art: `<div class="rs-paper"><p>My list</p><ul class="rs-list">${[["dal", "toor dal", "1 kg"], ["rice", "rice", "5 kg"], ["onion", "onion", "2 kg"], ["tomato", "tomato", "1 kg"], ["potato", "potato", "1 kg"], ["coriander", "coriander", "1 bunch"], ["milk", "milk", "1 litre"], ["eggs", "eggs", "6"], ["bread", "bread", "1"]].map(([k, n, q], i) => thing(k, n, 150 + i * 130, q)).join("")}</ul></div>`,
  },
  {
    title: "CornerNet asks nearby shops. You say OK first.",
    line: "Each shop sees only the things it sells, never your address.",
    art: `<div class="rs-asks">${[["ravi", ["dal", "rice", "onion", "potato", "eggs"]], ["greenleaf", ["onion", "tomato", "potato", "coriander"]], ["dailybake", ["milk", "eggs", "bread"]]].map(([kind, goods], i) => `<div class="rs-ask in" ${at(i * 140)}>${shopFront3d(kind)}<p>Ask <b>${SHOPS[i][1]}</b>?</p><div class="rs-goods">${goods.map((g) => good(g)).join("")}</div><span class="rs-ok"><i>OK</i><em class="in" ${at(900 + i * 420)}>${tick}OK</em></span></div>`).join("")}</div>`,
  },
  {
    title: "The shops send their prices.",
    line: "Onions cost less at Green Leaf. Eggs cost less at Rajwada.",
    art: `<div class="rs-prices">${[["onion", "Onions, 2 kg", [["ravi", "Rajwada", 96], ["greenleaf", "Green Leaf", 64]]], ["eggs", "6 eggs", [["ravi", "Rajwada", 42], ["dailybake", "Daily Bake", 54]]]].map(([g, name, offers], row) => `<div class="rs-price in" ${at(row * 500)}><div class="rs-what">${good(g)}<b>${name}</b></div>${offers.map(([kind, who, rupees], i) => { const best = rupees === Math.min(...offers.map((o) => o[2])); return `<div class="rs-offer${best ? " is-best" : ""} in" data-kind="${kind}" ${at(row * 500 + 300 + i * 260)}><span>${who}</span><strong>₹${rupees}</strong>${best ? `<em class="in" ${at(row * 500 + 1000)}>${tick}less</em>` : ""}</div>`; }).join("")}</div>`).join("")}</div>`,
  },
  {
    title: "CornerNet finds the cheapest mix.",
    line: "Delivery fees are counted too. No shop has coriander today, so it finds mint.",
    art: `<div class="rs-mix">${[[["dal", "dal"], ["rice", "rice"], ["eggs", "eggs"]], [["onion", "onion"], ["tomato", "tomato"], ["potato", "potato"], ["coriander", "mint"]], [["milk", "milk"], ["bread", "bread"]]].map((goods, i) => shop(i, i * 120, `<ul>${goods.map(([k, n], j) => thing(k, n, 500 + i * 420 + j * 110)).join("")}</ul>`)).join("")}</div>`,
  },
  {
    title: "You see one total.",
    line: "Nine things from three shops, with every fee included.",
    art: `<div class="rs-sum"><div class="rs-parts">${[476, 140, 132].map((rupees, i) => shop(i, i * 300, `<strong>₹${rupees}</strong>`)).join("")}</div><div class="rs-total in" ${at(1300)}><span>You pay</span><strong>₹748</strong><span>all by 7 pm</span></div></div>`,
  },
  {
    title: "You order from the shops.",
    line: "You pay each shop on its own page. No app in between takes a cut.",
    art: `<div class="rs-home">${[["ravi", "Rajwada", "by 4 pm", ["dal", "eggs", "rice"]], ["greenleaf", "Green Leaf", "by 7 pm", ["onion", "tomato", "coriander"]], ["dailybake", "Daily Bake", "by 3 pm", ["milk", "bread"]]].map(([kind, who, when, goods], i) => `<div class="rs-bag in" data-kind="${kind}" ${at(200 + i * 300)}>${bag(kind, goods)}<b>${who}</b><span>${when}</span></div>`).join("")}</div><p class="rs-done in" ${at(1300)}>${tile("ok")}<b>Shopping done</b></p>`,
  },
];
export const SCENES_NOTE = "The shops, prices and deliveries are made up for this demo.";
