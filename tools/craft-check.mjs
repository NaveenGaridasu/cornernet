#!/usr/bin/env node
// Motion brief, Tier 3, in a real browser, on CornerNet and a shop:
//  10. buttons lift 1 px on a shadow under the mouse, press to 0.98, and a focus ring eases in; on touch nothing lifts;
//  11. section reveals rise 8 px;
//  12. the pictures on cards lean at most 3 px towards a mouse, never the words, and settle back;
//  13. the theme change is one 300 ms cross-fade that takes no press, also when pressed twice;
//  14. the clock ticks when it switches between demo and live time, and the button keeps the keyboard.
// Then all of it with motion reduced, by the system and by the footer's switch: it works, and nothing moves.
// Needs the local servers. Usage: node tools/craft-check.mjs [--basket http://localhost:8084] [--shop http://127.0.0.1:8082]
import { chromium } from "playwright";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback).replace(/\/$/, "");
const BASKET = arg("--basket", "http://localhost:8084");
const SHOP = arg("--shop", "http://127.0.0.1:8082");
let failures = 0;
const check = (ok, label, detail = "") => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && detail ? ` (${detail})` : ""}`); };
const browser = await chromium.launch();

async function open(url, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...options });
  await context.addInitScript(() => {
    // The page opens dark (Dec 29). These checks go from the light theme to the dark one, so start light.
    try { if (!localStorage.getItem("cornernet.theme")) localStorage.setItem("cornernet.theme", "light"); } catch { /* private mode */ }
    window.__log = { waapi: [], css: [], fades: 0 };
    const real = Element.prototype.animate;
    Element.prototype.animate = function animate(frames, timing) { window.__log.waapi.push(`${this.className}${timing?.pseudoElement || ""}`); return real.call(this, frames, timing); };
    if (document.startViewTransition) { const vt = document.startViewTransition.bind(document); document.startViewTransition = (f) => { window.__log.fades += 1; return vt(f); }; }
    addEventListener("animationstart", (e) => window.__log.css.push(e.animationName), true);
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => check(false, "no page error", e.message));
  await page.goto(url, { waitUntil: "load" });
  return { context, page };
}
const feel = (page, sel) => page.$eval(sel, (n) => { const s = getComputedStyle(n); return { translate: s.translate, scale: s.scale, shadow: s.boxShadow !== "none" }; });
const still = ({ translate, scale }) => translate === "none" && scale === "none";
const middle = async (page, sel) => { await page.locator(sel).first().evaluate((n) => n.scrollIntoView({ block: "center", behavior: "instant" })); const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };

async function buttons(name, url, list) {
  const { context, page } = await open(url);
  await page.waitForTimeout(500);
  // A keyboard arrives first: skip link, the clock's button, then the logo (a shop, whose clock is above the header since Dec 31) or the first link of the menu (CornerNet, whose clock sits with the list since Dec 31).
  for (let i = 0; i < 3; i += 1) { await page.keyboard.press("Tab"); await page.waitForTimeout(200); }
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { on: document.activeElement.className || document.activeElement.closest("nav")?.className || "", eased: window.__log.css.filter((n) => n === "cn-focus").length, style: s.outlineStyle, width: parseFloat(s.outlineWidth), offset: s.outlineOffset, seen: !/, 0\)$|transparent/.test(s.outlineColor) }; });
  check(/logo|mono-nav/.test(ring.on) && ring.eased === 3 && ring.style === "solid" && ring.width >= 2 && ring.seen, `${name}: each focus ring eases in once and is there`, JSON.stringify(ring));
  for (const sel of list) {
    const [x, y, before] = await middle(page, sel);
    await page.mouse.move(x, y); await page.waitForTimeout(200);
    const over = await feel(page, sel);
    await page.mouse.down(); await page.waitForTimeout(160);
    const down = await feel(page, sel);
    await page.mouse.move(2, 400); await page.mouse.up(); await page.waitForTimeout(250); // let go elsewhere: nothing is pressed
    const after = await page.locator(sel).first().boundingBox();
    check(over.translate === "0px -1px" && over.shadow && down.scale === "0.98" && still(await feel(page, sel)) && JSON.stringify(before) === JSON.stringify(after), `${name}: ${sel} lifts 1 px, presses to 0.98 and comes back`, JSON.stringify({ over, down }));
  }
  await context.close();
}

async function touch() {
  const { context, page } = await open(`${BASKET}/`, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.waitForTimeout(400);
  await page.tap("#hero-example"); await page.waitForTimeout(300);
  const lifted = await page.$$eval(".btn, .use-list .tile", (nodes) => nodes.filter((n) => getComputedStyle(n).translate !== "none").length);
  check(lifted === 0, "touch: nothing lifts or leans after a tap", String(lifted));
  await context.close();
}

async function reveals() {
  const { context, page } = await open(`${BASKET}/`);
  // No section waits: one that has not been reached yet is drawn in place, fully shown (since Dec 27).
  const waiting = await page.$$eval(".reveal:not(.is-in)", (nodes) => [...new Set(nodes.map((n) => `${getComputedStyle(n).translate} ${getComputedStyle(n).opacity}`))].join());
  check(waiting === "none 1", "reveals: a section not yet reached is drawn in place and fully shown", waiting);
  await context.close();
}

async function depth(name, url, card, picture, options) {
  const { context, page } = await open(url, options);
  await page.waitForTimeout(400);
  await page.locator(card).first().evaluate((n) => n.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(900);
  const b = await page.locator(card).first().boundingBox();
  const words = () => page.$eval(card, (n) => [...n.querySelectorAll("h3, b, p")].map((x) => { const r = x.getBoundingClientRect(); return `${r.x},${r.y}`; }).join("|"));
  const at = () => page.$eval(`${card} ${picture}`, (n) => getComputedStyle(n).translate);
  const before = await words();
  await page.mouse.move(b.x + 12, b.y + 12); await page.waitForTimeout(400);
  const corner = await at();
  await page.mouse.move(b.x + b.width - 12, b.y + b.height - 12); await page.waitForTimeout(400);
  const other = await at();
  const same = (await words()) === before;
  await page.mouse.move(2, 2); await page.waitForTimeout(400);
  const gone = await at();
  const away = [...corner.split(" "), ...other.split(" ")].map(parseFloat);
  if (options) check(corner === "none" && other === "none", `${name}: motion reduced, the pictures stay put`, `${corner} / ${other}`);
  else check(away.length === 4 && away.every((v) => Math.abs(v) <= 3 && Math.abs(v) >= 2) && away[0] < 0 && away[2] > 0 && same && gone === "none", `${name}: the picture leans up to 3 px towards the pointer, the words stay, and it settles back`, JSON.stringify({ corner, other, same, gone }));
  await context.close();
}

async function theme() {
  const { context, page } = await open(`${BASKET}/`);
  await page.waitForTimeout(600);
  const says = () => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, label: document.getElementById("theme-toggle").getAttribute("aria-label"), wears: document.documentElement.classList.contains("is-theming"), paper: getComputedStyle(document.body).backgroundColor, y: Math.round(scrollY) }));
  const light = await says();
  // Watch from inside the page, frame by frame, so a busy machine cannot miss the fade.
  await page.evaluate(() => {
    window.__fade = [];
    const watch = () => {
      const now = document.getAnimations().filter((a) => /view-transition-(old|new)\(root\)/.test(a.effect?.pseudoElement || "")).map((a) => a.effect.getComputedTiming().duration);
      if (now.length > window.__fade.length) window.__fade = now;
      if (performance.now() < window.__until) requestAnimationFrame(watch);
    };
    window.__until = performance.now() + 4000;
    requestAnimationFrame(watch);
  });
  await page.click("#theme-toggle");
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-theming"), null, { timeout: 4000 }).catch(() => {});
  const fade = await page.evaluate(() => { window.__until = 0; return window.__fade; });
  const dark = await says();
  check(fade.length >= 2 && fade.every((d) => d === 300), "theme: the old and new colours cross in 300 ms", fade.join());
  check(light.theme === "light" && dark.theme === "dark" && dark.label === "Switch to the light theme" && !dark.wears && dark.paper !== light.paper && dark.y === light.y, "theme: dark is on, named and at rest", JSON.stringify(dark));
  // Pressed twice, quickly: each press counts, and the page is left clean.
  await page.click("#theme-toggle"); await page.waitForTimeout(80);
  await page.click("#theme-toggle");
  await page.waitForFunction(() => !document.documentElement.classList.contains("is-theming"), null, { timeout: 4000 }).catch(() => {});
  const twice = await says();
  check(twice.theme === "dark" && !twice.wears && (await page.evaluate(() => window.__log.fades)) === 3, "theme: a second press during the fade counts, and nothing is left behind", JSON.stringify(twice));
  await context.close();
}

async function clock(name, url) {
  const { context, page } = await open(url);
  await page.waitForTimeout(400);
  await page.locator(".clock-toggle").focus();
  await page.evaluate(() => { window.__log.waapi.length = 0; });
  const read = () => page.evaluate(() => ({ text: document.querySelector(".clock-text b").textContent, button: document.querySelector(".clock-toggle").textContent, focus: document.activeElement.className, ticks: window.__log.waapi.filter((c) => /^clock/.test(c)).join() }));
  await page.keyboard.press("Enter"); await page.waitForTimeout(500);
  const live = await read();
  await page.keyboard.press("Enter"); await page.waitForTimeout(500);
  const demo = await read();
  check(/^Real time: /.test(live.text) && live.button === "Use demo time" && live.ticks === "clock-text,clock::before", `${name}: switching to live time ticks once`, JSON.stringify(live));
  check(demo.text === "Demo set to Saturday 2 pm" && live.focus === "clock-toggle" && demo.focus === "clock-toggle", `${name}: and back, with the keyboard still on the button`, JSON.stringify(demo));
  await context.close();
}

async function reduced(name, options, prepare = async () => {}) {
  const { context, page } = await open(`${BASKET}/`, options);
  await prepare(page);
  await page.evaluate(() => { window.__log.waapi.length = 0; window.__log.fades = 0; });
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.click("#theme-toggle"); await page.click(".clock-toggle");
  const [x, y] = await middle(page, "#hero-example");
  await page.mouse.move(x, y); await page.waitForTimeout(80);
  const over = await feel(page, "#hero-example");
  await page.mouse.down(); await page.waitForTimeout(60);
  const down = await feel(page, "#hero-example");
  await page.mouse.move(2, 400); await page.mouse.up();
  const got = await page.evaluate(() => ({ moves: window.__log.waapi.length, fades: window.__log.fades, theme: document.documentElement.dataset.theme, clock: document.querySelector(".clock-text b").textContent.slice(0, 9) }));
  check(got.moves === 0 && got.fades === 0 && got.theme === "dark" && got.clock === "Real time" && still(over) && still(down), `${name}: theme, clock and buttons work and nothing moves`, JSON.stringify({ ...got, over, down }));
  await context.close();
}

await Promise.all([
  buttons("CornerNet", `${BASKET}/`, ["#hero-example", ".nav-cta", "#voice-mic", "#voice-type-row"]),
  buttons("shop", `${SHOP}/`, [".hero-actions .btn-primary", ".hero-actions .btn-quiet", "#product-grid .add", "#delivery-form .btn"]),
  touch(), reveals(), theme(),
]);
await Promise.all([
  depth("use tiles", `${BASKET}/`, ".use-list li", ".tile"),
  depth("shop cards", `${BASKET}/`, "#partner-list .partner", ".av"),
  depth("products", `${SHOP}/`, "#product-grid .product", ".product-art svg"),
  depth("use tiles", `${BASKET}/`, ".use-list li", ".tile", { reducedMotion: "reduce" }),
  clock("CornerNet", `${BASKET}/`), clock("shop", `${SHOP}/`),
]);
await reduced("system reduces motion", { reducedMotion: "reduce" });
await reduced("Reduce motion switch", {}, (page) => page.$eval("[data-motion-toggle]", (n) => n.click()));
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
