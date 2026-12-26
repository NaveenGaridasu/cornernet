# Judge QA: where things stand, and the plan for Phases 4 to 7

Dec 26, 2026. Phases 0 to 3 are done. **Nothing on the site has been changed, deployed or pushed.** This plan
waits for your OK.

## 1. The baseline (live sites, before any change)

| Check | Result | File |
| --- | --- | --- |
| Stage 1 conformance script | PASS on all four sites, no warnings | `00-conformance-before.txt` |
| Lighthouse, mobile and desktop | 100 / 100 / 100 / 100 on all four sites, both | `00-lighthouse-before.txt` |
| axe | 26 of 26 scans clean | `00-axe-before.txt` |
| First paint and weight | 0.1 to 0.2 s on this Mac; 349 to 466 KB; each page loads from its own site only | `00-timing-weight-before.txt` |
| Fast scroll at judge speed | **CornerNet: 31 blank blocks, 13 steps with an entrance still playing.** Shops: none | `00-fast-scroll-before.txt` |
| Full-page pictures | 32 (four sites, four widths, light and dark); no sideways scroll at 100% text | `before/pages/` |
| No-key run | Passes in Chromium, Firefox and WebKit, worker allowed and blocked | `01-personas.md` |
| Numbers | 538 figures recomputed; every figure of the example matches | `01-numbers.md` |
| Consent | 38 hostile runs: no shop contacted before its card was answered | `02c-injection.md` |
| Five judge lenses | 4 of 5 do not find their proof within two screens | `02a-judge-lenses.md` |
| Claims | 21 audited: 13 pass, 4 pass with a gap or hidden proof, 2 too strong, 2 cannot be proved | `02b-proof-audit.md` |

Not run, and why: the key visitor (needs your key in the site's settings panel, never in chat); real Telugu
speech; a real screen reader; a real phone.

## 2. Defects found: 58

| Priority | Count | What they are |
| --- | --- | --- |
| **P0** | 6 | Privacy, consent or two places that disagree on a number |
| **P1** | 26 | Blank or confusing states, dead ends, accessibility, honesty of a claim |
| **P2** | 26 | Polish and wording |

None of the P0s shows in the example run a judge will most likely do. Each needs a different list, a model
that misbehaves, or a double-click. They still have to be fixed, because the site's main promise is that the
page's own code decides what is sent and what is charged.

### P0 (fix first)

| ID | What happens today | Fix I propose |
| --- | --- | --- |
| INJ-1 | The page does not check the text a model sends to a shop against the page's own request. The card shows only the first 140 characters. Simulated: full list, an address and the full PIN went through behind a normal-looking card. | In our consent step, refuse any request that is not exactly the page's own text for that shop. Say so in the chat and the receipt. Shops refuse a 6-digit PIN from another site. |
| INJ-2 | A price that could not be re-checked still goes into the Best basket (₹635 instead of ₹748 in the test). Made-up prices for a shop that was never asked gave a "Best basket" of ₹269. | Only re-checked quotes count. A shop that was never asked cannot have a quote. |
| ERR-1 | A double-click on "Allow" also allows the next shop, whose card appears in the same spot. Seen on the no-key run, where the next card arrives within half a second. | Ignore clicks on a new card for its first 700 ms. |
| PRF-9 | After "Always allow", later requests go to that shop with no card and no "Sent" line in the receipt. | Treat it as a one-time "Allow" and hide the button, so every request shows a card. |
| NUM-1 | For a part-pack (1 kg of rice from a 5 kg bag) CornerNet shows "₹295/kg" where the shop says "₹59/kg". The amounts agree; the unit price does not. | Show the pack bought and the shop's own unit price. |
| NUM-2 | Below Ravi's ₹200 minimum, CornerNet's card says ₹225 (with a ₹61 top-up) and Ravi's cart says ₹164. | One wording in both places: "₹164 now; add ₹61 more to reach Ravi's minimum". |

### P1 (26), grouped

- **Blank blocks while scrolling (SCR-1).** The "You pay" card, the CornerNet receipt, How-it-works steps 2, 4
  and 5, the old-way icons. Cause: blocks start hidden and wait to be 40% on screen.
- **The agents are hidden (JDG-1).** They first appear on screen 10 of 11.
- **Two claims are too strong.** "No shop sees your full list" (PRF-1) and "Any corner shop can join" (PRF-2).
- **Getting stuck (PER-2, PER-3).** No button asks the shops; the visitor must find the chat and type an
  English sentence. The Best basket then fills in off screen.
- **Bad or missing messages.** Refused shop data reads "No answer" (INJ-3). The shop's own tool is believed
  even at ₹0 or ₹99,999 (INJ-4). A chat sentence can replace the list (INJ-5). A PIN outside the area, an
  invalid PIN, a past time and a 60-line list get no clear message (ERR-3 to ERR-6). A reload clears everything
  without a word (ERR-8). A question asked in the first moments gets "HTTP 405" (ERR-7). The written answer for
  Daily Bake does not add up (NUM-3).
- **Slow or broken connections (PER-1, ERR-2).** A second card "will open its own window" with no reason, then
  a wait with no end. That card belongs to the challenge's runtime.
- **Phone and large text (PER-7, PER-8).** At 200% text the page scrolls sideways and labels are cut.
- **Safari (PER-4).** The step tracker counts 1, 2, 3 where the others count 2, 3, 4.
- **Screen readers and keyboard (PER-9, PER-10, PER-11).** The approval card's text and the chat's replies are
  not announced; focus is lost on a shop's slot buttons.
- **Shopkeepers (PER-5, PER-6).** The shop page says nothing to a shopkeeper; the "Publish your shop" link
  lands in the wrong place.

### P2 (26)

Wording ("free over ₹399" is really "from ₹399", "3 shop(s)", "slot null", "by the l"), UTC times in the
receipt, the runtime's token line on the card, two tabs on a double-click of "Order", small tap targets in
the phone header, long Tab paths, test counts out of date in README and SUBMISSION. Full list in the five
reports.

## 3. The plan

Rules I will keep: the Stage 1 script on all four sites after every change; `npm test`, the site check and
the no-key run in Chromium, Firefox and WebKit stay green; the example's figures (₹476, ₹140, ₹132, ₹748,
₹802, ₹736, ₹66, ₹45) do not change; no edits to the challenge's runtime; no new motion; nothing deployed or
pushed without your yes.

| Step | Days | What | Brief |
| --- | --- | --- | --- |
| A | Dec 27 | **The six P0s**, in the page's own code. New tests for each, taken from the hostile runs. | Phase 5, item 7 |
| B | Dec 28 | **No blank blocks.** Every block is drawn in its final state by default. Fades of 200 ms or less that never hide anything. Target: zero blank frames in the fast-scroll test. Motion is removed, none added. | Phase 5, item 2 |
| C | Dec 28 to 29 | **The flow.** An "Ask the shops" button under the list, a "See your Best basket" link after the last Allow, clear messages for the error cases, large-text and Safari fixes, the announcements for screen readers. | Phase 5, item 7 |
| D | Dec 29 to 31 | **The answers.** One file of questions (`questions.json`) feeds everything: the "Under the hood" band after the hero, the eight Hard questions, the `/questions` page, the small inline answers, the `answer_question` read action, and a "For shopkeepers" block on each shop. | Phase 4 |
| E | Jan 1 | **The Dec 24 review's other points.** Less repetition, less empty space, the demo clock label, one drawing style, the two claims reworded. | Phase 5, items 3 to 6 |
| F | Jan 2 to 3 | **Regression and report.** Everything from Phase 0 again into `after/`, then `REPORT.md`, then I ask you before deploying. | Phases 6 and 7 |

This ends one day before the motion freeze (Jan 4) and leaves Jan 5 to 7 for your video.

**If time runs short, I would cut in this order:** the search box on `/questions`; the single drawing style;
the P2 list; the slow-3G waits (they sit in the runtime, so the honest answer may stay "not yet").

**What changes outside the code:** the "Ask the shops" button changes the demo path, so the "Try it in 60
seconds" card, the walkthrough clip and the gallery pictures would be retaken at the end. The shops change
too (the PIN check and the shopkeeper block), so all four sites would be deployed.

**What I cannot fix in our code:** the token line and the "will open its own window" card come from the
challenge's runtime. I can hide or reword around them, not change them.

## 4. Decisions I need from you

1. **Go ahead with step A (the six P0s) now?** They are safety and number fixes with no change to the look.
2. **An "Ask the shops" button under the list.** It changes the demo path and the approved "Try it in 60
   seconds" wording. I recommend it: it is the biggest thing a first-time user trips on.
3. **Two claims.** "No shop sees your full list" becomes "Each shop sees only the items it sells". "Any corner
   shop can join" becomes a line that says a builder adds a shop today. Your copy rule says I ask first.
4. **Facts only you have:** the hosting plan (for "Free to host"), a source or softer words for the
   delivery-apps line, the ONDC line, how this could earn money, and who else is building this. Until then
   those answers say "not yet" or stay off the site.
5. **The shop visit (due Dec 28) and the phone tests.** "Are these real shops?" and "Have real people tested
   it?" stay "No" and "Not yet" until they happen.
