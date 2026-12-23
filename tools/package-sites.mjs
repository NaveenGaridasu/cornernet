#!/usr/bin/env node
// Builds the production sites and packs one zip per site for Cloudflare Pages' "Create deployment"
// upload, then says which files differ from what is live. It uploads nothing: deploying is a manual
// step in the Cloudflare dashboard (see RUNBOOK.md).
//
// Usage: node tools/package-sites.mjs [site ...]        sites: cornernet ravi greenleaf dailybake
//
// Zips go to dist/zips/<cloudflare project>.zip (dist/ is not in git). The local build is restored
// at the end, so local previews keep pointing at the local shops.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist/zips");
const prod = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8")).prod;
const wanted = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ids = wanted.length ? wanted : Object.keys(prod);
for (const id of ids) {
  if (!prod[id]) {
    console.error(`Unknown site "${id}". Sites: ${Object.keys(prod).join(", ")}`);
    process.exit(2);
  }
}
// Cloudflare does not serve these at their file address, so a byte compare would always "differ".
const UNSERVED = (file) => file === "_headers" || file.endsWith("action-bridge.html") || file.startsWith("tests/");
const sha = (data) => createHash("sha256").update(data).digest("hex");

async function files(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.name === ".DS_Store") continue;
    if (entry.isDirectory()) out.push(...await files(full, base));
    else out.push(path.relative(base, full));
  }
  return out;
}

let failed = false;
try {
  execFileSync(process.execPath, ["build.mjs", "--env", "prod"], { cwd: ROOT, stdio: "pipe" });
  await mkdir(OUT, { recursive: true });
  for (const id of ids) {
    const dir = path.join(ROOT, "sites", id);
    const project = new URL(prod[id]).hostname.split(".")[0];
    // Never pack a test build: the manifest must name a real router and no local address.
    const manifest = await readFile(path.join(dir, "agent-manifest.json"), "utf8");
    const partners = await readFile(path.join(dir, "js/partners.js"), "utf8").catch(() => "");
    if (/127\.0\.0\.1|localhost|\[::1\]|scripted-model\.test|publisher_funded/.test(manifest + partners)) {
      console.error(`${id}: the build names a local or test address. Not packed.`);
      failed = true;
      continue;
    }
    // A visitor's key goes to the real router on every site. Only CornerNet has a no-key default: its own
    // scripted test model, marked as one (mock: true). Anything else is not packed.
    const router = JSON.parse(manifest).llm_router || {};
    const wanted = id === "cornernet"
      ? { base_url: "/scripted-model/v1", mock: true, byok_router: "https://api.otari.ai/api/v1" }
      : { base_url: "https://api.otari.ai/api/v1", mock: false, byok_router: "https://api.otari.ai/api/v1" };
    if (JSON.stringify(router) !== JSON.stringify(wanted)) {
      console.error(`${id}: llm_router is ${JSON.stringify(router)}, expected ${JSON.stringify(wanted)}. Not packed.`);
      failed = true;
      continue;
    }
    const zip = path.join(OUT, `${project}.zip`);
    await rm(zip, { force: true });
    execFileSync("zip", ["-qr", "-X", zip, ".", "-x", "*.DS_Store"], { cwd: dir });
    const list = (await files(dir)).filter((file) => !UNSERVED(file));
    const differs = [];
    for (const file of list) {
      const url = `${prod[id]}/${file === "index.html" ? "" : file}`;
      let live = "";
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        live = response.ok ? sha(Buffer.from(await response.arrayBuffer())) : `HTTP ${response.status}`;
      } catch (error) {
        live = error.message;
      }
      if (live !== sha(await readFile(path.join(dir, file)))) differs.push(file);
    }
    console.log(`${id.padEnd(10)} ${path.relative(ROOT, zip)}  ->  Cloudflare project "${project}"  (${list.length} files compared with ${prod[id]})`);
    console.log(differs.length ? `           ${differs.length} differ from live: ${differs.slice(0, 12).join(", ")}${differs.length > 12 ? ", …" : ""}` : "           live already matches this build; nothing to deploy");
  }
} finally {
  execFileSync(process.execPath, ["build.mjs"], { cwd: ROOT, stdio: "pipe" });
  console.log("\nLocal build restored (node build.mjs).");
}
process.exit(failed ? 1 : 0);
