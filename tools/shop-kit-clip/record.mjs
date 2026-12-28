// Records the 20-second clip "setting up a shop with the kit" (silent, 1920 x 1080), for the last step of the video.
// Everything on screen is real: the shop's file, the three edits, the build's own output, the shop's page, and
// CornerNet asking it for prices. The shop is made up, and every frame says so. It is built in a throwaway copy
// (make-shop.mjs) and served on this computer only; nothing is published.
//
//   node build.mjs   (and the three shops served on 8081-8083, as in the README)
//   node tools/shop-kit-clip/record.mjs [--out shots/shop-kit/shop-kit.mp4]
//
// Needs ffmpeg on the PATH.
import path from "node:path";
import fs from "node:fs/promises";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { PALETTES } from "../../design/make-tokens.mjs";
import { AGENTIC_WEB, FILE, makeShop } from "./make-shop.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const at = process.argv.indexOf("--out");
const OUT = path.resolve(ROOT, at > -1 ? process.argv[at + 1] : "shots/shop-kit/shop-kit.mp4");
const FRAMES = path.join(path.dirname(OUT), "frames");
const SHOP = "http://127.0.0.1:8095", BASKET = "http://localhost:8096";
const FPS = 30, W = 1920, H = 1080, BAND = 150, TOP = H - BAND;
const VIEW = { viewport: { width: 1280, height: TOP / 1.5 }, deviceScaleFactor: 1.5, reducedMotion: "reduce" };
const CAPTIONS = [
  "One file describes the shop: its name, delivery, items and prices.",
  "Three small edits: its colours, its address and a line in the build list.",
  "One command builds the shop's website.",
  "The shop has its own page, with its own prices.",
  "CornerNet can ask the new shop too, once you say yes.",
];
const NOTES = Object.assign(Array(5).fill("Lakeview Fruit Cart is made up for this demo. A builder does these steps. The shop is not online."), {
  4: "Lakeview Fruit Cart is made up for this demo. A scripted test model answers here, not an AI. The shop is not online.",
});

await fs.rm(FRAMES, { recursive: true, force: true });
await fs.mkdir(FRAMES, { recursive: true });
const shop = await makeShop(SHOP);
const servers = [["fruitcart", 8095, "127.0.0.1"], ["cornernet", 8096, "localhost"]].map(([site, port, host]) =>
  spawn(process.execPath, [path.join(AGENTIC_WEB, "skills/agentify-website/scripts/serve_site.mjs"), path.join(shop.copy, "sites", site), "--port", String(port), "--open-as", host], { stdio: "ignore" }));
const browser = await chromium.launch();
const shots = []; // [picture, seconds]
try {
  for (const url of [SHOP, BASKET]) for (let i = 0; ; i += 1) { if (await fetch(url).then((r) => r.ok, () => false)) break; if (i > 40) throw new Error(`${url} does not answer`); await new Promise((r) => setTimeout(r, 100)); }

  const P = PALETTES.cornernet;
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const face = async (name, file) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${(await fs.readFile(path.join(ROOT, "design/fonts", file))).toString("base64")})}`;
  const css = `${await face("Geist Mono", "GeistMono.woff2")}${await face("Jost", "Jost.woff2")}
    *{box-sizing:border-box;margin:0} body{width:${W}px;height:${H}px;overflow:hidden;background:${P.paper};color:${P.ink};font-family:Jost}
    #view{position:relative;height:${TOP}px;overflow:hidden} #view img{display:block;width:${W}px;height:${TOP}px}
    #band{height:${BAND}px;background:${P.card};border-top:2px solid #E4DBCB;padding:26px 64px} #cap{font-size:42px;font-weight:600;line-height:1.2} #cap span{color:#8A6A1E;margin-right:18px} #note{font-size:26px;color:${P.muted};margin-top:6px}
    .win{position:absolute;inset:44px 64px 0;background:${P.card};border:2px solid #E4DBCB;border-bottom:0;border-radius:20px 20px 0 0;overflow:hidden}
    .tab{position:relative;z-index:1;display:flex;justify-content:space-between;height:64px;align-items:center;padding:0 32px;background:#F1E8D8;border-bottom:2px solid #E4DBCB;font:500 25px "Geist Mono"} .tab i{font:26px Jost;color:${P.muted}}
    pre{font:26px/42px "Geist Mono";padding:22px 32px;white-space:pre;tab-size:2} pre b{font-weight:500;color:#7A4A12} pre s{text-decoration:none;color:#2F6B4A} pre u{text-decoration:none;display:inline-block;width:58px;color:#A89A86;user-select:none}
    .edit{margin:0 32px 26px;border:2px solid #E4DBCB;border-radius:14px;overflow:hidden} .edit h3{font:500 25px "Geist Mono";padding:12px 24px;background:#F1E8D8} .edit h3 i{font:26px Jost;color:${P.muted};margin-left:18px}
    .edit pre{padding:14px 24px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:25px;line-height:38px;background:#EDF4EC} .edit pre em{font-style:normal;background:#CFE5CF}`;
  const stage = await browser.newPage({ viewport: { width: W, height: H } });
  await stage.setContent(`<style>${css}</style><div id="view"></div><div id="band"><p id="cap"></p><p id="note"></p></div>`);
  await stage.evaluate(() => Promise.all(['26px "Geist Mono"', "600 42px Jost", "26px Jost"].map((f) => document.fonts.load(f))));
  const scene = (i, html) => stage.evaluate(([n, c, note, h]) => {
    document.querySelector("#cap").innerHTML = `<span>${n}</span>${c}`; document.querySelector("#note").textContent = note; document.querySelector("#view").innerHTML = h;
  }, [i + 1, CAPTIONS[i], NOTES[i], html]);
  const hold = async (seconds) => { const file = path.join(FRAMES, `f-${String(shots.length).padStart(4, "0")}.png`); await stage.screenshot({ path: file }); shots.push([file, seconds]); };
  const picture = async (page) => { await stage.evaluate((src) => { const img = document.querySelector("#view img"); img.src = src; return img.decode(); }, `data:image/png;base64,${(await page.screenshot()).toString("base64")}`); };
  // An eased scroll from a to b, one picture per frame.
  const glide = async (a, b, seconds, set) => { const n = Math.round(seconds * FPS); for (let i = 1; i <= n; i += 1) { const t = i / n, e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; await set(a + (b - a) * e); await hold(1 / FPS); } };

  // 1. The shop's file, from its name down to its prices.
  const lines = (await fs.readFile(path.join(shop.copy, "shops", FILE), "utf8")).trimEnd().split("\n");
  const tint = (line) => esc(line).replace(/("[^"]*")(:?)/g, (m, text, colon) => (colon ? `<b>${text}</b>:` : `<s>${text}</s>`));
  await scene(0, `<div class="win"><div class="tab">shops/${FILE}<i>prices are in paise: 3000 is ₹30</i></div><pre>${lines.map((l, i) => `<u>${i + 1}</u>${tint(l)}`).join("\n")}</pre></div>`);
  const line = (text) => lines.findIndex((l) => l.includes(text));
  const move = (y) => stage.evaluate((v) => { document.querySelector("#view pre").style.transform = `translateY(${-v}px)`; }, y);
  await hold(1.7);
  await glide(0, (line('"products"') - 1) * 42 + 22, 1.5, move);
  await hold(1.8);

  // 2. The other three edits, as they were written into the copy.
  const why = ["its colours and typeface", "its web address (this computer, for the demo)", "its place in the list of shops to build"];
  await scene(1, `<div class="win"><div class="tab">The other three edits</div><div style="height:26px"></div>${shop.edits.map((e, i) => `<div class="edit"><h3>${e.file}<i>${why[i]}</i></h3><pre>+ ${e.file === "build.mjs" ? esc(e.line.trim()).replace(`"${FILE}"`, `<em>"${FILE}"</em>`) : esc(e.line.trim())}</pre></div>`).join("")}</div>`);
  await hold(3.7);

  // 3. The build: its own lines, one heading per site.
  const built = shop.output.split("\n").filter((l) => /^(wrote|== |Built)/.test(l)).map((l) => l.replace(/ \(\/.*\)$/, ""));
  const term = (n) => `<div class="win"><div class="tab">Terminal<i>${n > built.length ? `finished in ${shop.seconds.toFixed(1)} seconds` : ""}</i></div><pre style="font-size:30px;line-height:58px;padding-top:30px">$ node design/make-tokens.mjs && node build.mjs\n${built.slice(0, n).map((l) => (l.includes(shop.config.brand.name) ? `<s style="font-weight:500">${esc(l)}</s>` : esc(l))).join("\n")}</pre></div>`;
  await scene(2, term(0)); await hold(0.6);
  for (let n = 1; n <= built.length; n += 1) { await scene(2, term(n)); await hold(0.1); }
  await scene(2, term(built.length + 1)); await hold(2.4 - 0.6 - built.length * 0.1);

  // 4. The shop's page, from the top to its prices.
  const site = await browser.newPage(VIEW);
  await site.goto(SHOP); await site.evaluate(() => document.fonts.ready); await site.waitForSelector("#product-grid button"); await site.waitForTimeout(500);
  await scene(3, "<img>"); await picture(site); await hold(1.6);
  const prices = await site.evaluate(() => document.querySelector("#prices").getBoundingClientRect().top + scrollY - 60);
  await glide(0, prices, 1.2, async (y) => { await site.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await picture(site); });
  await hold(1.8);

  // 5. CornerNet, built with the new shop in its list, asks it and gets an answer from the shop's own price tool.
  const net = await browser.newPage(VIEW);
  await net.goto(BASKET);
  await net.waitForFunction(() => /scripted test model/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  await net.fill("#list-text", "6 bananas, 1 papaya, 1kg apple"); await net.fill("#list-pin", "560034"); await net.dispatchEvent("#list-pin", "change");
  await net.fill("#ns-input", "get quotes for my list"); await net.press("#ns-input", "Enter");
  const to = (selector, offset) => net.evaluate(([s, o]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - o), [selector, offset]);
  for (let i = 0; i < 2; i += 1) {
    const card = net.locator(".ns-consent").nth(i);
    await card.waitFor({ timeout: 30000 });
    if ((await card.innerText()).includes(shop.config.brand.name)) { await net.mouse.move(0, 0); await to("#agent-app", 84); await net.waitForTimeout(400); await scene(4, "<img>"); await picture(net); await hold(1.7); }
    await card.locator('button[data-d="allow"]').click();
  }
  await net.waitForFunction((name) => [...document.querySelectorAll("#board-quotes .ask-row")].some((r) => r.textContent.includes(name) && /verified/.test(r.textContent)), shop.config.brand.name, { timeout: 60000 });
  await net.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
  await net.mouse.move(0, 0); await to("#board-quotes", 100); await net.waitForTimeout(500);
  await picture(net); await hold(2.6);
} finally {
  await browser.close();
  for (const s of servers) s.kill();
  if (path.basename(shop.copy).startsWith("cornernet-shop-kit-")) await fs.rm(shop.copy, { recursive: true, force: true });
}

const total = shots.reduce((sum, [, s]) => sum + s, 0);
// One numbered file per video frame (links to the pictures), so every hold is exactly as long as written above.
let clock = 0, n = 0;
for (const [file, seconds] of shots) { clock += seconds; while (n < Math.round(clock * FPS)) await fs.symlink(file, path.join(FRAMES, `v-${String(n++).padStart(4, "0")}.png`)); }
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(FRAMES, "v-%04d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]);
console.log(`${path.relative(ROOT, OUT)}: ${total.toFixed(1)} s, ${Math.round((await fs.stat(OUT)).size / 1024)} KB`);
