// Checks the spoken-list reader: what people say in English, Telugu, Hindi and Kannada becomes
// the same items and quantities as a typed list, and the words stay on the page.
// Run: node --test "<site>/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { BasketRules } = await import("../js/basket-rules.js");
const { SpokenList } = await import("../js/spoken-list.js");
const { ITEMS } = await import("../js/item-vocabulary.js");
const { phrases } = JSON.parse(await readFile(new URL("./spoken-phrases.json", import.meta.url), "utf8"));

const read = (text) => {
  const parsed = BasketRules.parseList(text);
  return { items: Object.fromEntries(parsed.items.map((entry) => [entry.item, entry.base])), entries: parsed.items, unknown: parsed.unknown };
};

test("at least 60 phrases across four languages, 15 or more in each", () => {
  assert.ok(phrases.length >= 60, `${phrases.length} phrases`);
  for (const lang of ["en", "te", "hi", "kn"]) {
    assert.ok(phrases.filter((phrase) => phrase.lang === lang).length >= 15, `${lang} has too few phrases`);
  }
});

for (const phrase of phrases) {
  test(`${phrase.lang}: ${phrase.say}`, () => {
    const got = read(phrase.say);
    assert.deepEqual(got.items, phrase.expect);
    assert.equal(got.unknown.length, phrase.unknown || 0, JSON.stringify(got.unknown));
  });
}

test("every phrase not in English is marked as needing a native speaker's check", () => {
  for (const phrase of phrases) {
    if (phrase.lang !== "en") assert.equal(phrase.check, "native", phrase.say);
  }
});

test("the chip carries the word as it was said, with its language, and English stays plain", () => {
  const telugu = read("రెండు కిలోల ఉల్లిపాయలు").entries[0];
  assert.equal(telugu.name, "Onion");
  assert.equal(telugu.heard, "ఉల్లిపాయలు");
  assert.equal(telugu.heardLang, "te");
  assert.equal(read("do kilo pyaaz").entries[0].heardLang, "hi-Latn");
  assert.equal(read("ಈರುಳ್ಳಿ").entries[0].heardLang, "kn");
  assert.equal(read("2 kg onion").entries[0].heard, undefined);
});

test("the words from the brief all reach onion, and the number words reach 2", () => {
  for (const word of ["ఉల్లిపాయ", "ullipaya", "pyaaz", "ಈರುಳ್ಳಿ", "eerulli", "प्याज़"]) {
    assert.deepEqual(read(word).items, { onion: 1 }, word);
  }
  for (const two of ["రెండు", "दो", "ಎರಡು", "rendu", "do", "eradu"]) {
    assert.deepEqual(read(`${two} kg onion`).items, { onion: 2 }, two);
  }
  for (const [unit, base] of [["కిలో", 1], ["किलो", 1], ["ಕೆಜಿ", 1]]) assert.deepEqual(read(`1 ${unit} onion`).items, { onion: base }, unit);
  for (const litre of ["లీటర్", "लीटर"]) assert.deepEqual(read(`1 ${litre} milk`).items, { milk: 1 }, litre);
  assert.deepEqual(read("half kg onion").items, { onion: 0.5 });
  assert.deepEqual(read("pav kilo onion").items, { onion: 0.25 });
  assert.deepEqual(read("dozen eggs").items, { eggs: 12 });
});

test("no spoken word points at two different items, and none shadows an English alias of another item", () => {
  const owner = new Map();
  for (const item of ITEMS) {
    for (const word of [...item.aliases, ...Object.values(item.spoken || {}).flat()]) {
      const key = SpokenList.words(word).map((part) => part.key).join(" ");
      assert.ok(!owner.has(key) || owner.get(key) === item.code, `"${word}" is listed for ${owner.get(key)} and ${item.code}`);
      owner.set(key, item.code);
    }
  }
});

test("typed lists read exactly as before", () => {
  assert.deepEqual(read("2kg onion, 1L milk, toor dal 1kg, 6 eggs, bread").items, { onion: 2, milk: 1, "toor-dal": 1, eggs: 6, bread: 1 });
  assert.deepEqual(read("amul butter 100g").items, { butter: 0.1 });
  const odd = read("unicorn horn 1kg, eggs 1 kg, 0 onion, coriander 1.5 bunch");
  assert.deepEqual(odd.items, {});
  assert.equal(odd.unknown.length, 4);
});

test("an unknown item keeps its quantity in the message, and noise words are not turned into items", () => {
  const got = read("రెండు కిలోల డ్రాగన్ ఫ్రూట్ ఒక లీటర్ పాలు");
  assert.deepEqual(got.items, { milk: 1 });
  assert.equal(got.unknown.length, 1);
  assert.match(got.unknown[0].text, /రెండు కిలోల డ్రాగన్ ఫ్రూట్/);
});

test("the mic code keeps no audio and sends nothing: it only draws loudness and hands text to the page", async () => {
  const source = await readFile(new URL("../js/voice-input.js", import.meta.url), "utf8");
  for (const banned of ["MediaRecorder", "fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon", "captureStream", "getByteTimeDomainData", "getFloatTimeDomainData", "createScriptProcessor", "AudioWorklet", "indexedDB", "new Blob", "import("]) {
    assert.ok(!source.includes(banned), `voice-input.js must not use ${banned}`);
  }
  // The only things remembered are the language and that the note was accepted.
  assert.deepEqual([...source.matchAll(/remember\((KEY_[A-Z]+)/g)].map((match) => match[1]).sort(), ["KEY_LANG", "KEY_NOTED"]);
  assert.match(source, /Voice is converted|voice-note/);
});
