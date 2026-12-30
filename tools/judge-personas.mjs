#!/usr/bin/env node
// Judge QA, Phase 1: the personas, run against the live sites. QA only: it changes nothing.
// Usage: node tools/judge-personas.mjs --persona amma|priya|ravi|keyboard|slow|voice [--browser chromium|firefox|webkit]
//        [--basket https://cornernet.pages.dev] [--shop https://ravi-kirana.pages.dev]
// It prints what each persona meets, step by step, as JSON lines, and saves pictures to
// qa/judge/before/personas/ (git-ignored). No AI key is used: every run is the site's own no-key run.
import playwright from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const PERSONA = arg("--persona", "amma");
const BROWSER = arg("--browser", "chromium");
const BASKET = arg("--basket", "https://cornernet.pages.dev").replace(/\/$/, "");
const SHOP = arg("--shop", "https://ravi-kirana.pages.dev").replace(/\/$/, "");
const OUT = path.resolve(ROOT, arg("--out", "qa/judge/before/personas"));
await mkdir(OUT, { recursive: true });
const log = (step, data) => console.log(JSON.stringify({ persona: PERSONA, browser: BROWSER, step, ...data }));
const browser = await playwright[BROWSER].launch();
const errors = [];
const watch = (page, tag) => {
  page.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${tag} console: ${m.text().slice(0, 200)}`); });
};
const shot = async (page, name, full = false) => {
  const file = path.join(OUT, `${PERSONA}-${BROWSER}-${name}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 70, fullPage: full });
  return path.relative(ROOT, file);
};
/** axe-core (already in node_modules) on the page as it stands: the rule ids that fail, with the first few elements. */
const axe = async (page) => {
  try {
    await page.addScriptTag({ path: path.join(ROOT, "node_modules", "axe-core", "axe.min.js") });
    return await page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } }); return { violations: r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), passes: r.passes.length }; });
  } catch (error) { return { error: String(error.message).slice(0, 200) }; }
};
const ready = (page) => page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 60000 });

/** What is on screen now: headings, buttons and links in the window, and anything cut off or spilling sideways. */
const look = (page) => page.evaluate(() => {
  const inWindow = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const shown = (el) => { const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.4 && !el.closest("[hidden], [inert]"); };
  const text = (el) => el.textContent.replace(/\s+/g, " ").trim().slice(0, 90);
  const pick = (sel) => [...document.querySelectorAll(sel)].filter((el) => inWindow(el) && shown(el)).map(text).filter(Boolean);
  const spill = [];
  for (const el of document.querySelectorAll("body *")) {
    if (!shown(el) || !el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const s = getComputedStyle(el);
    const leaf = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!leaf) continue;
    const off = r.right > document.documentElement.clientWidth + 2 || r.left < -2;
    const cut = (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(s.overflowX)) || (el.scrollHeight > el.clientHeight + 4 && /hidden|clip/.test(s.overflowY) && s.textOverflow !== "ellipsis" && el.clientHeight > 0);
    if (off || cut) spill.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${String(el.className).split(" ")[0]}: "${text(el).slice(0, 40)}" ${off ? "off the side" : "cut off"} (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  return {
    scrollY: Math.round(scrollY),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    pageWidth: document.documentElement.scrollWidth,
    headings: pick("h1, h2, h3").slice(0, 8),
    buttons: [...new Set(pick("button, a.btn, a.nav-cta, summary, a.link-arrow"))].slice(0, 14),
    spill: [...new Set(spill)].slice(0, 12),
    focus: document.activeElement && document.activeElement !== document.body ? `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id || ""} "${text(document.activeElement).slice(0, 40)}"` : "",
  };
});

/** The smallest tap targets on screen (under 44 px in either direction). */
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll("button, a, input, select, summary, [role='radio']")].filter((el) => {
  const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && s.visibility !== "hidden" && !el.closest("[hidden], [inert]") && (r.width < 44 || r.height < 44);
}).map((el) => `${(el.textContent.trim() || el.getAttribute("aria-label") || el.id || el.tagName).slice(0, 30)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`).slice(0, 14));

async function context(options) {
  const mobile = options.mobile && BROWSER !== "firefox"; // Firefox has no phone emulation: the size alone
  const ctx = await browser.newContext({ viewport: options.viewport, deviceScaleFactor: options.scale || 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}), reducedMotion: "no-preference", colorScheme: "light", serviceWorkers: options.noWorker ? "block" : "allow" });
  // Text at 200%: the root text size doubled, as a browser's "default text size" or a phone's text-size setting does.
  // Text the page sets in px does not grow with it.
  if (options.textScale) await ctx.addInitScript((scale) => {
    const add = () => { const s = document.createElement("style"); s.textContent = `html{font-size:${scale}% !important}`; document.documentElement.append(s); };
    if (document.documentElement) add(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); add(); } }).observe(document, { childList: true });
  }, options.textScale);
  return ctx;
}

// ---------- Amma: 390 px, text at 200%, the whole path to an order on a shop's site ----------
async function amma() {
  // 100 = as is. text200 = text size doubled at 390 px. zoom200 = page zoom 200% on a 390 px window, which is a 195 px wide page.
  const only = arg("--only", "");
  for (const scale of ["100", "text200", "zoom200"].filter((v) => !only || only.split(",").includes(v))) {
    const ctx = await context({ viewport: scale === "zoom200" ? { width: 195, height: 422 } : { width: 390, height: 844 }, scale: scale === "zoom200" ? 4 : 2, mobile: true, textScale: scale === "text200" ? 200 : 0 });
    const page = await ctx.newPage();
    watch(page, `amma ${scale}`);
    // A tap that does not land in 6 s is written down, then done from the page, so the rest of the path can be looked at.
    const tap = async (sel) => {
      try { await (BROWSER === "firefox" ? page.click(sel, { timeout: 6000 }) : page.tap(sel, { timeout: 6000 })); }
      catch (error) { log(`${scale} TAP DID NOT LAND`, { on: sel, why: String(error.message).split("\n").filter((l) => /intercepts|outside|not visible/.test(l)).slice(0, 2).join(" | ").slice(0, 300) }); await page.evaluate((q) => document.querySelector(q).click(), sel); }
    };
    const t0 = Date.now();
    await page.goto(`${BASKET}/`);
    await page.waitForSelector("h1");
    await page.waitForTimeout(2500);
    log(`${scale} 1 landing (first 10 s)`, { ...(await look(page)), small: await smallTargets(page), shot: await shot(page, `${scale}-1-landing`) });
    await ready(page);
    // The one big button she can see.
    const heroInView = await page.evaluate(() => { const r = document.querySelector("#hero-example").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    log(`${scale} 2 the first button`, { heroExampleOnFirstScreen: heroInView, phoneBar: await page.evaluate(() => { const b = document.querySelector("#phone-bar"); return b ? { hidden: b.hidden || b.inert || getComputedStyle(b).display === "none", text: b.textContent.replace(/\s+/g, " ").trim() } : null; }) });
    await tap("#hero-example");
    await page.waitForTimeout(2500);
    log(`${scale} 3 after Try the example list`, { ...(await look(page)), chips: await page.$$eval("#list-parsed .chip", (c) => c.length), listValue: await page.inputValue("#list-text"), privacyOpen: await page.getAttribute("#privacy-toggle", "aria-expanded"), privacyVisible: await page.locator("#privacy-body").isVisible(), phoneBar: await page.evaluate(() => document.querySelector("#phone-bar")?.textContent.replace(/\s+/g, " ").trim()), shot: await shot(page, `${scale}-2-list`) });
    // Which shop gets what: on a phone the panel is folded.
    if (!(await page.locator("#privacy-body").isVisible())) { await page.locator("#privacy-toggle").scrollIntoViewIfNeeded(); await tap("#privacy-toggle"); await page.waitForTimeout(700); }
    await page.locator("#privacy-panel-title").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    log(`${scale} 4 who sees what`, { ...(await look(page)), shops: await page.$$eval("#privacy-body .share, #privacy-body [data-shop], #privacy-body li", (n) => n.map((x) => x.textContent.replace(/\s+/g, " ").trim().slice(0, 110)).slice(0, 4)), shot: await shot(page, `${scale}-3-who-sees-what`) });
    // The next move: the bottom bar.
    const bar = await page.evaluate(() => { const b = document.querySelector("#phone-bar"); const go = b?.querySelector(".phone-bar-go"); const r = go?.getBoundingClientRect(); return { away: b?.classList.contains("is-away"), label: go?.textContent, inWindow: !!r && r.top >= 0 && r.bottom <= innerHeight && r.width > 0 }; });
    log(`${scale} 5 next move offered`, { bar });
    if (bar.inWindow && !bar.away) await tap(".phone-bar-go"); else await page.locator("#assistant").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const chat = await page.evaluate(() => ({ focus: document.activeElement?.id, placeholder: document.querySelector("#ns-input")?.placeholder, lead: document.querySelector("#assistant .section-lead")?.textContent, quickButtons: [...document.querySelectorAll("#agent-app button")].filter((b) => b.offsetParent).map((b) => b.textContent.trim()).filter(Boolean).slice(0, 10) }));
    log(`${scale} 6 at the assistant`, { ...(await look(page)), chat, shot: await shot(page, `${scale}-4-assistant`) });
    // The bar's "Ask the shops" starts the run by itself. Typing as well would be a second request, so type only if no card comes.
    const started = await page.locator(".ns-consent").first().waitFor({ timeout: 12000 }).then(() => true, () => false);
    log(`${scale} 6b the run`, { startedByTheButton: started });
    if (!started) { await page.fill("#ns-input", "get quotes for my list"); await page.press("#ns-input", "Enter"); }
    for (let i = 0; i < 3; i += 1) {
      const card = page.locator(".ns-consent").nth(i);
      await card.waitFor({ timeout: 40000 });
      await page.waitForTimeout(900);
      if (i === 0) {
        const fit = await card.evaluate((c) => { const r = c.getBoundingClientRect(); const btns = [...c.querySelectorAll("button")].map((b) => { const q = b.getBoundingClientRect(); return { text: b.textContent.trim(), inWindow: q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, w: Math.round(q.width), h: Math.round(q.height) }; }); return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), window: innerHeight, title: c.querySelector(".ns-consent-title")?.textContent.trim(), request: c.querySelector(".ns-consent-req")?.textContent.trim(), scrollsInside: c.scrollHeight > c.clientHeight + 2, btns }; });
        log(`${scale} 7 first approval card`, { fit, ...(await look(page)), shot: await shot(page, `${scale}-5-consent`) });
      }
      const allow = card.locator('button[data-d="allow"]');
      await allow.scrollIntoViewIfNeeded();
      try { if (BROWSER === "firefox") await allow.click({ timeout: 6000 }); else await allow.tap({ timeout: 6000 }); }
      catch { log(`${scale} TAP DID NOT LAND`, { on: `Allow on card ${i + 1}` }); await allow.evaluate((b) => b.click()); }
    }
    await page.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
    await page.waitForTimeout(3000);
    const after = await look(page);
    const boardSeen = await page.evaluate(() => { const r = document.querySelector("#board-winner").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    log(`${scale} 8 answers are in`, { ...after, bestBasketOnScreen: boardSeen, phoneBar: await page.evaluate(() => { const b = document.querySelector("#phone-bar"); return { away: b?.classList.contains("is-away"), text: b?.textContent.replace(/\s+/g, " ").trim() }; }), shot: await shot(page, `${scale}-6-after-allow`) });
    await page.evaluate(() => document.querySelector("#board").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(1500);
    log(`${scale} 9 best basket`, { ...(await look(page)), total: await page.textContent("#board-winner .winner-total"), why: (await page.textContent("#board-winner .winner-why")).trim(), shot: await shot(page, `${scale}-7-best-basket`) });
    await page.locator("#board-baskets .basket a.btn").first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const link = await page.$eval("#board-baskets .basket a.btn", (a) => ({ href: a.href, target: a.target, text: a.textContent.trim(), note: a.closest(".basket")?.querySelector(".basket-note, .muted, p:last-child")?.textContent.trim().slice(0, 120) }));
    log(`${scale} 10 one basket per shop`, { ...(await look(page)), link, shot: await shot(page, `${scale}-8-baskets`) });
    // Over to the shop's own site.
    const [popup] = await Promise.all([link.target === "_blank" ? ctx.waitForEvent("page") : Promise.resolve(null), tap("#board-baskets .basket a.btn")]);
    const shopPage = popup || page;
    if (popup) watch(shopPage, "shop");
    await shopPage.waitForFunction(() => document.querySelector("#cart-note") && !document.querySelector("#cart-note").hidden, null, { timeout: 30000 });
    await shopPage.waitForTimeout(1500);
    log(`${scale} 11 on the shop's site`, { newTab: !!popup, url: shopPage.url(), ...(await look(shopPage)), cartNote: await shopPage.textContent("#cart-note"), lines: await shopPage.$$eval("#cart-lines > *", (n) => n.length), shot: await shot(shopPage, `${scale}-9-shop-cart`) });
    const slot = shopPage.locator("#slot-list [role='radio'], #slot-list input, #slot-list button").first();
    if (await slot.count()) { await slot.scrollIntoViewIfNeeded(); await slot.click().catch(() => {}); }
    await shopPage.waitForTimeout(500);
    const panelShown = await shopPage.locator("#checkout-panel").isVisible();
    if (panelShown) {
      await shopPage.fill("#order-name", "Lakshmi");
      await shopPage.fill("#order-phone", "9000000000");
      await shopPage.fill("#order-address", "12, 3rd Cross, Lakeview Layout");
      await shopPage.fill("#order-pin", "560034");
      await shopPage.locator("#order-submit").scrollIntoViewIfNeeded();
      await shopPage.click("#order-submit");
      await shopPage.waitForTimeout(2000);
    }
    log(`${scale} 12 order placed`, { checkoutShown: panelShown, result: (await shopPage.locator("#order-result").isVisible()) ? (await shopPage.textContent("#order-result")).replace(/\s+/g, " ").trim().slice(0, 260) : null, error: (await shopPage.locator("#order-error").isVisible()) ? await shopPage.textContent("#order-error") : null, ...(await look(shopPage)), seconds: Math.round((Date.now() - t0) / 1000), shot: await shot(shopPage, `${scale}-10-order`) });
    await ctx.close();
  }
}

// ---------- Priya: 1440 px, in a hurry, no key ----------
async function priya() {
  const ctx = await context({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page, "priya");
  let clicks = 0, keys = 0;
  const t0 = Date.now();
  await page.goto(`${BASKET}/`);
  await page.waitForSelector("#hero-example");
  const tFirst = Date.now() - t0;
  log("1 landing", { msToFirstButton: tFirst, ...(await look(page)), shot: await shot(page, "1-landing") });
  await page.click("#hero-example"); clicks += 1;
  await page.waitForTimeout(1200);
  const s2 = await look(page);
  const next = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 0; };
    return { chatInputOnScreen: vis(document.querySelector("#ns-input")), askButtonOnScreen: [...document.querySelectorAll("button, a")].filter((b) => vis(b) && /quote|ask the shops|ask cornernet|get quotes/i.test(b.textContent)).map((b) => b.textContent.trim()).slice(0, 5), trackerCurrent: document.querySelector("#path-tracker .is-current")?.textContent.trim(), trackerIsButtons: !!document.querySelector("#path-tracker button, #path-tracker a"), distanceToChat: Math.round(document.querySelector("#ns-input").getBoundingClientRect().top) };
  });
  log("2 after Try the example list", { ...s2, next, ms: Date.now() - t0, shot: await shot(page, "2-after-example") });
  // She has to find the chat box: it is not on screen, so she scrolls.
  await page.locator("#ns-input").scrollIntoViewIfNeeded();
  await page.click("#ns-input"); clicks += 1;
  await page.keyboard.type("get quotes for my list", { delay: 40 }); keys += 22;
  await page.keyboard.press("Enter"); keys += 1;
  const tAsk = Date.now() - t0;
  for (let i = 0; i < 3; i += 1) {
    const card = page.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 40000 });
    if (i === 0) log("3 first approval card", { ms: Date.now() - t0, ...(await look(page)), alwaysAllow: await card.locator("button").allTextContents(), shot: await shot(page, "3-consent") });
    await card.locator('button[data-d="allow"]').click(); clicks += 1;
  }
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden, null, { timeout: 90000 });
  const tWinner = Date.now() - t0;
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
  const tDone = Date.now() - t0;
  await page.waitForTimeout(1500);
  const where = await page.evaluate(() => { const r = document.querySelector("#board-winner").getBoundingClientRect(); return { winnerOnScreen: r.top < innerHeight && r.bottom > 0, winnerTop: Math.round(r.top), scrollY: Math.round(scrollY) }; });
  log("4 result", { clicks, keys, msToAsk: tAsk, msToBestBasket: tWinner, msToAnswerFinished: tDone, where, ...(await look(page)), shot: await shot(page, "4-after-run") });
  await page.evaluate(() => document.querySelector("#board").scrollIntoView({ block: "start" }));
  await page.waitForTimeout(800);
  log("5 best basket", { total: await page.textContent("#board-winner .winner-total"), badges: await page.$$eval("#board-winner .winner-badges .pill", (p) => p.map((x) => x.textContent.trim())), shot: await shot(page, "5-best-basket") });
  // The other hero button: what does "Watch a test run" give someone who will not type?
  const p2 = await ctx.newPage();
  await p2.goto(`${BASKET}/`);
  await p2.waitForSelector("#hero-watch");
  await p2.click("#hero-watch");
  await p2.waitForTimeout(2500);
  log("6 Watch a test run", { ...(await look(p2)), clipOpen: await p2.$eval("#run-first", (d) => d.open), clipOnScreen: await p2.evaluate(() => { const r = document.querySelector("#run-first img").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && r.height > 0; }), replayOffered: await p2.$eval("#replay-offer", (d) => !d.hidden), shot: await shot(p2, "6-watch-a-test-run") });
  await ctx.close();
}

// ---------- Ravi uncle: opens his shop's page directly ----------
async function ravi() {
  for (const [name, viewport, mobile] of [["phone", { width: 390, height: 844 }, true], ["desktop", { width: 1440, height: 900 }, false]]) {
    const ctx = await context({ viewport, mobile });
    const page = await ctx.newPage();
    watch(page, `ravi ${name}`);
    await page.goto(`${SHOP}/`);
    await page.waitForSelector("#demo-clock[data-mounted] b");
    await page.waitForTimeout(1500);
    const first = await look(page);
    const words = await page.evaluate(() => {
      const all = document.body.innerText;
      const find = (re) => { const m = all.match(re); return m ? all.slice(Math.max(0, m.index - 80), m.index + 140).replace(/\s+/g, " ") : null; };
      return { title: document.title, h1: document.querySelector("h1")?.textContent, lead: document.querySelector(".lead")?.textContent, commission: find(/commission/i), noFee: find(/no (fee|cut)|free to host|takes no cut/i), join: find(/publish|join|your own shop/i), forShop: find(/shopkeeper|for the shop|owner|update (the )?prices?|price list/i), agent: find(/agent/i), fictional: find(/fictional|made up|sample data|demo/i), footerLinks: [...document.querySelectorAll("footer a")].map((a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`) };
    });
    log(`${name} 1 landing`, { ...first, words, shot: await shot(page, `${name}-1-landing`), full: await shot(page, `${name}-full`, true) });
    if (name === "phone") {
      // How would he join? Follow the only link that says so.
      const publish = page.locator("footer a", { hasText: "Publish your shop" });
      await publish.scrollIntoViewIfNeeded();
      const href = await publish.getAttribute("href");
      await page.goto(href);
      await page.waitForSelector("#publish");
      await page.waitForTimeout(2500);
      const landed = await page.evaluate(() => { const f = document.querySelector("#publish"); const r = f.getBoundingClientRect(); return { publishOnScreen: r.top < innerHeight && r.bottom > 0, scrollY: Math.round(scrollY), text: f.innerText.replace(/\s+/g, " ").slice(0, 900), links: [...f.querySelectorAll("a")].map((a) => `${a.textContent.trim()} -> ${a.getAttribute("href")}`) }; });
      log(`${name} 2 Publish your shop`, { href, landed, ...(await look(page)), shot: await shot(page, `${name}-2-publish`) });
    }
    await ctx.close();
  }
}

// ---------- Keyboard only: the whole flow with Tab, Enter and Space ----------
async function keyboard() {
  // Safari moves between links and buttons with Option+Tab unless the user has switched on "Press Tab to highlight each item".
  // WebKit here behaves the same, so the WebKit run uses Option+Tab. Plain Tab in WebKit reaches form fields only.
  const TAB = BROWSER === "webkit" ? "Alt+Tab" : "Tab";
  const BACK = BROWSER === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
  const ctx = await context({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page, "keyboard");
  await page.goto(`${BASKET}/`);
  await ready(page);
  await page.waitForTimeout(1500);
  const where = () => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    const ring = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== "none";
    return { tag: el.tagName.toLowerCase(), id: el.id, name: (el.getAttribute("aria-label") || el.textContent || el.placeholder || el.value || "").replace(/\s+/g, " ").trim().slice(0, 50), ring, onScreen: r.top >= 0 && r.bottom <= innerHeight && r.width > 0 && r.height > 0, size: `${Math.round(r.width)}x${Math.round(r.height)}`, hidden: s.visibility === "hidden" || Number(s.opacity) === 0 };
  });
  const tabTo = async (test, max = 120, key = TAB) => {
    const path = [];
    for (let i = 0; i < max; i += 1) {
      await page.keyboard.press(key);
      let at = await where();
      if (at && !at.onScreen) { await page.waitForTimeout(800); at = await where(); } // the page scrolls smoothly: look again once it has settled
      path.push(at);
      if (at && test(at)) return { tabs: i + 1, at, path };
    }
    return { tabs: max, at: null, path };
  };
  // 1. From the top: the first stops.
  const first = [];
  for (let i = 0; i < 12; i += 1) { await page.keyboard.press(TAB); first.push(await where()); }
  log("1 first twelve stops", { stops: first.map((s) => s && `${s.tag}#${s.id} "${s.name}"${s.ring ? "" : " NO-RING"}${s.onScreen ? "" : " OFF-SCREEN"}${s.hidden ? " HIDDEN" : ""}`) });
  await page.goto(`${BASKET}/`);
  await ready(page);
  await page.waitForTimeout(1200);
  // 2. Skip link, then the example list by keyboard.
  await page.keyboard.press(TAB);
  const skip = await where();
  const skipSeen = await page.evaluate(() => { const a = document.querySelector("a.skip"); const r = a.getBoundingClientRect(); return { onScreen: r.top >= 0 && r.left >= 0 && r.width > 0, text: a.textContent }; });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);
  log("2 skip link", { skip, skipSeen, afterEnter: await where(), scrollY: await page.evaluate(() => Math.round(scrollY)), hash: await page.evaluate(() => location.hash) });
  const ex = await tabTo((a) => a.id === "list-example", 40);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  log("3 example list by keyboard", { tabsFromSkip: ex.tabs, reached: !!ex.at, chips: await page.$$eval("#list-parsed .chip", (c) => c.length), focusAfter: await where(), noRing: ex.path.filter((p) => p && !p.ring).map((p) => `${p.tag}#${p.id} "${p.name}"`), offScreen: ex.path.filter((p) => p && !p.onScreen).map((p) => `${p.tag}#${p.id} "${p.name}"`) });
  // 3. On to the chat box.
  const chat = await tabTo((a) => a.id === "ns-input", 120);
  log("4 to the chat box", { tabs: chat.tabs, reached: !!chat.at, stops: chat.path.map((p) => p && `${p.tag}#${p.id} "${p.name}"${p.ring ? "" : " NO-RING"}${p.onScreen ? "" : " OFF-SCREEN"}`) });
  await page.keyboard.type("get quotes for my list");
  await page.keyboard.press("Enter");
  const cards = [];
  for (let i = 0; i < 3; i += 1) {
    const card = page.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 40000 });
    await page.waitForTimeout(900);
    const info = await card.evaluate((c) => {
      const live = c.closest("[aria-live]"); const dialog = c.closest("[role='dialog'], [role='alertdialog'], dialog");
      return { openingTag: c.outerHTML.slice(0, c.outerHTML.indexOf(">") + 1), describedby: c.getAttribute("aria-describedby"), tabindex: c.getAttribute("tabindex"), role: c.getAttribute("role"), ariaLabel: c.getAttribute("aria-label"), labelledby: c.getAttribute("aria-labelledby"), insideLive: live ? `${live.tagName.toLowerCase()}#${live.id} aria-live=${live.getAttribute("aria-live")}` : null, insideDialog: !!dialog, ariaModal: c.getAttribute("aria-modal"), focusInside: c.contains(document.activeElement), activeElement: `${document.activeElement?.tagName.toLowerCase()}#${document.activeElement?.id}`, buttons: [...c.querySelectorAll("button")].map((b) => `${b.textContent.trim()}${b.getAttribute("aria-label") ? ` [aria-label=${b.getAttribute("aria-label")}]` : ""}`), text: c.innerText.replace(/\s+/g, " ").slice(0, 200) };
    });
    // Reach Allow with Tab only (forward first, then backward).
    let reach = await tabTo((a) => a.name === "Allow", 40);
    let dir = TAB;
    if (!reach.at) { reach = await tabTo((a) => a.name === "Allow", 60, BACK); dir = BACK; }
    cards.push({ card: i + 1, ...info, allowReachedWith: reach.at ? `${reach.tabs} x ${dir}` : "NOT REACHED", passed: reach.path.slice(0, reach.tabs).map((p) => p && `${p.tag}#${p.id} "${p.name}"`).slice(0, 12) });
    if (i === 0) { await shot(page, "1-consent-focus"); cards[0].axe = await axe(page); }
    if (reach.at) await page.keyboard.press(i === 1 ? "Space" : "Enter"); else await card.locator('button[data-d="allow"]').click();
  }
  log("5 approval cards by keyboard", { cards });
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
  await page.waitForTimeout(2500);
  const announce = await page.evaluate(() => {
    const live = (sel) => { const el = document.querySelector(sel); const l = el?.closest("[aria-live], [role='status'], [role='alert'], [role='log']"); return el ? { live: l ? `${l.tagName.toLowerCase()}#${l.id} ${l.getAttribute("aria-live") || l.getAttribute("role")}` : null, text: el.innerText.replace(/\s+/g, " ").slice(0, 120) } : null; };
    return {
      status: live("#assistant-status"), quotes: live("#board-quotes"), winner: live("#board-winner"), winnerTotal: live("#board-winner .winner-total"), baskets: live("#board-baskets"), receipt: live("#receipt-list"), chatLog: live("#ns-msgs"),
      chatAttrs: (() => { const m = document.querySelector("#ns-msgs"); return m ? { role: m.getAttribute("role"), live: m.getAttribute("aria-live"), tabindex: m.getAttribute("tabindex"), label: m.getAttribute("aria-label") } : null; })(),
      winnerTotalLabel: document.querySelector("#board-winner .winner-total")?.getAttribute("aria-label"),
      winnerTotalHTML: document.querySelector("#board-winner .winner-total")?.outerHTML.slice(0, 300),
      liveRegions: [...document.querySelectorAll("[aria-live], [role='status'], [role='alert'], [role='log']")].map((el) => `${el.tagName.toLowerCase()}#${el.id || el.className} ${el.getAttribute("aria-live") || el.getAttribute("role")}${el.hidden ? " (hidden)" : ""}`),
      rowNames: [...document.querySelectorAll("#board-quotes .ask-row")].map((r) => r.getAttribute("aria-label") || r.innerText.replace(/\s+/g, " ").slice(0, 80)),
      focusNow: `${document.activeElement?.tagName.toLowerCase()}#${document.activeElement?.id}`,
      headingsOrder: [...document.querySelectorAll("main h1, main h2, main h3")].map((h) => `${h.tagName[1]}:${h.textContent.trim().slice(0, 28)}`),
    };
  });
  log("6 what a screen reader is told", { ...announce, axe: await axe(page) });
  // 4. From the chat back to the result and the order link: straight on with Tab, as the board sits under the chat since Dec 31.
  const order = await tabTo((a) => /^Order at/.test(a.name), 80);
  log("7 to an Order link", { reached: !!order.at, with: `${order.tabs} x Tab`, at: order.at, noRing: order.path.filter((p) => p && !p.ring).map((p) => `${p.tag}#${p.id} "${p.name}"`), offScreen: order.path.filter((p) => p && !p.onScreen).map((p) => `${p.tag}#${p.id} "${p.name}"`).slice(0, 8) });
  if (order.at) {
    const href = await page.evaluate(() => document.activeElement.href);
    const target = await page.evaluate(() => document.activeElement.target);
    const shopPage = target === "_blank" ? (await Promise.all([ctx.waitForEvent("page"), page.keyboard.press("Enter")]))[0] : (await page.keyboard.press("Enter"), page);
    await shopPage.waitForFunction(() => document.querySelector("#cart-note") && !document.querySelector("#cart-note").hidden, null, { timeout: 30000 });
    await shopPage.waitForTimeout(1200);
    const sw = () => shopPage.evaluate(() => { const el = document.activeElement; const s = getComputedStyle(el); return el === document.body ? null : { tag: el.tagName.toLowerCase(), id: el.id, name: (el.getAttribute("aria-label") || el.labels?.[0]?.textContent || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== "none" }; });
    const stops = [];
    let reachedName = false;
    let slotPicked = null;
    for (let i = 0; i < 80; i += 1) {
      await shopPage.keyboard.press(TAB); const at = await sw(); stops.push(at);
      if (at?.tag === "input" && (await shopPage.evaluate(() => document.activeElement.type === "radio" && !!document.activeElement.closest("#slot-list")))) { const before = await shopPage.evaluate(() => document.activeElement.checked); await shopPage.keyboard.press("Space"); slotPicked = { wasPickedAlready: before, pickedNow: await shopPage.evaluate(() => document.activeElement.checked) }; }
      if (at?.id === "order-name") { reachedName = true; break; }
    }
    let placed = null;
    if (reachedName) {
      await shopPage.keyboard.type("Lakshmi"); await shopPage.keyboard.press("Tab");
      await shopPage.keyboard.type("9000000000"); await shopPage.keyboard.press("Tab");
      await shopPage.keyboard.type("12, 3rd Cross, Lakeview Layout"); await shopPage.keyboard.press("Tab");
      await shopPage.keyboard.type("560034"); await shopPage.keyboard.press("Enter");
      await shopPage.waitForTimeout(2000);
      placed = await shopPage.evaluate(() => ({ result: document.querySelector("#order-result").hidden ? null : document.querySelector("#order-result").innerText.replace(/\s+/g, " ").slice(0, 200), error: document.querySelector("#order-error").hidden ? null : document.querySelector("#order-error").textContent, focus: `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}`, resultLive: document.querySelector("#order-result").getAttribute("aria-live") || document.querySelector("#order-result").getAttribute("role") }));
    }
    log("8 the shop's site by keyboard", { axe: await axe(shopPage), slotPicked, href, newTab: target === "_blank", focusOnArrival: stops[0], tabsToName: stops.length, reachedName, cartNoteLive: await shopPage.evaluate(() => { const n = document.querySelector("#cart-note"); return n.getAttribute("role") || n.getAttribute("aria-live") || n.closest("[aria-live]")?.id || null; }), stops: stops.map((p) => p && `${p.tag}#${p.id} "${p.name}"${p.ring ? "" : " NO-RING"}`), placed, shot: await shot(shopPage, "2-shop-order") });
  }
  await ctx.close();
}

// ---------- Slow network: Slow 3G in Chromium ----------
async function slow() {
  if (BROWSER !== "chromium") { log("skipped", { why: "network throttling here is Chromium only" }); return; }
  for (const [name, viewport, mobile, site] of [["cornernet-phone", { width: 390, height: 844 }, true, BASKET], ["shop-phone", { width: 390, height: 844 }, true, SHOP]]) {
    const ctx = await context({ viewport, mobile });
    const page = await ctx.newPage();
    watch(page, `slow ${name}`);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 2000, downloadThroughput: 50000, uploadThroughput: 50000 }); // DevTools "Slow 3G"
    let bytes = 0, requests = 0;
    cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; requests += 1; });
    const t0 = Date.now();
    const marks = {};
    const go = page.goto(`${site}/`, { waitUntil: "commit", timeout: 120000 });
    const state = () => page.evaluate(() => {
      const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && Number(s.opacity) > 0.4; };
      const blank = [...document.querySelectorAll("main section")].filter((s) => { const r = s.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && s.innerText.trim().length < 5; }).map((s) => s.id || s.className);
      return { h1: vis("h1"), h1Text: document.querySelector("h1")?.textContent.slice(0, 40), css: getComputedStyle(document.body).fontFamily.slice(0, 20), styled: !!document.styleSheets.length && getComputedStyle(document.body).marginTop === "0px", fontLoaded: document.fonts?.status, button: vis("#hero-example") || vis(".hero-actions a"), status: document.querySelector("#assistant-status")?.textContent, clock: !!document.querySelector("#demo-clock[data-mounted]"), heroScene: vis("#hero-scene"), blankSectionsOnScreen: blank, prices: document.querySelectorAll("#price-list > *, #prices .product, #prices li").length };
    }).catch(() => null);
    await go.catch(() => {});
    marks.commit = Date.now() - t0;
    const frames = [];
    for (const at of [1000, 2000, 3000, 5000, 8000, 12000, 16000, 22000, 30000, 45000]) {
      const wait = at - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      const s = await state();
      const file = await shot(page, `${name}-${String(at / 1000).padStart(2, "0")}s`).catch(() => null);
      frames.push({ atMs: at, ...s, kb: Math.round(bytes / 1024), requests, shot: file });
      if (s?.h1 && marks.h1 === undefined) marks.h1 = at;
      if (s?.button && marks.button === undefined) marks.button = at;
      if (s?.clock && marks.scripts === undefined) marks.scripts = at;
      if (s && /scripted test model|connected/i.test(s.status || "") && marks.assistant === undefined) marks.assistant = at;
    }
    const nav = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; const p = performance.getEntriesByType("paint").map((e) => `${e.name} ${Math.round(e.startTime)}`); return { domContentLoaded: Math.round(n?.domContentLoadedEventEnd || 0), load: Math.round(n?.loadEventEnd || 0), paint: p }; }).catch(() => null);
    log(`${name} loading`, { firstSeenAtMs: marks, nav, totalKB: Math.round(bytes / 1024), requests, frames });
    if (site === BASKET) {
      // Does the example button work while things are still loading? And how long does a run take on this line?
      const t1 = Date.now();
      await page.tap("#hero-example").catch(() => {});
      await page.waitForTimeout(1500);
      const chips = await page.$$eval("#list-parsed .chip", (c) => c.length);
      await ready(page).catch(() => {});
      await page.fill("#ns-input", "get quotes for my list");
      await page.press("#ns-input", "Enter");
      const waits = [];
      let ok = true;
      for (let i = 0; i < 3 && ok; i += 1) {
        const card = page.locator(".ns-consent").nth(i);
        const c0 = Date.now();
        try { await card.waitFor({ timeout: 120000 }); } catch { ok = false; break; }
        waits.push(Date.now() - c0);
        await card.locator('button[data-d="allow"]').tap();
      }
      let done = null, during = null;
      if (ok) {
        await page.waitForTimeout(6000);
        during = await page.evaluate(() => ({ rows: [...document.querySelectorAll("#board-quotes .ask-row")].map((r) => r.innerText.replace(/\s+/g, " ").slice(0, 90)), status: document.querySelector("#assistant-status")?.textContent, typing: !!document.querySelector("#agent-app .ns-typing, #agent-app [class*='typing'], #agent-app [class*='thinking']") }));
        await shot(page, `${name}-run-waiting`);
        try { await page.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 300000 }); done = Date.now() - t1; } catch { done = "no result in 5 minutes"; }
      }
      log(`${name} run on Slow 3G`, { chipsAfterTap: chips, msWaitedForEachCard: waits, during, msFromTapToAnswer: done, total: await page.textContent("#board-winner .winner-total").catch(() => null), rows: await page.$$eval("#board-quotes .ask-row", (r) => r.map((x) => x.innerText.replace(/\s+/g, " ").slice(0, 90))), totalKB: Math.round(bytes / 1024), requests, shot: await shot(page, `${name}-run-end`) });
    }
    await ctx.close();
  }
}

// ---------- Voice and languages: what the page offers in this browser, and typed Telugu, Hindi and Kannada ----------
async function voice() {
  const ctx = await context({ viewport: { width: 390, height: 844 }, mobile: true });
  const page = await ctx.newPage();
  watch(page, "voice");
  await page.goto(`${BASKET}/`);
  await ready(page);
  await page.locator("#list-text").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const offer = await page.evaluate(() => ({ hasSpeechApi: !!(window.SpeechRecognition || window.webkitSpeechRecognition), voiceControlsShown: !document.querySelector("#voice").hidden, unsupportedNoteShown: !document.querySelector("#voice-unsupported").hidden, unsupportedNote: document.querySelector("#voice-unsupported").textContent, languages: [...document.querySelectorAll("#voice-lang option")].map((o) => `${o.value}: ${o.textContent}`), chosen: document.querySelector("#voice-lang")?.value, hint: document.querySelector("#list-form .hint")?.textContent, micLabel: document.querySelector("#voice-mic")?.textContent.trim(), pageLang: document.documentElement.lang }));
  log("1 what this browser is offered", { ...offer, shot: await shot(page, "1-voice-controls") });
  const phrases = JSON.parse(await readFile(path.join(ROOT, "basket", "tests", "spoken-phrases.json"), "utf8")).phrases;
  const results = { te: { ok: 0, bad: [], refused: [] }, hi: { ok: 0, bad: [], refused: [] }, kn: { ok: 0, bad: [], refused: [] } };
  for (const p of phrases.filter((x) => results[x.lang])) {
    await page.fill("#list-text", p.say);
    await page.dispatchEvent("#list-text", "input");
    await page.dispatchEvent("#list-text", "change");
    await page.waitForTimeout(900);
    const got = await page.evaluate(() => ({ items: [...document.querySelectorAll("#list-parsed .chip")].map((c) => `${c.dataset.item}|${c.querySelector(".chip-qty")?.textContent.trim()}`), unknown: document.querySelector("#list-unknown").hidden ? "" : document.querySelector("#list-unknown").textContent.trim() }));
    const want = Object.keys(p.expect).sort().join(",");
    const have = got.items.map((i) => i.split("|")[0]).sort().join(",");
    if (got.unknown) results[p.lang].refused.push({ typed: p.say, message: got.unknown });
    if (want === have && (!got.unknown || !want)) results[p.lang].ok += 1; else results[p.lang].bad.push({ typed: p.say, want, have, unknown: got.unknown });
  }
  log("2 typed Telugu, Hindi and Kannada phrases (the project's own phrase list, typed, not spoken)", results);
  // One Telugu list end to end as chips, for the picture.
  await page.fill("#list-text", "రెండు కిలోల ఉల్లిపాయలు ఒక లీటర్ పాలు అరకిలో కందిపప్పు ఆరు గుడ్లు");
  await page.dispatchEvent("#list-text", "input");
  await page.waitForTimeout(600);
  log("3 a Telugu list as chips", { chips: await page.$$eval("#list-parsed .chip", (c) => c.map((x) => x.innerText.replace(/\s+/g, " ").trim())), shot: await shot(page, "2-telugu-list") });
  await ctx.close();
}

await ({ amma, priya, ravi, keyboard, slow, voice }[PERSONA] || (() => { console.log("unknown persona"); process.exitCode = 1; }))();
await browser.close();
log("page and console errors", { errors });
