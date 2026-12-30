// "See how it works": the six simple pictures, and the recorded screens behind them (basket/js/test-run.js).
//   node tools/run-player-check.mjs [--basket http://localhost:8084]
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { SCENES } from "../basket/js/test-run-scenes.js";

const at = process.argv.indexOf("--basket");
const BASKET = (at > -1 ? process.argv[at + 1] : "http://localhost:8084").replace(/\/$/, "");
let failed = 0;
const say = (ok, words, more = "") => { if (!ok) failed += 1; console.log(`${ok ? "ok  " : "FAIL"} ${words}${more ? ` (${more})` : ""}`); };

// The prices in the pictures are the shops' own.
const price = async (shop, item, packs = 1) => { const list = []; JSON.stringify(JSON.parse(await readFile(new URL(`../shops/${shop}.config.json`, import.meta.url))), (_, v) => { if (v?.item === item && v.price) list.push(v.price); return v; }); return (Math.min(...list) / 100) * packs; };
for (const [words, value] of [["Rajwada</span><strong>₹", await price("ravi", "onion", 2)], ["Green Leaf</span><strong>₹", await price("greenleaf", "onion", 2)], ["Daily Bake</span><strong>₹", await price("dailybake", "eggs")], ["Rajwada</span><strong>₹", await price("ravi", "eggs")]])
  say(SCENES[2].art.includes(`${words}${value}<`), `the picture shows ${words.split("<")[0]}'s own price, ₹${value}`);
say([476, 140, 132].reduce((a, b) => a + b) === 748 && ["₹476", "₹140", "₹132", "₹748"].every((n) => SCENES[4].art.includes(n)), "the three parts add up to the total, ₹748");

const browser = await chromium.launch();
const open = async (size, more = {}) => {
  const page = await (await browser.newContext({ viewport: size, ...more })).newPage();
  page.on("pageerror", (e) => say(false, "no page error", e.message));
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  return page;
};
const state = (page) => page.evaluate(() => { const d = document.querySelector(".run-player"); return { open: Boolean(d?.open), step: d?.querySelector(".run-count").textContent, title: d?.querySelector("h2").textContent, main: d?.querySelector(".run-main").innerText.trim(), y: Math.round(scrollY) }; });

await Promise.all([
  (async () => {
    const page = await open({ width: 1151, height: 877 });
    const asked = []; page.on("request", (r) => asked.push(r.url()));
    await page.click("#hero-watch");
    const seen = new Set(); const began = Date.now();
    let now = await state(page);
    say(now.open && now.y === 0, "the button opens the player where the visitor is, without moving the page");
    while (now.main !== "Play again" && Date.now() - began < 40000) { seen.add(now.title); await page.waitForTimeout(150); now = await state(page); }
    const took = (Date.now() - began) / 1000;
    say(seen.size === 6, "it goes through all six steps by itself", `${seen.size} seen`);
    say(took > 18 && took < 30, "in about 20 seconds", `${took.toFixed(1)} s`);
    say(asked.length === 0, "nothing is sent while the pictures play", asked.slice(0, 2).join(" "));
    await page.click(".run-main"); await page.waitForTimeout(500); now = await state(page);
    say(now.step === "Step 1 of 6" && now.main === "Pause", "Play again starts it again from step 1");
    await page.click(".run-main"); await page.waitForTimeout(4500); now = await state(page);
    say(now.step === "Step 1 of 6" && now.main === "Play", "Pause holds it");
    await page.click('.run-player [data-do="next"]'); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(200);
    say((await state(page)).step === "Step 3 of 6", "Next and the arrow key move it on");
    await page.click(".run-turn"); await page.waitForTimeout(900);
    const real = await page.evaluate(() => { const i = document.querySelector(".run-picture.is-on img"); return { n: document.querySelectorAll(".run-player picture").length, wide: i?.naturalWidth, title: document.querySelector(".run-note").innerText }; });
    say(real.n === 7 && real.wide > 1000 && /scripted test model/.test(real.title), "\"See the real screens\" shows the seven recorded screens, labelled as a scripted test", JSON.stringify(real).slice(0, 160));
    await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    say(!(await state(page)).open && (await page.evaluate(() => document.activeElement.id)) === "hero-watch", "Escape closes it, back on the button that opened it");
    await page.click("#run-first summary"); await page.waitForTimeout(150);
    say((await state(page)).open, "the row by the assistant opens the same player");
    await page.click(".run-try"); await page.waitForTimeout(1200);
    say(!(await state(page)).open && (await page.inputValue("#list-text")).includes("toor dal"), "Try it yourself closes it and fills in the example list");
  })(),
  (async () => {
    const page = await open({ width: 1280, height: 800 }, { reducedMotion: "reduce" });
    await page.click("#hero-watch"); await page.waitForTimeout(4500);
    const now = await state(page);
    say(now.step === "Step 1 of 6" && now.main === "Play", "with reduced motion it waits for the visitor");
  })(),
  ...[["phone 360", 360, 640], ["phone 390", 390, 844], ["tablet", 820, 1180], ["low laptop", 1280, 640], ["desktop", 1440, 900]].map(async ([name, width, height]) => {
    const page = await open({ width, height });
    await page.click("#hero-watch"); await page.click(".run-main");
    const bad = [];
    for (const kind of ["simple", "real"]) {
      if (kind === "real") { await page.click(".run-turn"); await page.click(".run-main"); }
      for (let i = 0; i < (kind === "real" ? 7 : 6); i += 1) {
        await page.click(`.run-player [data-step="${i}"]`); await page.waitForTimeout(250);
        const spills = await page.evaluate(() => {
          for (const a of document.getAnimations()) if (a.effect?.target?.closest?.(".run-scene")) a.finish();
          const box = document.querySelector(".run-player").getBoundingClientRect(); const on = document.querySelector(".run-picture.is-on"); const r = on.getBoundingClientRect();
          const out = [...on.querySelectorAll("*")].filter((n) => !n.closest("svg") || n.matches("svg")).filter((n) => { const q = n.getBoundingClientRect(); return q.width && (q.bottom > r.bottom + 2 || q.top < r.top - 16 || q.right > r.right + 2 || q.left < r.left - 2); });
          const cut = [...document.querySelectorAll(".run-player button, .run-player p, .run-player h2")].filter((n) => { const q = n.getBoundingClientRect(); return q.width && (q.bottom > box.bottom + 1 || q.right > box.right + 1 || q.left < box.left - 1 || q.top < box.top - 1); });
          return [...out, ...cut].slice(0, 2).map((n) => n.className?.toString() || n.tagName);
        });
        if (spills.length) bad.push(`${kind} ${i + 1}: ${spills}`);
      }
    }
    say(bad.length === 0, `${name} ${width} x ${height}: every picture and button fits`, bad.join("; "));
  }),
]);
await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
