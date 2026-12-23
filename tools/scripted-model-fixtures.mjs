#!/usr/bin/env node
// Records what the Python scripted test model (tools/mock_llm.py) answers at every step of a run, so
// the JavaScript scripted model the site ships (basket/scripted-model.js) can be tested against it
// without Python: basket/tests/scripted-model.test.mjs reads the files this writes.
//
// It opens the local CornerNet page in a test browser, points that one browser at mock_llm.py (as
// tools/e2e-mock.mjs --route-mock does), runs two turns and saves every model request with the Python
// model's answer:
//   example: "Try the example list", then "get quotes for my list";
//   paste:   a shopping list typed straight into the chat.
// Agent instructions and tool descriptions are left out of the files: neither model reads them.
//
// Usage (local sites up on 8081-8084, built with `node build.mjs --env local`):
//   python3 tools/mock_llm.py 8091 &
//   node tools/scripted-model-fixtures.mjs [--basket http://localhost:8084] [--mock-port 8091]
// Run it again only when mock_llm.py, the page's tools or the shops' data change.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeScriptedModel } from "./scripted-model.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const BASKET = arg("--basket", "http://localhost:8084");
const PORT = arg("--mock-port", "8091");
const OUT = path.join(ROOT, "basket/tests/fixtures");
const RUNS = {
  example: { example: true, message: "get quotes for my list" },
  paste: { example: false, message: "toor dal 1kg, rice 5kg, onion 2kg, tomato 1kg, coriander 1 bunch, milk 1L, 6 eggs, bread" },
};

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
for (const [name, run] of Object.entries(RUNS)) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const steps = [];
  await routeScriptedModel(context, PORT, (request, answer) => {
    const choice = JSON.parse(answer.split("\n")[0].replace(/^data: /, "")).choices[0];
    steps.push({
      tools: (request.tools || []).map((tool) => tool.function.name),
      messages: request.messages.map((message) => (message.role === "system" ? { role: "system", content: "(agent instructions, left out)" } : message)),
      python: { content: choice.delta.content ?? null, tool_calls: choice.delta.tool_calls ?? [], finish_reason: choice.finish_reason },
    });
  });
  const page = await context.newPage();
  await page.goto(`${BASKET}/`);
  await page.waitForFunction(() => /connected/.test(document.querySelector("#assistant-status")?.textContent || ""), null, { timeout: 20000 });
  if (run.example) {
    await page.click("#list-example");
    await page.waitForTimeout(6000); // the example list writes itself
  }
  await page.fill("#list-pin", "560034");
  await page.dispatchEvent("#list-pin", "change");
  await page.fill("#ns-input", run.message);
  await page.press("#ns-input", "Enter");
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const allow = page.locator('.ns-consent button[data-d="allow"]').first();
    if (await allow.count()) await allow.click().catch(() => {});
    const over = await page.evaluate(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "false");
    if (over && steps.length > 2) break;
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(1500);
  const file = path.join(OUT, `scripted-model-${name}.json`);
  await writeFile(file, `${JSON.stringify({ run: name, message: run.message, recordedWith: "tools/mock_llm.py", steps }, null, 1)}\n`);
  console.log(`${name}: ${steps.length} model requests -> ${path.relative(ROOT, file)}`);
  await context.close();
}
await browser.close();
