#!/usr/bin/env node
// The Devpost gallery: 3:2 screenshots (2160×1440) of the demo path and a 1600×900 cover, into
// shots/gallery/. Single phone and shop screens go to shots/gallery/parts/ and are set side by
// side into two boards.
// Usage: node tools/gallery.mjs [--env prod|local] [--out <dir>]   (origins from deploy.config.json; default prod,
// into shots/gallery). CornerNet and the shops are all taken in their default, the light theme. A local build is a preview: give it its own --out.
// No model and no key are used, so this covers only what the pages do on their own: the hero,
// the list and "who sees what", the shops, and a shop's cart opened from a CornerNet hand-off
// link. The consent card, the best-basket board and the data receipt come from a run: tools/gallery-run.mjs
// takes them from the no-key run as labelled stand-ins; the final ones come from a run with a real key.
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envIndex = process.argv.indexOf("--env");
const ENV = envIndex > -1 ? process.argv[envIndex + 1] : "prod";
const CONFIG = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"));
const SITES = CONFIG[ENV];
const outIndex = process.argv.indexOf("--out");
const OUT = path.resolve(ROOT, outIndex > -1 ? process.argv[outIndex + 1] : "shots/gallery");
await mkdir(path.join(OUT, "parts"), { recursive: true });
const host = (id) => new URL(CONFIG.prod[id]).host; // the cover names the public address, whichever build is photographed

const browser = await chromium.launch();
const open = async (width, height, scale) => {
  // Reduced motion: every picture shows the finished page, never a drawing part-way through building itself.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: "light", reducedMotion: "reduce" });
  page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
  return page;
};
const ready = (page) => page.waitForSelector("#demo-clock[data-mounted] b");
const settle = (page, ms = 900) => page.waitForTimeout(ms);
/** Put an element's top `offset` px below the top of the window, without smooth scrolling. */
const bring = async (page, selector, offset = 84) => {
  // Twice: the page may still be finishing a scroll of its own (the example button starts one), and the first try can land short.
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(([sel, off]) => {
      const el = document.querySelector(sel);
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: "instant" });
    }, [selector, offset]);
    await settle(page);
  }
};
const save = async (page, name) => {
  const file = path.join(OUT, `${name}.png`);
  await page.mouse.move(1, 1); // off the buttons, so nothing is drawn in its hover state
  await page.evaluate(() => document.activeElement?.blur()); // and no box drawn as if someone were typing in it
  await page.waitForTimeout(250);
  await page.screenshot({ path: file });
  console.log(file);
};
// ---- Desktop, 1440×960 at 1.5x ----
const page = await open(1440, 960, 1.5);
await page.goto(`${SITES.cornernet}/`);
await ready(page);
await settle(page); // nothing plays on load; this only lets the fonts land
await save(page, "01-cornernet-hero");

await page.click("#list-example");
await page.fill("#list-pin", "560034");
await page.dispatchEvent("#list-pin", "change");
await bring(page, "#list", -20); // starts at the four steps, so the section above does not show
await settle(page, 1500);
await save(page, "02-list-and-who-sees-what");

// The hand-off link the winning split gives for Rajwada: three items, ₹476.
await page.goto(`${SITES.ravi}/#cart=toor-dal:1kg,rice:5kg,eggs:x6`);
await page.reload();
await ready(page);
await bring(page, "#cart");
await save(page, "06-order-at-the-shop");

for (const id of ["ravi", "greenleaf", "dailybake"]) {
  await page.goto(`${SITES[id]}/`);
  await ready(page);
  await settle(page, 1500);
  await save(page, `parts/shop-${id}`);
}
await page.close();

// ---- Phone, 390×844 at 3x ----
const phone = await open(390, 844, 3);
await phone.goto(`${SITES.cornernet}/`);
await ready(phone);
await settle(phone);
await save(phone, "parts/phone-1-hero");
await phone.click("#list-example");
await phone.fill("#list-pin", "560034");
await phone.dispatchEvent("#list-pin", "change");
await bring(phone, "#list-heading", 64);
await save(phone, "parts/phone-2-list");
if (await phone.getAttribute("#privacy-toggle", "aria-expanded") === "false") await phone.click("#privacy-toggle");
await bring(phone, "#privacy-panel-title", 48);
await save(phone, "parts/phone-3-who-sees-what");
for (const id of ["ravi", "greenleaf", "dailybake"]) {
  await phone.goto(`${SITES[id]}/`);
  await ready(phone);
  await settle(phone, 1200);
  await save(phone, `parts/phone-shop-${id}`);
}
await phone.close();

// ---- Boards: three phone screens side by side on the page colour, each shown whole (390×844 at 399×864) ----
const dataUrl = async (name) => `data:image/png;base64,${(await readFile(path.join(OUT, `${name}.png`))).toString("base64")}`;
const board = async (name, parts, labels) => {
  const sheet = await open(1440, 960, 1.5);
  const imgs = await Promise.all(parts.map(dataUrl));
  await sheet.setContent(`<body style="margin:0;background:#F3F4F7;display:flex;gap:60px;justify-content:center;align-items:flex-start;padding:44px 0 0;font:600 17px/1 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#5E5E62">${imgs.map((src, i) => `<figure style="margin:0"><figcaption style="margin:0 0 16px 4px">${labels[i]}</figcaption><img src="${src}" style="display:block;width:399px;height:864px;border-radius:28px;border:1px solid #D9DCE4;box-shadow:0 18px 40px rgb(16 24 48 / .10)"></figure>`).join("")}</body>`);
  await settle(sheet, 300);
  await save(sheet, name);
  await sheet.close();
};
await board("08-three-shops", ["parts/phone-shop-ravi", "parts/phone-shop-greenleaf", "parts/phone-shop-dailybake"], ["01 · Rajwada Provisions", "02 · Green Leaf Vegetables", "03 · Daily Bake & Dairy"]);
await board("09-on-a-phone", ["parts/phone-1-hero", "parts/phone-2-list", "parts/phone-3-who-sees-what"], ["One list", "The page reads it", "Who sees what"]);

// ---- Cover, 1600×900: the tagline beside the hero's own picture, on the page's white, without the page chrome ----
const cover = await open(1600, 900, 1);
await cover.goto(`${SITES.cornernet}/`);
await ready(cover);
await settle(cover);
await cover.evaluate((site) => {
  // The hero's own picture stays where the page draws it, and everything else goes: the words are set again beside it.
  const stage = document.querySelector(".hero-stage");
  for (const extra of stage.querySelectorAll(".hero-again, .hero-ok")) extra.remove();
  const logo = document.querySelector("header .logo svg").outerHTML;
  const hero = document.querySelector(".hero");
  const paints = [...document.querySelectorAll("svg")].filter((n) => n.querySelector("defs, symbol") && !hero.contains(n)); // the drawings take their colours from these
  document.body.replaceChildren(...paints, hero);
  hero.querySelector(".hero-copy")?.remove();
  Object.assign(hero.style, { position: "fixed", inset: "0", margin: "0", padding: "0", maxWidth: "none", minHeight: "0", background: "var(--paper)", overflow: "hidden" });
  document.body.style.cssText = "margin:0;overflow:hidden;background:var(--paper)";
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:650px;top:50%;width:920px;transform:translateY(-50%)";
  stage.replaceWith(box);
  box.append(stage);
  hero.insertAdjacentHTML("beforeend", `
    <div style="position:absolute;left:76px;top:64px;display:flex;align-items:center;gap:14px;font:600 32px/1 var(--font-body);color:var(--ink)"><span class="logo" style="display:block">${logo}</span>CornerNet</div>
    <p style="position:absolute;left:76px;top:200px;margin:0;font:400 104px/1 var(--font-heading);letter-spacing:-.016em;color:var(--ink)">Every<br>corner shop,<br>one private<br>basket</p>
    <p style="position:absolute;left:78px;top:660px;margin:0;font:400 29px/1.4 var(--font-body);color:var(--ink)">Each shop sees only the items it sells.<br><span style="color:var(--muted);font-size:23px">Four open agentic websites, one basket</span></p>
    <p style="position:absolute;left:78px;bottom:60px;margin:0;font:500 23px/1 var(--font-body);color:var(--ink)">${site}</p>`);
  return document.fonts.ready;
}, host("cornernet"));
await settle(cover, 600);
await save(cover, "cover-1600x900");
await cover.close();
await browser.close();
