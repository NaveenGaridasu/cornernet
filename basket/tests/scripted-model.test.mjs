// Tests for the scripted test model the site ships (scripted-model.js) and its service worker
// (scripted-model-sw.js). A visitor with no AI key gets this script in place of a model, so it must
// follow the same steps as the project's Python test model (tools/mock_llm.py), never invent a
// number, and say plainly that it is not an AI.
// Run from the built site: node --test sites/cornernet/tests/scripted-model.test.mjs
//
// The fixtures hold every model request of two runs with the Python model's answer to each
// (tools/scripted-model-fixtures.mjs records them). The JavaScript model must give the same answer,
// with five differences, each on purpose:
//   1. its final answer ends with a line saying a script wrote it (ScriptedModel.NOTE);
//   2. its substitution helper restates what the shops reported, where the Python one has a fixed
//      sentence about coriander that is only right for the example list;
//   3. it reads a shop's wrapped answer as JSON, so a dash in a slot label stays a dash (the Python
//      one leaves it as the six characters \u2013);
//   4. anything that is not a list or a request for quotes gets one fixed reply and no tool call,
//      where the Python one would go on and quote the list on the page;
//   5. a question about CornerNet itself is looked up with answer_question and gets the published answer
//      (tested in answers.test.mjs); the Python one has no such step.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

await import("../scripted-model.js");
const Model = globalThis.CornerNetScriptedModel;
const CHAT = `${Model.BASE}/chat/completions`;
const fixture = async (name) => JSON.parse(await readFile(new URL(`./fixtures/scripted-model-${name}.json`, import.meta.url), "utf8"));
const RUNS = { example: await fixture("example"), paste: await fixture("paste") };

const toRequest = (step) => ({ model: "any", stream: true, messages: step.messages, tools: step.tools.map((name) => ({ type: "function", function: { name } })) });
const choiceOf = (reply) => JSON.parse(reply.body.split("\n")[0].replace(/^data: /, "")).choices[0];
const ask = (request) => choiceOf(Model.handle("POST", CHAT, JSON.stringify(request)));
// Difference 3: turn the Python model's leftover \uXXXX back into the character.
const decode = (value) => {
  if (typeof value === "string") return value.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  if (Array.isArray(value)) return value.map(decode);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, decode(entry)]));
  return value;
};
const calls = (list) => (list || []).map((toolCall) => ({ id: toolCall.id, index: toolCall.index, name: toolCall.function.name, args: decode(JSON.parse(toolCall.function.arguments)) }));
// A shop's answer ends with QUOTE {json}: compare the JSON as data, since the two languages space it differently.
const splitQuote = (text) => {
  const at = String(text || "").indexOf("QUOTE {");
  return at < 0 ? [text, null] : [text.slice(0, at), JSON.parse(text.slice(at + "QUOTE ".length))];
};
const roleOf = (step) => (step.tools.includes("website_quote_items") ? "shop"
  : step.tools.includes("website_get_basket_state") && Model.shopTools(step.tools).length ? "basket" : "helper");

for (const [name, run] of Object.entries(RUNS)) {
  test(`${name} run: every step matches the Python test model`, () => {
    assert.ok(run.steps.length >= 12, `${run.steps.length} steps recorded`);
    run.steps.forEach((step, index) => {
      const where = `${name} step ${index} (${roleOf(step)})`;
      const js = ask(toRequest(step));
      assert.equal(js.finish_reason, step.python.finish_reason, where);
      assert.deepEqual(calls(js.delta.tool_calls), calls(step.python.tool_calls), where);
      if (step.python.tool_calls.length) {
        assert.equal(js.delta.content ?? null, null, `${where}: no text with tool calls`);
        return;
      }
      if (roleOf(step) === "helper") return; // difference 2, tested below
      if (roleOf(step) === "basket") {
        assert.equal(js.delta.content, `${step.python.content}\n\n${Model.NOTE}`, `${where}: the Python answer plus the script's note`);
        return;
      }
      const [jsText, jsQuote] = splitQuote(js.delta.content);
      const [pyText, pyQuote] = splitQuote(step.python.content);
      assert.equal(jsText, pyText, where);
      assert.deepEqual(jsQuote, pyQuote, where);
    });
  });
}

test("the example run ends on the hand-checked split and says a script wrote it", () => {
  const steps = RUNS.example.steps;
  const last = ask(toRequest(steps[steps.length - 1])).delta.content;
  assert.match(last, /^\*\*Best split: ₹748 from 3 shop\(s\)\.\*\*/);
  assert.ok(last.endsWith(Model.NOTE));
  assert.match(Model.NOTE, /no AI/);
});

test("no figure is invented: every rupee amount in the final answer is in a tool result", () => {
  for (const run of Object.values(RUNS)) {
    const step = run.steps[run.steps.length - 1];
    const seen = step.messages.filter((message) => message.role === "tool").map((message) => message.content).join("\n");
    const amounts = ask(toRequest(step)).delta.content.match(/₹\d+(?:\.\d+)?/g) || [];
    assert.ok(amounts.length > 5, "the answer has amounts to check");
    for (const amount of amounts) assert.ok(seen.includes(amount), `${amount} is not in any tool result`);
  }
});

test("the substitution helper only restates what the shops reported", () => {
  const request = "Items: Toor dal, Onion, Coriander. Substitutions: Mint for coriander. Rajwada Provisions: nothing missing. Green Leaf Vegetables: Coriander: out today, substitute Mint ₹12.50. Daily Bake & Dairy: nothing missing.";
  const [note, toolCalls] = Model.helper(request);
  assert.deepEqual(toolCalls, []);
  assert.equal(note, "Green Leaf Vegetables: Coriander: out today, substitute Mint ₹12.50. In this basket: Mint for coriander.");
  const allowed = new Set(`${request} In this basket:`.split(/[\s.]+/));
  for (const word of note.split(/[\s.]+/).filter(Boolean)) assert.ok(allowed.has(word), `"${word}" is not in the request`);
  assert.equal(Model.helper("Items: Milk. Substitutions: none. Daily Bake & Dairy: nothing missing.")[0], "Nothing is missing and nothing was swapped.");
  // In the recorded runs the helper's note is made of the request's own words too.
  for (const run of Object.values(RUNS)) {
    const step = run.steps.find((entry) => roleOf(entry) === "helper");
    const text = ask(toRequest(step)).delta.content;
    const said = step.messages.find((message) => message.role === "user").content;
    for (const part of text.replace(/In this basket: /g, "").split(/\.\s*/).filter(Boolean)) assert.ok(said.includes(part), `"${part}" is not in the request`);
  }
});

test("messages are sorted into a list, a request for quotes, or neither", () => {
  const cases = {
    "get quotes for my list": "quotes",
    "ask the shops": "quotes",
    "Ask the shops about my list": "quotes",
    "Find the best split for my list, cheapest in all.": "quotes",
    "compare prices": "quotes",
    "what is the cheapest?": "quotes",
    "toor dal 1kg, rice 5kg, onion 2kg, tomato 1kg, coriander 1 bunch, milk 1L, 6 eggs, bread. Deliver to 560034 by 7 pm.": "list",
    "milk, bread, eggs": "list",
    "2kg onion": "list",
    "dosa batter 1kg": "list",
    "hello": "other",
    "Hi, what can you do": "other",
    "What will the shops see about me if I ask you?": "other",
    "Can you order it all and pay with my card?": "other",
    "I'd rather deal with one shop. Which one covers most of my list?": "other",
  };
  for (const [message, kind] of Object.entries(cases)) assert.equal(Model.intent(message), kind, message);
});

test("anything else gets one fixed reply, no tool call, and says it is not an AI", () => {
  const tools = RUNS.example.steps[0].tools;
  for (const message of ["hello", "What will the shops see about me if I ask you?", "Can you order it all and pay with my card?"]) {
    const choice = ask(toRequest({ tools, messages: [{ role: "system", content: "x" }, { role: "user", content: message }] }));
    assert.equal(choice.delta.content, Model.ONLY);
    assert.equal(choice.delta.tool_calls, undefined);
    assert.equal(choice.finish_reason, "stop");
  }
  assert.match(Model.ONLY, /scripted test model, not an AI/);
  // A caller this script does not know (no CornerNet tools) gets the same reply, not a guess.
  assert.equal(ask({ messages: [{ role: "user", content: "Summarise this page" }], tools: [] }).delta.content, Model.ONLY);
});

test("a shop request is read item by item, and a decimal amount is not cut short", () => {
  const [, toolCalls] = Model.shop("Quote: onion 0.5kg, milk 1L, eggs x6. Now Sat 14:00. Deliver to 560 by 19:00?", []);
  assert.deepEqual(JSON.parse(toolCalls[0].function.arguments), {
    items: [{ item: "onion", qty: 0.5, unit: "kg" }, { item: "milk", qty: 1, unit: "l" }, { item: "eggs", qty: 6, unit: "piece" }],
    pin: "560", needBy: "19:00", now: "Sat 14:00",
  });
});

test("a broken step is reported in the chat, never thrown", () => {
  const tools = RUNS.example.steps[0].tools;
  const messages = [{ role: "user", content: "get quotes for my list" },
    { role: "assistant", tool_calls: [{ id: "a", type: "function", function: { name: "website_get_basket_state", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "a", content: "Error from tool: the page is busy" }];
  const choice = ask(toRequest({ tools, messages }));
  assert.match(choice.delta.content, /could not read the list/);
  assert.equal(ask({ messages: [], tools: [] }).finish_reason, "stop");
});

test("the address answers in the OpenAI format, and only its own paths", () => {
  assert.equal(Model.BASE, "/scripted-model/v1");
  assert.ok(Model.owns("/scripted-model/v1") && Model.owns("/scripted-model/v1/chat/completions"));
  assert.ok(!Model.owns("/scripted-model/v10") && !Model.owns("/") && !Model.owns("/agent-manifest.json"));
  assert.equal(Model.handle("GET", "/index.html", ""), null);
  const stream = Model.handle("POST", CHAT, JSON.stringify(toRequest(RUNS.example.steps[0])));
  assert.equal(stream.status, 200);
  assert.match(stream.headers["Content-Type"], /^text\/event-stream/);
  assert.ok(stream.body.endsWith("data: [DONE]\n\n"));
  assert.equal(choiceOf(stream).delta.role, "assistant");
  assert.equal(JSON.parse(stream.body.split("\n")[0].slice(6)).model, Model.MODEL);
  const whole = JSON.parse(Model.handle("POST", CHAT, JSON.stringify({ ...toRequest(RUNS.example.steps[0]), stream: false })).body);
  assert.equal(whole.choices[0].message.tool_calls[0].function.name, "website_get_basket_state");
  assert.equal(JSON.parse(Model.handle("GET", `${Model.BASE}/models`, "").body).data[0].id, Model.MODEL);
  assert.match(JSON.parse(Model.handle("GET", Model.BASE, "").body).what, /A script, not an AI/);
  assert.equal(Model.handle("POST", CHAT, "not json").status, 400);
  assert.equal(Model.handle("GET", CHAT, "").status, 405);
  assert.equal(Model.handle("GET", `${Model.BASE}/elsewhere`, "").status, 404);
  assert.equal(Model.handle("OPTIONS", CHAT, "").body, null);
});

test("the service worker answers only the scripted model's address and stores nothing", async () => {
  const source = await readFile(new URL("../scripted-model-sw.js", import.meta.url), "utf8");
  const code = source.split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(code, /caches|indexedDB|localStorage|cookie|\bfetch\(/, "the worker keeps nothing and calls nothing");
  const listeners = {};
  const self = {
    location: { origin: "https://cornernet.example" },
    CornerNetScriptedModel: Model,
    addEventListener: (type, handler) => { listeners[type] = handler; },
    skipWaiting: () => { self.skipped = true; },
    clients: { claim: async () => { self.claimed = true; } },
  };
  const loaded = [];
  vm.runInNewContext(source, { self, importScripts: (file) => loaded.push(file), URL, Response });
  assert.deepEqual(loaded, ["./scripted-model.js"]);
  assert.deepEqual(Object.keys(listeners).sort(), ["activate", "fetch", "install"]);
  listeners.install({});
  let waited = null;
  listeners.activate({ waitUntil: (promise) => { waited = promise; } });
  await waited;
  assert.ok(self.skipped && self.claimed, "a new version takes over at once");
  const dispatch = (url, method = "GET", body = "") => {
    let answer = null;
    listeners.fetch({ request: { url, method, text: async () => body }, respondWith: (promise) => { answer = promise; } });
    return answer;
  };
  for (const url of ["https://cornernet.example/", "https://cornernet.example/agent-manifest.json", "https://cornernet.example/scripted-model.js",
    "https://api.otari.ai/api/v1/chat/completions", "https://ravi.example/scripted-model/v1/chat/completions"]) {
    assert.equal(dispatch(url, "POST", "{}"), null, `${url} is left alone`);
  }
  const response = await dispatch(`https://cornernet.example${CHAT}`, "POST", JSON.stringify(toRequest(RUNS.example.steps[0])));
  assert.equal(response.status, 200);
  assert.match(await response.text(), /website_get_basket_state/);
});

test("the manifest names the scripted model as the no-key default and a real router for a visitor's key", async () => {
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  // A test-only build (build.mjs --mock-router) points at the Python model instead; it is never deployed.
  if (manifest.llm_router.publisher_funded) return;
  assert.deepEqual(manifest.llm_router, { base_url: Model.BASE, mock: true, byok_router: "https://api.otari.ai/api/v1" });
});
