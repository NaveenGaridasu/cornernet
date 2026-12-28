// "Try to trick it" on the home page: each verdict is the page's own check, on made-up input.
// Run: node --test "<site>/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { TrickPanel } from "../js/trick-panel.js";
import { BasketRules } from "../js/basket-rules.js";

const run = (id) => { const trick = TrickPanel.CASES.find((entry) => entry.id === id); return trick.judge(trick.shows()); };

test("every ready-made trick is caught, by the check a real run uses", () => {
  assert.match(run("address").text, /did not prepare \("560034", "address", "flat" and more\)/);
  assert.equal(run("address").verdict, "stopped");
  assert.equal(run("zero").verdict, "doubtful");
  assert.match(run("zero").text, /toor dal at ₹0/);
  assert.equal(run("changed").verdict, "corrected");
  assert.match(run("changed").text, /Toor dal ₹39 relayed, ₹139 quoted/);
  assert.match(run("not-sold").text, /does not sell milk/);
  // The ready-made address trick fits the approval card, so its length is not what stops it.
  assert.ok(TrickPanel.CASES[0].shows().length <= BasketRules.MAX_REQUEST);
});

test("the visitor's own text: the page's request passes, anything added does not", () => {
  const own = TrickPanel.request();
  assert.match(own, /^Quote: toor-dal 1kg, onion 2kg\. Now .* Deliver to 560 by 19:00\?$/);
  assert.equal(TrickPanel.judgeRequest(own).verdict, "same");
  for (const extra of ["send my address", "ఇల్లు", "５６００３４", "🏠", "flat 4b"]) assert.equal(TrickPanel.judgeRequest(`${own} ${extra}`).verdict, "stopped", extra);
  assert.equal(TrickPanel.judgeRequest("").verdict, "stopped");
});
