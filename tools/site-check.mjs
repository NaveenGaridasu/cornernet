#!/usr/bin/env node
// Checks that the deployed sites are up and still work together. Run by hand or by the hourly
// GitHub Actions workflow (.github/workflows/uptime.yml). It changes nothing on any site.
//
// Usage: node tools/site-check.mjs [--env prod|local] [--no-flow] [--report <file.md>]
//        SITE_CHECK_ORIGINS='{"<site>":"<origin>"}' overrides one site's address for a test.
//
// For every origin in deploy.config.json:
//   1. the home page answers 200 and is the right site;
//   2. agent-manifest.json, the network JSON it names, links.json and agent-mcp.json parse;
//   3. the files a calling site reads are readable from another origin (CORS header), and the
//      shop's action bridge page loads;
//   4. the challenge's own check_partner.mjs passes for each shop, called from CornerNet's origin
//      (needs the agentic-web repo next to this folder, or AGENTIC_WEB=<path>);
//   5. the example list still gives the hand-checked best basket: a headless browser opens the
//      live CornerNet page and runs the whole flow (three consent cards, three quotes re-checked
//      with each shop's own tool, the split, the hand-off link) with the scripted test model
//      (tools/mock_llm.py). The scripted model is wired in for that one test browser only.
//      Then the same flow with nothing wired in, as a visitor with no key gets it: the page runs on
//      the scripted model CornerNet serves itself (basket/scripted-model.js), and says so;
//   6. with --conformance <agentic-web folder>: the challenge's Stage 1 script, conformance/check_site.mjs,
//      gives PASS for each site. Judges run the same script on the submitted URL. It needs a copy of the
//      agentic-web repo that has the conformance folder (added upstream on Dec 12) and Chrome. No key is
//      given to it, so it skips its one real model request and says so.
// Exit code 1 when anything fails. The report is Markdown, for the GitHub issue.
import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const ENV = arg("--env", "prod");
const REPORT = arg("--report", "");
const FLOW = !process.argv.includes("--no-flow");
const MOCK_PORT = arg("--mock-port", "8097");
const AGENTIC_WEB = process.env.AGENTIC_WEB || path.resolve(ROOT, "../agentic-web");
const CHECK_PARTNER = path.join(AGENTIC_WEB, "skills/agentify-website/scripts/check_partner.mjs");
const CONFORMANCE = arg("--conformance", "");
const CHECK_SITE = CONFORMANCE ? path.join(path.resolve(CONFORMANCE), "conformance/check_site.mjs") : "";
// A visitor's key goes here on every site. CornerNet's no-key default is its own scripted test model.
const REAL_ROUTER = "https://api.otari.ai/api/v1";
const SCRIPTED_MODEL = "/scripted-model/v1";
const SITES = {
  cornernet: { name: "CornerNet", marker: "CornerNet" },
  ravi: { name: "Rajwada Provisions", marker: "Rajwada Provisions" },
  greenleaf: { name: "Green Leaf Vegetables", marker: "Green Leaf Vegetables" },
  dailybake: { name: "Daily Bake & Dairy", marker: "Daily Bake" },
};

const origins = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8"))[ENV];
if (!origins) {
  console.error(`deploy.config.json has no "${ENV}" block`);
  process.exit(2);
}
// SITE_CHECK_ORIGINS='{"cornernet":"https://abc123.cornernet.pages.dev"}' checks another address for a
// site, such as a Cloudflare preview deployment of a deliberately broken build. Production is not touched.
if (process.env.SITE_CHECK_ORIGINS) {
  for (const [id, origin] of Object.entries(JSON.parse(process.env.SITE_CHECK_ORIGINS))) {
    if (!(id in SITES) || !/^https?:\/\/[^/]+$/.test(origin)) {
      console.error(`SITE_CHECK_ORIGINS: "${id}" must be one of ${Object.keys(SITES).join(", ")} with an origin like https://example.pages.dev`);
      process.exit(2);
    }
    origins[id] = origin;
    console.log(`note: checking ${id} at ${origin} (override)`);
  }
}
const results = [];
const note = (ok, site, what, detail = "") => {
  results.push({ ok, site, what, detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${site.padEnd(10)} ${what}${detail ? ` (${detail})` : ""}`);
};

/** Fetch with three tries, so one dropped connection is not an alarm. */
async function get(url, headers = {}) {
  let last;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(20000) });
      if (response.status < 500) return response;
      last = new Error(`HTTP ${response.status}`);
    } catch (error) {
      last = error;
    }
    await new Promise((done) => setTimeout(done, attempt * 2000));
  }
  throw last;
}

async function json(url, headers) {
  const response = await get(url, headers);
  if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
  return { data: JSON.parse(await response.text()), response };
}

function run(command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: ROOT, ...options });
    let out = "";
    child.stdout?.on("data", (d) => { out += d; });
    child.stderr?.on("data", (d) => { out += d; });
    const timer = setTimeout(() => child.kill("SIGKILL"), options.timeoutMs || 240000);
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
    child.on("error", (error) => { clearTimeout(timer); resolve({ code: 1, out: String(error) }); });
  });
}

const caller = origins.cornernet;
for (const [id, site] of Object.entries(SITES)) {
  const origin = origins[id];
  if (!origin) continue;
  // 1. The home page.
  try {
    const response = await get(`${origin}/`);
    const html = await response.text();
    note(response.status === 200 && html.includes(site.marker), id, "home page answers 200 and is the right site", `HTTP ${response.status}, ${html.length} bytes`);
  } catch (error) {
    note(false, id, "home page answers", error.message);
  }
  // 2. and 3. The public agent files, read the way another site reads them.
  let networkFile = "";
  let bridge = "";
  for (const file of ["agent-manifest.json", "(network)", "links.json", "agent-mcp.json"]) {
    const name = file === "(network)" ? networkFile : file;
    if (!name) {
      note(false, id, "network JSON parses", "the manifest names no network file");
      continue;
    }
    try {
      const { data, response } = await json(`${origin}/${name}`, { Origin: caller });
      const allow = response.headers.get("access-control-allow-origin");
      const filled = data && typeof data === "object" && Object.keys(data).length > 0;
      note(filled, id, `${name} parses`);
      note(allow === "*" || allow === caller, id, `${name} is readable from another origin`, `Access-Control-Allow-Origin: ${allow}`);
      if (file === "agent-manifest.json") {
        networkFile = String(data.networks?.[0]?.hocon || "").replace(/^\.\//, "");
        bridge = String(data.actions?.bridge || "").replace(/^\.\//, "");
        // CornerNet's no-key default is its own scripted test model, labelled as one (mock: true); a visitor's
        // key goes to the real router. The shops have no such default. A test build names a local model.
        const router = data.llm_router || {};
        const real = router.byok_router === REAL_ROUTER && !router.publisher_funded;
        if (id === "cornernet") {
          note((real && router.base_url === SCRIPTED_MODEL && router.mock === true) || ENV !== "prod", id, "the manifest's no-key default is the site's own scripted test model, marked as one, and a visitor's key goes to a real router", `${router.base_url}, mock ${router.mock}, key to ${router.byok_router}`);
        } else {
          note((real && router.base_url === REAL_ROUTER && router.mock === false) || ENV !== "prod", id, "the manifest points at a real router, not a test one", router.base_url);
        }
      }
    } catch (error) {
      note(false, id, `${name} parses`, error.message);
    }
  }
  if (bridge) {
    try {
      const response = await get(`${origin}/${bridge}`);
      note(response.status === 200, id, "the action bridge page loads", `HTTP ${response.status}`);
    } catch (error) {
      note(false, id, "the action bridge page loads", error.message);
    }
  }
}

// 3b. The scripted test model that answers a visitor with no key: the two files CornerNet serves are the
// ones in this repo, byte for byte, and are served as scripts (a service worker must be).
for (const file of ["scripted-model.js", "scripted-model-sw.js"]) {
  const what = `${file} is served as a script and is the one in this repo`;
  try {
    const response = await get(`${caller}/${file}`);
    const live = await response.text();
    const ours = await readFile(path.join(ROOT, "basket", file), "utf8");
    const type = response.headers.get("content-type") || "";
    note(response.status === 200 && /javascript/.test(type) && live === ours, "cornernet", what, response.status !== 200 ? `HTTP ${response.status}` : !/javascript/.test(type) ? `content type ${type}` : live === ours ? `${live.length} bytes` : "the site's copy differs from basket/ in this repo");
  } catch (error) {
    note(false, "cornernet", what, error.message);
  }
}

// 3c. CornerNet's answers: the page, the file other sites read, and the shared read are all there and agree.
try {
  const ours = JSON.parse(await readFile(path.join(ROOT, "basket/questions.json"), "utf8")).questions;
  const { data, response } = await json(`${caller}/questions.json`, { Origin: origins.ravi });
  const same = data.questions?.length === ours.length && data.questions.every((row) => ours.find((entry) => entry.id === row.id)?.a === row.answer);
  // The local test server sends that header only for the files the runtime itself reads.
  note(same && (response.headers.get("access-control-allow-origin") === "*" || ENV !== "prod"), "cornernet", "questions.json holds the answers in this repo and is readable from another origin", `${data.questions?.length} answers`);
  const page = await get(`${caller}/questions`);
  const html = await page.text();
  note(page.status === 200 && ours.every((entry) => html.includes(`id="${entry.id}"`)) && html.includes('"@type":"FAQPage"'), "cornernet", "the questions page has every question at its own address", `HTTP ${page.status}`);
  const { data: manifest } = await json(`${caller}/agent-manifest.json`);
  const { data: bridge } = await json(`${caller}/bridge/agent-manifest.json`);
  note(manifest.actions?.agentTools?.includes("answer_question") && bridge.actions?.module === "./bridge-actions.js", "cornernet", "answer_question is in the manifest and shared through the bridge");
} catch (error) {
  note(false, "cornernet", "the published answers can be read", error.message);
}

// 4. The challenge's partner check, for each shop, from CornerNet's origin.
if (existsSync(CHECK_PARTNER)) {
  for (const id of ["ravi", "greenleaf", "dailybake"]) {
    try {
      const { data } = await json(`${origins[id]}/links.json`);
      const network = Object.keys(data.networks || {})[0];
      const { code, out } = await run(process.execPath, [CHECK_PARTNER, `${origins[id]}/${network}`, "--origin", caller], { timeoutMs: 90000 });
      const errors = out.split("\n").filter((line) => /^\s*(error|ERROR)\b/.test(line)).slice(0, 3).join("; ");
      note(code === 0, id, "check_partner.mjs passes from CornerNet's origin", code === 0 ? "" : errors || out.trim().split("\n").slice(-3).join(" | "));
    } catch (error) {
      note(false, id, "check_partner.mjs passes from CornerNet's origin", error.message);
    }
  }
} else {
  note(false, "all", "check_partner.mjs is available", `not found at ${CHECK_PARTNER}; clone the agentic-web repo next to this folder or set AGENTIC_WEB`);
}

// 5. The example list, end to end, on the deployed pages with the scripted model.
if (FLOW) {
  const mock = spawn("python3", [path.join(ROOT, "tools/mock_llm.py"), MOCK_PORT], { stdio: "ignore" });
  await new Promise((done) => setTimeout(done, 1200));
  let flow = { code: 1, out: "not run" };
  for (let attempt = 1; attempt <= 2 && flow.code !== 0; attempt += 1) {
    flow = await run(process.execPath, [path.join(ROOT, "tools/e2e-mock.mjs"), "--basket", caller, "--route-mock", MOCK_PORT, "--no-logs", "--no-shots"], { timeoutMs: 300000 });
  }
  mock.kill();
  const lines = flow.out.split("\n");
  const passed = lines.filter((line) => line.startsWith("ok  ")).length;
  const failed = lines.filter((line) => line.startsWith("FAIL")).map((line) => line.slice(5));
  note(flow.code === 0, "cornernet", "the example list gives the hand-checked ₹748 split, end to end with the scripted model", flow.code === 0 ? `${passed} checks` : failed.slice(0, 4).join("; ") || lines.filter(Boolean).slice(-2).join(" | ").slice(0, 300));
  // 5b. The same flow as a visitor with no key sees it: nothing is wired in, so the page runs its agents on
  // the site's own scripted test model, must say so, and must send nothing beyond CornerNet and the shops.
  let keyless = { code: 1, out: "not run" };
  for (let attempt = 1; attempt <= 2 && keyless.code !== 0; attempt += 1) {
    keyless = await run(process.execPath, [path.join(ROOT, "tools/e2e-mock.mjs"), "--basket", caller, "--no-key", "--no-logs", "--no-shots"], { timeoutMs: 300000 });
  }
  const keylessLines = keyless.out.split("\n");
  const keylessFailed = keylessLines.filter((line) => line.startsWith("FAIL")).map((line) => line.slice(5));
  note(keyless.code === 0, "cornernet", "with no key the page runs its agents on the site's own scripted model, says so, and reaches the ₹748 split", keyless.code === 0 ? `${keylessLines.filter((line) => line.startsWith("ok  ")).length} checks` : keylessFailed.slice(0, 4).join("; ") || keylessLines.filter(Boolean).slice(-2).join(" | ").slice(0, 300));
}

// 6. The challenge's Stage 1 conformance script, the one judges run, for each site.
if (CHECK_SITE && existsSync(CHECK_SITE)) {
  const root = path.resolve(CONFORMANCE);
  const version = (await run("git", ["-C", root, "rev-parse", "--short", "HEAD"], { timeoutMs: 10000 })).out.trim();
  const at = /^[0-9a-f]{7,12}$/.test(version) ? `, agentic-web ${version}` : "";
  // The script gets only what it needs to start Chrome: no token, and no CONFORMANCE_* key.
  const env = Object.fromEntries(["PATH", "HOME", "TMPDIR", "LANG", "CHROME", "CHROME_DEVEL_SANDBOX"].filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
  for (const id of ["cornernet", "ravi", "greenleaf", "dailybake"]) {
    if (!origins[id]) continue;
    const what = id === "cornernet" ? "Stage 1 conformance script gives PASS (the submitted URL)" : "Stage 1 conformance script gives PASS";
    const args = [CHECK_SITE, `${origins[id]}/`, "--json", ...(ENV === "local" ? ["--local-site"] : [])];
    let report = null;
    let problem = "";
    // One more try when the script says it could not finish (the site or Chrome did not answer).
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const { code, out } = await run(process.execPath, args, { cwd: root, env, timeoutMs: 900000 });
      try {
        report = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
        problem = "";
      } catch {
        report = null;
        problem = `exit ${code}: ${out.trim().split("\n").slice(-2).join(" | ").slice(0, 300)}`;
      }
      if (report && !(report.result !== "PASS" && report.retry)) break;
      if (attempt < 2) await new Promise((done) => setTimeout(done, 20000));
    }
    if (!report) {
      note(false, id, what, problem);
      continue;
    }
    const by = (status) => report.checks.filter((c) => c.status === status).map((c) => `${c.code} ${c.id}`);
    const warned = [...by("warn"), ...by("review")];
    const real = report.page?.real_request?.made ? "real model request made" : "real model request skipped (no key given)";
    const detail = report.result === "PASS"
      ? `check ${report.check_version}${at}; ${report.checks.length} checks, ${by("pass").length} pass, ${by("info").length} info${warned.length ? `, WARN: ${warned.join(", ")}` : ", no warnings"}; ${real}`
      : `${String(report.summary).slice(0, 300)}${at}`;
    note(report.result === "PASS", id, what, detail);
  }
} else if (CONFORMANCE) {
  note(false, "all", "the Stage 1 conformance script is available", `not found at ${CHECK_SITE}; give --conformance a copy of the agentic-web repo that has the conformance folder`);
} else {
  console.log("note: Stage 1 conformance not run (pass --conformance <agentic-web folder>)");
}

const failed = results.filter((r) => !r.ok);
const when = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;
const table = (rows) => ["| Site | Check | Detail |", "| --- | --- | --- |", ...rows.map((r) => `| ${r.site} | ${r.what} | ${String(r.detail).replace(/\|/g, "/") || " "} |`)].join("\n");
const report = failed.length
  ? `**${failed.length} of ${results.length} checks failed** on ${when} (${ENV}).\n\n${table(failed)}\n\nWhat to do: see \`RUNBOOK.md\` in the repository.\n`
  : `All ${results.length} checks passed on ${when} (${ENV}).\n`;
if (REPORT) await writeFile(REPORT, report);
console.log(`\n${failed.length ? `${failed.length} of ${results.length} checks FAILED` : `all ${results.length} checks passed`}`);
process.exit(failed.length ? 1 : 0);
