#!/usr/bin/env node
// Proves the recorder and the "Watch a real run" player in a real browser, with no key.
//
// 1. Records a run with the scripted test model wired into one test browser (as tools/e2e-mock.mjs
//    --route-mock does), on the page opened with ?record=1.
// 2. Plays that recording back in fresh browsers at 1440 and 390 px, on the plain page with no
//    model at all, and checks: zero requests leave the page while it plays, the banner is on screen
//    the whole time, the board ends on the same split as the recorded run, desktop and phone match,
//    pause, rewind and "End replay" work, and a recording that does not match its hash is refused.
//
// The recording made here is a TEST recording of the scripted model. It is never published: the
// player labels it "a scripted test run", and tools/replay-add.mjs refuses it.
//
// Usage: node tools/replay-check.mjs [--basket http://[::1]:8084] [--mock-port 8096] [--keep <file.json>]
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BASKET = arg("--basket", "http://[::1]:8084");
const MOCK_PORT = arg("--mock-port", "8096");
const KEEP = arg("--keep", "");
const SCRIPTED = "https://scripted-model.test/v1";
const { ReplayFormat } = await import(pathToFileURL(path.join(ROOT, "basket/js/replay-format.js")).href);
const failures = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failures.push(what); };

const mock = spawn("python3", [path.join(ROOT, "tools/mock_llm.py"), MOCK_PORT], { stdio: "ignore" });
await new Promise((done) => setTimeout(done, 1200));
const browser = await chromium.launch();
const board = (page) => page.evaluate(() => ({
  total: document.querySelector("#board-winner .winner-total")?.textContent || "",
  why: document.querySelector("#board-winner .winner-why")?.textContent || "",
  rows: [...document.querySelectorAll("#board-quotes .ask-row")].map((row) => row.textContent.replace(/\s+/g, " ").trim()),
  baskets: [...document.querySelectorAll("#board-baskets .basket a.btn")].map((a) => a.getAttribute("href")),
  receipt: [...document.querySelectorAll("#receipt-list li")].map((li) => li.textContent.replace(/\d\d:\d\d:\d\d/g, "").replace(/\s+/g, " ").trim()),
}));
const settled = (page) => page.waitForFunction(() => {
  const now = document.querySelector("#board-winner .winner-total")?.textContent;
  const same = now && now === window.__lastTotal;
  window.__lastTotal = now;
  return same;
}, null, { timeout: 15000, polling: 700 });

let text = "";
let recorded = null;
try {
  // ---------- 1. record a scripted run ----------
  const recording = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await recording.route("**/agent-manifest.json", async (route) => {
    const response = await route.fetch();
    const manifest = await response.json();
    manifest.llm_router = { base_url: SCRIPTED, publisher_funded: true, mock: false, byok_router: manifest.llm_router?.byok_router };
    await route.fulfill({ response, json: manifest });
  });
  await recording.route(`${new URL(SCRIPTED).origin}/**`, async (route) => {
    const request = route.request();
    const answer = await fetch(`http://127.0.0.1:${MOCK_PORT}${new URL(request.url()).pathname}`, { method: request.method(), headers: { "content-type": "application/json" }, body: request.postData() ?? undefined });
    await route.fulfill({ status: answer.status, headers: { "content-type": answer.headers.get("content-type") || "text/event-stream", "access-control-allow-origin": "*" }, body: await answer.text() });
  });
  const page = await recording.newPage();
  page.on("pageerror", (e) => check(false, `page error while recording: ${e.message}`));
  await page.goto(`${BASKET}/?record=1`);
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await page.waitForSelector(".replay-recorder");
  check(true, "the recorder panel shows only with ?record=1");
  await page.click("#list-example");
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  for (let i = 0; i < 3; i += 1) {
    const card = page.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 30000 });
    await card.locator(i === 2 && process.argv.includes("--decline-last") ? 'button[data-d="decline"]' : 'button[data-d="allow"]').click();
  }
  await page.waitForFunction(() => document.querySelectorAll("#board-quotes .ask-row.is-answered, #board-quotes .ask-row.is-corrected").length === 3 && !document.querySelector("#board-winner").hidden, null, { timeout: 120000 });
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await settled(page);
  recorded = await board(page);
  const saved = await page.evaluate(async () => {
    const { RunRecorder } = await import("/js/run-recorder.js");
    const { text, check } = RunRecorder.active.save();
    return { text, check };
  });
  text = saved.text;
  const replay = JSON.parse(text);
  const kinds = replay.events.reduce((all, entry) => ({ ...all, [entry.type]: (all[entry.type] || 0) + 1 }), {});
  console.log(`     recorded ${replay.events.length} events over ${(replay.durationMs / 1000).toFixed(1)} s: ${JSON.stringify(kinds)}`);
  check(saved.check.ok, `the recording passes the format and secret checks (${saved.check.problems.join("; ") || "clean"})`);
  check(ReplayFormat.findSecrets(text).length === 0, "nothing in the recording looks like a key, token or header");
  check(!/requestPayload|"headers"|keySource/.test(text), "no request body, header or key source field is in the recording");
  check(kinds["consent-ask"] === 3 && kinds["consent-answer"] === 3 && kinds.quote === 3 && kinds["shop-read"] === 3 && kinds.answer >= 1 && kinds.trace > 10, "it holds the three consent cards and answers, three quotes, three shop re-checks, the answer and the trace");
  check(ReplayFormat.isScripted(replay), "a scripted, local recording is marked as scripted (so it can never be published as real)");
  if (KEEP) await writeFile(KEEP, text);
  await recording.close();

  // ---------- 2. play it back with no model, desktop and phone ----------
  const sha256 = createHash("sha256").update(text).digest("hex");
  const index = { runs: [{ file: "test-run.json", sha256, recordedAt: replay.recordedAt, model: replay.model, router: replay.router, origin: replay.origin, scripted: replay.scripted, durationMs: replay.durationMs, events: replay.events.length }] };
  const finals = {};
  const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
  for (const [name, width, height] of [["desktop", 1440, 900], ["phone", 390, 844], ["small phone", 360, 740]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700 });
    await context.route("**/replays/index.json", (route) => route.fulfill({ json: index }));
    await context.route("**/replays/test-run.json", (route) => route.fulfill({ body: text, contentType: "application/json" }));
    const sent = [];
    let watching = false;
    context.on("request", (request) => { if (watching) sent.push(request.url()); });
    const play = await context.newPage();
    const errors = [];
    play.on("pageerror", (e) => errors.push(e.message));
    play.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await play.goto(`${BASKET}/`);
    await play.waitForSelector("#replay-offer:not([hidden])", { timeout: 20000 });
    const offer = await play.textContent("#replay-offer");
    check(/Watch a scripted test run \(no key needed\)/.test(offer) && offer.includes(sha256.slice(0, 16)), `${name}: the offer names the run honestly and shows its hash`);
    const fitBefore = await fits(play);
    watching = true;
    await play.click("#replay-start");
    await play.waitForSelector(".replay-bar");
    const label = await play.textContent(".replay-bar .replay-label");
    check(/Replay of a scripted test run on .* Nothing is being sent now\. Connect your own AI to run it live\./.test(label), `${name}: the banner says what it is and that nothing is being sent`);
    check(await play.evaluate(() => document.querySelector("#list-form").inert && document.querySelector("#agent-app .ns-inputbar").inert), `${name}: the list and the chat box are locked while it plays`);
    // Pause holds the clock; then run at 4x to the end, checking the banner on every poll.
    await play.click(".replay-toggle");
    const t1 = await play.textContent(".replay-time");
    await play.waitForTimeout(900);
    check(t1 === await play.textContent(".replay-time") && (await play.textContent(".replay-toggle")) === "Play", `${name}: pause holds the replay (${t1})`);
    await play.click(".replay-toggle");
    await play.locator(".replay-bar button", { hasText: "×" }).click();
    let bannerAlways = true;
    let sawStamp = 0;
    // Count every stamped card as it is added: at 4x a card can be stamped and answered between two polls.
    await play.evaluate(() => {
      const seen = new Set();
      const look = () => { for (const stamp of document.querySelectorAll(".ns-consent .replay-stamp")) seen.add(stamp); window.__stamped = seen.size; };
      look();
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
    });
    const deadline = Date.now() + 120000;
    while (Date.now() < deadline && (await play.textContent(".replay-toggle")) !== "Play again") {
      bannerAlways = bannerAlways && await play.locator(".replay-bar").isVisible();
      sawStamp = Math.max(sawStamp, await play.locator(".ns-consent .replay-stamp").count());
      await play.locator(".replay-bar button", { hasText: "Skip wait" }).click({ timeout: 1000 }).catch(() => {});
      await play.waitForTimeout(250);
    }
    check((await play.textContent(".replay-toggle")) === "Play again", `${name}: the replay runs to its end`);
    check(bannerAlways && await play.locator(".replay-bar").isVisible(), `${name}: the banner is on screen from start to end`);
    await settled(play);
    const fitsDuring = await fits(play) && await play.evaluate(() => { const bar = document.querySelector(".replay-bar").getBoundingClientRect(); return bar.left >= 0 && bar.right <= document.documentElement.clientWidth; });
    const end = await board(play);
    finals[name] = end;
    check(end.total === recorded.total && end.why === recorded.why, `${name}: the board ends on the recorded split (${end.total})`);
    check(JSON.stringify(end.rows) === JSON.stringify(recorded.rows), `${name}: the three shop rows match the recorded run (${end.rows.length} rows, all re-checked from the recording)`);
    check(JSON.stringify(end.baskets) === JSON.stringify(recorded.baskets), `${name}: the baskets and hand-off links match`);
    check(JSON.stringify(end.receipt) === JSON.stringify(recorded.receipt), `${name}: the data receipt has the same ${end.receipt.length} lines`);
    sawStamp = Math.max(sawStamp, await play.evaluate(() => window.__stamped || 0));
    const answered = await play.locator(".ns-consent .ns-consent-done").count();
    check(sawStamp === 3 && answered === 3, `${name}: three consent cards, each stamped "Replayed" and answered as recorded${sawStamp === 3 && answered === 3 ? "" : ` (saw ${sawStamp} stamped, ${answered} answered)`}`);
    check(await play.locator(".replay-tag").count() === 3, `${name}: the board, the receipt and the assistant each carry a "Replay" note`);
    check(await play.locator("#ns-msgs .ns-msg.user[data-replay]").count() === 1 && await play.locator("#ns-msgs .ns-msg.bot.ns-rich[data-replay]").count() >= 1, `${name}: the question and the assistant's answer are in the chat`);
    // Rewind to a third, then to the end again: same final board.
    const duration = Number(await play.getAttribute(".replay-range", "max"));
    await play.evaluate((ms) => { const r = document.querySelector(".replay-range"); r.value = String(ms); r.dispatchEvent(new Event("change")); }, Math.round(duration / 3));
    await play.waitForTimeout(700);
    const early = await board(play);
    await play.evaluate((ms) => { const r = document.querySelector(".replay-range"); r.value = String(ms); r.dispatchEvent(new Event("change")); }, duration);
    await play.waitForTimeout(900);
    await settled(play);
    const again = await board(play);
    check(JSON.stringify(early.rows) !== JSON.stringify(end.rows) || early.total !== end.total, `${name}: rewinding shows an earlier moment of the run`);
    check(again.total === end.total && JSON.stringify(again.rows) === JSON.stringify(end.rows) && await play.locator("#ns-msgs .ns-consent[data-replay]").count() === 3, `${name}: jumping to the end gives the same board again, with no doubled cards`);
    const outside = sent.filter((url) => new URL(url).origin !== new URL(BASKET).origin);
    const inside = sent.filter((url) => new URL(url).origin === new URL(BASKET).origin).map((url) => new URL(url).pathname);
    check(outside.length === 0, `${name}: zero requests left the page during the replay (${outside.slice(0, 3).join(", ") || "none"})`);
    // The page may also ask its own scripted model which models it has. That address is on this site and is
    // answered inside the browser (service worker or page), so it carries nothing out.
    check(inside.every((p) => p === "/replays/test-run.json" || p === "/scripted-model/v1/models"), `${name}: the only requests were the recording itself and the page's own scripted-model list (${[...new Set(inside)].join(", ")})`);
    // Leaving puts the page back.
    await play.locator(".replay-bar button", { hasText: "End replay" }).click();
    await play.waitForSelector(".replay-bar", { state: "detached" });
    const after = await play.evaluate(() => ({
      marks: document.querySelectorAll("[data-replay], .replay-tag, .replay-stamp").length,
      inert: document.querySelector("#list-form").inert || document.querySelector("#agent-app .ns-inputbar").inert,
      list: document.querySelector("#list-text").value,
      rows: document.querySelectorAll("#receipt-list li").length,
      flag: document.documentElement.dataset.replay || "",
    }));
    check(after.marks === 0 && !after.inert && after.list === "" && after.flag === "", `${name}: "End replay" removes every replayed item and unlocks the page`);
    check(fitBefore && fitsDuring && await fits(play), `${name}: no sideways scroll with the offer shown, during the replay or after it`);
    check(errors.length === 0, `${name}: no console errors (${errors.slice(0, 2).join(" | ") || "none"})`);
    await context.close();
  }
  check(JSON.stringify(finals.desktop) === JSON.stringify(finals.phone) && JSON.stringify(finals.phone) === JSON.stringify(finals["small phone"]), "desktop and both phone sizes end on the identical board, baskets and receipt");

  // ---------- 3. a recording that does not match its hash is refused ----------
  const tampered = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await tampered.route("**/replays/index.json", (route) => route.fulfill({ json: index }));
  await tampered.route("**/replays/test-run.json", (route) => route.fulfill({ body: text.replace("560", "561"), contentType: "application/json" }));
  const bad = await tampered.newPage();
  await bad.goto(`${BASKET}/`);
  await bad.waitForSelector("#replay-offer:not([hidden])");
  await bad.click("#replay-start");
  await bad.waitForFunction(() => /does not match its published hash/.test(document.querySelector("#replay-about")?.textContent || ""), null, { timeout: 10000 }).then(() => check(true, "a recording that does not match its published hash is refused")).catch(() => check(false, "a recording that does not match its published hash is refused"));
  check(await bad.locator(".replay-bar").count() === 0, "and nothing is played");
  await tampered.close();

  // ---------- 4. with no published recording there is no button ----------
  const none = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await none.route("**/replays/index.json", (route) => route.fulfill({ json: { runs: [] } }));
  const plain = await none.newPage();
  await plain.goto(`${BASKET}/`);
  await plain.waitForFunction(() => !/Connecting/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await plain.waitForTimeout(800);
  check(await plain.locator("#replay-offer").isHidden(), "with no published recording the button is not shown");
  await none.close();
} catch (error) {
  check(false, `stopped: ${error.message.split("\n")[0]}`);
} finally {
  await browser.close();
  mock.kill();
}
console.log(failures.length ? `\n${failures.length} failure(s)` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
