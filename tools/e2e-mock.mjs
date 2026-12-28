#!/usr/bin/env node
// Keyless end-to-end check of the cross-origin flow with the scripted model, in a real
// browser (Playwright Chromium). Build the sites with the mock router first:
//   node build.mjs --mock-router [--mock-port 8091]      then  python3 tools/mock_llm.py [port] [--misread]
// Usage: node tools/e2e-mock.mjs [--basket http://[::1]:8084] [--decline greenleaf] [--down dailybake] [--shots-prefix mock]
// --down <shop> takes that shop offline for this one test browser (every request to its address is
// refused), to prove the board says "No answer" and builds the best basket without it.
// It fills the example list, types "get quotes for my list", answers each consent card
// (Allow, or Decline for --decline), waits for the board, checks the verification chips
// and the split, and saves screenshots to shots/. It also reads the shops' --log files to
// prove that nothing reached a shop before its card was answered. Exit code 1 on any failure.
//
// Against the live sites, without changing anything that is deployed:
//   node tools/e2e-mock.mjs --basket https://cornernet.pages.dev --route-mock 8091 --no-logs --no-shots
// --route-mock <port> points this one test browser at the scripted model on that port: it rewrites
// the router address in each agent-manifest.json as the browser reads it and answers the model
// calls from tools/mock_llm.py. The sites, their files and every other visitor are untouched.
// --no-logs skips the shops' server logs (there are none for a hosted site); the browser's own
// request list is checked instead. --no-shots saves no screenshots. --axe adds axe-core scans (see below).
//
// With no key and no test wiring, on the site's own scripted model (basket/scripted-model.js):
//   node tools/e2e-mock.mjs --basket https://cornernet.pages.dev --no-key --no-logs --no-shots
// --no-key changes nothing in the browser: the page finds no key, so its manifest sends the chat to the
// scripted test model that the page's service worker answers. The same flow must reach the same split, the
// page must say a script is answering (status line, chat, Best basket, receipt), and the browser must send
// nothing to any address but CornerNet and the three shops. --no-worker blocks service workers, to prove the
// page answers the same address itself where a browser has none. --browser webkit|firefox picks another engine.
import * as playwright from "playwright";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BASKET = arg("--basket", "http://[::1]:8084");
const DECLINE = arg("--decline", "");
const DOWN = arg("--down", "");
const PREFIX = arg("--shots-prefix", "mock");
const ROUTE_MOCK = arg("--route-mock", "");
const NO_KEY = process.argv.includes("--no-key");
const NO_WORKER = process.argv.includes("--no-worker");
const BROWSER = arg("--browser", "chromium");
if (NO_KEY && ROUTE_MOCK) { console.log("FAIL --no-key and --route-mock cannot be used together"); process.exit(1); }
if (!playwright[BROWSER]?.launch) { console.log(`FAIL --browser ${BROWSER}: use chromium, webkit or firefox`); process.exit(1); }
const NO_LOGS = process.argv.includes("--no-logs");
const NO_SHOTS = process.argv.includes("--no-shots");
const SCRIPTED = "https://scripted-model.test/v1";
const SHOPS = { ravi: "Rajwada Provisions", greenleaf: "Green Leaf Vegetables", dailybake: "Daily Bake & Dairy" };
const LOGS = Object.fromEntries(Object.keys(SHOPS).map((id) => [id, path.join(process.env.CORNERNET_LOGS || path.join(os.homedir(), "cornernet-logs"), `${id}.log`)]));
const failures = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failures.push(what); };
// --axe: an axe-core scan of the states only a run reaches (a consent card, the finished board with its receipt and
// answer in both themes, a shop's cart filled by a hand-off link). Serious and critical findings fail.
const AXE = process.argv.includes("--axe");
const axeNotes = [];
async function axe(target, state) {
  const { axeScan, axeReport } = await import("./axe-check.mjs");
  axeReport(`axe, ${state}`, await axeScan(target), check, axeNotes);
}

async function logLines(file) {
  if (NO_LOGS) return [];
  try { return (await readFile(file, "utf8")).trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)); }
  catch { return []; }
}
const fromBasket = (lines, origin) => lines.filter((l) => (l.origin || "") === origin || (l.path || "").startsWith("/bridge"));

const browser = await playwright[BROWSER].launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, serviceWorkers: NO_WORKER ? "block" : "allow" });
if (ROUTE_MOCK) {
  await context.route("**/agent-manifest.json", async (route) => {
    const response = await route.fetch();
    let manifest = null;
    try {
      manifest = await response.json();
    } catch {
      // A missing or broken manifest is the site's fault, not the test's: say so plainly and stop.
      console.log(`FAIL ${new URL(route.request().url()).origin}/agent-manifest.json is not valid JSON (status ${response.status()})`);
      process.exit(1);
    }
    manifest.llm_router = { base_url: SCRIPTED, publisher_funded: true, mock: false, byok_router: manifest.llm_router?.byok_router };
    await route.fulfill({ response, json: manifest });
  });
  await context.route(`${new URL(SCRIPTED).origin}/**`, async (route) => {
    const request = route.request();
    const answer = await fetch(`http://127.0.0.1:${ROUTE_MOCK}${new URL(request.url()).pathname}`, { method: request.method(), headers: { "content-type": "application/json" }, body: request.postData() ?? undefined });
    await route.fulfill({ status: answer.status, headers: { "content-type": answer.headers.get("content-type") || "text/event-stream", "access-control-allow-origin": "*" }, body: await answer.text() });
  });
}
// Every request this browser makes, by origin, so "nothing before your OK" can be read from the browser too.
const sent = [];
// Chat requests to the site's own scripted model (--no-key), as the browser reports them.
let modelCalls = 0;
context.on("request", (request) => {
  try {
    const url = new URL(request.url());
    sent.push(url.origin);
    if (url.pathname === "/scripted-model/v1/chat/completions") modelCalls += 1;
  } catch { /* not a URL */ }
});
const page = await context.newPage();
page.on("pageerror", (e) => check(false, `page error: ${e.message}`));
const before = {};
for (const id of Object.keys(SHOPS)) before[id] = (await logLines(LOGS[id])).length;

await page.goto(`${BASKET}/`);
if (NO_KEY) {
  await page.waitForFunction(() => !/Connecting/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  const status = (await page.textContent("#assistant-status")).trim();
  check(status === "Running on the scripted test model: no AI, no key.", `with no key the status line says a script is answering ("${status}")`);
  const how = await page.evaluate(() => document.documentElement.dataset.modelAnswers);
  check(how === (NO_WORKER ? "page" : "worker"), `the scripted model's address is answered in this browser by the ${NO_WORKER ? "page (service workers blocked)" : "service worker"} (${how})`);
  check(/no real model/i.test(await page.textContent("#agent-app .ns-llmbadge")) && /no real model/i.test(await page.textContent("#ns-in-use")), "the chat's badge and its settings line both say no real model is in use");
  check(/scripted test model is answering: a script, not an AI/.test(await page.textContent("#ns-msgs .ns-msg.bot")), "the first chat message says a script, not an AI, is answering");
  check(/^No AI key is connected, so the scripted test model is answering\./.test(await page.textContent("#share-provider")), "the privacy panel says no AI provider receives anything while no key is connected");
  check(await page.evaluate(() => document.querySelector("#receipt-model").hidden), "the receipt carries no label before any shop is contacted");
} else {
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  check(true, "assistant booted on the mock router");
}
const basketOrigin = new URL(BASKET).origin;
const shopOrigin = await page.evaluate(async () => Object.fromEntries((await import("/js/partners.js")).PARTNERS.map((p) => [p.id, p.origin])));
const sentTo = (id) => sent.filter((origin) => origin === shopOrigin[id]).length;
if (DOWN) {
  if (!shopOrigin[DOWN]) { console.log(`FAIL --down ${DOWN}: no such shop`); process.exit(1); }
  await context.route(`${shopOrigin[DOWN]}/**`, (route) => route.abort("connectionrefused"));
}
check(Object.keys(SHOPS).every((id) => sentTo(id) === 0), "the page has sent nothing to any shop before the list is filled");

// The example list, a full PIN and a time: the shops get the PIN area and the time only.
await page.click("#list-example");
await page.fill("#list-pin", "560034");
await page.dispatchEvent("#list-pin", "change");
const requests = await page.$$eval("#share-shops .share-request", (nodes) => nodes.map((n) => n.textContent));
check(requests.length === 3, `three shops get a request (${requests.length})`);
check(requests.every((r) => r.includes("Deliver to 560 ") && !r.includes("560034") && r.length <= 140), "each request shows the PIN area only and fits the card");
check(!requests[1].includes("toor-dal") && !requests[2].includes("onion"), "Green Leaf never sees dal; Daily Bake never sees onion");

await page.fill("#ns-input", "get quotes for my list");
await page.press("#ns-input", "Enter");

// Answer the consent cards one by one, in the order they appear.
const answered = [];
for (let i = 0; i < 3; i += 1) {
  const card = page.locator(".ns-consent").nth(i);
  await card.waitFor({ timeout: 30000 });
  const label = (await card.locator(".ns-consent-title b").textContent()).trim();
  const shown = (await card.locator(".ns-consent-req").textContent()).replace(/[“”]/g, "").trim();
  const id = Object.keys(SHOPS).find((key) => SHOPS[key] === label);
  check(Boolean(id), `card ${i + 1} names a shop: ${label}`);
  check(requests.includes(shown), `card ${i + 1} (${label}) shows the exact request from the privacy panel`);
  // Nothing has reached this shop yet.
  const soFar = (await logLines(LOGS[id])).slice(before[id]);
  check(fromBasket(soFar, basketOrigin).length === 0 && sentTo(id) === 0, `${label}: no request from CornerNet before its card is answered (${NO_LOGS ? "browser request list" : `${soFar.length} other log lines`})`);
  if (i === 0 && AXE) await axe(page, "the first consent card, waiting for an answer");
  if (i === 0 && !NO_SHOTS) {
    await card.scrollIntoViewIfNeeded();
    await card.screenshot({ path: path.join(ROOT, "shots", `${PREFIX}-consent.png`) });
  }
  const decline = DECLINE && id === DECLINE;
  await card.locator(decline ? 'button[data-d="decline"]' : 'button[data-d="allow"]').click();
  answered.push({ id, label, decline });
  // The board must say so at once: no row may still read "Waiting for your OK" after its card is answered.
  const rowState = await page.waitForFunction((name) => {
    const row = [...document.querySelectorAll("#board-quotes .ask-row")].find((r) => r.textContent.includes(name));
    return row && !row.className.includes("is-waiting") ? row.className : false;
  }, label, { timeout: 4000 }).then((h) => h.jsonValue()).catch(() => "still is-waiting");
  check(decline ? /is-declined/.test(rowState) : /is-(asking|answered|corrected)/.test(rowState), `${label}: its board row updates as soon as the card is answered (${rowState.replace("ask-row ", "")})`);
}

// Wait for the turn to finish: one quote chip per allowed shop, none pending, and a winner.
const expected = answered.filter((a) => !a.decline && a.id !== DOWN).length;
await page.waitForFunction((n) => {
  const rows = [...document.querySelectorAll("#board-quotes .ask-row")];
  const done = rows.filter((r) => /is-(answered|corrected|unverified)/.test(r.className));
  return done.length === n && !rows.some((r) => r.className.includes("is-asking")) && !document.querySelector("#board-winner").hidden;
}, expected, { timeout: 120000 }).catch(async (err) => {
  // Say what the board looked like, so a failure here can be read without a debugger.
  const state = await page.evaluate(() => ({
    chips: [...document.querySelectorAll("#board-quotes .ask-row")].map((c) => `${c.className} | ${c.textContent.trim().slice(0, 80)}`),
    winnerHidden: document.querySelector("#board-winner")?.hidden,
    turnActive: document.querySelector(".ns-inputbar")?.dataset.turnActive,
    lastMessage: [...document.querySelectorAll(".ns-msg, .ns-message")].pop()?.textContent.trim().slice(0, 200),
  }));
  console.log("board state at timeout:", JSON.stringify(state, null, 1));
  throw err;
});
await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
check(true, `board has ${expected} quote(s)`);

for (const a of answered) {
  const lines = (await logLines(LOGS[a.id])).slice(before[a.id]);
  const ours = fromBasket(lines, basketOrigin);
  if (a.id === DOWN) { check(sentTo(a.id) > 0, `${a.label} is offline: the browser tried it after consent (${sentTo(a.id)} refused requests)`); continue; }
  if (a.decline) check(sentTo(a.id) === 0, `${a.label} declined: the browser sent it zero requests`);
  else check(sentTo(a.id) > 0, `${a.label} allowed: the browser fetched its files after consent (${sentTo(a.id)} requests)`);
  if (NO_LOGS) continue;
  if (a.decline) {
    check(ours.length === 0, `${a.label} declined: its server received zero requests from CornerNet (${lines.length} lines in all)`);
  } else {
    check(ours.length > 0 && ours.some((l) => l.path === "/agent-manifest.json"), `${a.label} allowed: manifest and bridge fetched after consent (${ours.length} requests)`);
    check(!ours.some((l) => l.auth), `${a.label}: no Authorization header reached the shop`);
  }
}

const chips = await page.$$eval("#board-quotes .ask-row", (nodes) => nodes.map((n) => ({ className: n.className, text: n.textContent.replace(/\s+/g, " ").trim() })));
check(chips.length === 3, `the board lists all three shops (${chips.length})`);
for (const chip of chips) {
  console.log(`     ${chip.text}`);
  if (/is-silent/.test(chip.className)) check(Boolean(DOWN) && chip.text.includes(SHOPS[DOWN]) && /No answer/.test(chip.text), `offline shop is shown as "No answer": ${chip.text.slice(0, 60)}`);
  else if (/is-declined/.test(chip.className)) check(Boolean(DECLINE), `declined shop is shown as declined: ${chip.text.slice(0, 40)}`);
  else check(/is-(answered|corrected)/.test(chip.className), `quote re-checked with the shop's own tool: ${chip.text.slice(0, 40)}`);
}
// The total counts up when it lands; read it once it has stopped changing.
await page.waitForFunction(() => {
  const now = document.querySelector("#board-winner .winner-total")?.textContent;
  const same = now && now === window.__lastTotal;
  window.__lastTotal = now;
  return same;
}, null, { timeout: 10000, polling: 700 });
const winner = await page.$eval("#board-winner", (n) => ({ total: n.querySelector(".winner-total")?.textContent, why: n.querySelector(".winner-why")?.textContent, facts: n.querySelector(".winner-facts")?.textContent }));
console.log(`     winner: ${winner.total} · ${winner.why}`);
console.log(`     ${winner.facts.replace(/\s+/g, " ").trim()}`);
const without = await page.$$eval("#board-winner .winner-without", (nodes) => nodes.map((n) => n.textContent));
for (const line of without) console.log(`     ${line}`);
if (DOWN) {
  check(without.some((line) => line.startsWith(`${SHOPS[DOWN]} did not answer. This is the best basket without it.`)), `the best basket says it was built without ${SHOPS[DOWN]}`);
  check(winner.total !== "₹748" && /₹\d+/.test(winner.total || ""), `a basket is still offered from the shops that answered (${winner.total})`);
  check(new RegExp(`No answer\\s*${SHOPS[DOWN]}`).test(winner.facts), "the facts name the shop that did not answer and what is left out");
}
if (DECLINE) check(without.some((line) => line.startsWith(`You declined ${SHOPS[DECLINE]}.`)), `the best basket says it was built without ${SHOPS[DECLINE]}`);
if (!DECLINE && !DOWN) {
  check(without.length === 0, "no shop is reported missing when all three answered");
  check(winner.total === "₹748", "the winner is the hand-checked ₹748 split");
  check(/Same 8 items: ₹802 vs ₹736, ₹66 less\./.test(winner.facts) && /\(₹12\), so you pay ₹748\./.test(winner.facts), "the numbers shown agree: same 8 items ₹802 vs ₹736 is ₹66 less, plus ₹12 mint is the ₹748 you pay");
  check(/₹66 cheaper/.test(winner.why), "the why names the ₹66 saving");
  check(/Mint for coriander/.test(winner.facts), "the coriander substitution shows");
}
const baskets = await page.$$eval("#board-baskets .basket", (nodes) => nodes.map((n) => ({ shop: n.querySelector(".basket-shop")?.textContent, link: n.querySelector("a.btn")?.getAttribute("href") })));
for (const b of baskets) {
  console.log(`     ${b.shop}: ${b.link}`);
  check(/#cart=/.test(b.link) && !/560034|Priya|phone/.test(b.link), `${b.shop}: hand-off link carries items only`);
}
const receipt = await page.$$eval("#receipt-list li", (nodes) => nodes.map((n) => n.textContent));
check(receipt.length >= expected * 2, `data receipt lists every contact (${receipt.length} lines)`);
const answer = await page.locator("#ns-msgs .ns-msg.bot").last().textContent();
console.log(`     final answer: ${answer.trim().slice(0, 240).replace(/\s+/g, " ")}`);
check(/Best split: ₹\d+/.test(answer) && !/could not be recorded/.test(answer), "the assistant's answer reports the split (every quote was recorded without an error)");
if (DOWN) check(answer.includes(`${SHOPS[DOWN]}: no quote recorded yet, so this basket is built without it.`), `the assistant's answer says ${SHOPS[DOWN]} gave no quote`);
if (DECLINE) check(answer.includes(`${SHOPS[DECLINE]}: declined by the shopper, so this basket is built without it.`), `the assistant's answer says ${SHOPS[DECLINE]} was declined`);

if (NO_KEY) {
  const labels = await page.$$eval("#board-winner .winner-badges .pill-scripted", (nodes) => nodes.map((n) => n.textContent));
  check(labels.length === 1 && labels[0] === "Scripted test run", `the Best basket is labelled "Scripted test run" (${labels.join(", ") || "no label"})`);
  check(await page.evaluate(() => { const label = document.querySelector("#receipt-model"); return !label.hidden && label.textContent.trim() === "Scripted test run"; }), 'the data receipt is labelled "Scripted test run"');
  check(answer.trim().endsWith("Scripted test run: no AI wrote this answer. Every figure comes from the shops' own price tools."), "the assistant's answer ends by saying no AI wrote it");
  const allowed = new Set([basketOrigin, ...Object.values(shopOrigin)]);
  const elsewhere = [...new Set(sent.filter((origin) => origin !== "null" && !allowed.has(origin)))];
  check(elsewhere.length === 0, `the browser sent nothing to any address but CornerNet and the three shops (${sent.length} requests${elsewhere.length ? `; also ${elsewhere.join(", ")}` : ""})`);
  // CornerNet's agent takes at least four steps, and each shop that answers takes two.
  if (!NO_WORKER) check(modelCalls >= 4 + 2 * expected, `the agents ran on the scripted model at CornerNet's own address (${modelCalls} chat requests to /scripted-model/v1)`);
}

// Screenshots: the board and the chat with the agents panel.
// --type-audit: the finished board, assistant and receipt keep the type rules (14 px, sans labels, 4.5:1) in both themes.
if (process.argv.includes("--type-audit")) {
  const { auditPage } = await import("./type-check.mjs");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await page.waitForTimeout(200);
    const audit = await page.evaluate(auditPage);
    check(audit.failures.length === 0, `type rules hold on the finished page, ${theme} theme (${audit.checked} pieces of text)${audit.failures.length ? `: ${audit.failures.slice(0, 14).map((f) => `${f.rule}: ${f.where} "${f.text}" ${f.detail}`).join(" | ")}` : ""}`);
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
}
if (AXE) {
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; for (const d of document.querySelectorAll("details")) if (!d.hidden && d.offsetParent) d.open = true; }, theme);
    await page.waitForTimeout(1500); // arrivals and the theme's cross-fade are over
    await axe(page, `the finished page with every fold-out open, ${theme} theme`);
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
}
if (!NO_SHOTS) {
  // The sticky header would sit across a tall element picture: hide it for the two shots.
  await page.evaluate(() => { const bar = document.querySelector(".topbar"); if (bar) bar.style.visibility = "hidden"; });
  await page.locator("#board").screenshot({ path: path.join(ROOT, "shots", `${PREFIX}-board.png`) });
  await page.locator("#agent-app").screenshot({ path: path.join(ROOT, "shots", `${PREFIX}-chat.png`) });
  await page.evaluate(() => { const bar = document.querySelector(".topbar"); if (bar) bar.style.visibility = ""; });
}

// Hand-off: open the first shop's cart link and check its cart filled from the hash.
if (baskets[0]?.link) {
  const shopPage = await context.newPage();
  await shopPage.goto(baskets[0].link);
  await shopPage.waitForFunction(() => !document.querySelector("#cart-note")?.hidden, null, { timeout: 15000 });
  const note = await shopPage.textContent("#cart-note");
  const badge = await shopPage.textContent("#cart-badge");
  check(/CornerNet/.test(note) && /₹/.test(badge), `hand-off filled ${baskets[0].shop}'s cart: ${badge}`);
  if (AXE) { await shopPage.waitForTimeout(1200); await axe(shopPage, "a shop's cart filled by a hand-off link"); }
  if (!NO_SHOTS) await shopPage.locator("#cart").screenshot({ path: path.join(ROOT, "shots", `${PREFIX}-handoff.png`) });
  await shopPage.close();
}
if (NO_KEY) {
  // A question about CornerNet gets its published answer with a proof link; anything else gets the script's one
  // fixed reply. No shop is contacted for either.
  const contactsBefore = await page.$$eval("#receipt-list li", (nodes) => nodes.length);
  const shopRequests = Object.keys(SHOPS).map(sentTo).join(",");
  await page.fill("#ns-input", "What will the shops see about me if I ask you?");
  await page.press("#ns-input", "Enter");
  await page.waitForFunction(() => /published answer/.test([...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.textContent || ""), null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 20000 }).catch(() => {});
  const said = page.locator("#ns-msgs .ns-msg.bot").last();
  const words = (await said.textContent()).trim();
  check(/Only the items on your list that it sells/.test(words) && /no AI wrote this answer/.test(words), `a question about CornerNet gets its published answer, and says no AI wrote it (${words.slice(0, 60)}…)`);
  check((await said.locator('a[href$="#privacy-panel-title"]').count()) === 1, "and the answer has a proof link");
  await page.fill("#ns-input", "Tell me a joke");
  await page.press("#ns-input", "Enter");
  await page.waitForFunction(() => /scripted test model, not an AI/.test([...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.textContent || ""), null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 20000 }).catch(() => {});
  const reply = (await page.locator("#ns-msgs .ns-msg.bot").last().textContent()).trim();
  check(reply.startsWith("I'm CornerNet's scripted test model, not an AI, so I can do two things: work through a shopping list, and answer questions about CornerNet."), `anything else gets the script's fixed reply (${reply.slice(0, 60)}…)`);
  check(await page.$$eval("#receipt-list li", (nodes) => nodes.length) === contactsBefore && Object.keys(SHOPS).map(sentTo).join(",") === shopRequests, "neither contacted a shop");
}
await browser.close();
if (axeNotes.length) { console.log("\naxe, not failing the check:"); for (const note of [...new Set(axeNotes)]) console.log(`     ${note.slice(0, 420)}`); }
console.log(failures.length ? `\n${failures.length} failure(s)` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
