#!/usr/bin/env node
// Builds the CornerNet demo sites into ./sites:
//   sites/ravi       - Rajwada Provisions, built from shop-kit/
//   sites/greenleaf  - Green Leaf Vegetables, built from shop-kit/
//   sites/dailybake  - Daily Bake & Dairy, built from shop-kit/
//   sites/cornernet  - CornerNet, the open basket agent that asks all three shops
//
// Usage: node build.mjs [--env local|prod] [--mock-router [--mock-port 8090]]
// Site origins per env come from deploy.config.json. Requires Node 22+ and the
// agentic-web repo next to this folder (or AGENTIC_WEB=<path>), for the runtime and checks: see tools/agentic-web.mjs.
import { cp, mkdir, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PALETTES, mix } from "./design/make-tokens.mjs";
import { DemoClock } from "./shop-kit/js/demo-clock.js";
import { glossDefs } from "./shop-kit/js/illustrations.js";
import { shopFront3d, sprite } from "./basket/js/goods.js";
import { QuestionsHtml } from "./tools/questions-html.mjs";
import { AGENTIC_WEB, assertRuntime } from "./tools/agentic-web.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
assertRuntime();
const SKILL = path.join(AGENTIC_WEB, "skills/agentify-website");
const envIndex = process.argv.indexOf("--env");
const ENV = envIndex > -1 ? process.argv[envIndex + 1] : "local";
const mockPortIndex = process.argv.indexOf("--mock-port");
const MOCK_PORT = mockPortIndex > -1 ? process.argv[mockPortIndex + 1] : "8090";
const MOCK_ROUTER = process.argv.includes("--mock-router") ? `http://127.0.0.1:${MOCK_PORT}/v1` : null;
const DEPLOY = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[ENV];
if (!DEPLOY) {
  throw new Error(`No "${ENV}" entry in deploy.config.json`);
}

// CornerNet's answers, one file for every place that shows one (basket/questions.json).
const ANSWERS = new QuestionsHtml(JSON.parse(await readFile(path.join(ROOT, "basket/questions.json"), "utf8")), DEPLOY.cornernet);

const LOGOS = {
  // A grain sack with a tied neck.
  sack: (c, a) => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${c}"/><path d="M11 9h10l-2 3c4 2 6 5 6 9 0 4-4 6-9 6s-9-2-9-6c0-4 2-7 6-9Z" fill="${a}"/><path d="M12 9.5h8" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M13 19c1-2 5-2 6 0" stroke="${c}" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>`,
  // A leaf with its midrib.
  leaf: (c, a) => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${c}"/><path d="M9 23c0-8 5-13 14-14-1 9-6 14-14 14Z" fill="${a}"/><path d="M9 23l8-8" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  // A milk bottle.
  bottle: (c, a) => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${c}"/><path d="M13 6h6v3l2 4v12a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2V13l2-4Z" fill="${a}"/><path d="M11 16h10" stroke="${c}" stroke-width="1.6"/><rect x="12.5" y="5" width="7" height="2.4" rx="1" fill="#fff"/></svg>`,
  // A shopping basket.
  basket: (c, a) => `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${c}"/><path d="M7 14h18l-2 10H9Z" fill="${a}"/><path d="M11 14l3-6M21 14l-3-6" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/><path d="M12 17v4M16 17v4M20 17v4" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/></svg>`,
};

function fill(text, tokens) {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => {
    if (!(key in tokens)) {
      throw new Error(`Unknown token ${match}`);
    }
    return tokens[key];
  });
}

/**
 * See-through paint, the light way. `opacity` on a drawing's shape makes the browser keep that shape as a layer of its own,
 * and the glossy drawings have hundreds of shines: on a slowed computer that doubled the work of every frame of the opening
 * story. fill-opacity and stroke-opacity look the same on a shape that is only filled or only stroked. (A group, or a shape
 * with both, keeps `opacity`.)
 */
export const lightPaint = (html) => html.replace(/<(path|rect|circle|ellipse)\b[^>]*>/g, (tag) => {
  const stroked = / stroke="(?!none)/.test(tag), filled = !/ fill="none"/.test(tag);
  return stroked && filled ? tag : tag.replace(/ opacity="/, stroked ? ' stroke-opacity="' : ' fill-opacity="');
});

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// What the page scripts draw at the demo clock, written into the HTML so the first paint
// already has it. Without this the demo clock and the facts under the hero
// start empty and push the page down when the scripts arrive (a layout shift).
function clockHtml() {
  const c = DemoClock.parts("demo");
  return `<span class="clock-text"><b>${esc(c.text)}</b><span class="clock-place">${esc(c.place)}</span></span>`
    + `<button type="button" class="clock-toggle" title="${esc(c.title)}">${esc(c.button)}</button>`;
}

/** The delivery strip and the hero card for a built shop, from its own rules at the demo time. */
async function shopFirstPaint(dest) {
  const load = (file) => import(pathToFileURL(path.join(dest, "js", file)).href);
  const { ShopRules } = await load("shop-rules.js");
  const { heroFacts } = await load("promise.js");
  const slots = ShopRules.slots(DemoClock.DEMO.time);
  return {
    HERO_FACTS_HTML: heroFacts(slots).map(({ label, value, cls }) =>
      `<dt>${esc(label)}</dt><dd${cls ? ` class="${cls}"` : ""}>${esc(value)}</dd>`).join(""),
  };
}

// Without a robots.txt the host answers /robots.txt with the home page, which crawlers
// read as a broken file. Everything here is public.
async function writeRobots(dest) {
  await writeFile(path.join(dest, "robots.txt"), "User-agent: *\nAllow: /\n");
}

// The runtime's assistant stylesheet, pointed at the design tokens (tokens.css) so the
// chat, consent cards, agents panel and settings take the site's palette and type.
function assistantCss() {
  return readFile(path.join(SKILL, "templates/assistant.css"), "utf8").then((css) => css
    .replace("--ns-font: system-ui, sans-serif;", "--ns-font: var(--font-body);")
    .replace("--ns-bg: #ffffff;", "--ns-bg: var(--card);")
    .replace("--ns-fg: #1f2328;", "--ns-fg: var(--ink);")
    .replace("--ns-primary: #2563eb;", "--ns-primary: var(--primary);")
    .replace("--ns-accent: #2563eb;", "--ns-accent: var(--primary-deep);")
    .replace("--ns-border: #d0d7de;", "--ns-border: var(--n2);")
    .replace("--ns-panelbg: #ffffff;", "--ns-panelbg: var(--card);")
    .replace("--ns-msgbg: #f6f8fa;", "--ns-msgbg: var(--n1);")
    .replace("--ns-muted: #59636e;", "--ns-muted: var(--muted);")
    .replace("background: #fffbeb;", "background: var(--accent-tint);")
    .replace("background: #fafbfc;", "background: var(--n1);")
    .replace("border: 1px solid #888;", "border: 0;")
    .replace("font: 700 1.25em system-ui, sans-serif;", "font: 700 var(--fs-22) var(--font-heading);")
    .replace("font: 16px system-ui, sans-serif;", "font: var(--fs-16) var(--font-body);"));
}

/** The shared design files every site serves: tokens, components, motion, illustrations. */
async function copyDesign(dest) {
  await cp(path.join(ROOT, "design/tokens.css"), path.join(dest, "tokens.css"));
  await cp(path.join(ROOT, "design/fonts.css"), path.join(dest, "fonts.css"));
  await cp(path.join(ROOT, "design/fonts"), path.join(dest, "fonts"), { recursive: true });
  await cp(path.join(ROOT, "design/components.css"), path.join(dest, "components.css"));
  await mkdir(path.join(dest, "js"), { recursive: true });
  await cp(path.join(ROOT, "design/motion.js"), path.join(dest, "js/motion.js"));
  await cp(path.join(ROOT, "design/motion.css"), path.join(dest, "motion.css"));
  await cp(path.join(ROOT, "design/icons.js"), path.join(dest, "js/icons.js"));
  await cp(path.join(ROOT, "shop-kit/js/illustrations.js"), path.join(dest, "js/illustrations.js"));
}

async function copyRuntime(dest) {
  await cp(path.join(SKILL, "runtime"), path.join(dest, "runtime"), { recursive: true });
  // The DOM stand-ins the tests use, from the skill's test templates.
  for (const stub of ["stub_document.mjs", "stub_element.mjs", "stub_option.mjs", "stub_dialog.mjs"]) {
    await mkdir(path.join(dest, "tests"), { recursive: true });
    await cp(path.join(SKILL, "templates/tests", stub), path.join(dest, "tests", stub));
  }
}

function buildNetwork(dest, network) {
  const out = execFileSync("node", [
    path.join(SKILL, "scripts/build_network.mjs"),
    path.join(dest, `${network}.hocon`),
    "--manifest", path.join(dest, "agent-manifest.json"),
  ], { encoding: "utf8" });
  return out;
}

async function useMockRouter(dest) {
  if (!MOCK_ROUTER) {
    return;
  }
  const p = path.join(dest, "agent-manifest.json");
  const manifest = JSON.parse(await readFile(p, "utf8"));
  manifest.llm_router = { base_url: MOCK_ROUTER, publisher_funded: true, mock: false, byok_router: "https://api.otari.ai/api/v1" };
  await writeFile(p, JSON.stringify(manifest, null, 2) + "\n");
}

async function writeHeaders(dest, network, extra = []) {
  const files = ["agent-manifest.json", `${network}.network.json`, "links.json", "agent-mcp.json",
    ".well-known/nsdeploy.json", ".well-known/nsdeploy-agent.json", ...extra];
  let text = "";
  for (const file of files) {
    text += `/${file}\n  Access-Control-Allow-Origin: *\n`;
  }
  text += "/runtime/sandbox-worker.js\n  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n";
  await writeFile(path.join(dest, "_headers"), text);
}

/**
 * Preload tags for the faces a site's words are set in (the first family of its body and heading stacks), so they are
 * usually there for the first paint. Without them the page is first drawn in a stand-in face and jumps when its own
 * arrives: PageSpeed measured 0.19 of layout shift on Rajwada page that way (Dec 22). CornerNet's page has the same tags.
 */
function fontPreloads(site) {
  const first = (stack) => stack.split(",")[0].trim().replace(/"/g, "");
  const faces = [...new Set([first(PALETTES[site].fontHeading), first(PALETTES[site].fontBody)])];
  return faces.map((face) => `<link rel="preload" href="fonts/${face.replace(/ /g, "")}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n  ");
}

async function buildShop(configFile) {
  const config = JSON.parse(await readFile(path.join(ROOT, "shops", configFile), "utf8"));
  const dest = path.join(ROOT, "sites", config.id);
  const kit = path.join(ROOT, "shop-kit");
  await rm(dest, { recursive: true, force: true });
  await mkdir(dest, { recursive: true });
  for (const entry of await readdir(kit)) {
    if (entry === "network.hocon") {
      continue;
    }
    await cp(path.join(kit, entry), path.join(dest, entry), { recursive: true });
  }
  const b = config.brand;
  const logo = LOGOS[b.logoMark](b.primary, b.accent);
  const tokens = {
    ID: config.id, NAME: b.name, SHORT: b.short, TAGLINE: b.tagline, PITCH: b.pitch, LEAD: b.lead || b.pitch, SHOP_FRONT: shopFront3d(config.id, { hue: [mix(b.primary, "#FFFFFF", 0.45), b.primary, b.primaryDark], items: config.data.products.map((p) => p.item) }), SPRITE: sprite(glossDefs()), OWNER: b.owner || "", ABOUT: b.about || "",
    PRIMARY: b.primary, PRIMARY_DARK: b.primaryDark, ACCENT: b.accent, ACCENT_INK: b.accentInk,
    SURFACE: b.surface, LOGO_SVG: logo, NETWORK: config.network, AGENT: config.agent, CORNERNET: DEPLOY.cornernet,
  };
  await writeFile(path.join(dest, "js/shop-data.js"),
    `// Generated by build.mjs from shops/${configFile}. Edit the config, not this file.\n`
    + `export const SHOP = ${JSON.stringify(config.data, null, 2)};\n`
    + `export const ORDER_PREFIX = ${JSON.stringify(config.orderPrefix)};\n`);
  Object.assign(tokens, { CLOCK_HTML: clockHtml(), FONT_PRELOADS: fontPreloads(config.id), SHOPKEEPERS: ANSWERS.shopkeepers() }, await shopFirstPaint(dest));
  for (const file of ["index.html", "agent-manifest.json"]) {
    const p = path.join(dest, file);
    await writeFile(p, file.endsWith(".html") ? lightPaint(fill(await readFile(p, "utf8"), tokens)) : fill(await readFile(p, "utf8"), tokens));
  }
  await writeFile(path.join(dest, `${config.network}.hocon`),
    fill(await readFile(path.join(kit, "network.hocon"), "utf8"), tokens));
  await writeFile(path.join(dest, "styles.css"),
    (await readFile(path.join(dest, "styles.css"), "utf8")) + await assistantCss());
  await copyDesign(dest);
  await cp(path.join(ROOT, "basket/js/goods.js"), path.join(dest, "js/goods.js"));
  await writeFile(path.join(dest, "favicon.svg"), logo.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
  await writeFile(path.join(dest, "links.json"),
    JSON.stringify({ version: 1, networks: { [config.network]: {} } }, null, 2) + "\n");
  await copyRuntime(dest);
  console.log(`\n== ${b.name} (${dest})`);
  console.log(buildNetwork(dest, config.network));
  await writeHeaders(dest, config.network);
  await writeRobots(dest);
  await useMockRouter(dest);
  return config;
}

/**
 * The shop list the basket site is built with: public facts from each shop's config
 * (name, origin, delivery terms, and the item codes it stocks), so the page can route
 * each item to the shops that sell it before it asks anyone. No fetch before consent.
 */
function partnerList(shops) {
  return shops.map((c) => ({
    id: c.id,
    name: c.brand.name,
    short: c.brand.short,
    character: c.data.character,
    origin: DEPLOY[c.id],
    networkUrl: `${DEPLOY[c.id]}/${c.network}`,
    tool: c.network,
    pageLink: `${DEPLOY[c.id]}/`,
    logoMark: c.brand.logoMark,
    primary: c.brand.primary,
    items: [...new Set(c.data.products.map((p) => p.item))].sort(),
    delivery: {
      fee: c.data.delivery.fee,
      freeOver: c.data.delivery.freeOver || null,
      minimumOrder: c.data.delivery.minimumOrder || 0,
      packing: c.data.delivery.packing || 0,
    },
    deliveryPins: c.data.deliveryPins,
  }));
}

async function buildBasket(shops) {
  const src = path.join(ROOT, "basket");
  if (!existsSync(path.join(src, "index.html"))) {
    console.log("\n(basket site not written yet, skipped)");
    return;
  }
  const dest = path.join(ROOT, "sites", "cornernet");
  await rm(dest, { recursive: true, force: true });
  await cp(src, dest, { recursive: true });
  await cp(path.join(ROOT, "shop-kit/js/item-vocabulary.js"), path.join(dest, "js/item-vocabulary.js"));
  await cp(path.join(ROOT, "shop-kit/js/demo-clock.js"), path.join(dest, "js/demo-clock.js"));
  const partners = partnerList(shops);
  const tokens = {
    PARTNER_TOOLS: partners.map((p) => JSON.stringify(p.networkUrl)).join(",\n                "),
    LINK_LABELS: partners.map((p) => `${JSON.stringify(p.networkUrl)}: ${JSON.stringify(p.name)}`).join(",\n        "),
    ALLOWED_PEERS: partners.map((p) => JSON.stringify(p.origin)).join(",\n    "),
    SHOP_TOOLS: partners.map((p) => p.tool).join(", "),
  };
  tokens.CLOCK_HTML = clockHtml();
  // The drawings are written into the page here, so they are complete with scripts off and before any scrolling.
  const scenes = await import(pathToFileURL(path.join(ROOT, "basket/js/scenes.js")).href);
  Object.assign(tokens, {
    LANE_RAVI: scenes.laneShop("ravi"), LANE_GREENLEAF: scenes.laneShop("greenleaf"), LANE_DAILYBAKE: scenes.laneShop("dailybake"), SCENE_STILL: scenes.stillLife(), SCENE_WORDMARK: scenes.wordmark(),
  });
  // The glossy goods, shops and tiles (basket/js/goods.js): one sprite, then {{GOOD_…}} and {{TILE_…}} wherever one is shown.
  const goods = await import(pathToFileURL(path.join(ROOT, "basket/js/goods.js")).href);
  tokens.SPRITE = goods.sprite(glossDefs());
  for (const kind of goods.GOOD_KINDS) tokens[`GOOD_${kind.toUpperCase()}`] = goods.good(kind);
  for (const kind of goods.TILE_KINDS) tokens[`TILE_${kind.toUpperCase()}`] = goods.tile(kind);
  // The icon set (design/icons.js) as {{IC_NAME}} tokens, for icons written into the page.
  const icons = await import(pathToFileURL(path.join(ROOT, "design/icons.js")).href);
  for (const name of Object.keys(icons.ICONS)) tokens[`IC_${name.toUpperCase().replace(/-/g, "_")}`] = icons.icon(name);
  Object.assign(tokens, {
    HOOD: ANSWERS.hood(shops.map((c) => ({ id: c.id, origin: DEPLOY[c.id], network: c.network, short: c.brand.short, agentName: `${c.brand.short}${c.brand.short.endsWith("'s") ? "" : "'s"} agent` }))),
    QA_HARD: ANSWERS.hard(), QA_PAGE: ANSWERS.page(), QA_GROUPS: ANSWERS.groupLinks(), QA_JSONLD: ANSWERS.structured(), QA_COUNT: String(ANSWERS.data.questions.length),
    WHY_VOICE: ANSWERS.inline("voice", "why-voice"), WHY_REAL_KEY: ANSWERS.inline("real-key", "why-key"),
  });
  await writeFile(path.join(dest, "questions.json"), ANSWERS.published());
  await writeFile(path.join(dest, "js/questions-data.js"), ANSWERS.module());
  await writeFile(path.join(dest, "js/inline-data.js"), ANSWERS.inlineModule());
  for (const file of ["index.html", "questions/index.html", "cornernet_basket.hocon", "agent-manifest.json"]) {
    const p = path.join(dest, file);
    await writeFile(p, file.endsWith(".html") ? lightPaint(fill(await readFile(p, "utf8"), tokens)) : fill(await readFile(p, "utf8"), tokens));
  }
  await writeFile(path.join(dest, "js/partners.js"),
    `// Generated by build.mjs for the "${ENV}" deploy. The shops this basket asks, with the\n`
    + `// item codes each one stocks (from the public shop configs), so the page routes items\n`
    + `// before it asks anyone.\n`
    + `export const PARTNERS = ${JSON.stringify(partners, null, 2)};\n`);
  await writeFile(path.join(dest, "styles.css"),
    (await readFile(path.join(dest, "styles.css"), "utf8")) + await assistantCss());
  await copyDesign(dest);
  await writeFile(path.join(dest, "favicon.svg"),
    LOGOS.basket(PALETTES.cornernet.action, PALETTES.cornernet.onAction).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
  await copyRuntime(dest);
  console.log(`\n== CornerNet (${dest})`);
  console.log(buildNetwork(dest, "cornernet_basket"));
  await writeHeaders(dest, "cornernet_basket", ["questions.json"]);
  await writeRobots(dest);
  await useMockRouter(dest);
  await copyReplays(dest);
}

// Recorded real runs for "Watch a real run" (replays/, added by tools/replay-add.mjs). With none,
// an empty index is written, so the page's one lookup never fails.
async function copyReplays(dest) {
  const src = path.join(ROOT, "replays");
  await mkdir(path.join(dest, "replays"), { recursive: true });
  if (existsSync(path.join(src, "index.json"))) {
    await cp(src, path.join(dest, "replays"), { recursive: true, filter: (file) => !path.basename(file).startsWith(".") && (!path.extname(file) || file.endsWith(".json")) });
  } else {
    await writeFile(path.join(dest, "replays/index.json"), `${JSON.stringify({ runs: [] })}\n`);
  }
}

// Old build outputs from before the CornerNet pivot are removed, so nothing stale is served.
for (const old of []) {
  await rm(path.join(ROOT, "sites", old), { recursive: true, force: true });
}
const shops = [];
for (const file of ["ravi.config.json", "greenleaf.config.json", "dailybake.config.json"]) {
  shops.push(await buildShop(file));
}
await buildBasket(shops);
console.log(`\nBuilt for env "${ENV}"${MOCK_ROUTER ? " with the TEST-ONLY mock router" : ""}.`);
