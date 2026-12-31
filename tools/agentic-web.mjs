// Where the challenge's repo is on this computer: the runtime every site carries a copy of, the network builder and
// the partner check come from it. AGENTIC_WEB=<path> wins, then ../agentic-web-<commit>, then ../agentic-web.
//
// COMMIT is the version the live sites were built and tested with (.github/workflows/uptime.yml uses the same one).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const COMMIT = "9211d76cf2d532b027127bc1aca3ef78b112964b";

const pinned = path.resolve(ROOT, `../agentic-web-${COMMIT.slice(0, 7)}`);
export const AGENTIC_WEB = process.env.AGENTIC_WEB || (existsSync(pinned) ? pinned : path.resolve(ROOT, "../agentic-web"));

/** Stop a build with a runtime from before Dec 20, 2026: its "Connect with Otari" goes to an address Otari has closed. */
export function assertRuntime(folder = AGENTIC_WEB) {
  const file = path.join(folder, "skills/agentify-website/runtime/otari-connect.js");
  if (!existsSync(file)) throw new Error(`No runtime at ${file}. Clone https://github.com/cognizant-ai-labs/agentic-web next to this folder, or set AGENTIC_WEB.`);
  if (!readFileSync(file, "utf8").includes('ISSUER = "https://api.otari.ai"')) {
    throw new Error(`The runtime in ${folder} is too old: its Otari sign-in no longer works. Use agentic-web at ${COMMIT.slice(0, 7)} or later.`);
  }
}
