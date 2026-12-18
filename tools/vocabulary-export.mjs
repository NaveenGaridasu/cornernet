#!/usr/bin/env node
// Writes the shared item vocabulary as plain JSON (proposals/item-vocabulary.json), so any site or
// agent can read it without running our code. The source of truth stays shop-kit/js/item-vocabulary.js.
// Usage: node tools/vocabulary-export.mjs          write the file
//        node tools/vocabulary-export.mjs --check  exit 1 if the file is out of date
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CATEGORIES, ITEMS } from "../shop-kit/js/item-vocabulary.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "proposals/item-vocabulary.json");
export const VERSION = "0.2.0";

export function vocabularyJson() {
  const document = {
    $schema: "./item-vocabulary.schema.json",
    vocabulary: "cornernet-grocery",
    version: VERSION,
    domain: "grocery",
    license: "MIT",
    note: "Sample vocabulary from CornerNet, a demo with fictional shops. Telugu, Hindi and Kannada words were written by a non-native speaker and are still to be checked by native speakers.",
    units: { kg: "weight, in kilograms", l: "volume, in litres", piece: "counted, whole numbers only" },
    categories: CATEGORIES,
    items: ITEMS.map((item) => ({ code: item.code, name: item.name, category: item.category, baseUnit: item.baseUnit, aliases: item.aliases, ...(item.spoken ? { spoken: item.spoken } : {}) })),
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = vocabularyJson();
  if (process.argv.includes("--check")) {
    const held = await readFile(FILE, "utf8").catch(() => "");
    if (held !== text) {
      console.error("proposals/item-vocabulary.json is out of date: run node tools/vocabulary-export.mjs");
      process.exit(1);
    }
    console.log("proposals/item-vocabulary.json is up to date");
  } else {
    await writeFile(FILE, text);
    console.log(`wrote proposals/item-vocabulary.json (${ITEMS.length} items)`);
  }
}
