#!/usr/bin/env node
// Adds a recorded real run to replays/, for "Watch a real run (no key needed)".
//
// Usage: node tools/replay-add.mjs <recording.json>
//
// The recording comes from the live CornerNet page opened with ?record=1 (see RUNBOOK-style steps
// in README, "Watch a real run"). This tool refuses anything that is not a genuine run on the
// deployed sites: a scripted-model run, a local address, a file that fails the format check, or a
// file holding anything that looks like a key, token or header. It then copies the exact bytes to
// replays/<date>-<model>.json and records its SHA-256 in replays/index.json. It publishes nothing:
// the file goes live with the next deploy.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { ReplayFormat } = await import(pathToFileURL(path.join(ROOT, "basket/js/replay-format.js")).href);
const source = process.argv[2];
if (!source) {
  console.error("Usage: node tools/replay-add.mjs <recording.json>");
  process.exit(2);
}
const text = await readFile(source, "utf8");
let replay;
try {
  replay = JSON.parse(text);
} catch (error) {
  console.error(`Not JSON: ${error.message}`);
  process.exit(1);
}
const prod = JSON.parse(await readFile(path.join(ROOT, "deploy.config.json"), "utf8")).prod;
const problems = [...ReplayFormat.check(replay, text).problems];
if (ReplayFormat.isScripted(replay)) problems.push("it is a scripted-model or local run, not a real run on the deployed sites");
if (replay.origin !== prod.cornernet) problems.push(`it was recorded on ${replay.origin}, not on ${prod.cornernet}`);
for (const partner of replay.partners || []) {
  if (prod[partner.id] !== partner.origin) problems.push(`${partner.name} was at ${partner.origin}, not at its live address ${prod[partner.id]}`);
}
if (problems.length) {
  console.error(`Refused. ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
const dir = path.join(ROOT, "replays");
await mkdir(dir, { recursive: true });
const file = ReplayFormat.fileName(replay);
await writeFile(path.join(dir, file), text);
const sha256 = createHash("sha256").update(text).digest("hex");
const indexPath = path.join(dir, "index.json");
const index = await readFile(indexPath, "utf8").then(JSON.parse).catch(() => ({ runs: [] }));
const quotes = replay.events.filter((entry) => entry.type === "quote").length;
const cards = replay.events.filter((entry) => entry.type === "consent-answer");
index.runs = index.runs.filter((run) => run.file !== file);
index.runs.push({
  file, sha256, recordedAt: replay.recordedAt, model: replay.model, router: replay.router, origin: replay.origin,
  durationMs: replay.durationMs, events: replay.events.length, quotes,
  allowed: cards.filter((card) => card.decision === "allow").length, declined: cards.filter((card) => card.decision === "decline").length,
});
await writeFile(indexPath, `${JSON.stringify(index, null, 2)}\n`);
console.log(`Added replays/${file}`);
console.log(`  recorded ${replay.recordedAt} on ${replay.origin} with ${replay.model} via ${replay.router}`);
console.log(`  ${replay.events.length} events over ${Math.round(replay.durationMs / 1000)} s, ${quotes} quotes, ${cards.length} consent cards`);
console.log(`  SHA-256 ${sha256}`);
console.log("Next: node build.mjs && npm test && node tools/replay-check.mjs, then deploy CornerNet.");
