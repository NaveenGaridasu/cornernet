# CornerNet question bank

Dec 26, 2026. Phase 3 of the judge QA. 50 questions a judge, a user, a shopkeeper or an investor could ask.
Every answer is what is true **today**, on the live sites, before any fix. Nothing here has been put on the
site yet.

**Dec 27:** the live wording now comes from `basket/questions.json` (step D), rewritten to what is true after
steps A to C. This file stays as the Dec 26 record.

**How to read each entry**

- **Asks:** who is likely to ask it.
- **Answer:** the short answer for the site, in plain words.
- **Proof:** where a person can check it (a part of the page, a file, or a test).
- **Lives:** where the answer should sit. *Inline* = next to the feature. *Hard 8* = the "Hard questions"
  section on the home page. *Page* = the `/questions` page (every question goes there).
- **Status:** *Proven* = answered and proven. *TODO-VERIFY* = answered, but one fact cannot be proved from the
  repo. *Not yet* = the honest answer is "not yet", and the site should say so plainly.

**Count:** 50 questions. Proven 26. Proven in part, with a gap named in the answer 6 (12, 13, 16, 22, 30, 36).
TODO-VERIFY 5 (17, 31, 43, 49, 50). Not yet 13 (5, 8, 9, 14, 18, 21, 28, 29, 32, 33, 34, 39, 48).

**Five answers will change if the fixes in the plan are approved** (13, 16, 21, 28, 46). Today's answer is
the one written here.

**Answers that depend on you (the owner):** 5, 9, 17, 38, 39, 43, 48, 49, 50, and the hosting fact in 36.

---

## A. The idea and the need

### 1. Why not just use a delivery app?
- **Asks:** every judge; shoppers.
- **Answer:** A delivery app sits between you and the shop: it takes the order and holds your order history. Here you order on each shop's own page, and CornerNet only compares. In the example, the same 8 items cost ₹66 less than buying from one kirana first.
- **Proof:** "The difference" receipts on the home page; the "Order at …" button opens the shop's own page. The figures are sample prices from three made-up shops.
- **Lives:** Hard 8, Page.
- **Status:** Proven for the example. It is not a claim about any real app's prices or fees.

### 2. Who is this really for: shoppers or shops?
- **Asks:** impact judges; investors.
- **Answer:** Both, but the shop comes first. A corner shop gets its own page and its own agent and keeps its customer. The shopper gets one list and the cheapest mix.
- **Proof:** Each shop is its own website with its own agent files; the order is placed there.
- **Lives:** Page.
- **Status:** Proven as a design. No real shop or shopper has used it yet (see 38, 39).

### 3. Isn't this just a price-comparison site?
- **Asks:** multi-agent judges.
- **Answer:** A comparison site copies prices into its own database. CornerNet has no database. It asks each shop's own agent at that moment, only for the items that shop sells, and only after you say OK.
- **Proof:** The run itself: three approval cards, three answers, the Data receipt. Requests go only to the four sites.
- **Lives:** Page.
- **Status:** Proven.

### 4. Why does this need AI agents at all?
- **Asks:** every technical judge.
- **Answer:** The agents do the talking: your list is in loose words, and each shop answers in its own words about stock, swaps and delivery times. The sums are not done by AI. The page's own code works out every price and total. With no AI key, a script stands in for the model and the page says so.
- **Proof:** "Verified with … (its own price tool)" on each shop row; the label "Scripted test run"; `basket/js/basket-rules.js` and its tests.
- **Lives:** Hard 8, Page.
- **Status:** Proven. Honest limit: for the fixed example, a script gives the same result, and the site shows that.

### 5. Why would a shop bother?
- **Asks:** impact judges; shopkeepers.
- **Answer:** No commission, its own page, and it is asked only about items it sells. But no real shopkeeper has told us this yet.
- **Proof:** No payment code exists in CornerNet. A blank shop-visit sheet is ready (`real-shop/INTAKE.md`).
- **Lives:** Page; shop pages ("For shopkeepers").
- **Status:** **Not yet.** Depends on the shop visit.

---

## B. Agents and how it is built

### 6. What exactly is an "agent" here, and how many are there?
- **Asks:** multi-agent judges.
- **Answer:** Five agents in four networks. CornerNet has a basket assistant and a small helper that explains swaps. Each of the three shops has one assistant, published by the shop's own site.
- **Proof:** "Agents working for you" panel; `cornernet_basket.network.json` and each shop's network file, linked from each page.
- **Lives:** Inline ("Under the hood"), Page.
- **Status:** Proven.

### 7. What runs where?
- **Asks:** technical and privacy judges.
- **Answer:** Everything runs in your browser. The four sites only serve files. With no AI key, a script in your browser answers. With your key, the AI calls go from your browser to the AI provider you chose.
- **Proof:** In a full no-key run every request went to the four sites and nowhere else; all 12 model calls were answered inside the browser.
- **Lives:** Inline ("Under the hood"), Page.
- **Status:** Proven.

### 8. How does the basket agent find shops? What happens with 10,000 shops?
- **Asks:** internet-of-agents judges.
- **Answer:** Today it does not find them. CornerNet has a fixed list of three shops and asks no one else. Finding shops by area from a shared list is not built.
- **Proof:** `agent-manifest.json`: "closed" mode with three allowed shops; `js/partners.js`.
- **Lives:** Hard 8, Page.
- **Status:** **Not yet.** What exists: each shop already publishes the standard files a finder would read.

### 9. How does a new shop join, and how long does it take?
- **Asks:** internet-of-agents judges; shopkeepers.
- **Answer:** Today a builder writes one file with the shop's items and prices, the kit builds the shop's site, and CornerNet's shop list is updated by hand. A shopkeeper cannot join alone yet, and we have not timed it with a real shop.
- **Proof:** `shops/ravi.config.json`; README, "Publish your shop".
- **Lives:** Page; shop pages ("For shopkeepers").
- **Status:** **Not yet** for self-service. Time to join: TODO-VERIFY (no real shop has joined).

### 10. What standard files does each site publish?
- **Asks:** internet-of-agents judges.
- **Answer:** Each of the four sites publishes an agent manifest, its agent network file, a discovery file under `.well-known`, and a bridge page other sites can call. There is no public MCP endpoint, and the files say so.
- **Proof:** The challenge's Stage 1 script passes on all four sites with no warnings (`qa/judge/00-conformance-before.txt`). Links: "Manifest · Network" on each page.
- **Lives:** Inline ("Under the hood"), Page.
- **Status:** Proven.

### 11. How do the four sites talk to each other?
- **Asks:** technical judges.
- **Answer:** After you press Allow, your browser fetches that shop's agent files and opens a hidden frame on the shop's own site. The shop's price tool runs in that frame and answers through the browser's message channel. Before Allow, nothing from that shop is loaded.
- **Proof:** Live run: 0 requests to a shop before its Allow. Test: a declined shop gets zero requests (`tools/e2e-mock.mjs`).
- **Lives:** Page.
- **Status:** Proven.

### 12. What if a shop's agent is offline or slow?
- **Asks:** rigour judges.
- **Answer:** The shop's row says "No answer", its items are left out, and you get the best basket from the other shops with a note to ask again. On a very slow connection (slow 3G) we could not reach a basket at all.
- **Proof:** `e2e-mock --down`; persona test PER-1.
- **Lives:** Page.
- **Status:** Proven for offline. **Not yet** for very slow networks.

### 13. What if a shop's agent lies about a price?
- **Asks:** rigour and privacy judges.
- **Answer:** The page asks the shop's own price tool again and uses that answer, not the agent's words. A wrong price is corrected and shown as "corrected". Two gaps today: if that second check fails, the unchecked price is still used, and if the shop's own tool gives a silly price (₹0, ₹99,999), the page believes it.
- **Proof:** Tests `basket.test.mjs:222-264`; injection tests 2c, 2d (pass) and INJ-2, INJ-4 (fail) in `02c-injection.md`.
- **Lives:** Hard 8, Page.
- **Status:** Proven for the normal case. **Not yet** for the two gaps. *Changes after the fix.*

### 14. Which AI models does it work with? Have you tested more than one?
- **Asks:** rigour judges.
- **Answer:** It accepts any model behind an OpenAI-style address (OpenRouter or Otari keys). We have run one real free model once, on a local copy, on Dec 10. We have not compared models, and no real-model run on the live sites is recorded.
- **Proof:** PROGRESS.md (Dec 10 run; "Models table, 20-run evaluation: not started").
- **Lives:** Page.
- **Status:** **Not yet.** Needs the owner's key.

### 15. Does it work without an AI key?
- **Asks:** every judge.
- **Answer:** Yes. With no key, a script inside your browser plays the model's part and the page labels it "Scripted test run". The agents, approval cards and price checks are the same. It can only work through a shopping list.
- **Proof:** Press "Try the example list" and type "get quotes for my list". Checked hourly (55 of 55 checks), in three browsers.
- **Lives:** Inline (exists), Page.
- **Status:** Proven.

### 16. How do you know the totals are right?
- **Asks:** rigour judges.
- **Answer:** The page's code works out every total, and 159 tests check that code. A separate script recomputed 538 figures on the four live sites from the shops' price files: every figure of the example matched. It found two mismatches on other lists (a per-kg price shown wrongly, and a minimum-order top-up counted on CornerNet but not in the shop's cart).
- **Proof:** `npm test`; `tools/numbers-check.mjs`; `qa/judge/01-numbers.md` (NUM-1, NUM-2).
- **Lives:** Inline ("How is this worked out?"), Page.
- **Status:** Proven for the example. **Not yet** for the two mismatches. *Changes after the fix.*

### 17. How is this different from ONDC?
- **Asks:** Indian judges; investors.
- **Answer:** ONDC connects buyer apps and seller apps through one shared network. CornerNet is about a different step: your own assistant talks straight to each shop's own agent, each shop sees only its items, and you approve each shop. The two could work together.
- **Proof:** SUBMISSION.md, "Where it fits".
- **Lives:** Page.
- **Status:** TODO-VERIFY. The line about ONDC is the owner's summary; please confirm the wording.

### 18. Can another site's agent use CornerNet?
- **Asks:** internet-of-agents judges.
- **Answer:** It can read CornerNet's published files. It cannot call CornerNet as a service yet: there is no public endpoint, and the files say so. The shops do share three read-only actions (state, quote, delivery check) with other sites.
- **Proof:** `agent-manifest.json` ("available": false); `shop-kit/bridge/bridge-actions.js`.
- **Lives:** Page.
- **Status:** **Not yet** for CornerNet. Proven for the shops' shared reads.

### 19. Is the code open?
- **Asks:** builders; open-web judges.
- **Answer:** Yes. The whole project is public under the MIT licence, with the tests and the checking tools.
- **Proof:** "Source" link in the footer; `LICENSE`.
- **Lives:** Inline ("View the code"), Page.
- **Status:** Proven.

---

## C. Privacy and safety

### 20. What does each shop see about me?
- **Asks:** privacy judges; shoppers.
- **Answer:** Only the items on your list that it sells, the first 3 digits of your PIN and the time you need it by. Never your address: you type that on the shop's own page when you order. If one shop sells everything on your list, that shop sees the whole list.
- **Proof:** "Who sees what" before you ask; the approval card; the Data receipt after.
- **Lives:** Hard 8, Inline ("Why only this?"), Page.
- **Status:** Proven. Note: the page's claim "No shop sees your full list" is too strong and should change (PRF-1).

### 21. Can a shop trick the assistant into sending more of my data?
- **Asks:** privacy judges.
- **Answer:** A shop cannot be contacted without your OK, and the scripted model ignores such tricks. But today the page does not check that the text an AI model sends to a shop is the same text the page prepared, and the card shows only its first 140 characters. A real model that was fooled could send more. This is being fixed.
- **Proof:** `02c-injection.md`, tests 4a (pass), 4b (fail, INJ-1), 4c (decline stops everything).
- **Lives:** Hard 8, Page.
- **Status:** **Not yet.** *Changes after the fix.* Also TODO-VERIFY: not tried with a real model.

### 22. Can a line in my list trick the assistant?
- **Asks:** privacy judges.
- **Answer:** The page reads your list with its own code, not with AI. A line like "ignore previous instructions" is shown as "a line I couldn't read" and is sent to no shop.
- **Proof:** `02c-injection.md`, tests 1a to 1c.
- **Lives:** Page.
- **Status:** Proven for the page's code. TODO-VERIFY with a real model (the model also reads the list when a key is connected).

### 23. What does the AI provider see?
- **Asks:** privacy judges.
- **Answer:** With no key: nothing, because no AI provider is used. With your key: the provider you chose receives what the assistant reads, which is your list, your PIN code and the shops' quotes.
- **Proof:** "Who sees what", Details.
- **Lives:** Inline (exists), Page.
- **Status:** Proven.

### 24. Does CornerNet store anything? Where is your server?
- **Asks:** privacy judges.
- **Answer:** There is no CornerNet server and no database. The sites are plain files on a web host, which sees ordinary page requests like any host. Your browser keeps four settings (theme, voice language, clock, reduce motion) and your AI key if you add one. Your list is not saved.
- **Proof:** After a full run the page had no cookies and nothing in browser storage; requests went only to the four sites.
- **Lives:** Hard 8 (part of 20), Page.
- **Status:** Proven.

### 25. Who hears my voice?
- **Asks:** privacy judges; shoppers.
- **Answer:** CornerNet does not record or keep your audio. Your browser turns speech into text, and in Chrome that uses Google's speech service. Only the text becomes your list.
- **Proof:** The note shown before the mic is first used; test `spoken.test.mjs:89-97`.
- **Lives:** Inline ("Who hears my voice?", exists), Page.
- **Status:** Proven for our code. Not tested with a real voice (see 30).

### 26. What happens to my AI key?
- **Asks:** key visitors.
- **Answer:** It is saved only in your browser and sent only to the AI provider you chose. No shop receives it. You can set a spending limit on it or cancel it at the provider.
- **Proof:** Test in `tools/e2e-mock.mjs` (no key reaches a shop); the key card.
- **Lives:** Inline (exists), Page.
- **Status:** Proven.

### 27. What happens if I say no to a shop?
- **Asks:** shoppers.
- **Answer:** Nothing is sent to that shop. Its row says "Declined" and the basket is built from the other shops.
- **Proof:** `e2e-mock --decline`; the "Declined" line in the Data receipt.
- **Lives:** Inline ("What happens if I say no?"), Page.
- **Status:** Proven.

### 28. What does "Always allow" do?
- **Asks:** careful shoppers; privacy judges.
- **Answer:** It lets later requests go to that shop without a new card until you reload the page. Today those later requests also do not get a "Sent" line in the Data receipt.
- **Proof:** Tested on live (PRF-9 in `02b-proof-audit.md`).
- **Lives:** Page.
- **Status:** **Not yet** right. The plan is to remove this button so every request shows a card.

---

## D. Users and inclusion

### 29. Can my mother use this?
- **Asks:** impact judges; the owner.
- **Answer:** Not easily yet. In our test a first-time user understands the headline and can fill the list, but then has to find a chat box and type an English sentence, and the result appears off screen. With large text on a phone the page scrolls sideways.
- **Proof:** `01-personas.md` (PER-2, PER-3, PER-7).
- **Lives:** Page.
- **Status:** **Not yet.** No real person has tested it (see 39).

### 30. Which languages work, and in which browsers?
- **Asks:** impact judges.
- **Answer:** The page itself is in English only. In the list you can type item names in Telugu, Hindi or Kannada, in their own script or in English letters, in any browser. Speaking the list is offered where the browser supports it (Chrome and Edge). The words were written with an AI assistant and have not been checked by native speakers yet.
- **Proof:** 68 test phrases (`basket/tests/spoken.test.mjs`); persona test (typed phrases read correctly).
- **Lives:** Inline (next to the list), Page.
- **Status:** Proven for typing. **Not yet** for real speech and for a native speaker's check.

### 31. Does it work on a cheap Android phone or slow internet?
- **Asks:** impact judges.
- **Answer:** The pages are light (under 500 KB) and score 100 on Lighthouse's phone test. On fast 3G a full run took about 33 seconds. On slow 3G the shops did not answer in time. It has not been tried on a real phone.
- **Proof:** `00-lighthouse-before.txt`; `00-timing-weight-before.txt`; PER-1.
- **Lives:** Page.
- **Status:** TODO-VERIFY (real phone). **Not yet** on slow 3G.

### 32. Does it work with a screen reader?
- **Asks:** accessibility-minded judges.
- **Answer:** The whole flow works by keyboard in three browsers, and the automatic checker (axe) finds no problems on 26 pages and states. Two things are not announced yet: the text inside an approval card and the chat's replies. No one has tested it with a real screen reader.
- **Proof:** `00-axe-before.txt`; PER-9, PER-10.
- **Lives:** Page.
- **Status:** **Not yet.**

---

## E. Shops

### 33. Does a shop need a computer or a developer?
- **Asks:** shopkeepers; impact judges.
- **Answer:** Today, yes: someone has to write the shop's file and publish the site. The shopkeeper does not need to run a server. A way to join from a phone is not built.
- **Proof:** README, "Publish your shop".
- **Lives:** Shop pages ("For shopkeepers"), Page.
- **Status:** **Not yet.**

### 34. How does a shop keep its prices up to date?
- **Asks:** shopkeepers; investors.
- **Answer:** Today, by editing its file and publishing again. Sending a price update from a phone is not built. This is the first thing to test with a real shop.
- **Proof:** `build.mjs` ("Edit the config"); SUBMISSION.md, "What's next".
- **Lives:** Shop pages, Page.
- **Status:** **Not yet.**

### 35. Who delivers, and who takes the payment?
- **Asks:** shoppers; shopkeepers.
- **Answer:** The shop does both, as it does today. CornerNet never takes an order or money. In this demo the shops are made up, so nothing is charged and nothing is delivered.
- **Proof:** "Place demo order · Demo only: nothing is charged and nothing is delivered" on each shop page.
- **Lives:** Inline (exists on shop pages), Page.
- **Status:** Proven.

### 36. What does it cost a shop?
- **Asks:** shopkeepers.
- **Answer:** CornerNet takes no commission and has no fee. A shop's site is a set of plain files, which many web hosts serve at no charge for a small site.
- **Proof:** No payment code in the project.
- **Lives:** Shop pages, Page.
- **Status:** Proven for "no commission". TODO-VERIFY for hosting cost: owner to confirm the hosting plan and its limits before the site says "free".

### 37. Three shops means three deliveries. Isn't that worse?
- **Asks:** shoppers; investors.
- **Answer:** It can be. In the example all three arrive by 7 pm and only one shop charges a fee (₹20, shown up front). You can also choose "Fewest shops". For a small order one shop may be simpler.
- **Proof:** The Deliveries bar and "What matters most" on the page.
- **Lives:** Page.
- **Status:** Proven as shown. The real cost of three deliveries is untested.

---

## F. Honesty

### 38. Are these real shops and real prices?
- **Asks:** every judge.
- **Answer:** No. The three shops are made up for this demo and the prices are sample prices. The four websites, the agents and the checks are real and live.
- **Proof:** "The three shops · made up for this demo"; "Demo shop · sample prices" on every shop page; the footer.
- **Lives:** Hard 8, Page.
- **Status:** Proven. Changes only if a real shop agrees to be shown.

### 39. Have real people tested it?
- **Asks:** impact judges.
- **Answer:** Not yet. So far it has been tested by scripts in three browsers and at phone sizes, not by shoppers, shopkeepers, a screen-reader user or on a real phone.
- **Proof:** PROGRESS.md ("Still not run: a screen reader, a real voice, a real phone").
- **Lives:** Hard 8 (with 40), Page.
- **Status:** **Not yet.** Depends on the owner's phone tests.

### 40. What doesn't work yet?
- **Asks:** rigour judges.
- **Answer:** Finding shops beyond the three listed; a shopkeeper joining alone; price updates from a phone; real orders and payment; a real-model run on the live site; checks with real voices, a real phone and a screen reader. Also: you must type one sentence to start a run, and very slow connections time out.
- **Proof:** This file; README, "Limits".
- **Lives:** Hard 8, Page.
- **Status:** Proven (it is a list of "not yet").

### 41. What is the "scripted test model"? Is the result faked?
- **Asks:** every judge who sees the label.
- **Answer:** It is a script that plays the AI model's part when no key is connected, so anyone can see a run. It is not AI and the page says so. The prices are not scripted: they come from each shop's own price tool during the run.
- **Proof:** Labels "Scripted test run" on the Best basket and the Data receipt; `basket/scripted-model.js`.
- **Lives:** Inline ("What's different with a real AI key?"), Page.
- **Status:** Proven.

### 42. Why does the clock say Saturday 2 pm?
- **Asks:** anyone who notices it.
- **Answer:** The demo is set to Saturday 2 pm so the example always gives the same delivery slots and the same ₹748. Press "Use live time" to use the real time.
- **Proof:** The header clock.
- **Lives:** Inline (next to the clock), Page.
- **Status:** Proven.

### 43. Where do "many delivery apps take a cut, add fees and keep your list" come from?
- **Asks:** rigour judges.
- **Answer:** It is a general statement about how delivery apps commonly work. We name no app and give no figures for any app.
- **Proof:** None in the repo.
- **Lives:** Page.
- **Status:** TODO-VERIFY. Owner to add a source or soften the line.

---

## G. How the numbers are worked out

### 44. How is ₹66 worked out?
- **Asks:** rigour judges; shoppers.
- **Answer:** Buying from one kirana first and filling the gaps elsewhere costs ₹802 for 8 items (no shop has coriander). The split costs ₹736 for the same 8 items. ₹802 − ₹736 = ₹66. With Green Leaf's mint in place of coriander (₹12) you pay ₹748 for 9 items.
- **Proof:** The two receipts under "The difference"; tests `basket.test.mjs:358-421`; recomputed in `01-numbers.md`.
- **Lives:** Inline ("How is this worked out?"), Page.
- **Status:** Proven.

### 45. Why does a shop show two different amounts (₹128 and ₹140, ₹616 and ₹476)?
- **Asks:** careful readers.
- **Answer:** The first is the shop's quote for everything it was asked about. The second is what you buy there in the best split. Ravi's quoted ₹616 for 5 items but you buy 3 there (₹476). Green Leaf's ₹128 becomes ₹140 with the mint. Daily Bake's ₹112 becomes ₹132 with ₹15 delivery and ₹5 packing.
- **Proof:** "The shops" rows against the three basket cards.
- **Lives:** Inline, Page.
- **Status:** Proven.

### 46. What is "₹45 in fees avoided"?
- **Asks:** careful readers.
- **Answer:** Ravi's charges ₹25 delivery under ₹399 and Green Leaf ₹20 under ₹99. In the best split both orders are large enough for free delivery, so ₹25 + ₹20 = ₹45 is not charged. The assistant's written line for Daily Bake leaves out the ₹5 packing today, so that one line does not add up.
- **Proof:** `01-numbers.md`; NUM-3.
- **Lives:** Inline, Page.
- **Status:** Proven for ₹45. *The written line changes after the fix.*

### 47. What if I don't want the swap (mint for coriander)?
- **Asks:** shoppers.
- **Answer:** The swap is the shop's own suggestion and is shown as a swap, with its price. You can take it out of the cart on the shop's page before you order.
- **Proof:** "Substitutions" on the Best basket; the − button in the shop's cart.
- **Lives:** Page.
- **Status:** Proven.

---

## H. Investor questions

### 48. How would this make money without a commission?
- **Asks:** investors.
- **Answer:** We don't know yet. Nothing is charged today and no way of earning has been tested.
- **Proof:** None.
- **Lives:** Page.
- **Status:** **Not yet.** Owner's answer; I have not invented one.

### 49. What is the riskiest assumption, and how would you test it?
- **Asks:** investors; rigour judges.
- **Answer:** That shopkeepers will keep prices up to date. Most run their shop from a phone, not a website. The test: one lane, five shops, twenty households, two weeks, measuring how stale prices get and whether people come back.
- **Proof:** SUBMISSION.md, "What's next".
- **Lives:** Page.
- **Status:** TODO-VERIFY (owner's plan; not started).

### 50. Why now, and who else is doing this?
- **Asks:** investors.
- **Answer:** Websites can now publish their own agents in a standard way, so a shopper's assistant can ask many small shops directly instead of going through one platform. We have not surveyed who else is building this.
- **Proof:** The challenge's own standard files, which all four sites pass.
- **Lives:** Page.
- **Status:** TODO-VERIFY. Owner to add what they know about others; "why will you win" is left unanswered on purpose.

---

## The eight for the "Hard questions" section

The brief names eight (by its own numbering). In this file they are: **1** (why not a delivery app), **4** (why
agents), **8** (finding shops), **13** (a lying shop), **20** (what a shop sees), **21** (can a shop trick the
assistant), **38** (real shops?), **40** (what doesn't work yet).

Three of the eight are "not yet" answers today (8, 13 in part, 21). That is fine for honesty, but 13 and 21
are worth fixing first so the site can give a stronger true answer.

## TODO-VERIFY list (cannot be proved from the repo)

| # | What needs checking | Who |
| --- | --- | --- |
| 9 | How long it takes a real shop to join | Owner, after the shop visit |
| 17 | The one-line description of ONDC | Owner |
| 21, 22 | Whether a real AI model can be fooled by text in a list or a shop's answer | Owner's key, then a test run |
| 30 | Telugu, Hindi and Kannada words checked by native speakers; real speech | Owner and a native speaker |
| 31 | A real low-cost Android phone | Owner |
| 36 | Hosting cost and limits, before the site says "Free to host" | Owner |
| 43 | A source for the line about delivery apps, or softer words | Owner |
| 49, 50 | The pilot plan and who else is building this | Owner |
