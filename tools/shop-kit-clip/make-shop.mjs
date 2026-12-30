// Sets up the clip's made-up shop with the kit, in a throwaway copy of this repo: nothing here changes, and the shop is
// never part of the real build. Does exactly what the clip shows: one file, three small edits, one command.
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
export const AGENTIC_WEB = process.env.AGENTIC_WEB || path.resolve(ROOT, "../agentic-web");
export const FILE = "fruitcart.config.json";

export async function makeShop(origin) {
  const copy = await fs.mkdtemp(path.join(os.tmpdir(), "cornernet-shop-kit-"));
  const tar = execFileSync("git", ["archive", "HEAD", "build.mjs", "deploy.config.json", "basket", "design", "shop-kit", "shops", "tools"], { cwd: ROOT, maxBuffer: 1 << 28 });
  execFileSync("tar", ["-x", "-C", copy], { input: tar });
  await fs.copyFile(path.join(HERE, FILE), path.join(copy, "shops", FILE));
  const config = JSON.parse(await fs.readFile(path.join(HERE, FILE), "utf8"));
  const b = config.brand;

  // The three edits: [file, the line above it, the new line as it is written].
  const edits = [
    ["design/make-tokens.mjs", /\n(  dailybake: \{[^\n]*\n[^\n]*radius: \d+ \},)\n/, `  fruitcart: { name: "${b.name}", mood: "Park gate", ink: "${b.ink}", primary: "${b.primary}", accent: "${b.accent}", paper: "${b.paper}", muted: "${b.muted}",\n    fontBody: '"Nunito", "Inter", sans-serif', fontHeading: '"Nunito", "Inter", sans-serif', radius: 14 },`],
    ["deploy.config.json", /\n(    "dailybake": "http:[^\n]*)\n/, `    "fruitcart": "${origin}",`],
  ];
  for (const [file, after, line] of edits) {
    const at = path.join(copy, file), text = await fs.readFile(at, "utf8");
    if (!after.test(text)) throw new Error(`${file} has changed: the clip's edit no longer fits`);
    await fs.writeFile(at, text.replace(after, (all, above) => `\n${above}\n${line}\n`));
  }
  const build = path.join(copy, "build.mjs"), before = '"greenleaf.config.json", "dailybake.config.json"]';
  const text = await fs.readFile(build, "utf8");
  if (!text.includes(before)) throw new Error("build.mjs has changed: the clip's edit no longer fits");
  await fs.writeFile(build, text.replace(before, `"greenleaf.config.json", "dailybake.config.json", "${FILE}"]`));
  edits.push(["build.mjs", null, `for (const file of ["ravi.config.json", "greenleaf.config.json", "dailybake.config.json", "${FILE}"]) {`]);

  const env = { ...process.env, AGENTIC_WEB };
  const start = Date.now();
  const output = execFileSync(process.execPath, ["design/make-tokens.mjs"], { cwd: copy, env, encoding: "utf8" })
    + execFileSync(process.execPath, ["build.mjs"], { cwd: copy, env, encoding: "utf8" });
  return { copy, config, edits: edits.map(([file, , line]) => ({ file, line })), output, seconds: (Date.now() - start) / 1000, site: path.join(copy, "sites/fruitcart") };
}
