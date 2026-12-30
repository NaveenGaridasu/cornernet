// Checks that the shop pages' header stays on one line: the shop's name, the clock and every link, with an
// empty cart, the example's cart and a very full one, from phone to wide desktop, in demo time and real time.
//
//   node tools/header-check.mjs [--env local|prod] [--browser chromium|firefox|webkit] [--shots <folder>]
import fs from "node:fs/promises";
import path from "node:path";
import * as playwright from "playwright";

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const ENV = arg("--env", "local"), BROWSER = arg("--browser", "chromium"), SHOTS = arg("--shots", "");
const SHOPS = {
  local: { ravi: "http://127.0.0.1:8081", greenleaf: "http://localhost:8082", dailybake: "http://127.0.0.1:8083" },
  prod: { ravi: "https://ravi-kirana.pages.dev", greenleaf: "https://green-leaf-veg.pages.dev", dailybake: "https://daily-bake-dairy.pages.dev" },
}[ENV];
const WIDTHS = [360, 390, 640, 768, 860, 900, 960, 1024, 1100, 1160, 1200, 1280, 1366, 1440, 1536, 1920];
const CARTS = { empty: "Cart", example: "3 · ₹476", full: "24 · ₹12,480" };

const browser = await playwright[BROWSER].launch();
let checks = 0; const bad = [];
await Promise.all(Object.entries(SHOPS).map(async ([shop, url]) => {
  const page = await browser.newPage();
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  for (const clock of ["demo", "real"]) {
    if (clock === "real") await page.click(".clock-toggle");
    for (const [cart, label] of Object.entries(CARTS)) {
      await page.evaluate((t) => { document.querySelector("#cart-badge").textContent = t; }, label);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const problems = await page.evaluate(() => {
          const out = [];
          const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((b) => b.width > 1).map((b) => Math.round(b.bottom / 6))).size; };
          const shown = [...document.querySelectorAll(".demo-tag, .clock, .topbar .logo-text, .topbar nav a")].filter((el) => el.offsetParent);
          for (const a of document.querySelectorAll(".topbar nav a")) if (a.offsetParent && lines(a) > 1) out.push(`"${a.textContent}" wraps`);
          const name = document.querySelector(".logo-text"), small = name.querySelector("small");
          const r = document.createRange(); r.setStartBefore(name.firstChild); r.setEndBefore(small);
          if (new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size > 1) out.push("the shop's name wraps");
          if (name.scrollWidth > name.clientWidth + 1) out.push("the shop's name is cut off");
          const boxes = shown.map((el) => el.getBoundingClientRect());
          boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push("two parts overlap"); }));
          if (document.documentElement.scrollWidth > innerWidth) out.push("the page scrolls sideways");
          if (boxes.some((b) => b.right > innerWidth + 1 || b.left < -1)) out.push("a part runs off the page");
          return [...new Set(out)];
        });
        checks += 1;
        for (const p of problems) bad.push(`${shop} ${width}px, ${clock} time, ${cart} cart: ${p}`);
        if (SHOTS && clock === "demo" && cart === "example" && [390, 900, 1024, 1280].includes(width)) {
          await fs.mkdir(SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(SHOTS, `${shop}-${width}.png`), clip: { x: 0, y: 0, width, height: 110 } });
        }
      }
    }
  }
}));
await browser.close();
for (const b of bad) console.log(`FAIL ${b}`);
console.log(bad.length ? `\n${bad.length} problems in ${checks} header layouts (${BROWSER})` : `all ${checks} header layouts stay on one line (${BROWSER})`);
process.exit(bad.length ? 1 : 0);
