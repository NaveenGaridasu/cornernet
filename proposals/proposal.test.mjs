// Checks the standards proposal: our vocabulary, exported as JSON, passes the proposed schema,
// the export is up to date with the code, and the cross-references the schema cannot express hold.
// Run: node --test proposals/*.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { vocabularyJson } from "../tools/vocabulary-export.mjs";

const schema = JSON.parse(await readFile(new URL("./item-vocabulary.schema.json", import.meta.url), "utf8"));
const text = await readFile(new URL("./item-vocabulary.json", import.meta.url), "utf8");
const vocabulary = JSON.parse(text);

/** A small JSON Schema checker for the keywords this schema uses (no outside package is installed). */
function problems(value, rule, where = "$", root = rule) {
  const found = [];
  const KNOWN = ["$schema", "$id", "$defs", "$ref", "title", "description", "type", "required", "additionalProperties", "properties", "propertyNames", "minProperties", "pattern", "minLength", "maxLength", "items", "minItems", "uniqueItems"];
  for (const key of Object.keys(rule)) assert.ok(KNOWN.includes(key), `the checker does not know the keyword "${key}" at ${where}`);
  if (rule.$ref) {
    const target = rule.$ref.replace(/^#\//, "").split("/").reduce((node, part) => node[part], root);
    return problems(value, target, where, root);
  }
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (rule.type && rule.type !== type) return [`${where}: expected ${rule.type}, got ${type}`];
  if (type === "string") {
    if (rule.pattern && !new RegExp(rule.pattern, "u").test(value)) found.push(`${where}: "${value}" does not match ${rule.pattern}`);
    if (rule.minLength !== undefined && [...value].length < rule.minLength) found.push(`${where}: too short`);
    if (rule.maxLength !== undefined && [...value].length > rule.maxLength) found.push(`${where}: too long`);
  }
  if (type === "array") {
    if (rule.minItems !== undefined && value.length < rule.minItems) found.push(`${where}: fewer than ${rule.minItems} entries`);
    if (rule.uniqueItems && new Set(value.map((entry) => JSON.stringify(entry))).size !== value.length) found.push(`${where}: repeated entries`);
    if (rule.items) value.forEach((entry, index) => found.push(...problems(entry, rule.items, `${where}[${index}]`, root)));
  }
  if (type === "object") {
    const keys = Object.keys(value);
    for (const key of rule.required || []) if (!keys.includes(key)) found.push(`${where}: missing "${key}"`);
    if (rule.minProperties !== undefined && keys.length < rule.minProperties) found.push(`${where}: fewer than ${rule.minProperties} properties`);
    for (const key of keys) {
      if (rule.propertyNames) found.push(...problems(key, { type: "string", ...rule.propertyNames }, `${where} key "${key}"`, root));
      const own = rule.properties && rule.properties[key];
      if (own) found.push(...problems(value[key], own, `${where}.${key}`, root));
      else if (rule.additionalProperties === false) found.push(`${where}: unexpected "${key}"`);
      else if (rule.additionalProperties && typeof rule.additionalProperties === "object") found.push(...problems(value[key], rule.additionalProperties, `${where}.${key}`, root));
    }
  }
  return found;
}

test("our vocabulary passes the proposed schema", () => {
  assert.deepEqual(problems(vocabulary, schema), []);
});

test("the exported JSON is up to date with shop-kit/js/item-vocabulary.js", () => {
  assert.equal(text, vocabularyJson(), "run: node tools/vocabulary-export.mjs");
});

test("the schema refuses broken vocabularies", () => {
  const broken = (change) => {
    const copy = structuredClone(vocabulary);
    change(copy);
    return problems(copy, schema).length;
  };
  assert.ok(broken((copy) => { copy.items[0].code = "Rice 5kg"; }) > 0, "a code with capitals and spaces");
  assert.ok(broken((copy) => { delete copy.items[0].baseUnit; }) > 0, "an item with no base unit");
  assert.ok(broken((copy) => { copy.items[0].aliases = []; }) > 0, "an item nobody can name");
  assert.ok(broken((copy) => { copy.items[0].spoken = { "Telugu!": ["x"] }; }) > 0, "a language that is not a BCP 47 code");
  assert.ok(broken((copy) => { copy.items[0].price = 10; }) > 0, "a price: prices belong to shops, not the vocabulary");
  assert.ok(broken((copy) => { copy.version = "two"; }) > 0, "a version that is not a number");
});

test("what the schema cannot say: codes are unique, categories and units exist, no word means two items", () => {
  const codes = vocabulary.items.map((item) => item.code);
  assert.equal(new Set(codes).size, codes.length);
  const owner = new Map();
  for (const item of vocabulary.items) {
    assert.ok(Object.hasOwn(vocabulary.categories, item.category), `${item.code}: category ${item.category}`);
    assert.ok(Object.hasOwn(vocabulary.units, item.baseUnit), `${item.code}: unit ${item.baseUnit}`);
    for (const word of [...item.aliases, ...Object.values(item.spoken || {}).flat()]) {
      const key = word.normalize("NFC").toLowerCase();
      assert.ok(!owner.has(key) || owner.get(key) === item.code, `"${word}" means both ${owner.get(key)} and ${item.code}`);
      owner.set(key, item.code);
    }
  }
});

test("the proposal is under two pages and makes no claim that it is already a standard", async () => {
  const proposal = await readFile(new URL("./item-vocabulary.md", import.meta.url), "utf8");
  const words = proposal.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 900, `${words} words`);
  assert.match(proposal, /proposal/i);
  assert.doesNotMatch(proposal, /is (now )?(a|the|an official) standard\b/i);
});
