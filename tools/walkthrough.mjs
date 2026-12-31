// Records the seven pictures of the test run: basket/media/run/wide-N.webp and phone-N.webp for the player on the page
// (basket/js/test-run.js), and the clip basket/media/walkthrough.gif for the README and for scripts off. It drives the hero flow with the project's scripted test model, so it
// needs no AI key, and every frame says so in its caption.
//
//   node tools/walkthrough.mjs --basket https://cornernet.pages.dev --no-key
//
// --basket   the CornerNet page to record (the live site, so the shops' real addresses show)
// --no-key   record the site's own no-key run: the scripted test model the page answers with inside the
//            browser (basket/scripted-model.js). The frames show the page's own "Scripted test run" labels.
// --route-mock <port>  the older way: the Python scripted model (python3 tools/mock_llm.py <port>); only this
//            one test browser is pointed at it. The page then looks as it does with a model connected.
// --site     a folder with a prod build of CornerNet (node build.mjs --env prod): this browser gets those files at the
//            --basket address (and the shops', when their folders lie beside it), so a new look can be recorded with the real addresses before it is live
// --theme    light (default, as the site opens) or dark; the shop is always shown in its own default, light
// --out      where the clip goes (default basket/media/walkthrough.gif); frames go next to it in
//            shots/walkthrough/ (gitignored)
// Needs ffmpeg on the PATH. Reduced motion is emulated, so every frame shows the page's final state.
import path from "node:path";
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { PALETTES, DARK } from "../design/make-tokens.mjs";
import { RUN_NOTE, RUN_STEPS } from "../basket/js/test-run-steps.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BASKET = arg("--basket", "https://cornernet.pages.dev").replace(/\/$/, "");
const ROUTE_MOCK = arg("--route-mock", "");
const NO_KEY = process.argv.includes("--no-key");
const THEME = arg("--theme", "light");
const SITE = arg("--site", "");
const STILLS = path.join(ROOT, "basket/media/run");
const OUT = path.resolve(ROOT, arg("--out", "basket/media/walkthrough.gif"));
const FRAMES = path.join(ROOT, "shots", "walkthrough");
const SCRIPTED = "https://scripted-model.test/v1";
const SECONDS = 2.75; // per frame: seven frames make a clip of about 19 seconds
const W = 960, H = 640, SHOT_H = 540; // frame size; the page picture is 960 x 540, the caption band 100
if (!NO_KEY && !ROUTE_MOCK) { console.log("Give --no-key, or --route-mock <port> (start it with: python3 tools/mock_llm.py <port>)."); process.exit(1); }

const CAPTIONS = RUN_STEPS.map((step) => step.title);
const NOTE = RUN_NOTE;

const browser = await chromium.launch();
/** One run through the page at one size; returns its seven pictures. */
async function record(kind, viewport) {
const context = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
await context.addInitScript((t) => { try { localStorage.setItem("cornernet.theme", t); } catch { /* shop pages may refuse */ } }, THEME);
const TYPES = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", gif: "image/gif", webp: "image/webp", woff2: "font/woff2" };
// The new files stand in for each address: CornerNet's, and the shops' where their folders lie next to it.
const DEPLOY = JSON.parse(await fs.readFile(path.join(ROOT, "deploy.config.json"), "utf8")).prod;
const FOLDERS = { [BASKET]: SITE };
for (const id of ["ravi", "greenleaf", "dailybake"]) if (SITE && await fs.stat(path.join(SITE, "..", id)).catch(() => null)) FOLDERS[DEPLOY[id]] = path.join(SITE, "..", id);
if (SITE) for (const [origin, folder] of Object.entries(FOLDERS)) await context.route(`${origin}/**`, async (route) => {
  let name = decodeURIComponent(new URL(route.request().url()).pathname);
  if (name.endsWith("/")) name += "index.html";
  const file = path.join(path.resolve(folder), path.normalize(name));
  const body = await fs.readFile(file).catch(() => null);
  await (body ? route.fulfill({ body, contentType: TYPES[path.extname(file).slice(1)] || "text/plain", headers: { "access-control-allow-origin": "*" } }) : route.fulfill({ status: 404, body: "" }));
});
if (!NO_KEY) await context.route("**/agent-manifest.json", async (route) => {
  const response = await route.fetch();
  const manifest = await response.json();
  manifest.llm_router = { base_url: SCRIPTED, publisher_funded: true, mock: false, byok_router: manifest.llm_router?.byok_router };
  await route.fulfill({ response, json: manifest });
});
if (!NO_KEY) await context.route(`${new URL(SCRIPTED).origin}/**`, async (route) => {
  const request = route.request();
  const answer = await fetch(`http://127.0.0.1:${ROUTE_MOCK}${new URL(request.url()).pathname}`, { method: request.method(), headers: { "content-type": "application/json" }, body: request.postData() ?? undefined });
  await route.fulfill({ status: answer.status, headers: { "content-type": answer.headers.get("content-type") || "text/event-stream", "access-control-allow-origin": "*" }, body: await answer.text() });
});

const raw = [];
const page = await context.newPage();
page.on("pageerror", (e) => { console.log(`page error: ${e.message}`); process.exitCode = 1; });
// Scroll so the element's top sits just under the sticky header, then take the viewport.
const bring = async (p, selector, offset = 84) => {
  await p.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o); }, [selector, offset]);
  await p.waitForTimeout(350);
};
const snap = async (p) => { const file = path.join(FRAMES, `${kind}-${raw.length + 1}.png`); await p.screenshot({ path: file }); raw.push(file); console.log(`${kind} ${raw.length}: ${CAPTIONS[raw.length - 1]}`); };

await page.goto(`${BASKET}/`);
await page.waitForFunction((noKey) => (noKey ? /scripted test model/ : /connected/).test(document.querySelector("#assistant-status")?.textContent || ""), NO_KEY, { timeout: 20000 });
await page.evaluate(() => document.fonts.ready);

// 1. The example list and what each shop will be asked.
await page.click("#list-example");
await page.fill("#list-pin", "560034");
await page.dispatchEvent("#list-pin", "change");
await bring(page, "#list", 52);
await snap(page);

// 2. The request typed into the assistant.
await page.fill("#ns-input", "get quotes for my list");
await bring(page, "#agent-app", 84);
await snap(page);

// 3. The first approval card.
await page.click("#ns-send"); // a click, not Enter: after a key press the card's title is drawn with the keyboard focus ring
const first = page.locator(".ns-consent").first();
await first.waitFor({ timeout: 30000 });
await page.evaluate(() => { const c = document.querySelector(".ns-consent"); const app = document.querySelector("#agent-app"); window.scrollTo(0, Math.max(app.getBoundingClientRect().top + window.scrollY - 84, c.getBoundingClientRect().bottom + window.scrollY - 640)); });
await page.waitForTimeout(350);
await snap(page);

// Allow all three, then wait for the board to settle.
for (let i = 0; i < 3; i += 1) {
  const card = page.locator(".ns-consent").nth(i);
  await card.waitFor({ timeout: 30000 });
  await card.locator('button[data-d="allow"]').click();
}
await page.waitForFunction(() => {
  const rows = [...document.querySelectorAll("#board-quotes .ask-row")];
  return rows.length === 3 && rows.every((r) => /is-(answered|corrected)/.test(r.className)) && !document.querySelector("#board-winner").hidden;
}, null, { timeout: 120000 });
await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false", null, { timeout: 60000 });
const total = await page.textContent("#board-winner .winner-total");
if (total.trim() !== "₹748") { console.log(`the split is ${total}, not the hand-checked ₹748: not recording`); process.exit(1); }
if (NO_KEY && (await page.textContent("#board-winner .pill-scripted").catch(() => "")) !== "Scripted test run") { console.log("the Best basket does not carry the Scripted test run label: not recording"); process.exit(1); }

// Take the pointer off the page: resting on one shop's basket turns the other two grey.
await page.mouse.move(0, 0);

// 4. The answered quotes, each re-checked.
await bring(page, "#board", 64);
await snap(page);
// 5. The best split and when it all arrives.
await bring(page, "#board-winner", 84);
await snap(page);
// 6. One basket per shop.
await bring(page, "#board-baskets", 140);
await snap(page);

// 7. Rajwada's own site with the cart filled from the hand-off link.
const link = await page.$eval("#board-baskets .basket a.btn", (a) => a.href);
const shop = await context.newPage();
await shop.goto(link);
await shop.waitForFunction(() => !document.querySelector("#cart-note")?.hidden, null, { timeout: 15000 });
await shop.evaluate(() => document.fonts.ready);
await bring(shop, "#cart", 84);
await snap(shop);
await context.close();
return raw;
}

await fs.rm(FRAMES, { recursive: true, force: true });
await fs.mkdir(FRAMES, { recursive: true });
await fs.mkdir(STILLS, { recursive: true });
const [raw, phone] = await Promise.all([record("wide", { width: 1280, height: 720 }), record("phone", { width: 390, height: 844 })]);

// The player's pictures: the browser itself writes the webp files.
const maker = await browser.newPage();
for (const [kind, files, w, h] of [["wide", raw, 1920, 1080], ["phone", phone, 780, 920]]) for (const [i, file] of files.entries()) {
  const webp = await maker.evaluate(async ([data, w, h]) => {
    const img = new Image(); img.src = data; await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const across = canvas.getContext("2d"); across.imageSmoothingQuality = "high";
    across.drawImage(img, 0, 0, img.width, (img.width * h) / w, 0, 0, w, h); // from the top, as wide as it is
    return canvas.toDataURL("image/webp", 0.86).split(",")[1];
  }, [`data:image/png;base64,${(await fs.readFile(file)).toString("base64")}`, w, h]);
  await fs.writeFile(path.join(STILLS, `${kind}-${i + 1}.webp`), Buffer.from(webp, "base64"));
}

// Compose each frame: the page picture on top, the caption band below, in the page's own colours.
const P = PALETTES.cornernet;
const ink = THEME === "dark" ? DARK.ink : P.ink;
const paper = THEME === "dark" ? DARK.paper : "#FFFFFF";
const muted = THEME === "dark" ? DARK.muted : P.muted;
const step = THEME === "dark" ? DARK.accent : P.muted;
const line = THEME === "dark" ? "#3A3A3A" : "#D8D8D8";
const font = async (file) => `url(data:font/woff2;base64,${(await fs.readFile(path.join(ROOT, "design/fonts", file))).toString("base64")})`;
const FACES = `@font-face{font-family:Geist;font-weight:100 900;src:${await font("Geist.woff2")}}`;
const composer = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const frames = [];
for (const [i, file] of raw.entries()) {
  const data = (await fs.readFile(file)).toString("base64");
  await composer.setContent(`<!doctype html><html><head><style>${FACES}</style></head><body style="margin:0;width:${W}px;height:${H}px;background:${paper};font-family:Geist,sans-serif;overflow:hidden">
    <img src="data:image/png;base64,${data}" style="display:block;width:${W}px;height:${SHOT_H}px;object-fit:cover;object-position:top">
    <div style="height:${H - SHOT_H}px;box-sizing:border-box;border-top:1px solid ${line};padding:18px 28px 0">
      <div style="font-size:23px;line-height:1.2;font-weight:600;color:${ink};letter-spacing:-0.01em"><span style="font-weight:400;font-size:17px;color:${step}">${i + 1} of 7</span>&nbsp;&nbsp;${CAPTIONS[i]}</div>
      <div style="margin-top:8px;font-size:16px;line-height:1.35;color:${muted}">${NOTE}</div>
    </div></body></html>`);
  await composer.waitForFunction(() => document.images[0].complete);
  await composer.evaluate(() => document.fonts.ready);
  const out = path.join(FRAMES, `frame-${i + 1}.png`);
  await composer.screenshot({ path: out });
  frames.push(out);
}
await browser.close();

// One palette for the whole clip, no dithering (flat UI colours stay clean), each frame held SECONDS.
const list = path.join(FRAMES, "frames.txt");
await fs.writeFile(list, frames.map((f) => `file '${f}'\nduration ${SECONDS}`).join("\n") + `\nfile '${frames.at(-1)}'\n`);
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
  "-vf", "split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none",
  "-loop", "0", OUT]);
const size = (await fs.stat(OUT)).size;
console.log(`\n${path.relative(ROOT, OUT)}: ${frames.length} frames, ${Math.round(size / 1024)} KB`);
