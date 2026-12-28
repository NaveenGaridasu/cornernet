#!/usr/bin/env node
// Design audit: every screen and state of the four sites as they are, at 1440 and 390 wide, 2x,
// into shots/audit/<site>-<state>-<width>.png. Needs the four sites served (README → Run it locally).
// Usage: node tools/audit-shots.mjs [--out shots/audit]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { quotes, CORNERNET, HERO } from "./fixtures.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const i = process.argv.indexOf("--out");
const OUT = path.join(ROOT, i > -1 ? process.argv[i + 1] : "shots/audit");
await mkdir(OUT, { recursive: true });

const SHOPS = {
  ravi: { url: "http://127.0.0.1:8081", cart: "#cart=toor-dal:1kg,rice:5kg,milk:1L,eggs:x6,bread:x1", small: "#cart=sugar:1kg", pin: "560034", noPin: "600001" },
  greenleaf: { url: "http://localhost:8082", cart: "#cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1", small: "#cart=lemon:x2", pin: "560034", noPin: "600001" },
  dailybake: { url: "http://127.0.0.1:8083", cart: "#cart=milk:1L,eggs:x6,bread:x1", small: "#cart=bread:x1", pin: "560034", noPin: "600001" },
};

const browser = await chromium.launch();
let count = 0;
for (const width of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.log(`page error at ${width}: ${e.message}`));
  const shot = async (name, selector) => {
    const file = path.join(OUT, `${name}-${width}.png`);
    if (selector) {
      const el = page.locator(selector).first();
      await el.scrollIntoViewIfNeeded();
      await el.screenshot({ path: file });
    } else {
      await page.screenshot({ path: file, fullPage: true });
    }
    count += 1;
  };
  const settle = () => page.waitForTimeout(700);

  // ---- CornerNet ----
  await page.goto(`${CORNERNET}/`);
  await page.waitForSelector("#demo-clock[data-mounted] b");
  // The home reveals its copy and the ledger story on scroll; the audit shows every sheet read.
  await page.waitForTimeout(6200); // let the hero's load sequence finish
  await page.evaluate(() => {
    for (const n of document.querySelectorAll(".reveal, .statement")) n.classList.add("is-in");
    const how = document.getElementById("how"); if (how) how.dataset.beat = "5";
  });
  await settle();
  await shot("cornernet-home-full");
  await shot("cornernet-header", "header.topbar");
  await shot("cornernet-hero", "main > section:first-of-type");
  await shot("cornernet-how", "#how");
  await shot("cornernet-list-empty", "#list");
  await shot("cornernet-board-empty", "#board");
  await shot("cornernet-assistant-nokey", "#assistant");
  await shot("cornernet-receipt-empty", "#receipt");
  await shot("cornernet-footer", "footer");
  await page.fill("#list-text", "unicorn horn 1kg, 2kg onion, eggs 1 kg");
  await page.dispatchEvent("#list-text", "change");
  await settle();
  await shot("cornernet-list-unknown", "#list");
  await page.click("#list-example");
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  await settle();
  await shot("cornernet-list-filled", "#list");
  await page.evaluate(async (qs) => {
    const { BasketPage } = await import("/js/basket-page.js");
    const { PARTNERS } = await import("/js/partners.js");
    const sharing = (BasketPage.page.getState().sharing || {}).shops || [];
    const text = (id) => (sharing.find((s) => s.shop === id) || {}).request || "Quote: toor-dal 1kg, rice 5kg. Now Sat 14:00. Deliver to 560 by 19:00?";
    // The page takes a quote only from a shop the visitor allowed, and uses it only once the shop's own
    // price tool confirms it. These pictures stand in for both: an "allowed" line, then a tool that agrees.
    const real = BasketPage.page.verifier;
    for (const q of qs) {
      const shop = PARTNERS.find((partner) => partner.id === q.shop);
      BasketPage.page.logContact({ shop: shop.name, host: new URL(shop.origin).host, what: "asked its assistant", request: text(q.shop), decision: "allowed" });
      BasketPage.page.verifier = { read: async () => ({ ok: true, quote: q }) };
      await BasketPage.page.recordQuote(q);
    }
    BasketPage.page.verifier = real;
    BasketPage.page.logContact({ shop: "Daily Bake & Dairy", host: "127.0.0.1:8083", what: "card declined, nothing sent", request: "", decision: "declined" });
  }, quotes());
  await settle();
  await shot("cornernet-board-filled", "#board");
  await shot("cornernet-receipt-filled", "#receipt");
  await shot("cornernet-home-filled-full");
  await page.check("#list-priority input[value=fastest]");
  await settle();
  await shot("cornernet-board-fastest", "#board");
  await page.check("#list-priority input[value=cheapest]");
  await page.fill("#list-needby", "15:00");
  await page.dispatchEvent("#list-needby", "change");
  await settle();
  await shot("cornernet-board-missed-time", "#board");
  await page.fill("#list-needby", "19:00");
  await page.fill("#list-text", HERO.replace("coriander 1 bunch", "coriander 2 bunch"));
  await page.dispatchEvent("#list-text", "change");
  await settle();
  await shot("cornernet-board-stale", "#board");
  await page.click("#demo-clock[data-mounted] button");
  await settle();
  await shot("cornernet-header-live", "header.topbar");
  await page.click("#demo-clock[data-mounted] button");

  // ---- Shops ----
  for (const [id, shop] of Object.entries(SHOPS)) {
    await page.goto(`${shop.url}/`);
    await page.waitForSelector("#demo-clock[data-mounted] b");
    await settle();
    await shot(`${id}-home-full`);
    await shot(`${id}-header`, "header.topbar");
    await shot(`${id}-hero`, "main > section:first-of-type");
    await shot(`${id}-prices`, "#prices");
    const tabs = page.locator("#category-tabs button");
    if (await tabs.count() > 1) {
      await tabs.nth(1).click();
      await settle();
      await shot(`${id}-prices-tab2`, "#prices");
      await tabs.nth(0).click();
    }
    await shot(`${id}-cart-empty`, "#cart");
    await shot(`${id}-delivery-empty`, "#delivery");
    await page.fill("#delivery-pin", shop.noPin);
    await page.click("#delivery-form button[type=submit], #delivery-form .btn");
    await settle();
    await shot(`${id}-delivery-no`, "#delivery");
    await page.fill("#delivery-pin", shop.pin);
    await page.click("#delivery-form button[type=submit], #delivery-form .btn");
    await settle();
    await shot(`${id}-delivery-yes`, "#delivery");
    await shot(`${id}-assistant-nokey`, "#assistant");
    await shot(`${id}-footer`, "footer");
    // A small cart (under Rajwada minimum), then the hand-off cart from CornerNet.
    await page.goto(`${shop.url}/${shop.small}`);
    await page.reload();
    await page.waitForSelector("#demo-clock[data-mounted] b");
    await settle();
    await shot(`${id}-cart-small`, "#cart");
    await page.goto(`${shop.url}/${shop.cart}`);
    await page.reload();
    await page.waitForSelector("#demo-clock[data-mounted] b");
    await settle();
    await shot(`${id}-cart-handoff`, "#cart");
    await shot(`${id}-prices-in-cart`, "#prices");
    await page.click("#order-submit");
    await settle();
    await shot(`${id}-order-error`, "#order-form");
    const slot = page.locator("#slot-list input[type=radio]").first();
    if (await slot.count()) await slot.check();
    await page.fill("#order-name", "Priya Menon");
    await page.fill("#order-phone", "9876543210");
    await page.fill("#order-address", "12, 3rd Cross, Lakeview Layout");
    await page.fill("#order-pin", shop.pin);
    await settle();
    await shot(`${id}-order-form-filled`, "#cart");
    await page.click("#order-submit");
    await settle();
    await page.waitForTimeout(1900);
    await shot(`${id}-order-success`, "#cart");
    await shot(`${id}-home-ordered-full`);
  }
  await page.close();
}
await browser.close();
console.log(`${count} screenshots in ${path.relative(ROOT, OUT)}/`);
