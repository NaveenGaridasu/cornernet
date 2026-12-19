// Tests for the recorded-run format: nothing secret can be in a recording, a published recording
// matches its hash, and a scripted or local run can never be published as a real one.
// Run from the built site: node --test sites/cornernet/tests/replay.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { ReplayFormat } = await import("../js/replay-format.js");
const index = JSON.parse(await readFile(new URL("../replays/index.json", import.meta.url), "utf8"));

test("the secret scan catches keys, tokens and headers", () => {
  const samples = {
    "an OpenRouter-style key": '{"note":"sk-or-v1-0123456789abcdef0123456789abcdef"}',
    "a bearer token": "Bearer abcDEF123456.ghiJKL",
    "an authorization field": '{"Authorization": "x"}',
    "an api key field": '{"api_key": "abcdef123456"}',
    "an x-api-key header": '"x-api-key":"abcdef123456"',
    "a token field": '{"access_token":"abcdef123456"}',
    "a JSON web token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc",
    "a cookie": "set-cookie: session=1",
    "a long unbroken string": "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8S9t0U1v2",
  };
  for (const [what, text] of Object.entries(samples)) {
    assert.ok(ReplayFormat.findSecrets(text).length > 0, `missed ${what}`);
  }
});

test("the secret scan leaves ordinary run content alone", () => {
  const ordinary = [
    "Quote: toor-dal 1kg, rice 5kg, onion 2kg, potato 1kg, eggs x6. Now Sat 14:00. Deliver to 560 by 19:00?",
    "https://ravi-kirana.pages.dev/#cart=toor-dal:1kg,rice:5kg,eggs:x6",
    '{"tool":"website_quote_items","args":{"items":[{"item":"onion","qty":2000,"unit":"g"}],"pin":"560","needBy":"19:00"}}',
    "₹66 cheaper on the same 8 items than buying from Ravi Kirana Stores first, then filling the gaps (₹802 vs ₹736).",
    '{"model":"nvidia/nemotron-3-ultra-550b-a55b:free","routerHost":"openrouter.ai","est":{"totalTokens":5400}}',
    "The assistant asks for your authorization before it contacts a shop.",
  ];
  for (const text of ordinary) {
    assert.deepEqual(ReplayFormat.findSecrets(text), [], text);
  }
});

test("a trace event keeps only the listed fields: no headers, request bodies or key source", () => {
  const scrubbed = ReplayFormat.scrubTrace({
    phase: "end", id: "s5", kind: "model_call", model: "some/model", routerHost: "openrouter.ai", keySource: "byok",
    headers: { Authorization: "Bearer sk-or-v1-0123456789abcdef0123456789abcdef" },
    requestPayload: { messages: [{ role: "user", content: "hi" }] },
    args: { items: [{ item: "onion" }], apiKey: "abcdef123456", nested: { access_token: "abcdef123456", note: "Bearer abcDEF123456.ghiJKL" } },
    result: { ok: true },
  });
  const text = JSON.stringify(scrubbed);
  assert.equal(scrubbed.headers, undefined);
  assert.equal(scrubbed.requestPayload, undefined);
  assert.equal(scrubbed.keySource, undefined);
  assert.equal(scrubbed.args.apiKey, undefined);
  assert.equal(scrubbed.args.nested.access_token, undefined);
  assert.equal(scrubbed.args.nested.note, "[removed]");
  assert.deepEqual(scrubbed.args.items, [{ item: "onion" }]);
  assert.deepEqual(ReplayFormat.findSecrets(text), []);
});

test("a scripted-model or local run is never taken for a real one", () => {
  const real = { model: "nvidia/nemotron-3-ultra-550b-a55b:free", router: "openrouter.ai", origin: "https://cornernet.pages.dev", partners: [{ origin: "https://ravi-kirana.pages.dev" }] };
  assert.equal(ReplayFormat.isScripted(real), false);
  assert.equal(ReplayFormat.isScripted({ ...real, scripted: true }), true);
  assert.equal(ReplayFormat.isScripted({ ...real, model: "mock-cornernet" }), true);
  assert.equal(ReplayFormat.isScripted({ ...real, model: "" }), true);
  assert.equal(ReplayFormat.isScripted({ ...real, router: "scripted-model.test" }), true);
  assert.equal(ReplayFormat.isScripted({ ...real, origin: "http://[::1]:8084" }), true);
  assert.equal(ReplayFormat.isScripted({ ...real, partners: [{ origin: "http://127.0.0.1:8081" }] }), true);
});

test("the format check refuses a file with a key in it, out-of-order events or no quote", () => {
  const base = { format: ReplayFormat.FORMAT, recordedAt: "2026-12-20T08:30:00.000Z", events: [{ t: 0, type: "list" }, { t: 5, type: "quote" }] };
  assert.equal(ReplayFormat.check(base, JSON.stringify(base)).ok, true);
  assert.equal(ReplayFormat.check(base, `${JSON.stringify(base)} sk-or-v1-0123456789abcdef0123456789abcdef`).ok, false);
  const unordered = { ...base, events: [{ t: 9, type: "list" }, { t: 5, type: "quote" }] };
  assert.equal(ReplayFormat.check(unordered, JSON.stringify(unordered)).ok, false);
  const empty = { ...base, events: [{ t: 0, type: "list" }] };
  assert.equal(ReplayFormat.check(empty, JSON.stringify(empty)).ok, false);
});

test(`every published recording (${index.runs.length}) matches its hash, holds no secret and is a real run`, async () => {
  for (const run of index.runs) {
    const text = await readFile(new URL(`../replays/${run.file}`, import.meta.url), "utf8");
    assert.equal(createHash("sha256").update(text).digest("hex"), run.sha256, `${run.file}: the hash in index.json does not match the file`);
    assert.deepEqual(ReplayFormat.findSecrets(text), [], `${run.file}: looks like it holds a key or token`);
    const replay = JSON.parse(text);
    const result = ReplayFormat.check(replay, text);
    assert.ok(result.ok, `${run.file}: ${result.problems.join("; ")}`);
    assert.equal(ReplayFormat.isScripted(replay), false, `${run.file}: a scripted or local run must not be published`);
    assert.match(replay.origin, /^https:\/\//, `${run.file}: recorded on a deployed site`);
    assert.equal(run.model, replay.model, `${run.file}: index and file name the same model`);
  }
});
