#!/usr/bin/env node
// Checks CornerNet's answers in a real browser: the questions page (complete without scripts, search, links to one
// question), Under the hood, the Hard questions, the small answers beside each feature, a question typed in the chat,
// another site's page asking through the bridge, the shops' "For shopkeepers" part, and that every proof opens.
// Usage: node tools/questions-check.mjs [--env local|prod] [--browser chromium|firefox|webkit] [--online]
//   --online also looks for each proof in the public repository (needs the files to be pushed).
import * as engines from "playwright";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const NAME = arg("--browser", "chromium");
const SITES = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[arg("--env", "local")];
const HOME = SITES.cornernet;
const { questions } = JSON.parse(await readFile(path.join(ROOT, "basket/questions.json"), "utf8"));
let failures = 0;
const check = (ok, what) => { if (!ok) failures += 1; console.log(`${ok ? "ok  " : "FAIL"} ${what}`); };

const browser = await engines[NAME].launch();
const open = async (url, { width = 1440, height = 900, ...options } = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  const page = await context.newPage();
  page.on("pageerror", (error) => check(false, `page error on ${url}: ${error.message}`));
  await page.goto(url, { waitUntil: "load" });
  return { context, page };
};
const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.model === "scripted" && !document.querySelector("#ns-input")?.disabled, null, { timeout: 30000 });
const topOf = (page, selector) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), selector);

const parts = [
  async function questionsPage() {
    const bare = await open(`${HOME}/questions`, { javaScriptEnabled: false });
    const words = await bare.page.locator("#answers").innerText();
    check(questions.every((entry) => words.includes(entry.a)), `with scripts off the page shows all ${questions.length} answers`);
    check(!(await bare.page.locator("#qa-search-form").isVisible()), "and no search box that could not work");
    await bare.context.close();
    for (const width of [1440, 360]) {
      const { context, page } = await open(`${HOME}/questions#shop-lies`, { width, height: 800 });
      await page.waitForTimeout(700);
      const at = await topOf(page, "#shop-lies");
      check(at >= 40 && at < 160, `/questions#shop-lies lands on its question at ${width} px (${at} px from the top)`);
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `nothing sticks out sideways at ${width} px`);
      await page.fill("#qa-search", "telugu");
      const shown = await page.locator(".qa:visible").evaluateAll((rows) => rows.map((row) => row.id));
      check(shown.length > 0 && shown.length < 6 && shown.includes("languages"), `search finds the languages question (${shown.join(", ")})`);
      await page.fill("#qa-search", "zzz");
      check((await page.locator(".qa:visible").count()) === 0 && /No question/.test(await page.textContent("#qa-count")), "a search with no match says so");
      await context.close();
    }
  },
  async function proofs() {
    const tracked = new Set(execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n"));
    const { context, page } = await open(`${HOME}/`);
    const missing = [];
    for (const { id, proof } of questions) {
      if (proof.href.startsWith("repo:")) {
        if (!tracked.has(proof.href.slice(5).split("#")[0])) missing.push(`${id}: ${proof.href}`);
      } else if (proof.href.startsWith("#")) {
        if (!(await page.locator(proof.href).count())) missing.push(`${id}: ${proof.href}`);
      } else if ((await context.request.get(`${HOME}/${proof.href}`)).status() !== 200) missing.push(`${id}: ${proof.href}`);
    }
    check(missing.length === 0, `every proof points at something that is there (${missing.join("; ") || `${questions.length} proofs`})`);
    const files = await page.locator(".hood-files a").evaluateAll((links) => links.map((link) => link.href));
    const bad = [];
    for (const url of files) if ((await context.request.get(url)).status() !== 200) bad.push(url);
    check(files.length === 8 && bad.length === 0, `Under the hood: all ${files.length} agent files open ${bad.join(", ")}`);
    if (process.argv.includes("--online")) {
      // One request for the whole file list: GitHub turns away a page-by-page check.
      const { tree } = await (await context.request.get("https://api.github.com/repos/NaveenGaridasu/cornernet/git/trees/main?recursive=1")).json();
      const there = new Set((tree || []).map((entry) => entry.path));
      const files = questions.filter((entry) => entry.proof.href.startsWith("repo:")).map((entry) => entry.proof.href.slice(5).split("#")[0]).filter(Boolean);
      const gone = files.filter((file) => !there.has(file));
      check(there.size > 0 && gone.length === 0, `every repository proof is on GitHub (${gone.join("; ") || `${files.length} proofs`})`);
    }
    await context.close();
  },
  async function homeAndChat() {
    const { context, page } = await open(`${HOME}/`);
    const sent = [];
    page.on("request", (request) => sent.push(new URL(request.url()).origin));
    const hood = await topOf(page, "#hood");
    // Since Dec 31 the problem is told before the machinery. What must hold: the agents come straight after the five
    // steps, and the header goes there in one press.
    const next = await page.evaluate(() => document.querySelector("#how").nextElementSibling?.id === "hood");
    const link = await page.locator('.topbar a[href="#hood"]').isVisible();
    check(next && link, `Under the hood comes right after the five steps, and the header links to it (${hood} px down)`);
    await page.click("#hood-watch");
    check(await page.evaluate(() => document.querySelector(".run-player")?.open === true), "its \"See how it works\" opens the player");
    await page.keyboard.press("Escape");
    const text = await page.locator("main").innerText();
    const counts = Object.fromEntries(["₹802", "₹736", "₹748"].map((n) => [n, text.split(n).length - 1]));
    check(counts["₹802"] === 1 && counts["₹736"] === 1 && counts["₹748"] === 2, `the example's totals show only in the hero and the receipts (${JSON.stringify(counts)})`);
    check(!/No shop sees|Any corner shop/.test(await page.locator("body").innerText()), "the two claims that were too strong are gone");
    const vague = await page.locator("a").evaluateAll((links) => links.map((link) => link.textContent.trim().toLowerCase()).filter((text) => /^(more|more info|learn more|here|click here|this|start)$/.test(text)));
    check(vague.length === 0, `every link's words say where it goes (${vague.join(", ") || "none vague"})`);
    check((await page.locator("#questions .qa-fold").count()) === 8 && (await page.locator("#questions .qa-fold[open]").count()) === 0, "eight Hard questions, all closed");
    await ready(page);
    check((await page.locator(".why:not(.why-voice)[open]").count()) === 0 && await page.locator(".ai-card ~ .why, .assistant-intro .why-key").first().isVisible(), "the no-key label has \"What's different with a real AI key?\", closed");
    await page.click("#list-example");
    await page.waitForFunction(() => document.querySelectorAll("#list-parsed .chip[data-item]").length === 9 && document.querySelectorAll("#share-shops .why").length === 3, null, { timeout: 15000 });
    await page.waitForTimeout(3500);
    const first = page.locator("#share-shops .why").first();
    await first.locator("summary").focus();
    await page.keyboard.press("Enter");
    const why = (await first.locator("p").innerText()).trim();
    check(/^Rajwada Provisions sells 5 of the 9 items on your list, so it is asked only about those 5\. Full answer$/.test(why), `"Why only this?" opens from the keyboard (${why})`);
    // A question in the chat: the published answer, its proof, and no shop.
    const before = sent.filter((origin) => origin !== new URL(HOME).origin).length;
    await page.fill("#ns-input", "what does each shop see about me?");
    await page.press("#ns-input", "Enter");
    await page.waitForFunction(() => /published answer/.test([...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.textContent || ""), null, { timeout: 20000 });
    const reply = page.locator("#ns-msgs .ns-msg.bot").last();
    check((await reply.textContent()).includes(questions.find((entry) => entry.id === "shop-sees").a) && (await reply.locator("a").count()) === 2, "a typed question gets the published answer with its proof link");
    check(sent.filter((origin) => origin !== new URL(HOME).origin).length === before && (await page.locator(".ns-consent").count()) === 0, "with no card, and no request to any other site");
    // The card's own small answer, then the sum on the Best basket.
    await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false");
    await page.click("#list-ask");
    for (let i = 0; i < 3; i += 1) {
      const button = page.locator('.ns-consent button[data-d="allow"]:enabled').first();
      await button.waitFor({ timeout: 30000 });
      const card = page.locator(".ns-consent").last();
      if (i === 0) {
        const note = card.locator(".why");
        check((await note.count()) === 1 && !(await note.evaluate((node) => node.open)), "the approval card has \"What happens if I say no?\", closed");
        await note.locator("summary").focus();
        await page.keyboard.press("Enter");
        check(/Nothing is sent to this shop/.test(await note.locator("p").innerText()) && await button.isVisible(), "opening it answers the question and not the card");
      }
      await button.click();
      await page.waitForTimeout(200);
    }
    await page.waitForFunction(() => document.querySelector("#board-winner .winner-total")?.textContent.includes("748"), null, { timeout: 60000 });
    check((await page.locator(".ns-consent .why").count()) === 0, "an answered card no longer asks \"What happens if I say no?\"");
    const sum = page.locator("#board-winner .why").first();
    await sum.locator("summary").click();
    const steps = await sum.locator("li").allInnerTexts();
    const amount = (text) => [...text.matchAll(/₹([\d,.]+)/g)].map((match) => Number(match[1].replace(/,/g, "")));
    check(steps.length === 4 && steps.every((line) => { const all = amount(line); return Math.abs(all.slice(0, -1).reduce((a, b) => a + b, 0) - all.at(-1)) < 0.005; }) && steps.at(-1) === "₹476 + ₹140 + ₹132 = ₹748", `"How is this worked out?" adds up, line by line (${steps.join(" | ")})`);
    await context.close();
  },
  async function anotherSitesAgent() {
    // From a shop's page, with that site's own copy of the runtime, as any visitor's agent on any site would ask.
    const { context, page } = await open(`${SITES.greenleaf}/`);
    const got = await page.evaluate(async (home) => {
      const { ActionRegistry } = await import("/runtime/actions.js");
      const { registerRemoteActions } = await import("/runtime/action-transport.js");
      const manifest = await (await fetch(`${home}/agent-manifest.json`)).json();
      const registry = new ActionRegistry();
      const scope = { base: home, network: "cornernet_basket" };
      await registerRemoteActions(registry, scope, manifest);
      const entries = [...registry.entries.values()];
      const ask = entries.find((entry) => entry.name === "answer_question");
      return { names: entries.map((entry) => entry.name), answer: ask ? await ask.execute({ question: "Are these real shops?" }, { requestId: "check-1" }) : null };
    }, HOME);
    check(got.names.join() === "answer_question", `another site is offered one read and nothing else (${got.names.join(", ")})`);
    check(got.answer?.id === "real-shops" && /made up for this demo/.test(got.answer.answer) && /^https?:\/\//.test(got.answer.proof.url), "and it gets the published answer with a full proof address");
    await context.close();
  },
  async function shopkeepers() {
    await Promise.all(["ravi", "greenleaf", "dailybake"].map(async (id) => {
      for (const width of id === "ravi" ? [1440, 390] : [390]) {
        const { context, page } = await open(`${SITES[id]}/#shopkeepers`, { width, height: 844 });
        await page.waitForFunction(() => document.querySelectorAll("#product-grid .product").length > 5);
        await page.waitForTimeout(1500);
        const at = await page.evaluate(() => Math.round(document.querySelector("#shopkeepers-heading").getBoundingClientRect().top - document.querySelector(".topbar").getBoundingClientRect().bottom));
        const words = await page.locator("#shopkeepers").innerText();
        check(at >= 0 && at < 200 && /No commission/.test(words) && /cannot join alone yet/.test(words), `${id}: a link to "For shopkeepers" lands with its heading clear of the header at ${width} px (${at} px below it), and it says the honest things`);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id}: nothing sticks out sideways at ${width} px`);
        await context.close();
      }
    }));
    for (const width of [1440, 390]) {
      const { context, page } = await open(`${HOME}/#publish`, { width, height: 844 });
      await ready(page);
      await page.waitForTimeout(1500);
      const seen = await page.evaluate(() => { const r = [...document.querySelectorAll(".footer-title")].find((node) => node.textContent === "Publish your shop").getBoundingClientRect(); return Math.round(r.top); });
      check(seen > 0 && seen < 844, `"Publish your shop" is on screen after a shop's link at ${width} px (${seen} px from the top)`);
      await context.close();
    }
  },
];
await Promise.all(parts.map((part) => part().catch((error) => check(false, `${part.name}: ${error.message.split("\n")[0]}`))));
await browser.close();
console.log(failures ? `\n${failures} failure(s)` : `\nall checks passed (${NAME})`);
process.exit(failures ? 1 : 0);
