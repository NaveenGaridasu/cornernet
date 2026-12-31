#!/usr/bin/env node
// Presses "Connect with Otari" (US and EU) on every site and follows it both ways: out, to the address Otari serves
// today, and back, with Otari's two endpoints played by this script. No account, no real key, nothing sent to Otari.
//   node tools/otari-check.mjs [--env local|prod] [--live]
// --live also opens Otari's real sign-in address (without signing in) and fails if it answers with an error.
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const DEPLOY = JSON.parse(readFileSync(new URL("../deploy.config.json", import.meta.url), "utf8"))[arg("--env", "local")];
const LIVE = process.argv.includes("--live");
const REGIONS = [["#ns-connect-otari", "https://api.otari.ai"], ["#ns-connect-otari-eu", "https://eu.api.otari.ai"]];
let failed = 0;
const check = (ok, name, detail = "") => { if (!ok) failed += 1; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` (${detail})`}`); };

const browser = await chromium.launch();

async function press(site, url, [button, host]) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  let asked = null;
  let swapped = null;
  if (!LIVE) await context.route(`${host}/**`, async (route) => {
    const to = new URL(route.request().url());
    if (to.pathname.endsWith("/authorize")) {
      asked = to.searchParams;
      const back = new URL(asked.get("redirect_uri"));
      for (const [k, v] of [["code", "test-code"], ["state", asked.get("state")], ["iss", host]]) back.searchParams.set(k, v);
      return route.fulfill({ status: 302, headers: { location: back.href } });
    }
    if (to.pathname.endsWith("/token")) {
      swapped = new URLSearchParams(route.request().postData() || "");
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ access_token: "test-not-a-key", token_type: "Bearer" }) });
    }
    return route.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, body: "{}" });
  });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector(button, { state: "attached", timeout: 20000 });
  await page.evaluate((id) => { for (let e = document.querySelector(id); e; e = e.parentElement) if (e.tagName === "DETAILS") e.open = true; }, button);
  if (!(await page.locator(button).isVisible())) await page.locator("#ns-settings-toggle, .ns-settings-toggle, [aria-controls*=settings]").first().click().catch(() => {});
  if (!(await page.locator(button).isVisible())) await page.getByRole("button", { name: /AI model settings|real AI model/i }).first().click().catch(() => {});
  const name = `${site} ${(await page.locator(button).textContent()).trim()}`;
  const box = await page.locator(button).boundingBox();
  check(box && box.height >= 24, `${name}: the button is on the page`, JSON.stringify(box));
  // Listen before the press: the answer can be there before the click call returns.
  const landed = LIVE ? page.waitForResponse((r) => r.request().isNavigationRequest() && (r.status() < 300 || r.status() >= 400), { timeout: 20000 }) : null;
  landed?.catch(() => {});
  await page.locator(button).click();
  if (LIVE) {
    const answer = await landed;
    check(answer.status() < 400 && /otari\.ai$/.test(new URL(answer.url()).hostname), `${name}: Otari's own sign-in page opens`, `${answer.status()} ${answer.url().split("?")[0]}`);
  } else {
    // The page is leaving and coming back while this looks, so a look that lands in between is simply repeated.
    let text = "";
    for (const end = Date.now() + 20000; Date.now() < end && !(swapped && /Connected to Otari|sign-in failed/.test(text)); await page.waitForTimeout(200)) {
      text = await page.evaluate(() => document.querySelector("#agent-app")?.textContent || "").catch(() => "");
    }
    check(asked?.get("client_id") === new URL(url).origin && asked.get("code_challenge_method") === "S256", `${name}: goes to ${host} as this site`, String(asked));
    check(swapped?.get("code") === "test-code" && Boolean(swapped.get("code_verifier")), `${name}: swaps the code at ${host}`, String(swapped));
    check(/Connected to Otari/.test(text), `${name}: comes back and says it is connected`, (text.match(/[^.]*sign-in (failed|was)[^.]*\./) || ["no message"])[0]);
    check(!/code=|state=/.test(page.url()), `${name}: the one-time code is gone from the address`, "still there");
  }
  await context.close();
}

const sites = Object.entries(DEPLOY).filter(([, v]) => typeof v === "string" && /^https?:/.test(v));
await Promise.all(sites.map(async ([site, url]) => {
  for (const region of REGIONS) await press(site, url, region).catch((e) => check(false, `${site} ${region[0]}`, e.message.split("\n")[0]));
}));
await browser.close();
console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
