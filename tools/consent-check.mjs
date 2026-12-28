#!/usr/bin/env node
// Checks the approval card itself, on the no-key run. It changes nothing.
//
//   1. One card, one deliberate answer: a double-click on "Allow" allows that shop only.
//      The second click (120, 300 and 500 ms after the first) lands where the next shop's
//      card appears; that shop must stay unasked, and its card must still be waiting.
//   2. A card has two answers, "Allow" and "Decline". There is no "Always allow".
//   3. Every request shows a card: asking again, with more on the list, shows a new card for
//      each shop and a new "Sent" line in the receipt for each. Nothing goes out unseen.
//   4. The keyboard still answers a card (Enter on "Allow").
//   5. On a touch phone one tap answers each card, and the chat box cuts nothing off.
//
// Usage (local sites up on 8081-8084, built with `node build.mjs --env local`):
//   node tools/consent-check.mjs [--basket http://localhost:8084] [--browser chromium|firefox|webkit]
import { chromium, firefox, webkit } from "playwright";

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BASKET = arg("--basket", "http://localhost:8084").replace(/\/$/, "");
const ENGINE = { chromium, firefox, webkit }[arg("--browser", "chromium")];
if (!ENGINE) { console.error("--browser must be chromium, firefox or webkit"); process.exit(2); }

let failed = 0;
const check = (ok, text) => { console.log(`${ok ? "ok  " : "FAIL"} ${text}`); if (!ok) failed += 1; };

const browser = await ENGINE.launch();

/** A fresh visitor on the example list, with the first card waiting. */
async function start({ ask: asks = true } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const sent = [];
  context.on("request", (request) => { try { sent.push(new URL(request.url()).origin); } catch { /* not a URL */ } });
  const page = await context.newPage();
  page.on("pageerror", (error) => check(false, `page error: ${error.message}`));
  await page.goto(`${BASKET}/`);
  await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
  const origins = await page.evaluate(async () => (await import("/js/partners.js")).PARTNERS.map((partner) => partner.origin));
  await page.click("#list-example");
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  if (asks) {
    await ask(page);
    await page.locator(".ns-consent").first().waitFor({ timeout: 30000 });
  }
  return { context, page, sent, origins, sentTo: (index) => sent.filter((origin) => origin === origins[index]).length };
}

async function ask(page) {
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
}

const turnOver = (page) => page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
const allowedLines = (page) => page.evaluate(() => [...document.querySelectorAll("#receipt-list li")].filter((line) => /asked its assistant/.test(line.textContent) && /Sent ·/.test(line.textContent)).length);
const openCards = (page) => page.locator('.ns-consent:has(button[data-d="allow"])').count();

const GUARD_MS = 600; // DOUBLE_CLICK_MS in basket/site.js

// 1. A double-click on "Allow" never answers the next card.
for (const gap of [120, 300, 500]) {
  // The page takes two presses inside GUARD_MS as one double-click. On a busy machine the pause between this
  // test's two presses can stretch past that, and then it has tested two separate presses, not a double-click.
  // So the real gap is measured, and a stretched try is thrown away and made again.
  let run; let page; let real = 0;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    run = await start();
    page = run.page;
    await page.waitForTimeout(900); // the card has settled, as it has for a person reading it
    const box = await page.locator(".ns-consent").first().locator('button[data-d="allow"]').boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.click(x, y);
    const first = Date.now();
    await page.waitForTimeout(gap);
    await page.mouse.click(x, y);
    real = Date.now() - first; // at most this long between the two presses
    if (real < GUARD_MS) break;
    console.log(`note double-click ${gap} ms apart: the two presses landed ${real} ms apart on this try (busy machine), trying again`);
    await run.context.close();
    run = null;
  }
  if (!run) { check(false, `double-click ${gap} ms apart: could not be timed, the presses landed ${real} ms apart four times; run this again on a quiet machine`); continue; }
  await page.waitForTimeout(2500);
  const lines = await allowedLines(page);
  check(lines === 1, `double-click ${gap} ms apart: one shop allowed, not two (${lines} "Sent" line${lines === 1 ? "" : "s"})`);
  check(run.sentTo(1) === 0, `double-click ${gap} ms apart: nothing went to the second shop (${run.sentTo(1)} requests)`);
  check((await openCards(page)) === 1, `double-click ${gap} ms apart: the second shop's card is still waiting for an answer`);
  // The run goes on as usual from here.
  await page.locator(".ns-consent").nth(1).locator('button[data-d="allow"]').click();
  await page.locator(".ns-consent").nth(2).locator('button[data-d="allow"]').click({ timeout: 30000 });
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden, null, { timeout: 60000 });
  await turnOver(page);
  const total = (await page.textContent("#board-winner .winner-total")).trim();
  check(total === "₹748", `double-click ${gap} ms apart: the run still ends at ₹748 (${total})`);
  await run.context.close();
}

// 1b. The same with a stalled page: the second press lands while the page is busy for a second, and is handled late.
{
  const run = await start();
  const { page } = run;
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    new MutationObserver((_, me) => {
      if (document.querySelectorAll(".ns-consent").length < 2) return;
      me.disconnect();
      setTimeout(() => { const from = performance.now(); while (performance.now() - from < 1000); }, 0);
    }).observe(document.querySelector("#ns-msgs"), { childList: true, subtree: true });
  });
  const box = await page.locator(".ns-consent").first().locator('button[data-d="allow"]').boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(300);
  await page.mouse.click(x, y);
  await page.waitForTimeout(2500);
  const lines = await allowedLines(page);
  check(lines === 1 && run.sentTo(1) === 0, `double-click on a page stalled for a second: one shop allowed, not two (${lines} "Sent", ${run.sentTo(1)} requests to the second shop)`);
  await run.context.close();
}

// 1c. A double-click on "Ask the shops" does not answer the first card.
{
  const run = await start({ ask: false });
  const { page } = run;
  const held = await page.evaluate(() => new Promise((done) => {
    const from = performance.now();
    new MutationObserver((_, me) => {
      const allow = document.querySelector('.ns-consent button[data-d="allow"]');
      if (!allow) return;
      me.disconnect();
      setTimeout(() => done({ after: Math.round(performance.now() - from), held: allow.disabled }), 0);
    }).observe(document.querySelector("#ns-msgs"), { childList: true, subtree: true });
    document.querySelector("#list-ask").click();
  }));
  check(held.held || held.after >= GUARD_MS, `"Ask the shops": a first card that comes up at once does not take a click yet (${JSON.stringify(held)})`);
  await page.locator(".ns-consent").first().locator('button[data-d="allow"]').click({ timeout: 10000 });
  check((await allowedLines(page)) === 1, "and then takes one as usual");
  await run.context.close();
}

// 2, 3 and 4. Two answers only; the keyboard works; asking again shows new cards.
{
  const run = await start();
  const { page } = run;
  const first = page.locator(".ns-consent").first();
  const answers = await first.locator(".ns-consent-actions button").evaluateAll((buttons) => buttons.map((button) => button.textContent.trim()));
  check(answers.join(" | ") === "Allow | Decline", `a card offers two answers, with no "Always allow" (${answers.join(" | ")})`);
  await page.waitForTimeout(700);
  await first.locator('button[data-d="allow"]').focus();
  await page.keyboard.press("Enter");
  await page.locator(".ns-consent").nth(1).waitFor({ timeout: 30000 });
  check((await allowedLines(page)) === 1, "Enter on Allow answers the card");
  for (const index of [1, 2]) await page.locator(".ns-consent").nth(index).locator('button[data-d="allow"]').click({ timeout: 30000 });
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden, null, { timeout: 60000 });
  await turnOver(page);
  check((await page.locator(".ns-consent").count()) === 3 && (await allowedLines(page)) === 3, "first run: three cards, three \"Sent\" lines");
  const before = [0, 1, 2].map((index) => run.sentTo(index));

  // More on the list, then ask again. Each shop that is asked again shows its card again.
  await page.fill("#list-text", `${await page.inputValue("#list-text")}\nsugar 1kg\nbutter 100g`);
  await page.dispatchEvent("#list-text", "input");
  await page.dispatchEvent("#list-text", "change");
  await page.waitForTimeout(1200);
  await ask(page);
  await page.locator(".ns-consent").nth(3).waitFor({ timeout: 30000 }).catch(() => {});
  const fourth = await page.locator(".ns-consent").count();
  check(fourth === 4, `asking again shows a new card before anything is sent (${fourth} cards)`);
  const early = [0, 1, 2].map((index) => run.sentTo(index) - before[index]);
  check(early.every((count) => count === 0), `no shop was contacted again before its new card was answered (${early.join(", ")} new requests)`);
  for (let index = 3; index < 6; index += 1) {
    const card = page.locator(".ns-consent").nth(index);
    if (!(await card.waitFor({ timeout: 30000 }).then(() => true, () => false))) break;
    check((await card.locator('button[data-d="always"]').count()) === 0, `card ${index + 1} has no "Always allow"`);
    await card.locator('button[data-d="allow"]').click();
  }
  await turnOver(page);
  await page.waitForTimeout(800);
  const cards = await page.locator(".ns-consent").count();
  const lines = await allowedLines(page);
  check(cards === lines && cards > 3, `second run: every shop asked again showed a card and has its own "Sent" line (${cards} cards, ${lines} lines)`);
  await run.context.close();
}

// 5. On a touch phone, one tap on each "Allow" answers that card, all three: nothing moves under the finger.
if (arg("--browser", "chromium") !== "firefox") { // Firefox cannot imitate a touch phone here
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${BASKET}/`);
  await page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 30000 });
  await page.tap("#hero-example");
  await page.waitForTimeout(1800);
  await page.tap(".phone-bar-go");
  const landed = [];
  for (let i = 0; i < 3; i += 1) {
    const allow = page.locator(".ns-consent").nth(i).locator('button[data-d="allow"]');
    await allow.waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1000);
    await allow.tap({ timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(300);
    landed.push(await allow.count() === 0);
  }
  check(landed.every(Boolean), `on a touch phone, one tap on each Allow answers it (${landed.join(", ")})`);
  const fits = await page.evaluate(() => { const c = document.querySelector("#agent-app .ns-chat"); return c.scrollHeight - c.clientHeight; });
  check(fits <= 1, `on a phone the chat box holds all its parts (${fits} px cut off)`);
  await context.close();
}

await browser.close();
console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
