#!/usr/bin/env node
// The app's own moments (motion brief, Tier 1, steps 2 to 5), run with the scripted model:
//  2. each item flies to exactly the shops whose request names it, and the counts end right;
//  3. the consent sheet puts the page behind out of focus without locking it, and only Allow sends a seal;
//  4. the asking rows: each state plays once, an unchanged row is never redrawn, and nothing loops for ever;
//  5. the Best basket waits until it is on screen, is told once, and ends complete; its frame times are traced.
// The sheet is also shown whole on two phones. Then the same visit with motion reduced: everything works and nothing moves.
// Needs the local servers and python3 tools/mock_llm.py 8091. Usage: node tools/app-motion-check.mjs [--basket URL] [--mock 8091]
// --explain runs the first visit only and says what the longest steps of the reveal were.
import { chromium } from "playwright";
import { routeScriptedModel } from "./scripted-model.mjs";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const MOCK = arg("--mock", "8091");
const FRAME_MS = 16;
let failures = 0;
const check = (ok, label, detail = "") => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && detail ? ` (${detail})` : ""}`); };
const browser = await chromium.launch();

async function visit({ reduced = false, size = { width: 1440, height: 900 } } = {}) {
  const context = await browser.newContext({ viewport: size, reducedMotion: reduced ? "reduce" : "no-preference" });
  await routeScriptedModel(context, MOCK);
  await context.addInitScript(() => {
    const log = (window.__log = { css: [], air: [], endless: new Set(), widest: 0 });
    addEventListener("animationstart", (e) => log.css.push(`${e.animationName}|${e.target.closest(".ask-row")?.className || e.target.className?.baseVal || e.target.className}`), true);
    new MutationObserver((all) => { for (const m of all) for (const n of m.addedNodes) if (n.parentNode?.matches?.(".air.is-page")) log.air.push([n.firstChild.className, n.firstChild.textContent, n.firstChild.style.getPropertyValue("--shop")]); }).observe(document, { childList: true, subtree: true });
    setInterval(() => {
      if (window.__quiet) return; // reading animations costs time, so not while frame times are traced
      for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations === Infinity) log.endless.add(`${a.animationName} on ${a.effect.target?.className}`);
      log.widest = Math.max(log.widest, document.documentElement.scrollWidth - innerWidth);
    }, 60);
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => check(false, "no page error", e.message));
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.getElementById("list").scrollIntoView({ block: "start", behavior: "instant" }));
  await page.fill("#list-pin", "560034");
  return { context, page };
}
const jump = (page, id, top = 80) => page.evaluate(([i, t]) => scrollTo({ top: document.getElementById(i).getBoundingClientRect().top + scrollY - t, behavior: "instant" }), [id, top]);
const heard = (page) => page.$$eval(".share-shop .share-count", (nodes) => nodes.map((n) => { const c = n.cloneNode(true); for (const x of c.querySelectorAll("[aria-hidden]")) x.remove(); return c.textContent; }).join(", "));
const ask = async (page) => {
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
};
const card = async (page, i) => { const c = page.locator(".ns-consent").nth(i); await c.waitFor({ timeout: 30000 }); await c.scrollIntoViewIfNeeded(); return c; };
const allIn = (page, n = 3) => page.waitForFunction((k) => document.querySelectorAll("#board-quotes :is(.is-answered, .is-corrected)").length === k, n, { timeout: 40000 });

async function fullRun() {
  const { context, page } = await visit();
  // ---- 2
  await jump(page, "list", 90);
  await page.click("#list-example");
  await page.waitForFunction(() => document.querySelectorAll("#list-parsed .chip").length === 9, null, { timeout: 8000 });
  const during = await page.evaluate(() => document.querySelectorAll(".air.is-page .air-item").length);
  const said = await heard(page);
  await page.waitForFunction(() => !document.querySelector(".air.is-page .air-item"), null, { timeout: 5000 });
  const flown = await page.evaluate(() => window.__log.air.filter(([c]) => c === "air-item").map(([, name, shop]) => `${name.toLowerCase().replace(/ /g, "-")}>${shop.match(/shop-(\w+)/)[1]}`).sort());
  const asked = await page.$$eval(".share-shop", (cards) => cards.flatMap((c) => [...c.querySelectorAll(".req-item")].map((n) => `${n.textContent.trim().split(" ")[0]}>${c.dataset.shop}`)).sort());
  check(during > 0 && flown.length === 12 && flown.join() === asked.join(), "each item flies to exactly the shops whose request names it (12 flights)", JSON.stringify({ during, flown, asked }));
  check(said === "5 items, 4 items, 3 items" && (await heard(page)) === said && (await page.$$eval(".share-count [aria-hidden]", (n) => n.length)) === 0, "the counts end at 5, 4 and 3, and a screen reader never hears less", said);

  // ---- 3
  await ask(page);
  const first = await card(page, 0);
  await page.waitForTimeout(700);
  const veil = () => page.evaluate(() => { const v = document.querySelector(".sheet-veil"); return { on: Boolean(v?.classList.contains("is-on")), hit: document.elementFromPoint(innerWidth / 2, 30)?.className !== "sheet-veil" }; });
  const waiting = await veil();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300);
  const away = await veil();
  await first.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  check(waiting.on && waiting.hit && !away.on && (await veil()).on, "the page is out of focus only while the sheet is on screen, and nothing behind it is locked", JSON.stringify({ waiting, away }));
  await page.keyboard.press("Tab"); // stays in the sheet
  await first.locator('button[data-d="allow"]').click();
  const second = await card(page, 1);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector("#theme-toggle").focus({ preventScroll: true }));
  check(!(await veil()).on, "moving focus out of the sheet brings the page back");
  await second.locator('button[data-d="allow"]').click();
  await (await card(page, 2)).locator('button[data-d="allow"]').click();
  await page.waitForTimeout(900); // the third seal is on its way
  await jump(page, "receipt", 80); // well below the board when the last answer arrives
  await allIn(page);
  await page.waitForTimeout(1200);
  const sealed = await page.evaluate(() => ({ seals: window.__log.air.filter(([c]) => c === "air-seal").length, left: document.querySelectorAll(".air.is-page > *").length, veil: document.querySelector(".sheet-veil").classList.contains("is-on"), receipt: document.querySelectorAll("#receipt-list .seal").length }));
  check(sealed.seals === 3 && sealed.receipt === 3 && sealed.left === 0 && !sealed.veil, "three times Allow sends three seals, and the page is sharp again", JSON.stringify(sealed));

  // ---- 5 (held until seen)
  await page.waitForFunction(() => !document.querySelector("#agent-app #ns-status")?.classList.contains("busy"), null, { timeout: 30000 });
  await page.waitForTimeout(2800); // turnEnded has run
  const held = await page.evaluate(() => { const w = document.getElementById("board-winner"); return { held: w.classList.contains("is-held"), text: w.querySelector(".winner-total").textContent, class: w.className }; });
  check(held.held && held.text === "₹748", "below the chat, the Best basket waits to be seen (and is already in the page as ₹748)", JSON.stringify(held));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const events = []; cdp.on("Tracing.dataCollected", ({ value }) => events.push(...value));
  const traced = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await page.evaluate(() => { window.__quiet = true; });
  await page.mouse.move(2, 2);
  await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["toplevel", "devtools.timeline", "blink.user_timing", "disabled-by-default-devtools.timeline"] } });
  await page.evaluate(() => { new MutationObserver((_, o) => { if (document.getElementById("board-winner").classList.contains("rise")) { performance.mark("reveal"); o.disconnect(); } }).observe(document.getElementById("board-winner"), { attributes: true }); });
  await jump(page, "board-winner", 70);
  await page.waitForTimeout(350);
  const mid = await page.evaluate(() => { const t = document.querySelector(".winner-total"); return { rising: document.getElementById("board-winner").classList.contains("rise"), said: t.querySelector(".roll-said")?.textContent }; });
  await page.waitForTimeout(2300);
  await cdp.send("Tracing.end"); await traced;
  await page.evaluate(() => { window.__quiet = false; });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const mark = events.find((e) => e.name === "reveal");
  const tasks = events.filter((e) => mark && e.pid === mark.pid && e.tid === mark.tid && /RunTask/.test(e.name) && e.dur && e.ts > mark.ts && e.ts < mark.ts + 2.2e6)
    .filter((e, i, all) => !all.some((o, j) => j !== i && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && (o.dur > e.dur || j < i))) // a task is traced twice, one inside the other
    .map((e) => e.dur / 1000).sort((x, y) => y - x);
  if (process.argv.includes("--explain")) for (const t of events.filter((e) => mark && e.pid === mark.pid && e.tid === mark.tid && /RunTask/.test(e.name) && e.dur > 11000 && e.ts > mark.ts - 1e5 && e.ts < mark.ts + 2.2e6)) console.log(`       +${((t.ts - mark.ts) / 1000).toFixed(0)} ms: ${(t.dur / 1000).toFixed(1)} ms = ${events.filter((e) => e.tid === t.tid && e.pid === t.pid && e.dur > 900 && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && !/RunTask/.test(e.name)).map((e) => `${e.name}${e.args?.data?.type ? `(${e.args.data.type})` : ""} ${(e.dur / 1000).toFixed(1)}`).join(", ")}`);
  check(mid.rising && mid.said === "₹748", "on screen it is revealed, and while the total rolls a screen reader finds ₹748", JSON.stringify(mid));
  const over = tasks.filter((d) => d > FRAME_MS);
  console.log(`     reveal, CPU slowed 4x: longest main-thread task ${tasks[0]?.toFixed(1)} ms, ${over.length} over ${FRAME_MS} ms`);
  check(over.length <= 1 && tasks[0] < 50, "the reveal runs smoothly (only the frame that sets it up may pass 16 ms, and none passes 50)", over.map((d) => d.toFixed(0)).join(", "));
  const complete = () => page.evaluate(() => ({ total: document.querySelector(".winner-total").textContent, part: [...document.querySelectorAll("#board-winner, #board-winner *, #board-quotes *, .basket")].filter((n) => { const r = n.getBoundingClientRect(); return getComputedStyle(n).opacity === "0" && r.bottom > 0 && r.top < innerHeight - 20; }).length, running: document.getAnimations().filter((a) => a.effect?.target?.closest?.("#board")).length }));
  const end = await complete();
  check(end.total === "₹748" && end.part === 0 && end.running === 0, "afterwards the board is complete and still", JSON.stringify(end));
  for (const top of [90, 240, 420]) { // the baskets coming in from the foot of the screen
    await jump(page, "board-baskets", 900 - top); await page.waitForTimeout(900);
    const strip = await complete();
    check(strip.part === 0 && strip.running === 0, `with ${top} px of the baskets on screen, nothing on screen is hidden or unfinished`, JSON.stringify(strip));
  }
  const rises = () => page.evaluate(() => window.__log.css.filter((x) => x.startsWith("cn-bloom")).length + "/" + window.__log.css.filter((x) => x.startsWith("shine")).length);
  const once = await rises();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(200);
  await jump(page, "board-winner", 70); await page.waitForTimeout(400);
  check((await rises()) === once && !(await page.evaluate(() => document.querySelector("#board-winner.rise"))), "it is told once: leaving and coming back does not replay it", `${once} then ${await rises()}`);

  // ---- 4 and the seals, over the whole visit
  await jump(page, "receipt", 80); await page.waitForTimeout(900);
  await jump(page, "board", 80); await page.waitForTimeout(200);
  await jump(page, "receipt", 80); await page.waitForTimeout(700);
  const log = await page.evaluate(() => ({ css: window.__log.css, endless: [...window.__log.endless], widest: window.__log.widest }));
  const n = (name) => log.css.filter((x) => x.startsWith(`${name}|`)).length;
  check(n("draw") === 3, "each answer's tick draws itself once", `${n("draw")} for 3 shops`);
  check(n("cn-stamp") === 3, "each Sent seal is stamped once", `${n("cn-stamp")} for 3 seals`);
  check(log.endless.length === 0, "nothing loops for ever, in the page or the agent panel", log.endless.join("; "));
  check(log.widest <= 0, "no flight ever widens the page", `${log.widest}px`);
  // ---- 7: the shop opens in its own tab; "Opened" arrives when the visitor is back to see it
  const [shop] = await Promise.all([context.waitForEvent("page"), page.locator('#board-baskets a[data-shop="ravi"]').click()]);
  const openedMark = () => page.evaluate(() => { const n = document.querySelector("#board-baskets .opened"); return { text: n?.textContent, moving: n ? n.getAnimations().length : -1 }; });
  const away7 = await openedMark();
  const show = (hidden) => page.evaluate((h) => { Object.defineProperty(document, "hidden", { value: h, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  await show(true); await show(false);
  const back7 = await openedMark();
  check(away7.text === "Opened" && away7.moving === 0 && back7.moving === 1 && /#cart=/.test(shop.url()), "hand-off: the shop opens in its own tab, and the Opened mark pops when you come back", JSON.stringify({ away7, back7 }));
  await context.close();
}

// A press lands everything at once; a refusal sends nothing.
async function interrupted() {
  const { context, page } = await visit();
  await jump(page, "list", 90);
  await page.click("#list-example");
  await page.waitForFunction(() => document.querySelectorAll(".air.is-page .air-item").length > 1, null, { timeout: 8000 });
  await page.mouse.click(8, 400);
  await page.keyboard.press("Shift");
  await page.waitForTimeout(150);
  const now = await page.evaluate(() => ({ air: document.querySelectorAll(".air.is-page .air-item").length, counts: [...document.querySelectorAll(".share-count")].map((x) => x.textContent).join() }));
  check(now.air === 0 && now.counts === "5 items,4 items,3 items", "a press or a key lands every item at once", JSON.stringify(now));
  await ask(page);
  await (await card(page, 0)).locator('button[data-d="decline"]').click();
  await page.waitForTimeout(500);
  const no = await page.evaluate(() => ({ seals: window.__log.air.filter(([c]) => c === "air-seal").length, row: document.querySelector("#board-quotes .ask-row").className }));
  check(no.seals === 0 && /is-declined/.test(no.row), "Decline sends no seal, and the row closes", JSON.stringify(no));
  await context.close();
}

// The last answer arrives while only the foot of the card is on screen: it is never taken away to be brought back.
async function sliver() {
  const { context, page } = await visit();
  await page.click("#list-example"); await page.keyboard.press("Shift");
  await ask(page);
  for (let i = 0; i < 3; i += 1) await (await card(page, i)).locator('button[data-d="allow"]').click();
  await page.evaluate(() => { window.__gone = 0; const look = () => { const w = document.getElementById("board-winner"); if (!w.hidden) { const r = w.getBoundingClientRect(); const strip = r.bottom - 150; scrollBy({ top: window.__placed ? 0 : strip, behavior: "instant" }); if (window.__placed && getComputedStyle(w).opacity !== "1") window.__gone += 1; } requestAnimationFrame(look); }; look(); });
  await allIn(page); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__placed = true; });
  await page.waitForTimeout(400);
  await jump(page, "board-winner", 70); await page.waitForTimeout(900);
  const gone = await page.evaluate(() => window.__gone);
  check(gone === 0, "a card already partly on screen never vanishes to be revealed", `${gone} frames`);
  await context.close();
}

async function reducedRun() {
  const { context, page } = await visit({ reduced: true });
  await page.click("#list-example");
  await page.waitForTimeout(200);
  await ask(page);
  for (let i = 0; i < 3; i += 1) await (await card(page, i)).locator('button[data-d="allow"]').click();
  await allIn(page);
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({ air: window.__log.air.length, veil: Boolean(document.querySelector(".sheet-veil")), held: document.querySelectorAll(".is-held, .rise, .is-arriving, .is-changed").length, counts: [...document.querySelectorAll(".share-count")].map((x) => x.textContent).join(), total: document.querySelector(".winner-total").textContent, faded: [...document.querySelectorAll("#board-winner, #board-winner *, .basket")].filter((n) => getComputedStyle(n).opacity === "0").length }));
  check(state.air === 0 && !state.veil && state.held === 0 && state.counts === "5 items,4 items,3 items" && state.total === "₹748" && state.faded === 0, "motion reduced: the whole visit works, complete and still", JSON.stringify(state));
  await context.close();
}

// On a phone the whole sheet fits the chat box: which shop is asking to be contacted is the first thing on it.
async function phoneSheet(size) {
  const { context, page } = await visit({ size });
  await page.click("#list-example"); await page.keyboard.press("Shift");
  await ask(page); await card(page, 0); await page.waitForTimeout(800);
  const cut = await page.evaluate(() => { const box = document.querySelector("#ns-msgs").getBoundingClientRect(), c = document.querySelector(".ns-consent").getBoundingClientRect(); return { top: Math.round(box.top - c.top), bottom: Math.round(c.bottom - box.bottom) }; });
  check(cut.top <= 0 && cut.bottom <= 0, `${size.width} px wide: the consent sheet is shown whole`, JSON.stringify(cut));
  await context.close();
}

await fullRun(); // alone, because it measures frame times
if (process.argv.includes("--explain")) { await browser.close(); process.exit(0); }
await Promise.all([interrupted(), sliver(), reducedRun(), phoneSheet({ width: 390, height: 844 }), phoneSheet({ width: 360, height: 640 })]);
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
