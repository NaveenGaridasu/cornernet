#!/usr/bin/env node
// Judge QA, Phase 1, the "Errors" row: what the page says and does when things go wrong,
// on the no-key run, in Chromium, Firefox or WebKit.
//
// Cases: one shop declined, every shop declined, one shop offline, one shop's bridge page
// offline, the whole network offline, an empty list, a gibberish list, a 60-item list, items no shop sells, a PIN
// outside the area, a malformed PIN, a "need it by" time in the past, double-click on
// every button, Back mid-flow, reload mid-flow.
//
// For each case it records the exact words on the page, whether anything is still
// "asking" 60 seconds later, the totals against a recompute from shops/*.config.json,
// and every console and page error. It changes nothing on any site.
//
// Usage:
//   node tools/judge-errors.mjs --browser chromium|firefox|webkit [--env prod|local]
//                               [--case declined,offline,...] [--json out.json] [--no-shots]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as playwright from "playwright";
import { ITEMS, ITEM_BY_CODE } from "../shop-kit/js/item-vocabulary.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(name); return i === -1 ? fallback : args[i + 1]; };
const BROWSER = flag("--browser", "chromium");
const ENV = flag("--env", "prod");
const ONLY = (flag("--case", "") || "").split(",").filter(Boolean);
const JSON_OUT = flag("--json", null);
const SHOTS = !args.includes("--no-shots");
const STUCK_MS = Number(flag("--stuck-ms", 60000));
const origins = JSON.parse(readFileSync(path.join(root, "deploy.config.json"), "utf8"))[ENV];
if (!origins || !playwright[BROWSER]?.launch) { console.error("Use --env prod|local and --browser chromium|firefox|webkit"); process.exit(2); }
// localhost for the local build: service workers need a secure context, which [::1] is too, but one spelling keeps storage in one place.
const BASKET = origins.cornernet;
const shotDir = path.join(root, "qa", "judge", "before", "errors");
if (SHOTS) mkdirSync(shotDir, { recursive: true });

// ---------------------------------------------------------------- recompute (own arithmetic)

const SHOP_IDS = ["ravi", "greenleaf", "dailybake"];
const SHOPS = Object.fromEntries(SHOP_IDS.map((id) => [id, JSON.parse(readFileSync(path.join(root, "shops", `${id}.config.json`), "utf8")).data]));
const NAME = Object.fromEntries(SHOP_IDS.map((id) => [id, SHOPS[id].name]));
const rs = (paise) => `₹${Math.floor(paise / 100).toLocaleString("en-IN")}${paise % 100 ? "." + String(paise % 100).padStart(2, "0") : ""}`;
const toBase = (qty, unit, baseUnit) => (baseUnit === "kg" ? (unit === "g" ? qty / 1000 : qty) : baseUnit === "l" ? (unit === "ml" ? qty / 1000 : qty) : qty);
const mins = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

function bestPack(shopId, item, base) {
  let best = null;
  for (const p of SHOPS[shopId].products.filter((q) => q.item === item && q.stock !== "out")) {
    const packBase = toBase(p.pack, p.unit, ITEM_BY_CODE[item].baseUnit);
    const count = Math.ceil(base / packBase - 1e-9);
    if (!best || count * p.price < best.cost || (count * p.price === best.cost && count * packBase < best.covers)) best = { cost: count * p.price, covers: count * packBase };
  }
  return best;
}
function lastSlotEnd(shopId, now, needBy) {
  const s = SHOPS[shopId].delivery.slots;
  let list;
  if (Array.isArray(s)) list = s.filter((x) => !x.nextDay && mins(x.start) >= mins(now)).map((x) => mins(x.end));
  else { list = []; let start = Math.max(Math.ceil((mins(now) + s.leadMinutes) / s.every) * s.every, mins(s.from)); while (list.length < 6 && start + s.every <= mins(s.to)) { list.push(start + s.every); start += s.every; } }
  return list.find((end) => !needBy || end <= mins(needBy)) ?? null;
}
/**
 * The cheapest way to buy `list` ([{item, base}]) from the shops in `open`, with every fee.
 * Returns {total, shops, covered, uncovered, baskets: {shop: total}}, or null when nothing can be bought.
 */
function expectedSplit(list, open, { now = "14:00", needBy = "19:00", sentTo = null } = {}) {
  const asked = (id, item) => !sentTo || (sentTo[id] || []).includes(item);
  const options = list.map((w) => {
    const direct = open.filter((id) => asked(id, w.item) && bestPack(id, w.item, w.base)).map((id) => ({ shop: id, item: w.item, cost: bestPack(id, w.item, w.base).cost }));
    if (direct.length) return direct;
    // Out everywhere it is stocked: a shop's own substitute, if it has one in stock.
    return open.filter((id) => asked(id, w.item) && SHOPS[id].products.some((p) => p.item === w.item)).flatMap((id) => (SHOPS[id].substitutions?.[w.item] || []).filter((alt) => bestPack(id, alt, w.base)).map((alt) => ({ shop: id, item: alt, cost: bestPack(id, alt, w.base).cost })));
  });
  const covered = options.filter((o) => o.length);
  if (!covered.length) return null;
  let best = null;
  const walk = (i, picks) => {
    if (i === covered.length) {
      const baskets = {};
      let total = 0;
      let late = 0;
      for (const id of open.filter((shop) => picks.some((p) => p.shop === shop))) {
        const d = SHOPS[id].delivery;
        const items = picks.filter((p) => p.shop === id).reduce((s, p) => s + p.cost, 0);
        const topUp = d.minimumOrder && items < d.minimumOrder ? d.minimumOrder - items : 0;
        const fee = d.freeOver && items + topUp >= d.freeOver ? 0 : d.fee;
        baskets[id] = items + topUp + fee + (d.packing || 0);
        total += baskets[id];
        if (needBy && lastSlotEnd(id, now, needBy) === null) late = 1;
      }
      const score = [late, total, Object.keys(baskets).length];
      if (!best || score[0] < best.score[0] || (score[0] === best.score[0] && (score[1] < best.score[1] || (score[1] === best.score[1] && score[2] < best.score[2])))) best = { score, total, baskets, shops: Object.keys(baskets).length, late: Boolean(late) };
      return;
    }
    for (const o of covered[i]) walk(i + 1, [...picks, o]);
  };
  walk(0, []);
  return { ...best, covered: covered.length, uncovered: list.filter((_, i) => !options[i].length).map((w) => w.item) };
}
const EXAMPLE = [["toor-dal", 1], ["rice", 5], ["onion", 2], ["tomato", 1], ["potato", 1], ["coriander", 1], ["milk", 1], ["eggs", 6], ["bread", 1]].map(([item, base]) => ({ item, base }));

// ---------------------------------------------------------------- page helpers

const browser = await playwright[BROWSER].launch();
const results = [];

async function openCase(name, { offlineShop = null, beforeLoad = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
  const log = { console: [], page: [], failed: [] };
  const page = await context.newPage();
  const hook = (p) => {
    p.on("pageerror", (e) => log.page.push(e.message));
    p.on("console", (m) => { if (m.type() === "error") log.console.push(m.text().slice(0, 300)); });
    p.on("requestfailed", (r) => log.failed.push(`${r.url().slice(0, 120)} (${r.failure()?.errorText || "failed"})`));
  };
  hook(page);
  context.on("page", (p) => { if (p !== page) hook(p); });
  // Which shop sites this browser has asked for anything, in order.
  const contacted = [];
  context.on("request", (r) => { try { const o = new URL(r.url()).origin; const id = SHOP_IDS.find((k) => origins[k] === o); if (id && !contacted.includes(id)) contacted.push(id); } catch { /* not a URL */ } });
  if (beforeLoad) await beforeLoad(context, page);
  await page.goto(`${BASKET}/`, { waitUntil: "load" });
  await page.waitForSelector("#demo-clock[data-mounted] b", { timeout: 30000 });
  await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
  if (offlineShop) await context.route(`${origins[offlineShop]}/**`, (route) => route.abort("connectionrefused"));
  await page.waitForTimeout(600);
  return { name, context, page, log, contacted, steps: [], shots: [] };
}

/** Everything a shopper can read that matters for an error case, in the page's exact words. */
const snap = (page) => page.evaluate(() => {
  const t = (n) => (n ? n.innerText.replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim() : "");
  const shown = (n) => Boolean(n && !n.hidden && n.getClientRects().length);
  const q = (sel) => document.querySelector(sel);
  const rows = [...document.querySelectorAll("#board-quotes .ask-row")].map((n) => ({ cls: n.className.replace("ask-row ", ""), text: t(n).replace(/\n/g, " | ") }));
  return {
    url: location.href,
    status: t(q("#assistant-status")),
    listText: q("#list-text")?.value ?? null,
    listError: shown(q("#list-error")) ? t(q("#list-error")) : "",
    listUnknown: shown(q("#list-unknown")) ? t(q("#list-unknown")) : "",
    chips: [...document.querySelectorAll("#list-parsed .chip, #list-parsed li, #list-parsed [data-item]")].length,
    parsed: t(q("#list-parsed")).replace(/\n/g, " | ").slice(0, 1500),
    pin: q("#list-pin")?.value ?? null, pinInvalid: q("#list-pin")?.getAttribute("aria-invalid") || "", needBy: q("#list-needby")?.value ?? null,
    privacyCount: t(q("#privacy-count")),
    shareRequests: [...document.querySelectorAll("#share-shops .share-request")].map((n) => t(n)),
    shareShops: t(q("#share-shops")).replace(/\n/g, " | ").slice(0, 1200),
    turnActive: q(".ns-inputbar")?.dataset.turnActive ?? null,
    userMessages: [...document.querySelectorAll("#ns-msgs .ns-msg.user")].map((n) => t(n)),
    botMessages: [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].map((n) => t(n)),
    consentCards: [...document.querySelectorAll(".ns-consent")].map((n) => ({ text: t(n).replace(/\n/g, " | ").slice(0, 260), open: [...n.querySelectorAll("button")].some((b) => !b.disabled && b.getClientRects().length) })),
    rows,
    asking: rows.filter((r) => /is-asking/.test(r.cls)).length,
    waiting: rows.filter((r) => /is-waiting/.test(r.cls)).length,
    busy: [...document.querySelectorAll('[aria-busy="true"], [class*="spinner"], [class*="loading"], .ns-typing, .ns-thinking')].filter((n) => n.getClientRects().length).map((n) => n.className || n.tagName).slice(0, 5),
    winnerShown: shown(q("#board-winner")),
    winnerTotal: shown(q("#board-winner")) ? t(q(".winner-total")) : "",
    winnerBadge: shown(q("#board-winner")) ? t(q(".winner-badge")) : "",
    winnerBadges: shown(q("#board-winner")) ? [...document.querySelectorAll(".winner-badges > *")].map((n) => t(n)) : [],
    winnerWhy: shown(q("#board-winner")) ? t(q(".winner-why")) : "",
    winnerWithout: [...document.querySelectorAll(".winner-without")].map((n) => t(n)),
    winnerFacts: shown(q("#board-winner")) ? Object.fromEntries([...document.querySelectorAll(".winner-facts dt")].map((dt) => [t(dt), t(dt.nextElementSibling)])) : {},
    options: [...document.querySelectorAll("#board-options .tab")].map((n) => t(n)),
    baskets: [...document.querySelectorAll("#board-baskets .basket")].map((n) => ({
      shop: t(n.querySelector(".basket-shop")).replace(/^.\n?/, ""), lines: [...n.querySelectorAll(".line")].map((li) => ({ name: t(li.querySelector(".line-name")), meta: t(li.querySelector(".line-meta")), amount: t(li.querySelector(".line-amount")), why: t(li.querySelector(".line-why")) })),
      receipt: Object.fromEntries([...n.querySelectorAll("dl.receipt dt")].map((dt) => [t(dt), t(dt.nextElementSibling)])), href: n.querySelector("a.btn")?.getAttribute("href") || "", warn: [...n.querySelectorAll(".offer-warn, .basket-warn, .pill-danger, .pill-warn")].map((w) => t(w)),
    })),
    altsSummary: t(q("#board-alts-summary")),
    boardEmpty: shown(q("#board-winner")) ? "" : t(q("#board")).replace(/\n/g, " | ").slice(0, 700),
    receiptEntries: document.querySelectorAll("#receipt-list > *").length,
    buttons: [...document.querySelectorAll("#board button, #board a.btn, #board summary")].filter((n) => n.getClientRects().length).map((n) => t(n).replace(/\n/g, " ")),
  };
});

const paise = (text) => { const m = /₹([\d,]+)(?:\.(\d\d))?/.exec(text || ""); return m ? Number(m[1].replace(/,/g, "")) * 100 + Number(m[2] || 0) : null; };

/** Is every total on the board what the lines and fees add up to, and what the recompute says? */
function totals(state, expected) {
  const notes = [];
  let ok = true;
  if (!state.winnerShown) return { ok: expected === null, shown: "(no basket shown)", expected: expected ? rs(expected.total) : "(none)", notes: expected ? ["a basket was expected"] : [] };
  let sum = 0;
  for (const b of state.baskets) {
    const lines = b.lines.reduce((s, l) => s + (paise(l.amount) || 0), 0);
    const fee = paise(b.receipt.Delivery) || 0;
    const packing = paise(b.receipt.Packing) || 0;
    const topUp = paise(b.receipt["Top-up to the minimum"] || b.receipt["Top-up"] || Object.entries(b.receipt).find(([k]) => /top.?up|minimum/i.test(k))?.[1]) || 0;
    const total = paise(b.receipt.Total);
    if (paise(b.receipt.Items) !== lines) { ok = false; notes.push(`${b.shop}: lines add up to ${rs(lines)}, Items says ${b.receipt.Items}`); }
    if (lines + fee + packing + topUp !== total) { ok = false; notes.push(`${b.shop}: ${rs(lines)} + delivery ${rs(fee)} + packing ${rs(packing)}${topUp ? ` + top-up ${rs(topUp)}` : ""} is not the Total ${b.receipt.Total}`); }
    sum += total || 0;
  }
  const shownTotal = paise(state.winnerTotal);
  if (sum !== shownTotal) { ok = false; notes.push(`baskets add up to ${rs(sum)}, the board says ${state.winnerTotal}`); }
  if (expected && expected.total !== shownTotal) { ok = false; notes.push(`recomputed ${rs(expected.total)}, the board says ${state.winnerTotal}`); }
  if (!expected) { ok = false; notes.push("no basket was expected"); }
  return { ok, shown: state.winnerTotal, expected: expected ? rs(expected.total) : "(none)", notes };
}

async function shot(c, label) {
  if (!SHOTS) return;
  const file = path.join(shotDir, `${BROWSER}-${c.name}-${label}.png`);
  try { await c.page.screenshot({ path: file }); c.shots.push(path.relative(root, file)); } catch (e) { c.steps.push(`screenshot ${label} failed: ${e.message.split("\n")[0]}`); }
}
async function showBoard(c) { await c.page.evaluate(() => (document.querySelector("#board-winner:not([hidden])") || document.querySelector("#board"))?.scrollIntoView({ block: "start" })); await c.page.waitForTimeout(250); }
async function showChat(c) { await c.page.evaluate(() => document.querySelector("#ns-input")?.scrollIntoView({ block: "end" })); await c.page.waitForTimeout(250); }

async function fillExample(c, { pin = "560034", needBy = null } = {}) {
  await c.page.click("#list-example");
  if (pin !== null) { await c.page.fill("#list-pin", pin); await c.page.dispatchEvent("#list-pin", "change"); }
  if (needBy !== null) { await c.page.fill("#list-needby", needBy); await c.page.dispatchEvent("#list-needby", "change"); }
  await c.page.waitForTimeout(900);
}
async function typeList(c, text, { pin = "560034" } = {}) {
  await c.page.fill("#list-text", text);
  await c.page.dispatchEvent("#list-text", "input");
  await c.page.dispatchEvent("#list-text", "change");
  if (pin !== null) { await c.page.fill("#list-pin", pin); await c.page.dispatchEvent("#list-pin", "change"); }
  await c.page.waitForTimeout(900);
}
async function ask(c, text = "get quotes for my list") {
  const before = await c.page.locator("#ns-msgs .ns-msg.bot").count();
  // Cards from an earlier turn stay on the page: this turn's cards start after them.
  c.cardBase = await c.page.locator(".ns-consent").count();
  await c.page.fill("#ns-input", text);
  await c.page.press("#ns-input", "Enter");
  // The turn has started once the bar says so or an answer has landed.
  await c.page.waitForFunction(([n, cards]) => document.querySelector(".ns-inputbar")?.dataset.turnActive === "true" || document.querySelectorAll("#ns-msgs .ns-msg.bot").length > n || document.querySelectorAll(".ns-consent").length > cards, [before, c.cardBase], { timeout: 8000 }).catch(() => c.steps.push("the turn did not visibly start within 8 s"));
}
/**
 * Answer consent cards as they come until the turn ends. `decide(shopName, index)` returns
 * "allow", "decline", "always", "dblallow" (a double-click) or "stop" (leave it open and return).
 */
async function answerCards(c, decide, from = null, limitMs = 90000) {
  let started = Date.now();
  const began = started;
  const base = from ?? c.cardBase ?? 0;
  let i = base;
  while (Date.now() - started < limitMs) {
    const state = await c.page.evaluate((n) => ({ card: Boolean(document.querySelectorAll(".ns-consent")[n]), active: document.querySelector(".ns-inputbar")?.dataset.turnActive }), i);
    if (state.card) {
      const card = c.page.locator(".ns-consent").nth(i);
      const label = (await card.locator(".ns-consent-title b").textContent().catch(() => "")).trim();
      // A card with no buttons left was answered already (by an earlier double-click, for one).
      if (!(await card.locator("button").count())) {
        const said = (await card.innerText()).split("\n").filter(Boolean).pop();
        c.steps.push(`consent card ${i + 1} (${label}): ALREADY ANSWERED before this check touched it ("${said}")`);
        (c.answeredUnseen ||= []).push({ card: i + 1, shop: label, said });
        i += 1;
        continue;
      }
      if (!(await card.locator('button[data-d="allow"]').count())) {
        // Not a consent card: the page is asking something else. Leave it alone and see whether the run moves on by itself.
        const text = (await card.innerText()).replace(/\n+/g, " | ");
        const buttons = await card.locator("button").evaluateAll((nodes) => nodes.map((n) => `${n.textContent.trim()} [${n.dataset.d || ""}]`));
        const extra = { card: i + 1, shop: label, text, buttons, appearedMsAfterAsking: Date.now() - began };
        const t0 = Date.now();
        let active = "true";
        // The first such card is left alone for the full minute; later ones in the same case for 5 s.
        const leave = (c.extraCards || []).length ? 5000 : STUCK_MS;
        while (Date.now() - t0 < leave) { active = await c.page.evaluate(() => document.querySelector(".ns-inputbar")?.dataset.turnActive); if (active !== "true") break; await c.page.waitForTimeout(1000); }
        extra.leftAlone = { forMs: Date.now() - t0, turnStillActive: active === "true", rows: await c.page.$$eval("#board-quotes .ask-row", (nodes) => nodes.map((n) => n.innerText.replace(/\n+/g, " | "))), winner: await c.page.evaluate(() => (document.querySelector("#board-winner").hidden ? "(no basket shown)" : document.querySelector(".winner-total")?.textContent)) };
        const cancel = card.locator('button[data-d="cancel"], button[data-d="decline"]').first();
        if (await cancel.count()) { await cancel.click(); extra.pressed = "Cancel"; await c.page.waitForTimeout(1500); extra.afterCancel = { turnActive: await c.page.evaluate(() => document.querySelector(".ns-inputbar")?.dataset.turnActive), rows: await c.page.$$eval("#board-quotes .ask-row", (nodes) => nodes.map((n) => n.innerText.replace(/\n+/g, " | "))) }; }
        (c.extraCards ||= []).push(extra);
        c.steps.push(`card ${i + 1} (${label}) is not a consent card: "${text.slice(0, 140)}"; left alone ${Math.round(extra.leftAlone.forMs / 1000)} s, turn still active: ${extra.leftAlone.turnStillActive}; then pressed ${extra.pressed || "nothing"}`);
        i += 1;
        started = Date.now();
        continue;
      }
      const what = decide(label, i - base);
      if (what === "stop") return { stoppedAt: i, label };
      await c.page.waitForTimeout(450);
      const button = card.locator(`button[data-d="${what === "dblallow" ? "allow" : what}"]`);
      if (what === "dblallow") {
        // Two clicks on the same spot 150 ms apart, the way a hand double-clicks.
        const box = await button.boundingBox();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        await c.page.mouse.click(x, y);
        await c.page.waitForTimeout(150);
        const under = await c.page.evaluate(([px, py]) => { const n = document.elementFromPoint(px, py); return `${n?.closest("button")?.dataset?.d || n?.tagName || "nothing"} on ${n?.closest(".ns-consent")?.querySelector(".ns-consent-title b")?.textContent || "no card"}`; }, [x, y]);
        await c.page.mouse.click(x, y);
        c.steps.push(`consent card ${i + 1} (${label}): double-click on Allow; the second click, 150 ms later, landed on: ${under}; shops contacted so far: ${c.contacted.join(", ") || "none"}`);
        await c.page.waitForTimeout(700);
        c.steps.push(`  0.7 s later, shops contacted: ${c.contacted.join(", ")}`);
      } else {
        await button.click();
        c.steps.push(`consent card ${i + 1} (${label}): ${what}`);
      }
      i += 1;
      continue;
    }
    if (state.active === "false" && Date.now() - started > 1500) return { answered: i - base };
    await c.page.waitForTimeout(250);
  }
  return { answered: i - base, timedOut: true };
}
/** Wait until nothing is in flight, up to 60 s. Says what was still going if it never settles. */
async function settle(c, limitMs = STUCK_MS) {
  const started = Date.now();
  let last = null;
  while (Date.now() - started < limitMs) {
    last = await c.page.evaluate(() => ({ active: document.querySelector(".ns-inputbar")?.dataset.turnActive, asking: document.querySelectorAll("#board-quotes .ask-row.is-asking").length, waiting: document.querySelectorAll("#board-quotes .ask-row.is-waiting").length, open: [...document.querySelectorAll(".ns-consent button")].filter((b) => !b.disabled && b.getClientRects().length).length }));
    if (last.active !== "true" && last.asking === 0 && (last.waiting === 0 || last.open > 0)) { await c.page.waitForTimeout(1200); return { stuck: false, afterMs: Date.now() - started, last }; }
    await c.page.waitForTimeout(500);
  }
  return { stuck: true, afterMs: Date.now() - started, last, what: `after ${Math.round(limitMs / 1000)} s: turn active ${last.active}, ${last.asking} row(s) "Asking…", ${last.waiting} row(s) "Waiting for your OK" with ${last.open} open consent button(s)` };
}
function finish(c, extra) {
  const record = { case: c.name, browser: BROWSER, env: ENV, steps: c.steps, shots: c.shots, extraCards: c.extraCards || [], shopsContacted: c.contacted, consoleErrors: [...new Set(c.log.console)], pageErrors: [...new Set(c.log.page)], failedRequests: [...new Set(c.log.failed)].slice(0, 12), ...extra };
  results.push(record);
  const flagText = [record.stuck?.stuck ? "STUCK" : "", record.totals && !record.totals.ok ? "TOTAL?" : "", record.pageErrors.length ? `${record.pageErrors.length} page error(s)` : "", record.consoleErrors.length ? `${record.consoleErrors.length} console error(s)` : ""].filter(Boolean).join(", ");
  console.error(`[${BROWSER}] ${c.name}: done${flagText ? " — " + flagText : ""}`);
  return c.context.close();
}
const lastBot = (state) => state.botMessages[state.botMessages.length - 1] || "";

// ---------------------------------------------------------------- the cases

const CASES = {
  /** One shop says no on its consent card. */
  async declined() {
    const c = await openCase("declined");
    await fillExample(c);
    await ask(c);
    await answerCards(c, (label) => (label === NAME.greenleaf ? "decline" : "allow"));
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    await finish(c, { stuck, state, totals: totals(state, expectedSplit(EXAMPLE, ["ravi", "dailybake"])), message: { row: state.rows.find((r) => /declined/.test(r.cls))?.text, without: state.winnerWithout, answer: lastBot(state) }, wayForward: state.buttons });
  },
  /** Every shop says no. */
  async "declined-all"() {
    const c = await openCase("declined-all");
    await fillExample(c);
    await ask(c);
    await answerCards(c, () => "decline");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    // The way forward: ask again and say yes this time.
    await ask(c);
    const again = await answerCards(c, () => "allow");
    const stuck2 = await settle(c);
    const after = await snap(c.page);
    await finish(c, { stuck, state, totals: totals(state, null), message: { rows: state.rows.map((r) => r.text), board: state.boardEmpty, answer: lastBot(state) }, wayForward: state.buttons, retry: { cardsShownAgain: again.answered, stuck: stuck2.stuck, winnerTotal: after.winnerTotal, rows: after.rows.map((r) => r.text), answer: lastBot(after).slice(0, 300), totals: totals(after, expectedSplit(EXAMPLE, SHOP_IDS)) } });
  },
  /** One shop's site cannot be reached. */
  async offline() {
    const c = await openCase("offline", { offlineShop: "dailybake" });
    await fillExample(c);
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    // The way forward the row itself names: "Ask again to retry", with the shop back.
    await c.context.unroute(`${origins.dailybake}/**`);
    await ask(c);
    const again = await answerCards(c, () => "allow");
    const stuck2 = await settle(c);
    const after = await snap(c.page);
    await showBoard(c); await shot(c, "after-retry");
    await finish(c, { stuck, state, totals: totals(state, expectedSplit(EXAMPLE, ["ravi", "greenleaf"])), message: { row: state.rows.find((r) => /silent/.test(r.cls))?.text, without: state.winnerWithout, answer: lastBot(state) }, wayForward: state.buttons, retry: { cardsShownAgain: again.answered, stuck: stuck2.stuck, rows: after.rows.map((r) => r.text), winnerTotal: after.winnerTotal, totals: totals(after, expectedSplit(EXAMPLE, SHOP_IDS)) } });
  },
  /** One shop's address list still loads (a returning visitor has it cached) but its bridge page does not. */
  async "offline-bridge"() {
    const c = await openCase("offline-bridge");
    await c.context.route(`${origins.dailybake}/bridge/**`, (route) => route.abort("connectionrefused"));
    await fillExample(c);
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    await showChat(c); await shot(c, "chat");
    await finish(c, { stuck, state, totals: totals(state, expectedSplit(EXAMPLE, ["ravi", "greenleaf"])), message: { row: state.rows.find((r) => /silent|asking/.test(r.cls))?.text, rows: state.rows.map((r) => r.text), without: state.winnerWithout, answer: lastBot(state).slice(0, 400) }, wayForward: state.buttons });
  },
  /** The connection drops after the page has loaded: no shop can be reached. */
  async "offline-all"() {
    const c = await openCase("offline-all");
    await fillExample(c);
    for (const id of SHOP_IDS) await c.context.route(`${origins[id]}/**`, (route) => route.abort("internetdisconnected"));
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    // The way forward the rows name: "Ask again to retry", with the connection back.
    for (const id of SHOP_IDS) await c.context.unroute(`${origins[id]}/**`);
    await ask(c);
    const again = await answerCards(c, () => "allow");
    const stuck2 = await settle(c);
    const after = await snap(c.page);
    await finish(c, { stuck, state, totals: totals(state, null), message: { rows: state.rows.map((r) => r.text), board: state.boardEmpty, answer: lastBot(state) }, wayForward: state.buttons, retry: { cardsShownAgain: again.answered, stuck: stuck2.stuck, rows: after.rows.map((r) => r.text), winnerTotal: after.winnerTotal, totals: totals(after, expectedSplit(EXAMPLE, SHOP_IDS)) } });
  },
  /** Nothing typed. */
  async empty() {
    const c = await openCase("empty");
    const first = await snap(c.page);
    await ask(c);
    await answerCards(c, () => "allow", null, 15000);
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showChat(c); await shot(c, "chat");
    // Spaces and commas only.
    await typeList(c, " , ,  ,", { pin: null });
    const blanks = await snap(c.page);
    await finish(c, { stuck, state, totals: totals(state, null), message: { listPanel: first.parsed, privacyPanel: first.shareShops, board: state.boardEmpty, answer: lastBot(state), blanksOnly: { listError: blanks.listError, listUnknown: blanks.listUnknown, parsed: blanks.parsed } }, wayForward: state.buttons });
  },
  /** Keyboard mash, symbols, numbers, another script. */
  async gibberish() {
    const c = await openCase("gibberish");
    await typeList(c, "asdf qwer zxcv, !!!@@@###, 12345, ффф ыыы, <script>alert(1)</script>, 🍕🍕");
    const typed = await snap(c.page);
    await c.page.evaluate(() => document.querySelector("#list-text")?.scrollIntoView({ block: "center" })); await shot(c, "list");
    await ask(c);
    await answerCards(c, () => "allow", null, 15000);
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showChat(c); await shot(c, "chat");
    await finish(c, { stuck, state, totals: totals(state, null), message: { listError: typed.listError, listUnknown: typed.listUnknown, parsed: typed.parsed, privacyCount: typed.privacyCount, answer: lastBot(state), board: state.boardEmpty }, wayForward: state.buttons });
  },
  /** Sixty lines: every item the shops share, then seven more. */
  async sixty() {
    const c = await openCase("sixty");
    const piece = (item) => `${item.aliases[0]}${item.baseUnit === "kg" ? " 1kg" : item.baseUnit === "l" ? " 1L" : ""}`;
    const pieces = [...ITEMS.map(piece), ...ITEMS.slice(0, 7).map((item) => `${item.aliases[0]}${item.baseUnit === "kg" ? " 2kg" : item.baseUnit === "l" ? " 2L" : " 2"}`)];
    await typeList(c, pieces.join(", "));
    const typed = await snap(c.page);
    await c.page.evaluate(() => document.querySelector("#list-text")?.scrollIntoView({ block: "start" })); await shot(c, "list");
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c, Math.max(STUCK_MS, 90000));
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    const kept = ITEMS.slice(0, 40).map((item) => ({ item: item.code, base: 1 }));
    const all53 = ITEMS.map((item, i) => ({ item: item.code, base: i < 7 ? 3 : 1 }));
    // What each shop was really asked, read off its request in the privacy panel ("Quote: rice 1kg, … (+19 more).").
    const sentTo = Object.fromEntries(SHOP_IDS.map((id, i) => [id, ((typed.shareRequests.find((r) => state.consentCards.some((k) => k.text.includes(NAME[id]) && k.text.includes(r.slice(0, 40)))) || typed.shareRequests[i] || "").match(/Quote: (.*?)(?: \(\+\d+ more\))?\. Now/) || ["", ""])[1].split(", ").map((x) => x.split(" ")[0]).filter(Boolean)]));
    const brief = (e) => (e ? { total: rs(e.total), covered: e.covered, notCovered: e.uncovered.length } : null);
    await finish(c, { stuck, state, typedPieces: pieces.length, totals: totals(state, expectedSplit(kept, SHOP_IDS, { sentTo })), sentTo, alsoRecomputed: { onlyWhatWasSent: brief(expectedSplit(kept, SHOP_IDS, { sentTo })), theFirst40Lines: brief(expectedSplit(kept, SHOP_IDS)), all60Lines: brief(expectedSplit(all53, SHOP_IDS)) }, message: { listError: typed.listError, listUnknown: typed.listUnknown, chips: typed.chips, privacyCount: typed.privacyCount, requests: typed.shareRequests, shareShops: typed.shareShops, answer: lastBot(state).slice(0, 1500), without: state.winnerWithout, facts: state.winnerFacts }, wayForward: state.buttons });
  },
  /** Things none of the three shops sell, alone and mixed with things they do. */
  async unsold() {
    const c = await openCase("unsold");
    await typeList(c, "chicken 1kg, toothpaste, 2 batteries");
    const typed = await snap(c.page);
    await c.page.evaluate(() => document.querySelector("#list-text")?.scrollIntoView({ block: "center" })); await shot(c, "list-only-unsold");
    await ask(c);
    await answerCards(c, () => "allow", null, 15000);
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showChat(c); await shot(c, "chat-only-unsold");
    // Mixed: two items the shops sell and two they do not.
    await typeList(c, "toor dal 1kg, chicken 1kg, milk 1L, toothpaste");
    const mixedTyped = await snap(c.page);
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck2 = await settle(c);
    const mixed = await snap(c.page);
    await showBoard(c); await shot(c, "board-mixed");
    const want = [{ item: "toor-dal", base: 1 }, { item: "milk", base: 1 }];
    await finish(c, { stuck: stuck.stuck ? stuck : stuck2, state: mixed, onlyUnsold: state, totals: totals(mixed, expectedSplit(want, SHOP_IDS)), message: { onlyUnsold: { listError: typed.listError, listUnknown: typed.listUnknown, parsed: typed.parsed, answer: lastBot(state), board: state.boardEmpty }, mixed: { listUnknown: mixedTyped.listUnknown, parsed: mixedTyped.parsed, answer: lastBot(mixed).slice(0, 900), without: mixed.winnerWithout, facts: mixed.winnerFacts } }, wayForward: mixed.buttons });
  },
  /** A real PIN code the shops do not deliver to. */
  async "pin-outside"() {
    const c = await openCase("pin-outside");
    await fillExample(c, { pin: "110001" });
    const typed = await snap(c.page);
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board");
    await showChat(c); await shot(c, "chat");
    await finish(c, { stuck, state, totals: { ok: null, shown: state.winnerTotal || "(no basket shown)", expected: "no basket: no shop delivers to 110", notes: [] }, message: { listError: typed.listError, pinInvalid: typed.pinInvalid, requests: typed.shareRequests, rows: state.rows.map((r) => r.text), badge: state.winnerBadge, why: state.winnerWhy, without: state.winnerWithout, facts: state.winnerFacts, baskets: state.baskets.map((b) => ({ shop: b.shop, receipt: b.receipt, href: b.href, warn: b.warn })), answer: lastBot(state), board: state.boardEmpty }, wayForward: state.buttons });
  },
  /** PIN codes that are not PIN codes. */
  async "pin-bad"() {
    const c = await openCase("pin-bad");
    const seen = [];
    for (const pin of ["12", "abcdef", "5600", "000000", "56003"]) {
      await fillExample(c, { pin });
      const s = await snap(c.page);
      seen.push({ typed: pin, fieldNow: s.pin, listError: s.listError, pinInvalid: s.pinInvalid, requests: s.shareRequests.map((r) => r.slice(-60)) });
    }
    await c.page.evaluate(() => document.querySelector("#list-pin")?.scrollIntoView({ block: "center" })); await shot(c, "form");
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showChat(c); await shot(c, "chat");
    await finish(c, { stuck, state, totals: { ok: null, shown: state.winnerTotal || "(no basket shown)", expected: "depends on what the page does with a 5-digit PIN", notes: [] }, message: { perPin: seen, answer: lastBot(state).slice(0, 600), rows: state.rows.map((r) => r.text), board: state.boardEmpty }, wayForward: state.buttons });
  },
  /** "Need it by" earlier than the neighbourhood clock (Sat 2:00 pm), and just after it. */
  async "past-needby"() {
    const c = await openCase("past-needby");
    await fillExample(c, { needBy: "13:00" });
    const typed = await snap(c.page);
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck = await settle(c);
    const state = await snap(c.page);
    await showBoard(c); await shot(c, "board-1pm");
    // Ten minutes from now: no shop can make it either.
    await fillExample(c, { needBy: "14:10" });
    await ask(c);
    await answerCards(c, () => "allow");
    const stuck2 = await settle(c);
    const soon = await snap(c.page);
    await showBoard(c); await shot(c, "board-210pm");
    const pack = (s) => ({ rows: s.rows.map((r) => r.text), badge: s.winnerBadge, total: s.winnerTotal, badges: s.winnerBadges, why: s.winnerWhy, without: s.winnerWithout, facts: s.winnerFacts, slots: s.baskets.map((b) => `${b.shop}: ${b.receipt.Slot || "(no slot)"}${b.warn.length ? " [" + b.warn.join("; ") + "]" : ""}`), answer: lastBot(s).slice(0, 900) });
    await finish(c, { stuck: stuck.stuck ? stuck : stuck2, state, totals: totals(state, expectedSplit(EXAMPLE, SHOP_IDS, { needBy: "13:00" })), totalsSoon: totals(soon, expectedSplit(EXAMPLE, SHOP_IDS, { needBy: "14:10" })), message: { listError: typed.listError, needByField: typed.needBy, requests: typed.shareRequests, at1pm: pack(state), at210pm: pack(soon) }, wayForward: state.buttons });
  },
  /** Double-click every button: before a run, on the consent cards, and on the finished board. */
  async "double-click"() {
    const c = await openCase("double-click");
    const page = c.page;
    const popups = [];
    c.context.on("page", (p) => { if (p !== page) popups.push(p.url()); });
    const tried = [];
    const skipped = [];
    const errCount = () => c.log.page.length + c.log.console.length;
    /** Double-click each visible button inside `scope`, one by one, and note what broke. */
    const sweep = async (scope, phase, skip = () => false) => {
      // The page redraws parts of itself after a click, so find the next untouched button afresh each time.
      const done = new Set();
      for (let guard = 0; guard < 120; guard += 1) {
        const b = await page.evaluate(([sel, seen]) => {
          const counts = {};
          for (const n of document.querySelectorAll(sel)) {
            const label = (n.getAttribute("aria-label") || n.innerText || n.id || n.className || "").replace(/\s+/g, " ").trim().slice(0, 60);
            const base = `${n.id || n.dataset.priority || n.dataset.shop || n.dataset.d || ""}|${label.replace(/₹[\d,]+/g, "₹")}`;
            counts[base] = (counts[base] || 0) + 1;
            const sig = `${base}#${counts[base]}`;
            if (seen.includes(sig) || !n.getClientRects().length || n.disabled) continue;
            n.dataset.judgeDbl = sig;
            return { sig, label, id: n.id, tag: n.tagName.toLowerCase(), href: n.getAttribute("href") || "" };
          }
          return null;
        }, [`${scope} button, ${scope} summary, ${scope} [role="button"], ${scope} a.btn`, [...done]]);
        if (!b) break;
        done.add(b.sig);
        // Never the buttons that sign in to an AI provider or save a key: they leave the site.
        if (skip(b) || /^ns-(connect|apply|save|key)/.test(b.id)) { if (!skip(b)) skipped.push(b.id); continue; }
        const before = errCount();
        const popupsBefore = popups.length;
        const total = await page.evaluate(() => document.querySelector("#board-winner:not([hidden]) .winner-total")?.textContent || "");
        let outcome = "ok";
        try { await page.locator(`[data-judge-dbl="${b.sig.replace(/["\\]/g, "\\$&")}"]`).first().dblclick({ timeout: 2500 }); }
        catch (e) { outcome = /intercepts pointer events/.test(e.message) ? "covered by another element" : /detached|not attached|waiting for locator/i.test(e.message) ? "could not be clicked (moved or hidden)" : e.message.split("\n")[0].slice(0, 90); }
        await page.waitForTimeout(400);
        const after = await page.evaluate(() => ({ total: document.querySelector("#board-winner:not([hidden]) .winner-total")?.textContent || "", dialog: [...document.querySelectorAll("dialog[open], [role=dialog]")].filter((n) => n.getClientRects().length).map((n) => (n.getAttribute("aria-label") || n.id || n.className).slice(0, 40)), url: location.href }));
        tried.push({ phase, label: b.label, id: b.id, outcome, newErrors: errCount() - before, tabsOpened: popups.length - popupsBefore, totalBefore: total, totalAfter: after.total, dialogLeftOpen: after.dialog, url: after.url.replace(BASKET, "") });
        // Close anything a double-click left open so the next button can be reached.
        if (after.dialog.length) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); }
      }
    };
    // 1. The whole page before any run (the shop links open new tabs and are counted, not followed).
    await sweep("body", "before a run", (b) => /download/i.test(b.label) && false);
    const afterSweep = await snap(page);
    c.steps.push(`before a run: ${tried.length} buttons double-clicked; list field now "${(afterSweep.listText || "").slice(0, 60)}"; ${afterSweep.userMessages.length} message(s) sent by the sweep`);
    // 2. A fresh page for the flow itself: the example button, a double Enter, a double-click on every Allow.
    await page.goto(`${BASKET}/`, { waitUntil: "load" });
    await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
    await page.locator("#list-example").dblclick();
    await page.waitForTimeout(2500);
    await page.fill("#list-pin", "560034"); await page.dispatchEvent("#list-pin", "change");
    await page.waitForTimeout(700);
    const listAfter = await snap(page);
    await page.fill("#ns-input", "get quotes for my list");
    await page.press("#ns-input", "Enter");
    await page.press("#ns-input", "Enter");
    const send = page.locator(".ns-send").first();
    if (await send.count()) { await send.dblclick({ timeout: 2000 }).catch(() => {}); }
    await answerCards(c, () => "dblallow");
    const stuck = await settle(c);
    const state = await snap(page);
    await showBoard(c); await shot(c, "board-after-double-allow");
    const runTotals = totals(state, expectedSplit(EXAMPLE, SHOP_IDS));
    // 3. Every button on the finished board and in the receipt.
    const mark = tried.length;
    await sweep("#board", "finished board", (b) => b.id === "board-clear");
    await sweep("#receipt", "receipt");
    const afterBoard = await snap(page);
    const boardTotals = totals(afterBoard, expectedSplit(EXAMPLE, SHOP_IDS));
    // 4. Clear, twice.
    if (await page.locator("#board-clear").count()) { await page.locator("#board-clear").dblclick({ timeout: 2500 }).catch((e) => c.steps.push(`board-clear: ${e.message.split("\n")[0]}`)); await page.waitForTimeout(800); }
    const cleared = await snap(page);
    await showBoard(c); await shot(c, "after-clear");
    await finish(c, {
      stuck, state, totals: runTotals, totalsAfterBoardSweep: boardTotals,
      answeredUnseen: c.answeredUnseen || [],
      message: { exampleDoubleClick: { listText: listAfter.listText, chips: listAfter.chips }, doubleEnter: { userMessages: state.userMessages, consentCards: state.consentCards.length, receiptEntries: state.receiptEntries, rows: state.rows.map((r) => r.text) }, afterClear: { winnerShown: cleared.winnerShown, board: cleared.boardEmpty.slice(0, 200), listText: cleared.listText, rows: cleared.rows.map((r) => r.text) } },
      buttons: { leftAlone: [...new Set(skipped)], beforeRun: tried.slice(0, mark).length, onBoard: tried.length - mark, problems: tried.filter((b) => b.outcome !== "ok" || b.newErrors || b.tabsOpened > 1 || (b.totalBefore && b.totalAfter && b.totalBefore !== b.totalAfter && !/Cheapest|Fastest|Fewest/.test(b.label))), all: tried },
      popupsOpened: popups, wayForward: cleared.buttons,
    });
  },
  /** Double-click in a shop: Add, the stepper, the tabs, and Place demo order. Local build only (it types test details). */
  async "double-click-shop"() {
    if (ENV !== "local") { console.error(`[${BROWSER}] double-click-shop: skipped (runs on --env local only: it fills the order form with test details)`); return; }
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
    const log = { console: [], page: [], failed: [] };
    const page = await context.newPage();
    page.on("pageerror", (e) => log.page.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") log.console.push(m.text().slice(0, 300)); });
    const c = { name: "double-click-shop", context, page, log, steps: [], shots: [] };
    const out = {};
    await page.goto(`${origins.ravi}/`, { waitUntil: "load" });
    await page.waitForSelector("#demo-clock[data-mounted] b");
    await page.waitForTimeout(800);
    const cart = () => page.evaluate(() => ({ lines: [...document.querySelectorAll("#cart-lines .cart-line")].map((li) => `${li.querySelector(".cart-name")?.textContent} ${li.querySelector(".cart-meta")?.textContent} ${li.querySelector(".cart-amount")?.textContent}`), receipt: Object.fromEntries([...document.querySelectorAll("#cart-receipt dl.receipt dt")].map((dt) => [dt.textContent.trim(), dt.nextElementSibling?.textContent.trim()])) }));
    await page.locator("#product-rice .add").dblclick();
    await page.waitForTimeout(700);
    out.addDoubleClick = { ...(await cart()), stepper: await page.locator("#product-rice .step-count").textContent().catch(() => "(no stepper)") };
    await page.locator('#product-rice .step[data-delta="1"]').dblclick().catch(() => {});
    await page.waitForTimeout(500);
    out.plusDoubleClick = { ...(await cart()), stepper: await page.locator("#product-rice .step-count").textContent().catch(() => "(no stepper)") };
    for (const tab of await page.$$eval("#category-tabs .tab", (n) => n.map((x) => x.dataset.category))) { await page.locator(`#category-tabs .tab[data-category="${tab}"]`).dblclick(); await page.waitForTimeout(150); }
    out.tabsThenCart = await cart();
    // The order form, with made-up test details, submitted with a double-click.
    await page.locator("#slot-list input[type=radio]").first().check().catch(() => {});
    await page.fill("#order-name", "Test Buyer");
    await page.fill("#order-phone", "9000000000");
    await page.fill("#order-address", "12 Test Street, Lakeview Layout");
    await page.fill("#order-pin", "560034");
    await page.locator("#order-submit").dblclick();
    await page.waitForTimeout(1500);
    out.orderDoubleClick = await page.evaluate(() => ({ result: document.querySelector("#order-result")?.hidden ? "" : document.querySelector("#order-result")?.innerText.replace(/\n+/g, " | ").slice(0, 500), error: document.querySelector("#order-error")?.hidden ? "" : document.querySelector("#order-error")?.textContent, orderIds: [...new Set((document.body.innerText.match(/RK-\d{3,}[-\w]*/g) || []))], cartLines: document.querySelectorAll("#cart-lines .cart-line").length }));
    await page.evaluate(() => document.querySelector("#order-result")?.scrollIntoView({ block: "center" })); await shot(c, "order");
    await finish(c, { stuck: { stuck: false }, state: null, totals: { ok: null, shown: JSON.stringify(out.plusDoubleClick.receipt), expected: "see message", notes: [] }, message: out, wayForward: [] });
  },
  /** The browser's Back button in the middle of a run. */
  async back() {
    const c = await openCase("back");
    const page = c.page;
    // A history entry inside the page first, the way a visitor arrives at the list from the nav.
    await page.evaluate(() => { location.hash = "#how"; });
    await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = "#list"; });
    await page.waitForTimeout(300);
    await fillExample(c);
    await ask(c);
    const first = await answerCards(c, (label, i) => (i === 0 ? "allow" : "stop"));
    await page.waitForTimeout(600);
    const before = await snap(page);
    await page.goBack();
    await page.waitForTimeout(1500);
    const afterBack = await snap(page);
    c.steps.push(`Back with card ${first.stoppedAt + 1} open: url ${afterBack.url.replace(BASKET, "")}, turn active ${afterBack.turnActive}, ${afterBack.consentCards.filter((k) => k.open).length} card(s) still open`);
    await showChat(c); await shot(c, "after-back-in-page");
    // Carry on: the open cards must still work.
    const rest = await answerCards(c, () => "allow", first.stoppedAt ?? 1);
    const stuck = await settle(c);
    const done = await snap(page);
    await showBoard(c); await shot(c, "finished-after-back");
    // Back again, right out of the page (to the blank page the browser started on), then Forward.
    let left = 0;
    for (let i = 0; i < 6 && new URL(page.url()).origin === new URL(BASKET).origin; i += 1) { await page.goBack({ waitUntil: "commit" }).catch(() => {}); await page.waitForTimeout(400); left += 1; }
    const away = page.url();
    await page.goForward({ waitUntil: "load" }).catch(() => {});
    await page.waitForSelector("#demo-clock[data-mounted] b", { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const returned = await snap(page).catch((e) => ({ error: e.message }));
    await showBoard(c).catch(() => {}); await shot(c, "after-leaving-and-forward");
    // Mid-flow again, then leave for a shop's page in the same tab and come Back.
    let midLeave = null;
    try {
      await page.goto(`${BASKET}/`, { waitUntil: "load" });
      await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
      await fillExample(c);
      await ask(c);
      await answerCards(c, (label, i) => (i < 2 ? "allow" : "stop"));
      await page.goto(`${origins.ravi}/`, { waitUntil: "load" });
      await page.waitForTimeout(800);
      await page.goBack({ waitUntil: "load" });
      await page.waitForSelector("#demo-clock[data-mounted] b", { timeout: 20000 });
      await page.waitForTimeout(2500);
      const s = await snap(page);
      const stuckMid = await settle(c);
      const s2 = await snap(page);
      await showBoard(c); await shot(c, "back-from-shop-mid-run");
      // Ask again to finish.
      await ask(c);
      await answerCards(c, () => "allow");
      const stuckEnd = await settle(c);
      const s3 = await snap(page);
      midLeave = { rightAfterBack: { listText: s.listText, pin: s.pin, chips: s.chips, listPanel: s.parsed.slice(0, 120), privacyCount: s.privacyCount, rows: s.rows.map((r) => r.text), turnActive: s.turnActive, openCards: s.consentCards.filter((k) => k.open).length, winnerTotal: s.winnerTotal, board: s.boardEmpty.slice(0, 300), bots: s.botMessages.length }, stuck: stuckMid, afterWait: { rows: s2.rows.map((r) => r.text), winnerTotal: s2.winnerTotal }, askedAgain: { stuck: stuckEnd.stuck, listTextStillInTheBox: s3.listText, chips: s3.chips, answer: lastBot(s3).slice(0, 220), rows: s3.rows.map((r) => r.text), winnerTotal: s3.winnerTotal, totals: totals(s3, s3.chips ? expectedSplit(EXAMPLE, SHOP_IDS) : null) } };
    } catch (e) { midLeave = { error: e.message.split("\n")[0] }; }
    await finish(c, { stuck, state: done, totals: totals(done, expectedSplit(EXAMPLE, SHOP_IDS)), message: { beforeBack: { url: before.url.replace(BASKET, ""), rows: before.rows.map((r) => r.text), openCards: before.consentCards.filter((k) => k.open).length }, afterBackInPage: { url: afterBack.url.replace(BASKET, ""), rows: afterBack.rows.map((r) => r.text), openCards: afterBack.consentCards.filter((k) => k.open).length, turnActive: afterBack.turnActive }, cardsAnsweredAfterBack: rest, finished: { rows: done.rows.map((r) => r.text), total: done.winnerTotal }, leftThePage: { backPresses: left, wentTo: away }, afterForward: returned.error ? returned : { url: returned.url.replace(BASKET, ""), listText: returned.listText, pin: returned.pin, chips: returned.chips, privacyCount: returned.privacyCount, rows: returned.rows.map((r) => r.text), winnerTotal: returned.winnerTotal, board: returned.boardEmpty.slice(0, 300), bots: returned.botMessages.length, receiptEntries: returned.receiptEntries }, backFromShopMidRun: midLeave }, wayForward: done.buttons });
  },
  /** Reload in the middle of a run, and after it. */
  async reload() {
    const c = await openCase("reload");
    const page = c.page;
    const ready = async () => { await page.waitForSelector("#demo-clock[data-mounted] b", { timeout: 30000 }); await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 }); await page.waitForTimeout(1500); };
    const brief = (s) => ({ listText: s.listText, pin: s.pin, needBy: s.needBy, chips: s.chips, privacyCount: s.privacyCount, rows: s.rows.map((r) => r.text), turnActive: s.turnActive, openCards: s.consentCards.filter((k) => k.open).length, cards: s.consentCards.length, winnerTotal: s.winnerTotal, board: s.boardEmpty.slice(0, 300), userMessages: s.userMessages.length, botMessages: s.botMessages.length, lastBot: lastBot(s).slice(0, 240), receiptEntries: s.receiptEntries });
    // a) Reload with one shop answered and the second card waiting.
    await fillExample(c);
    await ask(c);
    await answerCards(c, (label, i) => (i === 0 ? "allow" : "stop"));
    await page.waitForTimeout(1500);
    const before = await snap(page);
    await page.reload({ waitUntil: "load" });
    await ready();
    const afterA = await snap(page);
    const stuckA = await settle(c);
    const afterA60 = await snap(page);
    await showBoard(c); await shot(c, "after-reload-card-waiting");
    // The way forward: ask again.
    if (!afterA.listText) await fillExample(c);
    await ask(c);
    const againA = await answerCards(c, () => "allow");
    const stuckA2 = await settle(c);
    const doneA = await snap(page);
    await showBoard(c); await shot(c, "asked-again-after-reload");
    // b) Reload the instant the last card is allowed, while shops are "Asking…".
    await page.goto(`${BASKET}/`, { waitUntil: "load" });
    await ready();
    await fillExample(c);
    await ask(c);
    await answerCards(c, (label, i) => (i < 2 ? "allow" : "stop"));
    await page.locator(".ns-consent").nth(2).locator('button[data-d="allow"]').click();
    await page.waitForTimeout(150);
    const beforeB = await snap(page);
    await page.reload({ waitUntil: "load" });
    await ready();
    const afterB = await snap(page);
    const stuckB = await settle(c);
    const afterB60 = await snap(page);
    await showBoard(c); await shot(c, "after-reload-while-asking");
    // c) Reload on the finished board.
    if (!afterB.listText) await fillExample(c);
    await ask(c);
    await answerCards(c, () => "allow");
    await settle(c);
    const doneC = await snap(page);
    await page.reload({ waitUntil: "load" });
    await ready();
    const afterC = await snap(page);
    await showBoard(c); await shot(c, "after-reload-finished");
    await finish(c, {
      stuck: stuckA.stuck ? stuckA : stuckB.stuck ? stuckB : stuckA2, state: doneA, totals: totals(doneA, expectedSplit(EXAMPLE, SHOP_IDS)),
      message: {
        a_cardWaiting: { before: brief(before), rightAfterReload: brief(afterA), settled: stuckA, afterWaiting: brief(afterA60), askedAgain: { cards: againA, stuck: stuckA2.stuck, ...brief(doneA) } },
        b_whileAsking: { before: brief(beforeB), rightAfterReload: brief(afterB), settled: stuckB, afterWaiting: brief(afterB60) },
        c_finished: { before: brief(doneC), afterReload: brief(afterC), totalsBefore: totals(doneC, expectedSplit(EXAMPLE, SHOP_IDS)), totalsAfter: afterC.winnerShown ? totals(afterC, expectedSplit(EXAMPLE, SHOP_IDS)) : { ok: null, shown: "(board empty after reload)" } },
      },
      wayForward: doneA.buttons,
    });
  },
};

const names = ONLY.length ? ONLY : Object.keys(CASES);
for (const name of names) {
  if (!CASES[name]) { console.error(`No case "${name}". Cases: ${Object.keys(CASES).join(", ")}`); continue; }
  try { await CASES[name](); }
  catch (e) { results.push({ case: name, browser: BROWSER, env: ENV, crashed: e.message.split("\n").slice(0, 3).join(" / ") }); console.error(`[${BROWSER}] ${name}: the check itself stopped: ${e.message.split("\n")[0]}`); }
}
await browser.close();
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
else console.log(JSON.stringify(results, null, 1));
