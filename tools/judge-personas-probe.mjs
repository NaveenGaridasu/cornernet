#!/usr/bin/env node
// Judge QA helper: small one-off looks at the live page that the persona runs raised. QA only: it changes nothing.
// Usage: node tools/judge-personas-probe.mjs <probe> [--browser chromium|firefox|webkit]
import playwright from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "qa", "judge", "before", "personas");
const probe = process.argv[2];
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BROWSER = arg("--browser", "chromium");
const BASKET = "https://cornernet.pages.dev";
const browser = await playwright[BROWSER].launch();
const out = (o) => console.log(JSON.stringify(o, null, 1));
const big = async (ctx) => ctx.addInitScript(() => { const add = () => { const s = document.createElement("style"); s.textContent = "html{font-size:200% !important}"; document.documentElement.append(s); }; if (document.documentElement) add(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); add(); } }).observe(document, { childList: true }); });
const ready = (page) => page.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 60000 });
const run = async (page) => {
  await page.click("#hero-example");
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  for (let i = 0; i < 3; i += 1) { const c = page.locator(".ns-consent").nth(i); await c.waitFor({ timeout: 40000 }); await c.locator('button[data-d="allow"]').click(); }
  await page.waitForFunction(() => !document.querySelector("#board-winner").hidden && document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 90000 });
  await page.waitForTimeout(3000);
};

if (probe === "toggle") {
  // Why can the "3 shops" button not be tapped at double text size on a phone in Chromium?
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: BROWSER !== "firefox", hasTouch: BROWSER !== "firefox" });
  await big(ctx);
  const page = await ctx.newPage();
  await page.goto(`${BASKET}/`); await ready(page);
  await page.click("#hero-example"); await page.waitForTimeout(2500);
  await page.locator("#privacy-toggle").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
  out(await page.evaluate(() => { const b = document.querySelector("#privacy-toggle"); const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; const at = document.elementFromPoint(cx, cy); const bar = document.querySelector("#phone-bar").getBoundingClientRect(); const head = document.querySelector("header")?.getBoundingClientRect(); return { button: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], window: [innerWidth, innerHeight], visualViewport: [Math.round(visualViewport.width), Math.round(visualViewport.height), visualViewport.scale], pageWidth: document.documentElement.scrollWidth, atCentre: at ? `${at.tagName.toLowerCase()}#${at.id}.${String(at.className).split(" ")[0]}` : null, pointerEvents: getComputedStyle(b).pointerEvents, phoneBarTop: Math.round(bar.top), headerBottom: Math.round(head?.bottom || 0) }; }));
  await page.screenshot({ path: path.join(OUT, `probe-${BROWSER}-text200-toggle.jpg`), type: "jpeg", quality: 70 });
}

if (probe === "after-run") {
  // Where is the visitor left when the answer is in, and why does it differ by browser?
  for (const [name, viewport, mobile] of [["phone", { width: 390, height: 844 }, true], ["desktop", { width: 1440, height: 900 }, false]]) {
    const ctx = await browser.newContext({ viewport, ...(mobile && BROWSER !== "firefox" ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    await page.goto(`${BASKET}/`); await ready(page);
    await run(page);
    out({ name, ...(await page.evaluate(() => { const w = document.querySelector("#board-winner").getBoundingClientRect(); const t = document.querySelector("#board-winner .winner-total"); return { scrollY: Math.round(scrollY), focus: `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}`, bestBasketTop: Math.round(w.top), bestBasketOnScreen: w.top < innerHeight && w.bottom > 0, totalHTML: t.outerHTML.slice(0, 400), totalText: t.textContent, totalInnerText: t.innerText, trackerCurrent: document.querySelector("#path-tracker .is-current")?.textContent.trim(), trackerNumbers: [...document.querySelectorAll("#path-tracker li")].map((li) => getComputedStyle(li, "::before").content), phoneBarAway: document.querySelector("#phone-bar")?.classList.contains("is-away") }; })) });
    await ctx.close();
  }
}

if (probe === "tracker") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASKET}/`); await ready(page);
  const read = () => page.evaluate(() => [...document.querySelectorAll("#path-tracker li")].map((li) => `${getComputedStyle(li, "::before").content} ${li.textContent.trim()}${li.classList.contains("is-current") ? " (current)" : ""}${li.classList.contains("is-done") ? " (done)" : ""}`));
  const before = await read();
  await page.click("#hero-example"); await page.waitForTimeout(1500);
  await page.locator("#path-tracker").scrollIntoViewIfNeeded();
  await page.locator("#path-tracker").screenshot({ path: path.join(OUT, `probe-${BROWSER}-tracker-after-list.jpg`), type: "jpeg", quality: 80 });
  out({ before, afterList: await read() });
}

if (probe === "publish") {
  // Ravi uncle follows "Publish your shop" from his shop's footer. Where does he land?
  for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    await page.goto(`${BASKET}/#publish`);
    const read = () => page.evaluate(() => { const f = document.querySelector("#publish"); const r = f.getBoundingClientRect(); const mid = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { publishOnScreen: r.top < innerHeight && r.bottom > 0, publishTop: Math.round(r.top), scrollY: Math.round(scrollY), pageHeight: document.documentElement.scrollHeight, atMiddle: mid?.closest("section, footer")?.id || mid?.closest("section, footer")?.className }; });
    const at = {};
    for (const ms of [500, 2000, 5000, 9000]) { await page.waitForTimeout(ms - (Object.keys(at).length ? Number(Object.keys(at).pop()) : 0)); at[ms] = await read(); }
    await page.screenshot({ path: path.join(OUT, `probe-${BROWSER}-publish-${name}.jpg`), type: "jpeg", quality: 70 });
    out({ name, at });
    await ctx.close();
  }
}

if (probe === "reflow") {
  // WCAG reflow: at 320 px wide, does any page scroll sideways?
  for (const site of [BASKET, "https://ravi-kirana.pages.dev", "https://green-leaf-veg.pages.dev", "https://daily-bake-dairy.pages.dev"]) {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const page = await ctx.newPage();
    await page.goto(`${site}/`); await page.waitForTimeout(3000);
    if (site === BASKET) { await ready(page); await run(page); }
    out({ site, ...(await page.evaluate(() => { const w = document.documentElement.clientWidth; const wide = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.right > w + 1 && s.position !== "fixed" && !el.closest("[hidden]") && ![...function* (n) { while ((n = n.parentElement)) yield n; }(el)].some((p) => /auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p !== document.body && p !== document.documentElement); }).map((el) => `${el.tagName.toLowerCase()}#${el.id}.${String(el.className).split(" ")[0]} right=${Math.round(el.getBoundingClientRect().right)}`); return { clientWidth: w, scrollWidth: document.documentElement.scrollWidth, sideways: document.documentElement.scrollWidth > w, widest: wide.slice(0, 8) }; })) });
    await ctx.close();
  }
}

if (probe === "slot") {
  // On a shop's page, picking a delivery slot with Space: where does keyboard focus go?
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("https://daily-bake-dairy.pages.dev/#cart=milk:1L,bread:x1");
  await page.waitForFunction(() => document.querySelector("#cart-note") && !document.querySelector("#cart-note").hidden);
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => ({ anyChecked: !!document.querySelector("#slot-list input:checked"), slots: [...document.querySelectorAll("#slot-list label")].map((l) => l.textContent.trim()), focus: `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}`, cartNote: { role: document.querySelector("#cart-note").getAttribute("role"), live: document.querySelector("#cart-note").getAttribute("aria-live"), tabindex: document.querySelector("#cart-note").getAttribute("tabindex") } }));
  await page.focus("#slot-list input");
  await page.keyboard.press("Space");
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({ anyChecked: !!document.querySelector("#slot-list input:checked"), focus: `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}${document.activeElement.type ? `[${document.activeElement.type}]` : ""}` }));
  // Submit with nothing typed: what is said, and where does focus go?
  await page.click("#order-submit");
  await page.waitForTimeout(600);
  const empty = await page.evaluate(() => ({ error: document.querySelector("#order-error").hidden ? null : document.querySelector("#order-error").textContent, focus: `${document.activeElement.tagName.toLowerCase()}#${document.activeElement.id}`, invalid: [...document.querySelectorAll("#order-form :invalid")].map((i) => i.id) }));
  out({ before, afterSpaceOnSlot: after, submitEmpty: empty });
}

if (probe === "tabcount") {
  // Without the skip link: how many Tab presses from the top of CornerNet to the list's own button, and what is passed?
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASKET}/`); await ready(page); await page.waitForTimeout(1200);
  const TAB = BROWSER === "webkit" ? "Alt+Tab" : "Tab";
  const stops = [];
  for (let i = 0; i < 120; i += 1) {
    await page.keyboard.press(TAB);
    const at = await page.evaluate(() => { const el = document.activeElement; return { tag: el.tagName.toLowerCase(), id: el.id, role: el.getAttribute("role"), interactive: /^(a|button|input|select|textarea|summary)$/.test(el.tagName.toLowerCase()), name: (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), section: el.closest("section, header, footer")?.id || el.closest("section, header, footer")?.className.split(" ")[0] }; });
    stops.push(at);
    if (at.id === "list-example") break;
  }
  out({ tabsToListButton: stops.length, notInteractive: stops.filter((s) => !s.interactive).map((s) => `${s.tag} role=${s.role} "${s.name}" in ${s.section}`), bySection: stops.reduce((m, s) => { m[s.section] = (m[s.section] || 0) + 1; return m; }, {}) });
}

if (probe === "total") {
  // The big total counts up when it comes on screen. What is in the element while it does, and is it inside a live region?
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASKET}/`); await ready(page);
  await run(page);
  await page.evaluate(() => document.querySelector("#board-winner").scrollIntoView({ block: "center" }));
  const seen = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 3500) { seen.push({ ms: Date.now() - t0, html: await page.evaluate(() => document.querySelector("#board-winner .winner-total").innerHTML.slice(0, 260)) }); await page.waitForTimeout(120); }
  const distinct = []; for (const f of seen) if (!distinct.length || distinct[distinct.length - 1].html !== f.html) distinct.push(f);
  out({ changes: distinct.length, first: distinct.slice(0, 4), last: distinct.slice(-2), live: await page.evaluate(() => document.querySelector("#board-winner").getAttribute("aria-live")) });
}

if (probe === "hero") {
  // The first ten seconds: when can the headline and the first button be read?
  for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const t0 = Date.now();
    await page.goto(`${BASKET}/`, { waitUntil: "commit" });
    const frames = [];
    const seenAt = {};
    while (Date.now() - t0 < 6000) {
      const f = await page.evaluate(() => {
        const eff = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return Math.round(o * 100) / 100; };
        const h = document.querySelector("h1"); const b = document.querySelector("#hero-example"); const l = document.querySelector(".hero .lead, .hero p.lead, .hero-lead");
        const parts = h ? [...h.querySelectorAll("*")].filter((n) => n.children.length === 0 && n.textContent.trim()).map(eff) : [];
        return h ? { h1: eff(h), h1Parts: parts.length ? Math.min(...parts) : null, button: b ? eff(b) : null, lead: l ? eff(l) : null } : null;
      }).catch(() => null);
      const ms = Date.now() - t0;
      if (f) { frames.push({ ms, ...f }); const h1 = Math.min(f.h1, f.h1Parts ?? 1); if (h1 >= 0.95 && seenAt.h1 === undefined) seenAt.h1 = ms; if (f.button >= 0.95 && seenAt.button === undefined) seenAt.button = ms; if (f.lead >= 0.95 && seenAt.lead === undefined) seenAt.lead = ms; }
      if ([400, 1000, 2000].some((m) => ms >= m && !seenAt[`shot${m}`])) { const m = [400, 1000, 2000].find((x) => ms >= x && !seenAt[`shot${x}`]); seenAt[`shot${m}`] = ms; await page.screenshot({ path: path.join(OUT, `probe-${BROWSER}-hero-${name}-${m}ms.jpg`), type: "jpeg", quality: 60 }); }
      await page.waitForTimeout(60);
    }
    out({ name, fullyVisibleAtMs: seenAt, firstFrame: frames[0], sample: frames.filter((_, i) => i % 6 === 0).slice(0, 10) });
    await ctx.close();
  }
}

if (probe === "slowrun") {
  // Slow 3G (Chrome DevTools' preset: 2 s latency, 400 kbit/s), applied to the page and to every frame and worker it opens.
  // What does a run look like, how long does it take, and does anything hang?
  const light = process.argv.includes("--fast3g"); // Chrome's "Fast 3G" preset instead
  const net = light ? { offline: false, latency: 562.5, downloadThroughput: 180000, uploadThroughput: 84375 } : { offline: false, latency: 2000, downloadThroughput: 50000, uploadThroughput: 50000 };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const notes = [];
  page.on("console", (m) => { if (/error|warn/.test(m.type())) notes.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
  page.on("pageerror", (e) => notes.push(`pageerror: ${e.message.slice(0, 160)}`));
  page.on("requestfailed", (r) => notes.push(`failed: ${r.url().slice(0, 90)} ${r.failure()?.errorText}`));
  let requests = 0; const hosts = {};
  page.on("request", (r) => { requests += 1; const h = new URL(r.url()).host; hosts[h] = (hosts[h] || 0) + 1; });
  const throttle = async (target) => { try { const c = await ctx.newCDPSession(target); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", net); } catch { /* not a throttlable target */ } };
  await throttle(page);
  page.on("frameattached", (f) => throttle(f));
  page.on("framenavigated", (f) => { if (f !== page.mainFrame()) throttle(f); });
  ctx.on("serviceworker", () => {});
  const t0 = Date.now();
  await page.goto(`${BASKET}/`, { waitUntil: "commit", timeout: 180000 });
  await page.waitForSelector("#hero-example", { timeout: 180000 });
  const tButton = Date.now() - t0;
  await ready(page).catch(() => notes.push("assistant not ready in 60 s"));
  const tReady = Date.now() - t0;
  await page.tap("#hero-example");
  await page.waitForFunction(() => document.querySelectorAll("#list-parsed .chip").length === 9, null, { timeout: 60000 }).catch(() => notes.push("list not filled in 60 s"));
  await page.fill("#ns-input", "get quotes for my list");
  await page.press("#ns-input", "Enter");
  const t1 = Date.now();
  const cards = [];
  for (let i = 0; i < 3; i += 1) { const c = page.locator(".ns-consent").nth(i); await c.waitFor({ timeout: 180000 }); cards.push(Date.now() - t1); await c.locator('button[data-d="allow"]').tap(); }
  const log = [];
  let done = null;
  const popups = [];
  ctx.on("page", (p) => { popups.push({ sec: Math.round((Date.now() - t1) / 1000), url: p.url().slice(0, 80) }); throttle(p); });
  const openCards = [];
  while (Date.now() - t1 < 6 * 60000) {
    // On a slow line the shops' cards come back a second time: "<shop> will open its own window…". Press Open, as a visitor would.
    const open = page.locator("#ns-msgs button", { hasText: /^Open / });
    const n = await open.count();
    for (let i = 0; i < n; i += 1) { const b = open.nth(i); if (await b.isVisible() && await b.isEnabled()) { const label = (await b.textContent()).trim(); const text = await b.evaluate((x) => x.closest(".ns-msg")?.innerText.replace(/\s+/g, " ").slice(0, 200)); openCards.push({ sec: Math.round((Date.now() - t1) / 1000), label, text }); await b.tap().catch(() => {}); await page.waitForTimeout(800); break; } }
    const st = await page.evaluate(() => ({ rows: [...document.querySelectorAll("#board-quotes .ask-row")].map((r) => r.querySelector(".ask-state")?.textContent.replace(/\s+/g, " ").trim() || r.className), winner: !document.querySelector("#board-winner").hidden, turn: document.querySelector(".ns-inputbar")?.dataset.turnActive, lastMsg: [...document.querySelectorAll("#ns-msgs .ns-msg")].pop()?.textContent.replace(/\s+/g, " ").slice(0, 120), frames: document.querySelectorAll("iframe").length }));
    const sec = Math.round((Date.now() - t1) / 1000);
    if (!log.length || JSON.stringify(log[log.length - 1].st) !== JSON.stringify(st)) log.push({ sec, st, requests });
    if (st.winner && st.turn === "false") { done = sec; break; }
    await page.waitForTimeout(5000);
  }
  await page.screenshot({ path: path.join(OUT, `probe-${BROWSER}-${light ? "fast3g" : "slow3g"}-run-end.jpg`), type: "jpeg", quality: 60 });
  out({ preset: light ? "Fast 3G" : "Slow 3G", msToFirstButton: tButton, msToAssistantReady: tReady, msToEachCard: cards, secondsFromLastAllowToAnswer: done ?? "no answer in 6 minutes", openCards, popups, popupsNow: ctx.pages().map((p) => p.url().slice(0, 80)), total: await page.textContent("#board-winner .winner-total").catch(() => null), frames: page.frames().map((f) => f.url().slice(0, 70)), requests, hosts, log, notes: notes.slice(0, 25) });
}

if (probe === "phrases") {
  // With no key, which ways of asking start a run? A hurried visitor will not type the exact sentence.
  const result = {};
  for (const say of ["get quotes", "ask the shops", "compare prices", "cheapest basket please", "go", "quotes for my list", "Get Quotes For My List.", "find the best price for my list"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASKET}/`); await ready(page);
    await page.click("#hero-example");
    await page.waitForFunction(() => document.querySelectorAll("#list-parsed .chip").length === 9, null, { timeout: 20000 });
    await page.fill("#ns-input", say); await page.press("#ns-input", "Enter");
    const card = await page.locator(".ns-consent").first().waitFor({ timeout: 12000 }).then(() => true, () => false);
    result[say] = card ? "approval card shown" : `no card: "${(await page.evaluate(() => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.textContent.replace(/\s+/g, " ").slice(0, 110)))}"`;
    await ctx.close();
  }
  // And with an empty list: what does the exact sentence give?
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASKET}/`); await ready(page);
  await page.fill("#ns-input", "get quotes for my list"); await page.press("#ns-input", "Enter");
  await page.waitForTimeout(8000);
  result["(empty list) get quotes for my list"] = await page.evaluate(() => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].pop()?.textContent.replace(/\s+/g, " ").slice(0, 200));
  out(result);
}
await browser.close();
