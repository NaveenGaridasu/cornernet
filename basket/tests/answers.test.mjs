// CornerNet's published answers (questions.json): every question is found, the wrong ones are not, every proof and
// link is well formed, and no answer has an amount that the pricing rules do not give.
// Run: node --test "<site>/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { PARTNERS } from "../js/partners.js";
import { BasketRules } from "../js/basket-rules.js";

const { Answers } = await import("../js/answers.js");
const { QUESTIONS } = await import("../js/questions-data.js");
const read = (file) => readFile(new URL(file, import.meta.url), "utf8");
const published = JSON.parse(await read("../questions.json"));
const page = await read("../questions/index.html");
const home = await read("../index.html");
await import("../scripted-model.js");
const Model = globalThis.CornerNetScriptedModel;

test("every question returns its own answer, by its words and by its id, with a full proof address", () => {
  assert.equal(QUESTIONS.length, 51);
  for (const entry of QUESTIONS) {
    for (const asked of [entry.q, entry.id, entry.q.toLowerCase().replace("?", "")]) {
      const got = Answers.answer({ question: asked });
      assert.equal(got.answered, true, asked);
      assert.equal(got.id, entry.id, asked);
      assert.equal(got.answer, entry.a);
      assert.doesNotThrow(() => new URL(got.proof.url));
    }
  }
});

test("the same questions in other words", () => {
  const cases = {
    "What will the shops see about me if I ask you?": "shop-sees",
    "what does each shop see about me?": "shop-sees",
    "do shops get my address?": "shop-sees",
    "Is my list private?": "shop-sees",
    "Can you order it all and pay with my card?": "delivery-payment",
    "how do I pay?": "delivery-payment",
    "Are the shops real?": "real-shops",
    "is this fake?": "real-shops",
    "how does this work?": "what-is-it",
    "what is cornernet": "what-is-it",
    "Do you store my list?": "stored",
    "do you use cookies": "stored",
    "why not one of the delivery apps?": "delivery-app",
    "Why do you need AI?": "why-agents",
    "How many agents are there?": "how-many-agents",
    "what if a shop cheats on the price?": "shop-lies",
    "what happens when a shop is offline?": "shop-offline",
    "What if I decline a shop?": "say-no",
    "does it work in Telugu?": "languages",
    "Which AI models does it work with?": "which-models",
    "which languages are supported": "languages",
    "How can I add my shop?": "join",
    "do you charge a commission?": "shop-cost",
    "is it open source?": "open-code",
    "How is this different to ONDC": "ondc",
    "how do you make money": "earn-money",
    "who are your competitors": "why-now",
    "what are the limitations?": "not-working",
    "is it accessible to blind people": "screen-reader",
    "how did you get ₹66?": "saving",
    "can a shop use prompt injection to leak my data?": "shop-tricks",
    "do you record my voice": "voice",
    "are you an AI?": "scripted-model",
    "what happens with 10,000 shops": "find-shops",
    "Are these real prices?": "real-shops",
    "Does it work on an iPhone?": "cheap-phone",
  };
  for (const [asked, id] of Object.entries(cases)) assert.equal(Answers.find(asked)?.id, id, asked);
});

test("a message that is not about CornerNet gets no answer", () => {
  for (const asked of ["hello", "hi, what can you do", "tell me a joke", "what's the weather in Bengaluru?", "what is the cheapest?", "what are the prices today?", "which shop is cheapest?", "Which one is the best?",
    "write a poem about rain", "who won the cricket match", "summarise this page", "what is 2 plus 2", "how do I cook dal?", "can you compare prices?", "2kg onion", "asdf", "?", "😀", "Can you find quotes?"]) {
    assert.equal(Answers.find(asked), null, `${asked} -> ${Answers.find(asked)?.id}`);
    const got = Answers.answer({ question: asked });
    assert.equal(got.answered, false);
    assert.equal(got.examples.length, 8);
  }
});

test("every amount in an answer is one the pricing rules give", () => {
  // The example, from the same quotes as the hand-checked reference in basket.test.mjs.
  const shop = (id) => PARTNERS.find((partner) => partner.id === id).delivery;
  const quote = (id, lines, substitutes = []) => ({
    shop: id, shopName: id, pageLink: "", lines: lines.map(([item, r]) => ({ item, name: item, lineTotalPaise: r * 100, count: 1 })),
    unavailable: substitutes.length ? [{ item: "coriander", name: "Coriander", status: "out", substitutes }] : [],
    itemsPaise: lines.reduce((sum, [, r]) => sum + r * 100, 0), freeOverPaise: shop(id).freeOver, minimumOrderPaise: shop(id).minimumOrder, packingPaise: shop(id).packing,
    slots: [{ id: "s", label: "s", start: "15:00", end: "18:00", day: "today" }], verification: { status: "verified" },
  });
  const quotes = [
    quote("ravi", [["toor-dal", 139], ["rice", 295], ["onion", 96], ["potato", 44], ["eggs", 42]]),
    quote("greenleaf", [["onion", 64], ["tomato", 34], ["potato", 30]], [{ item: "mint", name: "Mint", costPaise: 1200, lineTotalPaise: 1200 }]),
    quote("dailybake", [["milk", 64], ["eggs", 54], ["bread", 48]]),
  ];
  const { items } = BasketRules.parseList("toor dal 1kg, rice 5kg, onion 2kg, tomato 1kg, potato 1kg, coriander 1 bunch, milk 1L, 6 eggs, bread");
  const split = BasketRules.split(items, quotes, "cheapest", "19:00");
  const c = split.comparison;
  const paise = new Set([0, split.best.totalPaise, c.savingPaise, c.like.otherPaise, c.like.splitPaise, c.like.extraPaise, c.feesAvoidedPaise, c.single.totalPaise, BasketRules.MAX_LINE_PAISE]);
  for (const sub of split.best.baskets) for (const amount of [sub.itemsPaise, sub.feePaise, sub.packingPaise, sub.feePaise + sub.packingPaise, sub.totalPaise]) paise.add(amount);
  for (const entry of quotes) paise.add(entry.itemsPaise);
  for (const partner of PARTNERS) for (const amount of [partner.delivery.fee, partner.delivery.freeOver, partner.delivery.minimumOrder, partner.delivery.packing]) paise.add(amount || 0);
  assert.equal(split.best.totalPaise, 74800, "the reference example");
  // Green Leaf's part before the mint: what its receipt line says.
  paise.add(split.best.baskets.find((sub) => sub.shop === "greenleaf").totalPaise - c.like.extraPaise);
  let checked = 0;
  for (const entry of QUESTIONS) {
    for (const [, amount] of `${entry.q} ${entry.a}`.matchAll(/₹([\d,]+(?:\.\d+)?)/g)) {
      assert.ok(paise.has(Math.round(Number(amount.replace(/,/g, "")) * 100)), `${entry.id}: ₹${amount} is not a figure the rules give`);
      checked += 1;
    }
    for (const [sum, a, op, b, total] of entry.a.matchAll(/₹(\d+) ([+−]) ₹(\d+) = ₹(\d+)/g)) assert.equal(op === "+" ? Number(a) + Number(b) : Number(a) - Number(b), Number(total), `${entry.id}: ${sum}`);
  }
  assert.ok(checked > 25, `${checked} amounts checked`);
});

test("the page, the home page, the published file and the structured data all say the same words", () => {
  const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "").replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const [shown, front] = [text(page), text(home)];
  const structured = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.equal(structured["@type"], "FAQPage");
  assert.equal(structured.mainEntity.length, QUESTIONS.length);
  assert.equal(published.questions.length, QUESTIONS.length);
  for (const [i, entry] of QUESTIONS.entries()) {
    assert.ok(shown.includes(entry.a), `${entry.id} is on the questions page`);
    assert.ok(page.includes(`<article class="qa" id="${entry.id}">`), `${entry.id} has its own address`);
    assert.equal(structured.mainEntity[i].acceptedAnswer.text, entry.a);
    assert.equal(published.questions[i].answer, entry.a);
    if (entry.hard) assert.ok(front.includes(entry.a), `${entry.id} is on the home page`);
    // A proof on this site points at something that is there.
    if (entry.proof.href.startsWith("#")) assert.ok(home.includes(`id="${entry.proof.href.slice(1)}"`), `${entry.id}: ${entry.proof.href}`);
  }
  assert.equal(QUESTIONS.filter((entry) => entry.hard).length, 8);
  assert.ok(!/TODO|VERIFY|\{\{/.test(page + home), "no unfinished words on a page");
});

test("any site's agent may ask: the bridge shares answer_question, a read, with every site, and nothing else", async () => {
  const registry = new ActionRegistry();
  const scope = { base: "http://localhost:8080", network: "cornernet_basket" };
  const { registerActions } = await import("../bridge/bridge-actions.js");
  await registerActions({ register: registry.register.bind(registry, scope) });
  const entries = [...registry.entries.values()];
  assert.deepEqual(entries.map((entry) => [entry.name, entry.effect, entry.availability, entry.callerOrigins]), [["answer_question", "read", "bridge", ["*"]]]);
  const manifest = JSON.parse(await read("../bridge/agent-manifest.json"));
  assert.equal(manifest.actions.module, "./bridge-actions.js");
});

test("the scripted model passes on a published answer word for word, and calls no shop for it", () => {
  const tools = ["website_get_basket_state", "website_save_list", "website_record_quote", "website_clear_board", "website_answer_question", "ravi_kirana", "green_leaf_veg", "daily_bake_dairy", "substitution_helper"];
  const step = (user, after = []) => Model.basket(user, after, tools);
  const answered = (user) => {
    const [none, calls] = step(user);
    assert.equal(none, null);
    assert.deepEqual(calls.map((call) => call.function.name), ["website_answer_question"], user);
    const result = Answers.answer(JSON.parse(calls[0].function.arguments));
    return step(user, [{ role: "assistant", tool_calls: calls }, { role: "tool", tool_call_id: calls[0].id, content: JSON.stringify({ action: "answer_question", status: "succeeded", result }) }]);
  };
  const [text, calls] = answered("what does each shop see about me?");
  const entry = QUESTIONS.find((row) => row.id === "shop-sees");
  assert.deepEqual(calls, []);
  assert.ok(text.includes(entry.a));
  assert.match(text, /Proof: \[Who sees what\]\(\S+#privacy-panel-title\)/);
  assert.ok(text.endsWith(Model.ANSWER_NOTE));
  // Questions that contain a word such as "prices" are looked up first...
  assert.ok(answered("Are these real prices?")[0].includes("made up for this demo"));
  assert.ok(answered("Which AI models does it work with?")[0].includes("OpenRouter"));
  // ...and one with no published answer still gets quotes, or the fixed reply.
  assert.deepEqual(answered("what is the cheapest?")[1].map((call) => call.function.name), ["website_get_basket_state"]);
  assert.deepEqual(answered("tell me a joke"), [Model.ONLY, []]);
  // Asking for quotes never goes near the answers.
  for (const user of ["get quotes for my list", "Which shop is cheapest for my list?", "Ask the shops about my list"]) assert.deepEqual(step(user)[1].map((call) => call.function.name), ["website_get_basket_state"], user);
});
