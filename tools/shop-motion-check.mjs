#!/usr/bin/env node
// Motion brief, Tier 2, steps 6 to 8, in a real browser:
//  6. the two receipts print a line at a time, once; pointing at a line lights its match and moves nothing;
//  7. a basket handed over from CornerNet: one cross-fade to the cart, its items settle in, and all of it is there
//     (the "Opened" mark waiting back on CornerNet is in tools/app-motion-check.mjs);
//  8. the shops: Add turns into the stepper and back, the count bumps, the free-delivery bar fills from where you last
//     saw it with one pulse, the order prints once with its stamp, and a keyboard keeps its place. Frame times traced.
// Then all of it with motion reduced: complete at once, and still.
// Needs the local servers. Usage: node tools/shop-motion-check.mjs [--basket http://localhost:8084] [--shops 8081,8082,8083]
import { chromium } from "playwright";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const [RAVI, GREEN] = arg("--shops", "8081,8082,8083").split(",").map((p) => (/^http/.test(p) ? p.replace(/\/$/, "") : `http://127.0.0.1:${p}`));
const CART = "#cart=toor-dal:1kg,rice:5kg,eggs:x6";
let failures = 0;
const check = (ok, label, detail = "") => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && detail ? ` (${detail})` : ""}`); };
const browser = await chromium.launch();

async function open(url, { reduced = false, size = { width: 1280, height: 860 } } = {}) {
  const context = await browser.newContext({ viewport: size, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.addInitScript(() => {
    const log = (window.__log = { waapi: [], css: [], endless: new Set(), fades: 0 });
    const real = Element.prototype.animate;
    Element.prototype.animate = function animate(frames, timing) { log.waapi.push(`${this.className || this.tagName}`); return real.call(this, frames, timing); };
    if (document.startViewTransition) { const vt = document.startViewTransition.bind(document); document.startViewTransition = (f) => { log.fades += 1; return vt(f); }; }
    addEventListener("animationstart", (e) => log.css.push(`${e.animationName}|${e.target.className}`), true);
    setInterval(() => { if (window.__quiet) return; for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations === Infinity) log.endless.add(a.animationName); }, 80);
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => check(false, "no page error", e.message));
  await page.goto(url, { waitUntil: "load" });
  // Over a network the page goes on starting up after "load" (fonts, the assistant finding its files) and lays itself out
  // again when they arrive: that is loading, not the motion measured here. Wait until the network has gone quiet.
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}
const count = (page, name) => page.evaluate((n) => window.__log.waapi.filter((c) => c === n || c.startsWith(`${n} `)).length, name);
const still = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === "running"), null, { timeout: 6000 });
const hidden = (page, scope) => page.$$eval(`${scope}, ${scope} *`, (nodes) => nodes.filter((n) => n.offsetParent && getComputedStyle(n).opacity === "0").length);
const jump = (page, sel, top = 100) => page.evaluate(([s, t]) => scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY - t, behavior: "instant" }), [sel, top]);
async function order(page) {
  await page.locator("#slot-list input").first().check();
  for (const [id, value] of [["name", "Test Visitor"], ["phone", "9876543210"], ["address", "1 Test Street"], ["pin", "560034"]]) await page.fill(`#order-${id}`, value);
}

async function receipts() {
  const { context, page } = await open(`${BASKET}/`);
  await page.waitForTimeout(400);
  await jump(page, ".split-grid", 120);
  // The two receipts are complete the moment they are on screen. They used to print a line at a time and stamp
  // last, which left lines blank for up to 1.5 s after a fast scroll (step B of the judge QA plan, Dec 27).
  const dimNow = await page.$$eval(".split-grid, .split-grid *", (nodes) => nodes.filter((n) => n.offsetParent && Number(getComputedStyle(n).opacity) < 0.4).length);
  await page.waitForTimeout(300);
  await still(page);
  const late = await page.evaluate(() => window.__log.css.filter((c) => c.startsWith("cn-print|") || c.startsWith("cn-pop|rcpt-stamp")).length);
  check(dimNow === 0 && late === 0 && (await hidden(page, ".split-grid")) === 0, "receipts: both are complete the moment they are on screen; no line prints in late", `${dimNow} see-through on arrival, ${late} late arrivals`);
  const rects = () => page.$$eval(".split-grid :is(li, b, li > span)", (n) => n.map((x) => { const r = x.getBoundingClientRect(); return `${r.x.toFixed(1)},${r.y.toFixed(1)},${r.width.toFixed(1)}`; }).join("|"));
  const before = await rects();
  await page.hover('.rcpt-old li[data-link="veg"]');
  await page.waitForTimeout(300);
  const lit = await page.$$eval(".split-grid li", (n) => n.filter((x) => getComputedStyle(x, "::after").opacity === "1").map((x) => x.dataset.link));
  check(lit.join() === "veg,veg tomato", "receipts: pointing at a line lights it and its match, nothing else", lit.join());
  check((await rects()) === before && !(await page.$$eval(".rcpt *", (n) => n.some((x) => /line-through/.test(getComputedStyle(x).textDecorationLine)))), "receipts: nothing shifts, and no line crosses the text");
  await context.close();
}

async function handoff(size) {
  const phone = size.width < 600;
  const { context, page } = await open(`${RAVI}/${CART}`, { size });
  const label = phone ? "hand-off, phone" : "hand-off";
  await page.waitForFunction(() => document.querySelectorAll("#cart-lines .cart-line").length === 3, null, { timeout: 5000 });
  await page.waitForTimeout(1300);
  const got = await page.evaluate(() => ({ fades: window.__log.fades, top: Math.round(document.getElementById("cart").getBoundingClientRect().top), clear: document.getElementById("cart-heading").getBoundingClientRect().top - document.querySelector(".topbar").getBoundingClientRect().bottom, total: document.querySelector("#cart-receipt dd.receipt-total").textContent, wide: document.documentElement.scrollWidth - innerWidth }));
  check(got.fades === 1 && Math.abs(got.top) < 120 && got.clear >= 0 && got.total === "₹476" && got.wide <= 0, `${label}: one cross-fade straight to "Your cart", clear of the header, ₹476`, JSON.stringify(got));
  await still(page);
  check((await count(page, "cart-line")) === 3 && (await hidden(page, "#cart-lines")) === 0, `${label}: each item settles once and all are there`);
  const seen = await page.evaluate(() => window.__log.css.filter((c) => c.startsWith("cn-ring")).length);
  await page.locator("#slot-list input").first().check(); // redraws the cart
  await page.waitForTimeout(300);
  check((await count(page, "cart-line")) === 3 && (await page.evaluate(() => window.__log.css.filter((c) => c.startsWith("cn-ring")).length)) === seen, `${label}: a redraw replays nothing`);
  if (!phone) check(seen === 1, "free delivery: one pulse", String(seen));

  await order(page);
  await page.click("#order-submit");
  await page.waitForFunction(() => !document.getElementById("order-result").hidden);
  const placed = await page.textContent("#order-result");
  await page.waitForTimeout(1200); // the glide to it is over
  const mid = await page.evaluate(() => ({ top: document.getElementById("order-result").getBoundingClientRect().top - document.querySelector(".topbar").getBoundingClientRect().bottom, focus: document.activeElement.id }));
  check(/Order placed · 2–4 pm/.test(placed) && /₹476/.test(placed) && mid.focus === "order-result" && mid.top >= 0 && mid.top < 400, `${label}: the order is all in the page at once, clear of the header, stamped "Order placed · 2–4 pm"`, JSON.stringify(mid));
  await still(page);
  check((await hidden(page, "#order-result")) === 0 && (await count(page, "order-stamp")) === 1, `${label}: it prints once and ends complete`);
  await page.evaluate(() => document.querySelector("#product-grid .add").click());
  await page.waitForTimeout(200);
  check((await count(page, "order-stamp")) === 1 && (await page.isVisible("#order-result")), `${label}: adding something else afterwards does not print it again`);
  check((await page.evaluate(() => [...window.__log.endless])).length === 0, `${label}: nothing loops for ever`);
  await context.close();
}

async function add() {
  const { context, page } = await open(`${GREEN}/`);
  await jump(page, "#prices", 60);
  await page.locator("#product-grid .add").first().focus();
  const code = await page.evaluate(() => document.activeElement.dataset.product);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => { window.__quiet = true; });
  const events = []; cdp.on("Tracing.dataCollected", ({ value }) => events.push(...value));
  const traced = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["toplevel", "devtools.timeline", "blink.user_timing", "disabled-by-default-devtools.timeline"] } });
  await page.evaluate(() => { document.addEventListener("click", () => performance.mark("added"), { capture: true, once: true }); });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1300);
  await cdp.send("Tracing.end"); await traced;
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.evaluate(() => { window.__quiet = false; });
  const mark = events.find((e) => e.name === "added");
  const tasks = events.filter((e) => mark && e.pid === mark.pid && e.tid === mark.tid && /RunTask/.test(e.name) && e.dur && e.ts > mark.ts + 3e4 && e.ts < mark.ts + 1.2e6).map((e) => e.dur / 1000).sort((x, y) => y - x);
  const press = events.filter((e) => mark && e.pid === mark.pid && e.tid === mark.tid && /RunTask/.test(e.name) && e.dur && e.ts <= mark.ts && e.ts + e.dur >= mark.ts)[0];
  console.log(`     Add, CPU slowed 4x: the press itself ${(press?.dur / 1000).toFixed(0)} ms, then the longest step ${tasks[0]?.toFixed(1)} ms, ${tasks.filter((d) => d > 16).length} over 16 ms`);
  check(tasks[0] < 50 && tasks.filter((d) => d > 16).length <= 1, "Add: the flight and the fold run smoothly after the press");
  const now = await page.evaluate(() => ({ product: document.activeElement.dataset.product, delta: document.activeElement.dataset.delta, step: document.querySelector("#product-grid .step-count").textContent, badge: document.getElementById("cart-badge").textContent, folds: document.querySelectorAll(".add-fold, .fly-ghost").length }));
  check(now.product === code && now.delta === "1" && now.step === "1" && /^1 · ₹/.test(now.badge) && now.folds === 0, "Add: becomes − 1 +, the cart says 1, and the keyboard is on +", JSON.stringify(now));
  check((await count(page, "add-fold")) === 2 && (await count(page, "nav-cta")) === 1, "Add: folds once, and the cart's count bumps when the picture lands");
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Enter"); await page.waitForTimeout(400);
  const back = await page.evaluate(() => ({ text: document.activeElement.textContent, product: document.activeElement.dataset.product, badge: document.getElementById("cart-badge").textContent }));
  check(back.text === "Add" && back.product === code && back.badge === "Cart", "−: the last one out opens back into Add, still under the keyboard", JSON.stringify(back));

  // Out of sight, the bar waits: it fills when you come to the cart, from empty, with one pulse, and never again.
  const pulses = () => page.evaluate(() => window.__log.css.filter((c) => c.startsWith("cn-ring")).length);
  for (let i = 0; i < 4; i += 1) await page.evaluate((k) => document.querySelectorAll("#product-grid .add")[k ? 0 : 0].click(), i);
  await page.waitForTimeout(900);
  const waiting = await pulses();
  await jump(page, "#cart", 60); await page.waitForTimeout(1300);
  const filled = await page.evaluate(() => ({ unlocked: Boolean(document.querySelector(".progress.is-unlocked")), at: document.querySelector(".progress-fill").style.transform }));
  const once = await pulses();
  await page.locator("#cart-lines .step").nth(1).click(); await page.waitForTimeout(900);
  check(waiting === 0 && filled.unlocked && filled.at === "translateX(0%)" && once === 1 && (await pulses()) === 1, "free delivery: the bar fills when you reach the cart, pulses once, and not again", JSON.stringify({ waiting, filled, once }));
  await context.close();
}

async function phoneAdd() {
  const { context, page } = await open(`${GREEN}/`, { size: { width: 390, height: 844 } });
  await jump(page, "#product-grid", 130);
  await page.locator("#product-grid .add").first().click();
  await page.waitForTimeout(1000);
  await page.locator("#product-grid .add").first().click();
  await page.waitForTimeout(1000);
  const got = await page.evaluate(() => ({ bar: document.querySelector("#cart-bar small").textContent, bumps: window.__log.waapi.filter((c) => c === "B").length, wide: document.documentElement.scrollWidth - innerWidth }));
  check(/^2 items/.test(got.bar) && got.bumps === 2 && got.wide <= 0, "phone: the picture lands in the bar at the foot of the screen, and its total bumps", JSON.stringify(got));
  await context.close();
}

async function reduced() {
  const { context, page } = await open(`${RAVI}/${CART}`, { reduced: true });
  await page.waitForTimeout(300);
  await order(page);
  await page.click("#order-submit");
  await page.evaluate(() => document.querySelector("#product-grid .add").click());
  await page.waitForTimeout(100);
  const got = await page.evaluate(() => ({ moves: window.__log.waapi.length, fades: window.__log.fades, order: /Order placed · 2–4 pm/.test(document.getElementById("order-result").textContent), cart: document.querySelectorAll(".cart-line").length, fill: document.querySelector(".progress-fill").style.transform }));
  check(got.moves === 0 && got.fades === 0 && got.order && got.cart === 1 && /translateX/.test(got.fill) && (await hidden(page, "#order-result")) === 0, "motion reduced: hand-off, order and Add all work, complete and still", JSON.stringify(got));
  await context.close();
}

await add(); // alone, because it measures frame times
await Promise.all([receipts(), handoff({ width: 1280, height: 860 }), handoff({ width: 390, height: 844 }), phoneAdd(), reduced()]);
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
