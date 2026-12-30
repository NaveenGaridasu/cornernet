// Can every control on the page really be pressed? Each visible button, link, field and fold is brought to the middle
// of the screen, and the thing under its centre must be the control itself, not something lying over it.
// Before a run and after one (the example list, all three shops allowed), at phone, tablet and desktop sizes.
//   node tools/press-check.mjs [--basket http://localhost:8084]
import { chromium } from "playwright";

const at = process.argv.indexOf("--basket");
const BASKET = (at > -1 ? process.argv[at + 1] : "http://localhost:8084").replace(/\/$/, "");
const SIZES = { "phone 360": [360, 740, true], "phone 390": [390, 844, true], "tablet 820": [820, 1180, true], "desktop 1151": [1151, 877, false], "desktop 1440": [1440, 900, false] };
let failed = 0;
const say = (ok, words) => { if (!ok) failed += 1; console.log(`${ok ? "ok  " : "FAIL"} ${words}`); };

const covered = (page) => page.evaluate(async () => {
  const bad = []; let n = 0;
  for (const node of document.querySelectorAll("button, a[href], input, select, textarea, summary")) {
    const target = node.matches("input[type=radio], input[type=checkbox]") ? node.closest("label") || node : node;
    if (!target.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || node.disabled || target.closest("[inert], .skip-link, .sr-only")) continue;
    if (target.getBoundingClientRect().width < 2) continue;
    target.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
    const r = target.getClientRects()[0];
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) continue; // kept off the screen on purpose (the keyboard's skip link)
    n += 1;
    const top = document.elementFromPoint(x, y);
    if (!top || !(target.contains(top) || top.contains(target) && top.closest("a, button, label, summary") === target.closest("a, button, label, summary") && !top.matches("section, main, div.ns-agents"))) bad.push(`${(target.getAttribute("aria-label") || target.innerText || target.id || target.tagName).trim().slice(0, 40)} is under ${top?.className?.toString().slice(0, 40) || top?.tagName}`);
  }
  return { n, bad };
});

// Under a mouse nothing may move away: each control is hovered near its left edge, then held down, and must stay put.
const jumps = async (page) => {
  const bad = []; let n = 0;
  await page.mouse.move(0, 0);
  for (const node of await page.$$("button, a[href], summary")) {
    if (!(await node.isVisible().catch(() => false))) continue;
    const box = () => node.evaluate((e) => { const r = e.getClientRects()[0]; return r ? [r.x, r.y, r.width, r.height] : null; });
    await node.evaluate((e) => { e.style.scrollMargin = "0"; e.scrollIntoView({ block: "center", behavior: "instant" }); });
    const was = await box();
    if (!was || was[2] < 8 || was[1] < 0 || was[0] < 0 || was[1] > page.viewportSize().height) continue;
    n += 1;
    await page.mouse.move(was[0] + Math.min(6, was[2] / 4), was[1] + was[3] / 2);
    await page.waitForTimeout(140);
    const now = await box();
    // The three shops lean towards the mouse with the picture (gloss.js); they are wide and stay under it.
    const slack = await node.evaluate((e) => e.matches(".hero-shop")) ? 24 : 2;
    if (!now || Math.abs(now[0] - was[0]) > slack || Math.abs(now[1] - was[1]) > 5) bad.push(`${(await node.evaluate((e) => (e.getAttribute("aria-label") || e.innerText || e.id).trim().replace(/\s+/g, " ").slice(0, 40)))} moves ${now ? `${Math.round(now[0] - was[0])}, ${Math.round(now[1] - was[1])} px` : "away"}`);
    await page.mouse.move(0, 0);
  }
  return { n, bad };
};

const browser = await chromium.launch();
await Promise.all(Object.entries(SIZES).map(async ([name, [width, height, touch]]) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  const before = await covered(page);
  say(before.bad.length === 0 && before.n > 40, `${name}: ${before.n} controls can be pressed as the page opens ${before.bad.join("; ")}`);
  if (!touch) {
    const moving = await browser.newPage({ viewport: { width, height }, reducedMotion: "no-preference" });
    await moving.goto(`${BASKET}/`, { waitUntil: "networkidle" });
    await moving.waitForFunction(() => !document.querySelector(".hero-stage").classList.contains("is-telling"), null, { timeout: 15000 });
    const hover = await jumps(moving);
    say(hover.bad.length === 0 && hover.n > 40, `${name}: ${hover.n} controls stay where they are under the mouse ${hover.bad.join("; ")}`);
    await moving.close();
  }
  // The whole run by hand: type the request and press Send, as a visitor does.
  await page.locator("#list-example").click();
  await page.locator("#ns-input").fill("get quotes for my list");
  const sent = await page.locator("#ns-send").click({ timeout: 5000 }).then(() => true, () => false);
  say(sent, `${name}: Send can be pressed`);
  if (sent) {
    for (let i = 0; i < 3; i += 1) await page.locator(".ns-consent").nth(i).locator('button[data-d="allow"]').click({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector("#board-winner .winner-total")?.textContent.trim() === "₹748" && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
    const after = await covered(page);
    say(after.bad.length === 0, `${name}: ${after.n} controls can be pressed after a run ${after.bad.join("; ")}`);
  }
  await context.close();
}));
// Pointing at a shop in the hero lights what you buy there and nothing else: every lit line names that shop, and its
// price is on top. (It used to light everything the shop was asked for: an onion marked "Green Leaf" under Rajwada.)
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  for (const shop of await page.locator(".hero-shop").all()) {
    await shop.hover();
    const got = await shop.evaluate((b) => { const name = b.querySelector(".hero-shop-name").textContent, lines = [...document.querySelectorAll(".hero-list li")], here = (li) => li.querySelector(".hero-from").textContent.endsWith(name); return { name, right: lines.every((li) => li.classList.contains("is-picked") === here(li)), says: document.querySelector(".hero-buy").textContent, want: `You buy ${lines.filter(here).length} at ${name}${b.querySelector(".hero-shop-price").textContent}` }; });
    say(got.right && got.says === got.want, `pointing at ${got.name} lights only what you buy there: "${got.says}"`);
  }
  await page.close();
}
await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
