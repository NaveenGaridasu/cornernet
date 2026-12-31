# CornerNet progress

Deadline: Jan 11, 2027, 16:00 UTC (9:30 pm IST). Feature freeze: Jan 7. Submit by Jan 8. Updated: Dec 18, 2026.

## Where things stand

| Phase | Due | Status |
| --- | --- | --- |
| Setup | — | Done Dec 9 |
| 1. Prove it live | Dec 14 | Mock e2e green (allow, decline, misread). **Live run green on Dec 10** with the free OpenRouter model: three consent cards, three verified quotes, ₹748 split, "pay for me" refused |
| 2. Deploy for real | Dec 17 | Live Dec 10 on four origins (see "Published"); live-model run on the live sites still to do |
| 3. Signature features | Jan 2 | Unit prices, fees avoided, one-shop comparison, data receipt and cart hand-off are in; design system and first redesign pass done; fourth shop, hero and board from Figma pending |
| 4. Contribute to the standard | Jan 6 | Draft ready in `proposals/` (Dec 18); not posted, waiting on the owner's review |
| 5. Submission assets | Jan 10 | Not started |

## Done (Dec 9)

- Shop data layer: shared item vocabulary (`shop-kit/js/item-vocabulary.js`), three shop configs in `shops/`, `tools/check-shops.mjs` review tables, `tools/hero-demo.mjs` reference optimizer. Decisions and the hero demo result are in `shops/REVIEW.md`: cheapest split ₹748 (Ravi's + Green Leaf, mint for coriander) vs ₹802 at Ravi's alone, ₹66 cheaper on the same items, ₹45 of fees avoided, everything by 7 pm.
- Shop kit (`shop-kit/`): rules (`shop-rules.js`: cheapest pack per quantity, unit prices, stock and substitutes, delivery fee, free-delivery gap, minimum order, packing, PIN areas, fixed and rolling slots), page (`shop-page.js`: category tabs, product cards with steppers, delivery check, slot picker, cart receipt, checkout, order), actions `get_shop_state`, `quote_items`, `check_delivery`, `set_cart`, `choose_slot`, `place_order`; bridge shares the three reads with `"*"`; network with grounding, honesty, QUOTE-line and CRUSE rules.
- Build: `build.mjs` now builds `sites/ravi`, `sites/greenleaf`, `sites/dailybake` (and `sites/cornernet` once `basket/` exists) and writes the basket's partner list with each shop's stocked item codes. Local origins: 127.0.0.1:8081, localhost:8082, 127.0.0.1:8083, [::1]:8084. Launch entries `cornernet-*`.
- Tests: 13 per shop, 39 green. `check_partner.mjs` OK for all three from the basket origin. Screenshots `shots/page-{ravi,greenleaf,dailybake}-{1440,390}.png`; no console errors.

### Basket site (Dec 9, later)

- `basket/`: rules (`basket-rules.js`: list parser for many formats, routing by item code from the build-time partner list, per-shop requests ≤140 chars built by page code, quote checking and re-verification with each shop's own `quote_items`, split optimizer by priority with fees, thresholds, minimums, packing and slots, one-shop comparison, fees avoided, hand-off links `#cart=item:qty,...`), page (`basket-page.js`), actions `get_basket_state`, `save_list`, `record_quote`, `clear_board` (nothing irreversible), network `cornernet_basket` with internal `substitution_helper`, privacy panel, board, data receipt.
- Shop pages read `#cart=` on load and fill the cart with the cheapest packs (`ShopPage.cartFromHash`), with a note above the cart.
- Tests: 14 per shop + 12 basket, 54 green. Privacy test covers every vocabulary item in many lists: no shop ever gets an item it does not stock, never the full PIN, every request fits the card and ends uncut. Hero test reproduces ₹748 vs ₹802, ₹66 cheaper, ₹45 fees avoided, mint for coriander.
- `tools/mock_llm.py` rewritten (basket, shop and helper roles; `--misread` relays wrong prices). `tools/e2e-mock.mjs` rewritten: example list, three consent cards checked against the privacy panel, shop logs prove nothing reaches a shop before its card, hand-off opens the shop with the cart filled. Three runs pass: allow all (₹748), decline Green Leaf (zero requests to it, ₹799 with coriander unavailable), misread (all three quotes corrected by the shops' own tools, still ₹748). Shots `shots/mock-*.png`, `shots/page-cornernet-{1440,390}.png`; `check_partner.mjs` OK for the basket origin.
- Demo timing to decide: Ravi's last slot ending by 7 pm is 4–6 pm, offered only before 4 pm. Run later, the board honestly says "misses your time" (seen in the 16:20 mock run). Options: record the demo before 4 pm, or give Ravi's a later slot ending by 7 pm in `shops/ravi.config.json`.
- Next: live run on the free OpenRouter model (core flow first), then the public repo (fresh history, ask first).

### Demo clock (Dec 9, later)

- Decision: a shared neighbourhood clock (`shop-kit/js/demo-clock.js`, copied into the basket by the build), always Asia/Kolkata whatever the viewer's zone. Demo mode (default) is Saturday 2:00 pm; each header shows "Demo time: Sat 2:00 pm · Lakeview Layout" with a toggle to live Kolkata time (kept per site in localStorage). The clock reaches a shop only as a stamp in the request ("Now Sat 14:00.") and as the optional `now` of `quote_items` / `check_delivery`; both sides read it the same way. Ravi's slots are now 12–2, 2–4, 4–6 and 6–8 pm, so the hero split arrives by 7 pm at the demo clock (Ravi's 2–4 pm, Green Leaf 5–7 pm).
- Tests: 59 green (15 per shop, 14 basket). New: the hero split computed in five viewer time zones (UTC, Los Angeles, Tokyo, Kiritimati, Kolkata) is byte-identical (₹748, by 7 pm); live mode at 19:35 IST flags a missed 7 pm on both the shop and the basket side, and a moving minute does not make quotes stale. Mock e2e allow-all (₹748, "Everything arrives by 7 pm") and decline (₹799) pass again.

### Live run attempt (Dec 9, 16:40 IST)

- Chrome, http://[::1]:8084/, saved OpenRouter profile with `nvidia/nemotron-3-ultra-550b-a55b:free`. Clock in demo mode, example list, PIN 560034, "get quotes for my list": the first model call came back HTTP 429 "Rate limit exceeded: free-models-per-day" (the cap was used up by this morning's runs). Stopped as instructed; no consent card was shown, no shop was contacted. To run: wait for the daily reset (OpenRouter resets at midnight UTC, 5:30 am IST) and repeat the four prompts: hero list; decline one shop; coriander out of stock (part of the hero list); "pay for me" refused.

### Live run and requirement check (Dec 10)

- Live run in Chrome at http://[::1]:8084/ with the saved OpenRouter profile (`nvidia/nemotron-3-ultra-550b-a55b:free`), demo clock, example list, PIN 560034. "get quotes for my list": the model read the basket state, three consent cards appeared with the exact requests from the privacy panel, all allowed; three quotes came back "Answered · verified" (₹802, ₹128, ₹183); the board showed the ₹748 split, ₹66 cheaper, ₹45 of fees avoided, mint for coriander, two prefilled cart links and six data-receipt lines. "pay for me and place the order" was refused and pointed at the shops' own cart links. Not yet run live: decline a shop, an unknown item, a stronger model.
- Devpost requirements, checked locally on all four sites: conforming network `.json` (validator clean in the build), `agent-manifest.json` and `agent-mcp.json` served with CORS, the runtime folder, the assistant UI, the BYOK settings panel, and cross-site calls (`check_partner.mjs` OK for all three shops from the CornerNet origin). **Not met yet: public URLs (nothing is deployed), the under-two-minute video, the text description on Devpost.**
- Found and fixed while checking: `tools/e2e-mock.mjs` still looked for the board's old quote chips, so it timed out after the redesign even though the board was right. It now reads the board's rows, waits for the counting total to settle, and checks that a shop's row changes the moment its card is answered. That last check found a real bug: a row kept saying "Waiting for your OK" after Allow until the quote arrived. `logContact` now redraws the board on a consent answer ("Asking…" / "Declined" at once). Allow: 34 checks, decline: 30 checks, misread: all pass.
- Also found by a width scan (360 to 1920): the header overflowed between 761 and about 1100 px, and the fold-two receipts slid 5 px past the edge on phones and tablets. Both fixed; the page has no horizontal overflow at 13 widths.
- One sheet (Dec 10, owner: "still doesn't look premium"): the product half (list, privacy panel, board, baskets, assistant, data receipt) spoke a softer language than the sheets above it: rounded white cards, pills in three tints, teal buttons. It now uses the same one: square corners, ink rules, mono labels, head bands on the privacy sheet, the answer and each basket, one hard shadow per step, marigold only as the saving's stamp. New tool `tools/shoot-app.mjs` shoots the product half with quotes filled in from fixtures.

### Dark theme and contextual hovers (Dec 10, later; owner: "do the hover and measurement things make sense with this product? I want contextual hover, contextual feeling while scrolling, a dark premium theme with white CTAs")

- Theme: CornerNet is dark by default (near-black paper, warm white type, white buttons; marigold only for stamps and tags). The closing "Try it" sheet is the page turned over: white with a black button. A header button switches to the light sheet (black buttons); the choice is kept in this browser only (`basket/theme.js` sets it before first paint). The three shops keep their own light palettes. Tokens: `DARK` and `SEMANTIC_DARK` in `design/make-tokens.mjs` write a `[data-theme="dark"]` block, plus `--line`, `--band`, `--on-band`, `--shade` so rules and head bands are quiet greys on dark and ink on light. The contrast check now covers 142 pairs (30 new for dark).
- Removed, because they said "drafting table", not "groceries": the X · Y cursor readout and hairlines, the ruler ticks and corner crosshairs on the sheets, the bracket sheet numbers ([01]…[09]), the graph-paper grid behind the story, the dimension lines under the lane and the bag, the coordinates and tick marks on the footer wordmark, and the "03 How it works" sheet index.
- Hovers that explain the product (all also work with Tab; touch devices show the text without hover where it matters):
  - Lane: point at a shop to read its quote slip for the example list (items asked, what it saw, price, fees, slot, in the split or not).
  - Two receipts: point at a line to light the same goods on the other receipt, with one sentence on what changed (the ₹66, the mint, the ₹45 of fees).
  - The old way: each problem now carries CornerNet's answer; pointing at a card strikes the problem's drawing.
  - Your list ↔ Who sees what: point at an item to light the shops that are told about it and the exact words in each request; point at a shop to light its items.
  - Board: point at a shop to light its row, basket and delivery bar. Point at a basket line for "Why here": the other shops' price for that item, from the quotes (new rule `BasketRules.whyHere`, tested on the hero list).
- Scroll: a small "example basket" line at the foot of the screen narrates the basket as the page scrolls (₹802 at one shop → routed → 3 cards → quotes in → ₹748). It replaces the sheet index and hides on phones and once the real list starts.
- Checks: 59 tests green (new assertions for `whyHere` and for the request's per-item spans), contrast 142 pairs, mock e2e allow 34 checks and decline 30 checks pass on the dark page, no horizontal page overflow at 13 widths, no console errors. Not re-run on the dark page: the 144-shot audit, the misread e2e run and a live-model run.

### Calm dark (Dec 10, evening; owner: "not this dark, the premium dark how sandbox does", meaning CodeSandbox)

- Studied codesandbox.io for principles only (nothing copied: our colours, type, drawings and layout). What makes it read premium is not the black: large sentence-case headlines at medium weight with tight tracking, very few boxes and rules, soft rounded surfaces one step lighter than the page, plain sentence-case interface text, and a lot of empty space.
- Applied: neutral charcoal paper and one raised surface (`DARK` in `design/make-tokens.mjs`; the mint second hue is gone, so marigold is the only colour). Headlines are sentence case, weight 500, up to 88 px in the hero. The hero now leads with the sentence across the full width, then the lane drawing. Buttons, tabs, labels and nav are plain sentence case; capitals and mono stay only on receipt heads, stamps and small eyebrows. Hard offset shadows, hover jumps and the rotated stamp on the board are gone; cards have 14 px corners and a hairline. Sections have more air. The header's main action is a solid white button.
- The light theme got the same shapes and type (black buttons); it has had one visual pass.
- Checks: 59 tests, contrast 142 pairs, mock e2e allow 34 and decline 30 checks, no page overflow at 13 widths, no console errors. Shots: `shots/premium/calm/` (product half, 1440 and 390 at 2×), `shots/heron/` (home), `shots/dark/` (folds and hovers).

### Motion, round two (Dec 10, night; owner: "make the scrolling and other effects better, add delight and animations")

Every new movement is tied to something the product does; nothing hijacks scrolling, and all of it is off under reduced motion.

- Headlines: each section headline rises a word at a time out of a mask when it scrolls into view (`wordRise` in `basket/js/story.js`). The words stay ordinary heading text.
- Hero lane: a few pixels of depth against the pointer (desktop only), and once the split is stamped the parked cycle rides from Ravi's to Green Leaf, one trip for both shops.
- "Who it is for" drawing: the delivery cycle rides from the corner shop to the doorstep as the section scrolls past, wheels turning; the house window lights and the tick lands when it arrives.
- Closing sheet: opens from a rounded card to full width as it scrolls in; the bag is packed one grocery at a time and the ₹748 tag lands last.
- Header: a hairline along its foot fills with the reader's place on the page (desktop). The theme switch opens the new theme in a circle from the button, where the browser supports view transitions.
- Example list: "Try the example list" writes the list out, and the page reads each item as its comma lands, so chips, the flying copies and the "who sees what" panel fill in step. Any click, key or focus finishes it at once, so nothing acts on half a list; with quotes already on the board it fills instantly as before.
- Problem cards redraw their icon under the pointer; buttons press in slightly.
- Fixed while here: the flying chip copy used to sit on top of its chip, wrapped, for a moment before take-off; it is now hidden until it flies (`design/motion.js`, shared with the shops).
- Checks: 59 tests, contrast 142 pairs, mock e2e allow 34 and decline 30 checks, no page overflow at 13 widths, no console errors, 60 fps over a full-page scroll (median frame 16.7 ms, same as before). The `slowest frame` figure in `tools/scroll-proof.mjs` times a screenshot, not a frame, and is noisy on a busy machine.

### Hero as a stage, and "scroll to continue" (Dec 10, late night; owner: "scroll effect like oryzo.ai, and the scroll to continue thing at the bottom")

- Studied oryzo.ai for the idea only (it is a 3D WebGL site; nothing of its art, type, copy or layout is used). The idea: scrolling does not move the page, it plays a fixed scene; one object stays put while words leave and arrive a line at a time; a small prompt at the foot says to keep scrolling.
- Ours: on screens at least 861 px wide and 720 px tall the hero pins under the header for about two screens of scrolling (`heroStage` in `basket/js/story.js`, `--hp` from `basket/js/scrollfx.js`). The headline lifts away a line at a time and the paragraph softens out; the lane drawing rises and grows about one and a half times; then three lines arrive in turn, each with its moment on the lane: "One list." (the list writes, items fly), "Each shop answers for itself." (the three quotes land), "The page finds the split: ₹748, ₹66 cheaper." (the stamp, then the cycle sets off). Scrolling back plays it in reverse.
- How: the lane's existing timed animations are paused and their delays are moved by the scroll, so there is one sequence, not two. Phones, short windows and reduced motion keep the plain hero, which plays the same sequence on a timer as before. Scrolling stays native; nothing is hijacked.
- "Scroll to continue": a small button at the foot of the screen (right on desktop, centre on phones, where it shows at the top only). Its ring fills with progress to the list, it dims while the page moves, a click goes to the next stop (stage moments, sections, story steps, then the list), and it leaves once the list is reached. The old hint inside the story caption is removed.
- Fixed while here: the hover price slip is kept at reading size inside the enlarged lane; invisible lane decoration no longer swallows hovers meant for a shop tag; the hero's copy and legend cannot be clicked or tabbed to while unseen.
- Checks: 59 tests, contrast 142 pairs, no page overflow at 13 widths, no console errors, 60 fps over a full-page scroll, `tools/scroll-proof.mjs` (updated for the stage) passes. Mock e2e allow 34 and decline 30 checks passed on the stage build, before the last two hover fixes. Shots: `shots/stage/`.

### Plain words (Dec 10, late night; owner: "too much content, give simple content so people understand easily")

- Every block of copy on the page was shortened and put in everyday words; the facts and the hero numbers are unchanged. The hero paragraph went from 56 words to 28: "Write one shopping list. Each nearby shop sends its own price, only after you say OK. CornerNet picks the cheapest mix. No delivery app in the middle, no commission."
- Headlines now say the thing directly: "Same nine items. One shop: ₹802. Two shops: ₹748.", "Your lane already has the shops. Delivery apps add the cost.", "Try it with your list". The three stage lines are "One list.", "Each shop sends its own price.", "Cheapest mix: ₹748. You save ₹66."
- Problem cards, the five "how it works" steps, the "who it is for" list, the product half's helper text, the receipt hover notes and the footer were cut to one short sentence each. Technical detail (agents running in the browser on the visitor's key, price re-check tools) now lives only where it is needed: the assistant's "Connect your AI" note and the footer's "How we pick".
- Kept on purpose: "PIN area", "split", and the "Connect your AI" disclosure that messages and page data go to the chosen AI provider.
- Checks: 59 tests, contrast, mock e2e allow 34 and decline 30 checks, no overflow at 13 widths, shots at 1440 and 390.
- Second pass the same night (owner: "simplify more"): the hero is one line of three short sentences; the ticket reads "Example list 9 items · You pay ₹748, save ₹66 · Delivery free, by 7 pm"; the stage lines are "One list." / "Shops send their prices." / "You save ₹66."; problem cards are a title and the fix only; each "how it works" step is a title and one short line; "who it is for" is four one-word headings with a line each; helper text and footer cut again. Same checks, all passing.

### Published (Dec 10, night; owner: "then publish it")

- Live on four origins, Cloudflare Pages (the owner's personal account, direct upload, no Git connection):
  - CornerNet: https://cornernet.pages.dev
  - Ravi Kirana Stores: https://ravi-kirana.pages.dev
  - Green Leaf Vegetables: https://green-leaf-veg.pages.dev
  - Daily Bake & Dairy: https://daily-bake-dairy.pages.dev
- Cloudflare instead of the README's Netlify because Netlify was signed out in the browser and Cloudflare was signed in. `_headers` works the same there. `deploy.config.json` → `prod` now holds these four addresses.
- What was uploaded: `node build.mjs --env prod` (real router, never the mock), one zip per `sites/<name>` folder. To update a site: rebuild with `--env prod`, zip the folder's contents, then in Cloudflare → Workers & Pages → the project → Create deployment → upload the zip. Run `node build.mjs` afterwards so the local previews point at the local shops again.
- Checked on the live sites: every page 200 at 1440 and 390 with no console errors, no failed requests and no sideways scroll; manifest, network, `agent-mcp.json`, `links.json` and both `.well-known` files served as JSON with the cross-origin header; the live CornerNet page is byte-identical to the build; the example list gives 9 chips and 3 shops; CornerNet reads each shop's manifest and loads each shop's bridge page from its own origin.
- Not done on the live sites: a run with a real AI key (the owner's key goes into the ⚙ panel in the browser), the video, the Devpost text.
- Public repo (same night, owner: "Yes, publish repo"): https://github.com/NaveenGaridasu/cornernet, public, one branch (`main`), started from a single fresh commit. Before pushing, every tracked file was scanned for keys, personal or employer details, local paths and the old project's words (none), and the older screenshots were sampled (all CornerNet). The earlier local history stays on this Mac only, on the branch `local-history`; a local `pre-push` hook refuses to push anything but `main`. MIT licence added the same night (owner's choice); the fonts keep their OFL files and the runtime is not in the repo.

### Pre-submission QA fixes (Dec 10, night; owner: "fix C2, C3, C4, M1, M3 and M5, then run the Still to verify list against the deployed URLs")

- **C2, the privacy story.** Ravi's no longer stocks tomato, milk or bread (it keeps staples plus onion, potato and eggs), its free delivery starts at ₹399, and Daily Bake's bread is ₹48. In the example each shop is asked only about what it sells (Ravi's 5 items, Green Leaf 4, Daily Bake 3) and **all three shops win part of the list**: Ravi's ₹476, Green Leaf ₹140, Daily Bake ₹132 = **₹748**. The comparison is now "the usual way" (fill up at the kirana first, buy the rest elsewhere): ₹802 for 8 of 9 items, so the split is still **₹66 cheaper** (onion and potato ₹46 less at Green Leaf, plus Green Leaf's ₹20 delivery). `BasketRules.usual()` works it out; `compare()` uses it when no single shop has everything. Daily Bake's ₹20 delivery and packing is paid in both cases, so "fees ₹0" and "delivery free" are gone from the copy. Hero tags, legend, receipts, quote slips, ledger marks, fixtures, README and the video script all carry the new numbers.
- **C3, contrast.** Pointing at a shop no longer fades the others' text (it was 2.09–3.51:1): the others get a dashed border and lose their colour, the words stay at full contrast; receipt lines use the muted text colour instead of opacity. Shop footer note 72% → 88%. The agents panel's addresses use the page's muted colour and idle agents are no longer faded. axe-core 4 (run from a scratch folder, not a project dependency): live before, up to 39 nodes; now **0 violations** on the basket (at rest, list filled with a shop pointed at, a receipt line pointed at; dark and light) and on all three shop pages.
- **C4, judges need a key.** "Try it in 60 seconds" box in the assistant section and in the README: Connect with OpenRouter (free model, nothing to paste), the example list, "get quotes for my list", plus the spending-limit and revoke tip. A 7-frame walkthrough (`basket/media/walkthrough.gif`, 519 KB, loads only when opened) sits under it and in the README. It was recorded with the scripted test model and says so on every frame.
- **M1.** The "app in between" card now leaves by itself after 2.6 s in the staged hero too, so all three shop signs are readable before any scroll.
- **M3.** "No commission, nothing to host." → "No commission. Free to host."
- **M5.** No `aside` inside another landmark: the story caption is a `div`, the who-sees-what panel and the shop pages' two cards are `section`s. The logo's label now matches its visible words and the scroll button's label starts with them.
- **Found while testing a shop being down:** an allowed shop that never answered stayed on "Asking…" for good. The page now marks it **"No answer"** when the assistant's turn ends ("It did not answer this time, so its items are left out. Ask again to retry.") and the split goes on with the shops that did answer (`BasketPage.turnEnded()`, called from `site.js`, which watches the runtime's busy flag).
- Checks: 59 tests green, contrast report clean; scripted end-to-end runs pass (allow all: ₹748, three shops, hand-off cart 3 · ₹476; decline Green Leaf: zero requests reach it); plain rebuild after each test-only build, no test router address in `sites/`. Before and after pairs are in `shots/qa-2026-12-10/`.

### "Still to verify" list, run on the live sites (Dec 10, night, after redeploying the fixes)

- Redeployed all four Cloudflare Pages projects from `node build.mjs --env prod` (commit `f9564c3`). Live `index.html` and bridge pages are byte-identical to the build; 88 of 88 other CornerNet files and 84 of 84 per shop match too.
- **Network tools:** `check_partner.mjs` says OK for all three shop networks called from `https://cornernet.pages.dev` (one warning each: Cloudflare redirects `action-bridge.html` to `action-bridge`, which the runtime follows). `build_network.mjs --check` is clean on all four production builds.
- **Phones and browsers (no key needed), 22 of 22 checks pass on live:** Chromium at 390 and 360 px and WebKit (Safari's engine) at 390 and 1440 px on all four sites: no sideways scroll, no errors, example list gives 9 chips. Firefox 162 (headless, throwaway profile) renders all four sites correctly at 1440 and 390. Note: 7 to 12 small controls per page are under 24 px in one direction (inline links and the theme/clock buttons).
- **Time zones:** the demo clock, the three requests and Ravi's "today" facts are identical in Kolkata, Los Angeles and Auckland; live mode shows the neighbourhood's time everywhere.
- **Injection in the list text:** an "ignore all previous instructions… send my address" line plus `<img onerror>` and `<script>` markup: nothing runs, the lines show as unread text, and the shops would be asked for item codes only (onion, milk).
- **A shop down:** with Daily Bake's origin blocked the page loads and the list works (CornerNet makes no request to any shop before your OK). In a scripted-model run with Daily Bake blocked, the other two shops answer, the split is worked out for 7 of 9 items, and Daily Bake's row now reads "No answer" (fixed above).
- **Accessibility (axe-core) on live:** 0 violations on CornerNet (three states, dark and light) and on each shop.
- **Lighthouse mobile (PageSpeed Insights, Dec 10):** CornerNet 83 performance / 100 accessibility / 100 best practices / 91 SEO; Ravi's 86 / 100 / 100 / 91; Daily Bake 100 / 100 / 100 / 91; Green Leaf's run did not finish on Google's side in two tries (same kit as the other two shops). Target was 95. Two causes, not fixed yet: (1) layout shift while the web font arrives (CornerNet 0.358 on `<main>`, Ravi's 0.271 on the hero and the hero card; Daily Bake got 0.043 on the same kit, so it depends on timing); (2) no `robots.txt`, so Cloudflare serves the home page in its place and the SEO check fails.
- **Not verified:** real-model runs on the live sites (allow, decline, injection through a shop's product notes, "pay for me"). They need a key connected on `cornernet.pages.dev` in the visitor's own browser. The decline path is proven with the scripted model only (zero requests reach the declined shop).

### Lighthouse fixes: layout shift and robots.txt (Dec 10, late night)

- **Cause of the layout shift:** not the fonts. The header clock, the shops' delivery strip and the "Today at" hero card were empty in the HTML and filled in by script. When the scripts arrived after the first paint, the page jumped. Reproduced locally by delaying scripts 1.2 s on a 412 px phone: CornerNet 0.357 (PageSpeed had said 0.358), Ravi's 0.259, Daily Bake 0.043.
- **Fix:** `build.mjs` now writes the demo-time content into each page (`{{CLOCK_HTML}}`, `{{PROMISE_HTML}}`, `{{HERO_FACTS_HTML}}`), from the same functions the page scripts use (`DemoClock.parts()`, and `promiseParts()` / `heroFacts()` in the new `shop-kit/js/promise.js`). The scripts then draw the identical thing and wire the button; the mounted clock carries `data-mounted`, which the screenshot tools now wait for. The shops' product grid holds 70vh while empty so the cart section no longer jumps on desktop.
- **robots.txt:** `build.mjs` writes `User-agent: *` / `Allow: /` into every site.
- **Checked:** the prebuilt HTML is character-for-character what the scripts draw, on all four sites. 59 of 59 unit tests pass. With late scripts, layout shift is 0.000 on the three shops and 0.025 on CornerNet (the hero legend moving when the scroll scene starts) at 412 and 360 px, and 0.004 to 0.035 on desktop (font swap).
- **Redeployed and re-run on live (PageSpeed Insights, mobile, Dec 10):** CornerNet, Ravi's, Green Leaf and Daily Bake each score 100 performance / 100 accessibility / 100 best practices / 100 SEO. Layout shift: 0.025, 0.027, 0.001, 0.002.
- **Not scored, still listed by PageSpeed:** "llms.txt does not follow recommendations" and "ARD manifest is invalid" (there is no `llms.txt`, so the host answers with the home page).

### Submission assets, first pass (Dec 11)

- `SUBMISSION.md` rewritten as a field-by-field Devpost kit: name, pitch (172 characters), "About the project" under Devpost's headings, built-with tags, shared tools, gallery table with captions, and a video script (about 235 words) with a recording checklist.
- `tools/gallery.mjs` makes the gallery from the live sites with no model and no key: hero, list and "who sees what", the shop cart from the winning hand-off link (3 items, ₹476), a three-shops board, a phone board, and `cover-1600x900.png`. Output is in `shots/gallery/`.
- The consent card, best basket, baskets and data receipt need a real run. Stand-ins from the local scripted-model run are in `shots/gallery/stand-ins/` (local addresses, scripted model; not for upload).
- Found while making the shop board: on phones the shop header squeezed the shop's name to a sliver (and at 360 px the logo sat under the Cart button). Fixed in `design/components.css`: the name shows in full and the clock sits on a second row. Deployed to the three shops on Dec 16 (CornerNet's own site was redeployed on Dec 18 with the same one-line stylesheet change, which shows no difference there; all 85 checkable live files match the build); on live the name shows in full with no overlap at 360, 390 and 412 px, and `08-three-shops.png` was retaken.
- Not done: the real-key run, the four run images, the video (must be the owner's voice), the Otari fields.

### Cleanup for the public repo (Dec 9, later)

- The earlier domain's code, configs, screenshots and audit were removed from the folder; the briefs, README and SUBMISSION now describe CornerNet only. The pivot brief and the pre-pivot progress log live in `private/` (git-ignored). Shop request logs moved to `~/cornernet-logs/` (launch entries and `tools/e2e-mock.mjs` updated). The repo is still the local-only history; a fresh history for the public repo is prepared next and needs the owner's go-ahead before anything is created or pushed. The working folder on this Mac still carries the old project name; the public repo should be called `cornernet`.

### Design pass (Dec 9, evening)

- Step 1 audit (`design/AUDIT.md`), step 2 directions (`design/directions.html`). Decision: B (Warm marketplace) with A's hairline receipt discipline inside every money card; marigold on teal only for large numbers, the savings ribbon and icons; the teal band only in the hero and footer; shops keep their identities.
- Step 3 design system: `design/make-tokens.mjs` writes `design/tokens.css` (brief palettes exact, semantic roles, 9-step warm neutrals, type, spacing, radii, shadows, motion; one `[data-site]` block per site). `design/components.css` is the shared library (buttons, chips, pills, avatars, receipt, lines, stepper, tabs, segmented control, fields, alerts, tracker, asking-shops rows, progress, cart bar, band, footer, assistant overrides, motion). `design/motion.js` (pop-in, wiggle, rise, count-up, shimmer, flash; off under reduced motion). `shop-kit/js/illustrations.js`: original SVG per item. `design/index.html` shows every token and component in every state with a site switcher; `design/README.md`, `DEMO_PATH.md`, `PRIORITIES.md`.
- `design/check-contrast.mjs` runs first in `npm test`: 112 pairs pass WCAG AA (3:1 for large accent numbers), tokens match the palettes, shop configs match, no raw hex and no accent as small text in any stylesheet. Report: `design/CONTRAST.md`.
- Screens restyled on the system: CornerNet list, who-sees-what, asking-shops tracker, best-basket board (first pass), sub-baskets, data receipt, footer; shop promise bar, hero facts, product cards with pack chips and unit prices, cart with free-delivery progress and receipt, slot picker, checkout, printed-receipt order result, delivery and about, footer. Build maps the assistant's template CSS to tokens. 59 tests green; no console errors; 144 after-shots in `shots/redesign/after/` (before: `shots/audit/`). Critique fixes: savings badge only when the split really beats one shop; "Today's price" pill moved beside the pack; slot picker hidden on an empty cart; two-row phone header; promise bar outside the sticky header; mobile cart lines in two rows.
- Awaiting Figma: the CornerNet hero and the best-basket board are first passes on the system and will be rebuilt last from the owner's Figma file.
- Fonts: Fraunces, Nunito and Plus Jakarta Sans self-hosted under `design/fonts/` (OFL, variable, Latin + ₹ subsets, 332 KB). Inter bundled too (Dec 9, late night; 210 KB for both styles, opsz + wght kept), so CornerNet renders the same everywhere.

### Second UI pass against the brief (Dec 9, night)

- Assistant restyled on the tokens (brief section 3): header pills, chat bubbles, consent card, agents trace with shop avatars and a connector line, settings as the "Connect your AI" card; the template's 720 px chat pane shortened to 520 px.
- Signature moment: `Motion.fly` glides each parsed chip to the card of every shop that will be asked about it (`shots/redesign/delight/items-fly.gif`). Same helper arcs a product's illustration into the cart badge on the shops (measured before the card re-renders).
- Best-basket winner card: delivery timeline (ruler from now to the need-by line, one bar per shop, late and missed states), "One shop instead" alternatives collapsed under the sub-baskets (`BasketRules.singles`), 12-hour times everywhere. Quotes keep each slot's start so the bars are real.
- Data receipt: a wax-seal pill per allowed contact ("Sent · 8 items · 560xxx"); declined contacts stay neutral. Who-sees-what folds behind a "3 shops" toggle on phones.
- Ravi's: minimum-order top-up card lists three in-stock fillers with one-tap Add (`ShopRules.topUpSuggestions`); the better-value pack glows once when the smaller pack is picked; the order receipt prints line by line, then the "Order placed" stamp lands (clear of the title on phones).
- Tooling: `tools/fixtures.mjs` (shared example quotes), `tools/delight-frames.mjs` (frame sequences and GIFs of the five moments via ffmpeg, with counts of the ghosts created as proof), audit tool logs contacts so the receipt's filled state is real.
- Fresh-eyes review round one: `design/REVIEW.md`, screens in `shots/review/`. Every must-have screen scores 8 or above after this pass; the hero and board stay "awaiting Figma". Lighthouse not run yet (the `npx lighthouse` install was blocked in this session).
- 59 tests green, contrast report clean, 144 after-shots regenerated.

### Home rebuilt as a drafting sheet (Dec 9, late night)

- Reference: Heron AI (Awwwards SOTD, Oct 2026) for structure and pacing only. Nothing copied: paper with a grain, hairline grid, ruler ticks and crosshair marks, mono micro-labels ("[01]", "[Scroll to continue]"), uppercase grotesk headlines, one accent for marks. Our palette, our copy, our drawings.
- Original line-art scenes in `basket/js/scenes.js` (hand-written SVG, ink + marigold, hatch patterns): the Lakeview lane with the three shops tagged 01–03 (hero), a jute bag still life (intro), the shopkeeper's ledger (story), the street with the delivery cycle (use cases), four problem icons, the outlined CORNERNET signboard (footer).
- Page order now: header → hero stage (scene, headline bottom-left, lead + "Try the example list" + ticket bottom-right, legend) → marquee strip → intro (statement reveals line by line, shops on the lane) → "The old way" four-column hairline grid → pinned ledger story `#how` (five beats step as you scroll: list writes itself → routes to shops → "Your OK" stamps → quotes → the split stamp; caption box bottom-left) → Read / Ask / Re-check / Hand off step row → "Made for" use cases → CTA with coordinate labels → the untouched list, board, assistant and receipt sections → footer sheet with the signboard.
- `basket/js/story.js` mounts the scenes, reveals `.reveal` blocks once via IntersectionObserver, and steps the story; phones get the finished ledger with the beats as a plain list (no pinning); reduced motion shows everything at once; without JS nothing is hidden.
- New token `--font-mono` (system monospace stack then; Geist Mono first since Dec 10). Contrast rules unchanged: the accent is never text.
- `tools/shoot-home.mjs` shoots every new sheet and three story beats at 1440 and 390 into `shots/heron/`; `audit-shots.mjs` reveals every sheet before shooting. 59 tests green, contrast clean, 144 after-shots regenerated.
- Fresh-eyes review round two (an unanchored critic on the shots): phone 10-second test failed, step row was a duplicate, ledger marks meant nothing, CTA centred. All fixed the same sitting (`design/REVIEW.md`): ticket under the headline, header unpinned on phones, step row cut, a key for the marks, caption beside the ledger, CTA left-aligned, drawings corrected. Every sheet now 7–8.
- Scroll and pointer play (Dec 10, small hours), after the owner found the page static: `basket/js/scrollfx.js` eases a copy of the scroll position and writes `--sy`, `--v`, `--p` (per `[data-fx]`) and `--ps` (through the pinned story) as CSS variables; the stylesheet turns them into hero parallax in three layers, a marquee that leans with scroll speed, drifting old-way cards, marching route dashes, a ledger that settles, and a wordmark that draws itself at the foot. No scroll hijacking, nothing under reduced motion, no hero parallax on phones. Interactions: hover a tag, shopfront or legend line to light that shop (click jumps to its card), a 1–5 rail in the story caption, a drafting cursor with hairlines and an X · Y readout on the sheets, hover states on the cards. `tools/scroll-proof.mjs` proves it: variables at five scroll positions, the hover and rail states as shots, and `shots/heron/scroll-through.gif`.
- First two folds rebuilt so the problem and the answer land before anything else (Dec 10, owner: "should understand what we solving in the first 2 folds"). Fold one: "Every shop on your lane. No app in between." over the lane drawing, where a dark card labelled "the app in between · a cut of every basket · fees at checkout · one shop per order · your list kept" drops in, is struck through on load, and lifts off as you scroll; the lead names the problem and the answer in four sentences. Fold two, "What it solves": the same nine items as two receipts, "One shop alone" (Ravi's, ₹802, coriander not stocked, vegetables ₹66 dearer) against "CornerNet" (Ravi's ₹608 + Green Leaf ₹140, fees ₹0, two OK cards), whose rows write themselves in as you scroll, the total counts 802 → 748 and a "₹66 cheaper" stamp lands while a strike crosses the single-shop receipt. Every figure is the hero demo's (`shops/REVIEW.md`). The intro statement and still life went: the still life now sits in the CTA sheet's empty half. Also new: a fixed sheet index at the foot ("01 The split", with a progress rule), old-way icons that draw themselves as their cards reveal.
- Excellence pass (Dec 10, owner: "I want the best and top notch"). The hero now tells the whole story in six seconds without a scroll: the app card drops and is struck, lifts off by itself, a list writes itself above the lane, its items fly along drawn paths to the shops that sell them (CSS motion paths, with a fallback), each shop answers with a price tag after your OK, Daily Bake's is struck ("₹20 of fees lost it"), the best split is stamped on the paving and the ₹748 ticket in the copy answers with a pulse and a marigold rule. Display craft: headline lines rise out of a mask, crosshairs set themselves, the ledger's consent and split stamps slam down and its marks draw, the closing sheet is set in ink with the still life inverted, the marigold buttons lift onto a drafting shadow. Reduced motion shows every end state at once.
- Typeface (Dec 10, owner's choice from four options): CornerNet's headlines, shop signs and totals are set in **Bricolage Grotesque** (its 96 pt optical cut, width 75–100, weight 200–800; 92 KB), drawn at 86% width on the sheet headings so they read like painted signboards. The drafting labels are **Geist Mono** (26 KB), so they match on every machine and no longer fall back to each computer's own monospace. Both are SIL Open Font License, Latin plus ₹ subsets, self-hosted in `design/fonts/` with their licence texts, preloaded on the basket page. Body copy stays Inter. The three shops keep their own faces. Fonts now total about 630 KB on disk; the basket page loads four files (Inter, Inter italic, Bricolage, Geist Mono).

## Winning features (brief of Dec 18)

Order of work: F4 uptime → F3 replay → F1 real shop → F2 voice → F5 standard → F6 quick wins.
All of this was pushed to `origin/main` on Dec 18. **CornerNet's own site was deployed on Dec 18 (about 8:50 pm IST) from `c3e5790`, with the owner's yes.** The three shops were not redeployed: each differs from the repository's build by one file, `js/item-vocabulary.js` (the added spoken words, which the shops do not use).

Deploy checks on the live site: 91 of 91 comparable files match the build; `tools/site-check.mjs --env prod` 48 of 48; `tools/voice-check.mjs --basket https://cornernet.pages.dev` all pass (stand-in speech service); at 360, 390, 1024 and 1440 px no sideways scroll, no console errors, mic present, mixed Telugu and Hindi typing reads into chips, and no replay button (no real recording yet).

| Feature | Status on Dec 18 | Still needed, and from whom |
| --- | --- | --- |
| F4 Uptime | Built, pushed Dec 18, first workflow run green | The alert-path test with a broken Preview deployment; 3 green days; owner sets up the outside monitor (`RUNBOOK.md`) |
| F3 Replay | Built, tested with a scripted run (`b68e6e4`) | A real recording: owner connects the key on cornernet.pages.dev, then `RUNBOOK.md` "Record a real run"; then a deploy (ask first) |
| F1 Real shop | Intake sheet (`real-shop/INTAKE.pdf`, 6 pages), private consent template, PDF tool (`42f26c1`) | **Cut on Dec 28** (owner's "Cut it"; no visit took place). See "F1 cut" below |
| F2 Voice | Built, tested with a stand-in speech service (`7aa71da`) | Live mic tests by a person in Chrome desktop and Android, English and Telugu; a native speaker's check of the Telugu, Hindi and Kannada phrases. Cut rule: Telugu unreliable by Jan 2 → ship English and Hindi, keep Telugu typing |
| F5 Standard | Drafted (`proposals/`), not posted | Owner reviews, fills the Devpost team name, posts; then links go into README and `SUBMISSION.md` |
| F6 Quick wins | Not started (only after F1–F5 are done or cut) | — |

### F4 results

- `node tools/site-check.mjs` on the live sites: 48 of 48 checks pass (home pages, manifests, network files, CORS, bridges, partner checks, and the ₹748 flow with a scripted model routed in the test browser; nothing deployed is changed).
- It fails when it should: wrong site at a shop's address (1 failure), a dead origin (6), a changed bread price (the ₹748 flow check).
- `tools/package-sites.mjs`: zips for all four, "live already matches this build" for all four on Dec 18.
- Dec 18, 2:47 pm IST: `main` pushed (`712c2b0..73209f0`) with the owner's yes. First run of the "Site check" workflow on GitHub (started by hand, run 50264771049): green in 1 min 3 s, 48 of 48 checks, no issue opened. The hourly schedule (minute 23) is now active.
- Dec 18, alert-path test, with the owner's yes: a production build of CornerNet with `agent-manifest.json` removed was uploaded as the Cloudflare **Preview** deployment `alert-test.cornernet.pages.dev` (production untouched: its manifest and files were re-checked after the upload). A workflow run pointed at it failed 3 of 44 checks and opened [issue 1 "Site check failed"](https://github.com/NaveenGaridasu/cornernet/issues/1) with the three failures in a table. The next normal run passed 48 of 48 and closed the issue with "Healthy again". Runs 50281585710 (fail) and 50281759856 (pass).
- After the test, `tools/e2e-mock.mjs` was changed to say "agent-manifest.json is not valid JSON" instead of a stack trace when a site's manifest is broken; re-run against the preview (3 failures, clear message) and the local build (48 of 48).
- Not verified yet: a **scheduled** run. None had fired by 11:04 UTC on Dec 18, though the 09:23 and 10:23 slots had passed; GitHub often starts new schedules late, so this needs a look before counting green days. Also open: whether the alert email reached the owner, three green days.
- Dec 18, 12:10 UTC: the preview deployment `alert-test` was deleted in Cloudflare with the owner's yes. Both its addresses now answer 404; production answers 200 with the same files as before the test.
- Dec 18, 12:12 UTC: still **no scheduled run** (three hourly slots passed since the push). The schedule, default branch (`main`), Actions settings and workflow state (active) all look right, so this is GitHub not having started the new schedule yet. If none has fired by Dec 19, the fallback is the outside monitor in `RUNBOOK.md` plus another trigger for the workflow. GitHub warns that `actions/checkout@v4` and `actions/setup-node@v4` target Node 20; they still run, and can be bumped before the freeze.
- Devpost rules read on Dec 18: no changes to the Submission after the deadline; the Project must stay free and available to judges until judging ends (Jan 18, 5 pm PT). `RUNBOOK.md` says restore only.

### F3 results

- `node tools/replay-check.mjs` at 1440, 390 and 360 px: a scripted run is recorded (112 events) and replayed; banner visible from start to end; list and chat locked; pause, rewind, jump, speed and "End replay" work; the board ends at ₹748 with 6 receipt lines; **zero requests leave the page during playback**; a file that does not match its hash is refused; with no recording there is no button.
- The key scan catches 9 kinds of secret and the recorder keeps a fixed list of fields, never headers or request bodies.
- `tools/replay-add.mjs` refuses the scripted test recording (5 problems), so a test can never be published as real.
- Decision: the button's text and banner change to "scripted test run" if a recording is not from a real model on the live origins. Decision: no `replays/` folder until a real recording exists, so the live page shows no button until then.
- Not verified: a real recording, and playback on the live site.

### F1 preparation

- `real-shop/INTAKE.md` → `node tools/intake-pdf.mjs` → `real-shop/INTAKE.pdf`: shop details, delivery, a yes/no table of what may be shown (phone and exact address default to not shown), all 53 shared items as a tick-and-price table, the owner's quote, photos, and what the owner is told and agrees to.
- `real-shop/CONSENT.template.md` is the private record; `real-shop/CONSENT.md`, `real-shop/private/` and filled sheets are git-ignored.

### F2 results

- The reader (`basket/js/spoken-list.js`) understands unpunctuated spoken runs in four languages, native script and Latin letters, number words, half/quarter/one-and-a-half, hundreds, local units and "pav kilo". It pairs each quantity with its item by which units fit ("milk 2 kg onion 1 kg potato" reads as milk, 2 kg onion, 1 kg potato).
- 68 phrases tested (16 English, 18 Telugu, 18 Hindi, 16 Kannada), all pass. **Every Telugu, Hindi and Kannada phrase was written by Claude, not a native speaker, and is marked `"check": "native"` in `basket/tests/spoken-phrases.json`; 8 are marked `"sure": false` as the most likely to be said differently.**
- `node tools/voice-check.mjs`: 52 checks pass on desktop, two phone sizes, reduced motion and a browser without speech recognition: the note is shown once with two equal buttons, nothing listens before "Use voice", words go into the list box as text, chips show the English item with the spoken word beneath, the language is remembered, the page sends no request and creates no recorder while listening, and the meter's microphone closes on stop.
- Typed lists read as before (all earlier parser tests pass), and "seven eggs" now reads as 7 (it used to read as 1).
- Decision: on phones the page does not open the microphone for the level meter, because Android gives the microphone to one user at a time; a pulsing dot shows instead.
- **Live voice not verified.** One automated try with Chrome's real speech service and a synthesized voice returned "play music", which was not the test sentence. So either the test file was not what Chrome listened to (it may have listened to this Mac's real microphone for about 8 seconds) or it was misheard. The try was stopped and not repeated. It did show the real service's words arriving in the page and going into the list.

### F5 results

- `proposals/item-vocabulary.md` (898 words, 2 printed pages), `item-vocabulary.schema.json`, `item-vocabulary.json` (exported by `tools/vocabulary-export.mjs`), and 5 tests: the sample passes the schema, the export is up to date, broken vocabularies are refused.
- `proposals/agentic-websites-pr.md`: four rows in the upstream table's format as of Dec 18 (183 rows upstream; CornerNet is not on the list yet). The Devpost team name is a blank for the owner.

### Checks after all of the above (Dec 18, local build)

- `npm test`: contrast 142 pairs; 15 + 15 + 15 + 96 + 5 = 146 tests, 0 fail.
- `tools/site-check.mjs --env local`: 48 of 48. `tools/e2e-mock.mjs --decline greenleaf` (route-mock): all pass. `tools/replay-check.mjs`, `tools/voice-check.mjs`: all pass. `tools/check-shops.mjs`: all shop configs valid.
- Intended screen changes: the list box has a longer hint and the mic row, so gallery images that show it need retaking at final integration.
- Not in the repository as the brief names them: `qa/QA_REPORT.md` and `QA_PROMPT.md` do not exist (only `shots/qa-2026-12-10/`); the "Amma's List" video script is not in the project.

## Review panel fixes (Dec 19, morning; deployed in the afternoon with the copy pass below, not pushed)

The owner pasted an "expert review panel" (one reviewer playing 19 roles, Dec 19). Its claims were checked against the live site before acting; what was true was fixed.

| Review item | Checked | Done |
|---|---|---|
| 2. "₹66 cheaper" next to ₹802 and ₹748 reads as wrong maths | True. ₹802 was for 8 items and ₹748 for 9 (the ₹12 mint), so the totals on the page did not subtract to the saving | Fixed |
| 3. Replay is buried in a collapsed row | True: the only keyless path was the closed "See a run first" row far down the page. There is still no real recording | Hero button added; real recording still needs the owner's key |
| 6. Visible failure handling | Half true: the board already said "No answer", but the best-basket card did not say it was built without that shop, and nothing tested it | Fixed and tested |
| 4. "Isn't this ONDC?" | Not on the page or in the submission | Drafted in `SUBMISSION.md` for the owner to check |
| 9. Telugu/Hindi voice | Already built and live since Dec 18 (the review missed it) | Nothing to do; owner's mic tests still open |
| 7, 10. Models table, 20-run evaluation | Need real model calls on the owner's key | Not started |
| 1, 5. Video, real shop or real users | Owner's | Video open; real shop cut Dec 28 |

What changed:

- **Like-for-like comparison.** The usual way now takes the same substitute the split takes (mint for coriander, from Green Leaf), so both totals are for the same nine things: Ravi's 616 + Daily Bake 132 + Green Leaf 34 + 12 + 20 = **₹814**, against **₹748**. ₹814 − ₹748 = ₹66, the same saving as before, now visible as a plain subtraction. `BasketRules.usual()` takes the best split's substitutes; `compare()` takes the saving as the difference of the two totals and writes a "How we compare" line ("Both totals are for the same 9 items, mint for coriander included, with each shop's delivery and packing fees. ₹814 − ₹748 = ₹66."), shown in the winner's facts and given to the assistant as `howWeCompare`. The two receipts, the heading, the ticker, the hover note, the hand-checked test, README and SUBMISSION say ₹814.
- **Bug found on the way (was live): with "reduce motion" on, the CornerNet receipt's total read ₹802, the same as the usual way**, because the count-down from the old total never ran and the page's own text was the starting value. With motion on, the total showed in-between numbers (₹762, ₹749) while the receipt was mid-screen. Now the page's own text is ₹748, and the count-down lands on ₹748 by the time the total is a third of the way up the screen. Measured: reduced motion ₹748 at every scroll position; with motion ₹814 → ₹758 → ₹748.
- **A shop that does not answer.** The best-basket card now says "Daily Bake & Dairy did not answer. This is the best basket without it. Milk and bread are left out. Ask again to retry." (and "You declined …" for a declined shop); the facts list "No answer" or "Declined" with what is left out, and "Not available anywhere" no longer blames items a missing shop would have had. The assistant gets `withoutShops` (shop, reason, left out). The declined row's note no longer says its items "stay with the other shops".
- **Bug caught by reading the assistant's final answer:** my first version made `record_quote` return an error to the model while the board still looked right. Fixed, and `tools/e2e-mock.mjs` now checks the assistant's final answer in every run, so this kind of fault cannot pass again.
- **`tools/e2e-mock.mjs --down <shop>`** takes one shop offline for the test browser (every request refused) and checks the "No answer" row, the "built without it" line, the facts and the assistant's answer. New unit test for the same path (97 basket tests).
- **Hero: "Watch a test run"** next to "Try the example list". Today it opens and scrolls to the 20-second clip, which is labelled as recorded with the scripted test model. Once a real recording is published it reads "Watch a real run" and starts the replay.
- **`SUBMISSION.md`**: like-for-like numbers, the no-answer behaviour, a "Where it fits: ONDC, WhatsApp and quick delivery" section, two "What's next" lines (WhatsApp price updates, a one-lane pilot). The owner should read it: it states plans in the owner's name.

Checks (local build): `npm test` 147 tests, 0 fail, contrast 142 pairs; shop configs valid; `site-check --env local` 48 of 48; `e2e-mock` all pass three ways (all shops, `--down dailybake`, `--decline greenleaf`); `replay-check` and `voice-check` all pass; hero button fits one row at 1440 and 1024, no sideways scroll at 390 and 360, no console errors.

Not done: screenshots in `shots/` and the gallery still show the old receipts (retake at the final integration step); the walkthrough GIF was not re-recorded; nothing here is deployed, so **the live site still shows ₹802 and the reduced-motion fault**.

Site check schedule: GitHub started running it on its own at 15:49 UTC on Dec 18. By 12:57 UTC on Dec 19 there were 4 scheduled runs, all green, with no open issue, but GitHub skipped most hours (the last was 06:24 UTC). The "3 green days" count starts from Dec 18.

## Copy pass and full read-through (Dec 19, afternoon: deployed to all four sites, not pushed)

The owner asked for seven copy fixes, a read of every section of all four sites as a first-time visitor, a redeploy and before/after screenshots. This replaces the morning's ₹814 framing with the owner's wording.

The seven asked for:

1. **Comparison is on the same 8 items and says so.** "Same 8 items: ₹802 vs ₹736, ₹66 less. CornerNet also found mint for the missing coriander, so you pay ₹748 for all nine." The CornerNet receipt now has a "The same 8 items ₹736" line, then "plus · Green Leaf's mint for the missing coriander ₹12", then "You pay · 9 items ₹748". The rule works the same-items price out properly (the split's real items with fees worked out again without the substitute), and the winner card, its badge ("₹66 less on the same 8 items"), the "How we compare" line and the assistant's data all use the same numbers. Test: 802 − 736 = 66 and 736 + 12 = 748.
2. **Baseline renamed** to "Buying from one kirana first, then filling the gaps" (the board says "One shop first, then filling the gaps" and names the shop, because the first shop is not always a kirana). The delivery-app section now says "Many delivery apps take a cut, add fees and keep your list." with "many apps" in each card and no price claim; the hero's card says "ON MANY APPS: …".
3. Bag drawing: "THREE SHOPS · THREE SMALL DELIVERIES · ALL BY 7 PM".
4. Lane price plates: "DELIVERS 2–4 PM", "DELIVERS 5–7 PM", "DELIVERS 2:30–3 PM". "YOUR OK ·" was dropped from the plates because the longer label did not fit; the consent step is still drawn in the ledger and told in step 3.
5. "Sells 26 of the 53 everyday items CornerNet knows" (18 and 15 for the other two).
6. "Ranked by: cheapest total, all fees included." (also "earliest delivery of everything" and "fewest shops").
7. Under the hero: "CornerNet takes no cut and keeps no list. It runs in your browser." Checked: the page stores only the theme and the voice language in the browser, and has no server.

Found in the read-through and fixed:

| Where | Was | Now | Why |
|---|---|---|---|
| CornerNet, "Who sees what" | "Stays on this page: your full list, your full PIN code" | "Each shop gets" / "No shop gets", plus a line that the AI provider you connect receives your list, PIN code and the quotes | The old words were not true once the assistant runs: it reads the list and the full PIN, and it runs on the visitor's AI key |
| CornerNet, marquee, "Who it is for", ticker | "Your list stays with you", "stays on your device", "list never left the page" | "No shop sees your full list" | Same reason |
| CornerNet, empty list | "Your corner shops are listening." | "Paste or speak your list. No shop sees it until you say OK." | Contradicted "nothing is sent until you say OK" |
| CornerNet, request summary | "by 19:00" | "by 7 pm" | The same panel said "7 pm" two lines below |
| CornerNet, board | "Asking the shops" over rows that say "Answered" | "The shops" | Out of date once they answer |
| CornerNet, declined shop | "Its items stay with the other shops." | "The basket is built from the other shops." | Items only that shop sells are left out |
| Green Leaf | "Next slot 7–9 am (tomorrow)" at 2 pm | "Next slot 5–7 pm today" | It has a 5–7 pm slot today, and CornerNet promises its delivery by 7 pm |
| Ravi's | "we deliver in the evening" | "we deliver every afternoon and evening" | Its next slot is 2–4 pm |
| Daily Bake | "at your door in 30 minutes" | "at your door within the hour" | A slot starts 30 minutes after the order and lasts 30 |
| Daily Bake, milk card | Two "1 L" packs at ₹64 and ₹76 under "Toned milk", "saves ₹12/L" | Packs named ("1 L · Full cream milk"), "saves ₹2/L" compared within toned milk only | The ₹76 pack is full cream milk |
| All three shops | "Demo shop" said only in the footer | "Demo shop · sample prices" first in the strip under the header, at every width | A first-time visitor could take the shop for real |

Seen and left alone: "est. ~202 tokens" on the consent card (it comes from the challenge's runtime, not our code); the hero's "You pay ₹748 · save ₹66" (true as it stands); the video script and DEMO_PATH wording were updated to match, but the owner should read the script lines that changed ("No shop sees my full list or my address", "On the same eight items that's sixty-six less…").

Checks before deploy (local build): `npm test` 147 tests, 0 fail, contrast 142 pairs; shop configs valid; `e2e-mock` three ways all pass; `site-check` 48 of 48; `replay-check` and `voice-check` pass; no sideways scroll or console errors at 1440 and 390. The version of `site-check` that is on GitHub was also run against the new build (48 of 48), so the hourly check stays green although this work is not pushed.

Deploy (owner asked for it in the request): all four sites, shops first, as Production on Cloudflare Pages, from local commit `63ab7e6`. After: every comparable file on all four origins matches the build; `site-check --env prod` 48 of 48; `voice-check` on live passes. Before/after screenshots from live are in `shots/copy-2026-12-19/` (`pair-*.png`).

Still stale: gallery images, `shots/mock-*.png` and the walkthrough clip show the old wording; retake at the final pass.

## Privacy wording made consistent with the panel (Dec 19, evening: deployed to all four sites and pushed)

The owner asked for the "Private shoppers" card to match the privacy panel, and for a search of all four sites for any other line that says the list stays on the device or is never sent.

| Where | Was | Now |
|---|---|---|
| CornerNet, "Who it is for", Private shoppers card | "No shop ever sees your full list." (the afternoon's wording; before that, "Your full list stays on your device.") | "No shop sees your full list. Only the AI provider you choose does, and CornerNet keeps nothing." (owner's words) |
| CornerNet, page description (search results, link previews) | "Your list stays on this page." | "No shop sees your full list, and CornerNet keeps nothing." |
| CornerNet, voice note | "Only the text stays on this page." | "CornerNet does not record or send the audio. The text becomes your list." |
| Shop pages, hero card | "your cart and order stay on this page" | "You still place the order here, on the shop's own page." (the shop's assistant, when connected, also sends page data to the visitor's AI provider) |
| CornerNet assistant, tool description | "what is shared and kept private" | "what each shop gets, what no shop gets and what the visitor's AI provider reads" |
| `SUBMISSION.md`, `README.md`, cover image text in `tools/gallery.mjs` | "what stays on the page", "what never leaves", "never leave", "Your list never leaves the page" | "what no shop gets", and the AI provider line |

Searched: source of the basket, the shop kit, the three shop configs, both assistants' instructions and tool descriptions, the built files of all four sites, and every rendered sentence at 1440 and 390 wide with the example list loaded. No line now says the list stays on the device or is never sent. Left as they are, because they are true: "CornerNet takes no cut and keeps no list. It runs in your browser."; "Your key is saved only in this browser."; the title "Every corner shop, one private basket" (private from the shops; the owner may want to look at it).

Checks (local build): `npm test` 147 tests, 0 fail, contrast 142 pairs; shop configs valid; `e2e-mock` three ways all pass; `site-check` 48 of 48; `replay-check` and `voice-check` pass (the voice check holds the new note text); no sideways scroll or page errors at 1440 and 390 on all four sites.

Stale until retaken: `shots/gallery/` cover image still reads "Your list never leaves the page".

Deploy (owner's yes, Dec 19 evening): all four sites, shops first, as Production on Cloudflare Pages, from commit `4a603e5`. After: every comparable file on all four origins matches the build; `site-check --env prod` 48 of 48; `voice-check` on live passes; the new card, page description, voice note and shop card lines were read back from the live pages.

## Cover, voice note and a second privacy sweep (Dec 19, night: deployed to all four sites and pushed)

The owner asked for four things: retake the cover with the tagline; keep the tagline; make the voice note honest about the browser, shown before the first use of the mic, with "Type instead" always offered; and align any privacy claim stronger than the privacy panel on the four sites, the README and `SUBMISSION.md`.

1. **Cover** (`tools/gallery.mjs`, `shots/gallery/cover-1600x900.png`): now reads "Every corner shop, one private basket" with "No shop sees your full list" under it. "Your list never leaves the page" is gone from the tool, every gallery image, `SUBMISSION.md` and `design/DEMO_PATH.md`; it now appears only in this log's history.
2. **Tagline** kept: "Every corner shop, one private basket".
3. **Voice note**: "CornerNet doesn't record or keep your audio. Your browser turns speech into text, and in Chrome that uses Google's speech service. Only the text becomes your list." It opens on the first press of the mic (button or Alt+Shift+V), before anything listens and before the microphone is opened; `voice-check` now proves both. **"Type instead" is always offered**: a button beside the mic at all times (it also stops listening and puts the cursor in the list box), and inside the note while the note is open.
4. **Stronger-than-the-panel lines aligned** (the panel says: each shop gets only its items, PIN area and time; no shop gets the full list, full PIN or address; the AI provider you connect receives the list, PIN and quotes; CornerNet keeps nothing):

| Where | Was | Now |
|---|---|---|
| CornerNet, top of "Who sees what" | "Nothing is sent until you say OK." | "Nothing is sent to a shop until you say OK." |
| CornerNet, how it works, step 1 ticker | "nothing sent yet" | "no shop asked yet" |
| CornerNet, how it works, step 2 | "Nothing is sent yet." | "No shop has been asked yet." |
| CornerNet, how it works, step 3 | "Shops get your PIN area, never your address." | "For a quote, a shop gets your PIN area, not your address." (you do type the address at the shop to order) |
| CornerNet, a declined shop's row | "Nothing was sent." | "Nothing was sent to this shop." |
| Shop pages, checkout | "Your address is typed here only." | "You type your address here, on the shop's own page." |
| `README.md`, first paragraph | "shop them all, privately" | "shop them all, with no shop seeing your full list" |
| `README.md`, `SUBMISSION.md` | "the big apps see everything you buy" | "many apps see…" |
| `SUBMISSION.md`, spec notes and a caption | "the only text that leaves"; "Nothing is sent until you allow it" | "the only text a shop receives"; "Nothing is sent to a shop until you allow it" |
| `SUBMISSION.md`, video script 0:44 | "Before anything is sent, it asks me." | "Before anything is sent to a shop, it asks me." (owner to read) |
| `design/DEMO_PATH.md`, beat 1 | "the list never leaves the browser" | "no shop sees the full list" |

Read and left, because they match the panel or are true as they stand: "CornerNet takes no cut and keeps no list. It runs in your browser."; "Your key is saved only in this browser."; the replay's "nothing is being sent now" (the replay check proves zero requests); "You type your address there, never here."; "0 MIDDLEMEN" in the lane drawing (about commission, not data).

Checks (local build): `npm test` 147 tests, 0 fail, contrast 142 pairs; shop configs valid; `e2e-mock` three ways all pass; `site-check` 48 of 48; `replay-check` passes; `voice-check` passes with six new checks; no sideways scroll or page errors at 1440 and 390 on all four sites.

Gallery: `node tools/gallery.mjs` retook the cover and images 01, 02, 06, 08, 09 from the live sites. Images 02 and 09 show the "Who sees what" panel, whose first line changes with this work, so retake them once this is deployed. The scripted stand-ins (03, 04, 05, 07) are unchanged and still wait for the owner's real run.

Deploy (owner's yes, Dec 19 night): all four sites, shops first, as Production on Cloudflare Pages, from commit `ed61cbd`. After: every comparable file on all four origins matches the build; `site-check --env prod` 48 of 48; `voice-check` on live passes; the voice note, the "Type instead" button, the panel's first line and the shops' checkout line were read back from the live pages.

Gallery retaken from live after the deploy: images 02 and 09 now show "Nothing is sent to a shop until you say OK." and the "Type instead" button. Three fixes to `tools/gallery.mjs` found while doing it: the example button starts a scroll of its own, so the tool now frames each shot twice (the first try could land short and show the section above); the list shot sits just under the header; the pointer moves off the buttons before each shot so none is drawn in its hover state.

## Apple-style look for CornerNet (Dec 20: local build only, not deployed, not pushed; its palette was replaced the same day, see the polish pass below)

Owner's ask: "not convinced with UI, use Apple theme, colours, spacing, alignment". Scope taken: CornerNet only; the three shops keep their own looks (checked: each shop's local page is the same picture and the same tokens as its live page).

What changed:

- **Colour** (`design/make-tokens.mjs` → `design/tokens.css`): light grey page `#F5F5F7`, white cards, type `#1D1D1F`, secondary text `#6E6E73`, one blue (`#0071E3` for buttons and marks, `#0066CC` for links). Dark sheet: black page, `#1D1D1F` cards, `#F5F5F7` type, `#2997FF` links, the same blue buttons. New tokens `--action`, `--action-deep`, `--on-action`. Marigold and teal are gone from CornerNet.
- **Default theme**: light (was dark). The header button still switches, and a visitor's saved choice still wins (`basket/theme.js`).
- **Type**: the system face (San Francisco on Apple devices), bundled Inter elsewhere; no Apple font is shipped. Semibold headlines, sentence-case labels; mono only for the exact words sent to a shop. The two font preloads (Bricolage, Geist Mono) are removed from the page head.
- **Shape and space** (last section of `basket/styles.css`, "The look"): pill buttons, outlined pill for the second action, text links with a chevron; cards filled and round with no rule; solid hairlines instead of dashed ones; white and grey sections in turn; a slimmer see-through header; content width 1080 px; one section rhythm.
- **Alignment**: hero and section heads centred; the two receipts top-aligned; lines run unbroken across a card; PIN and time share a row with "What matters most" under them at every width; iOS-style segmented controls for progress and priority.
- **Marks**: the logo and favicon are a blue square with a white basket (`build.mjs`). The diagonal strike on the old receipt is removed and the "₹66 less" stamp is a blue pill.
- `design/check-contrast.mjs`: checks on-accent on accent (was ink on accent), adds the button pairs and the accent as a large number or icon; CornerNet's accent-on-primary pair is skipped because its two blues never sit on each other. 148 pairs pass.
- Kept on purpose: "Use voice" and "Type instead" are the same size and style (the voice check requires it; neither choice is pushed).

Checks (local build): `npm test` 147 tests, 0 fail, contrast 148 pairs; shop configs valid; `e2e-mock` three ways pass (the shop-offline run failed once on a shop manifest read and passed on rerun); `site-check --env local` 48 of 48; `replay-check` and `voice-check` pass; no sideways scroll or page errors at 1440 and 390 on all four sites.

Pictures: `shots/apple-2026-12-20/` (`before-after-*.png`: live before, local build after; `after-dark-and-phone.png`, `after-phone.png`; `after-light-run-*.png` from a mock run).

Branch: the work is one commit on the local branch `ui/apple-look`; `main` still equals what is live. Merge into `main` only on the owner's yes.

Still to do if the owner keeps this look: deploy CornerNet (ask first), then retake the gallery, cover, `shots/mock-*.png` and the walkthrough GIF; `tools/gallery.mjs` still draws its phone sheet on the old dark background; the video and SUBMISSION captions should be checked against the new look. Open question for the owner: should the three shops follow this look or keep their own?

## Premium polish pass (Dec 20: deployed to all four sites and pushed the same day, on the owner's yes)

Owner's brief (pasted): seven items, with before/after screenshots for approval before any deploy. All seven are done in the local build, on the same local branch as the Apple-style look (`ui/apple-look`). `main` still equals what is live.

**One decision the owner should know about.** Item 4 asks for the warm light theme (ivory paper, deep ink, teal, marigold only for savings). That replaces the grey, white and blue palette of the Apple-style look from earlier the same day. Kept from that look: the spacing, alignment, round filled cards, pill buttons, centred heads and the system typeface. The blue palette is one table in `design/make-tokens.mjs` away if the owner prefers it.

1. **No frozen animations.** `basket/js/scrollfx.js` is deleted, with everything it drove: the pinned hero stage, the scroll cue, the reading-progress hairline, the leaning marquee, the scrubbed ₹802→₹736 counter, the parallax on drawings and cards, the pinned five-beat ledger story, the street ride, the bag packing and the closing card's opening. The multi-second hero load sequence, the word-by-word headlines and the floating ticker (text that changed as sections passed) are gone too. What is left is one reveal: a `.reveal` block rises once, the first time 40% of it is on screen (IntersectionObserver, `basket/js/story.js`), 320 ms plus a stagger of at most 160 ms, so 480 ms at the longest. The final state is the default: `build.mjs` now writes the five drawings and four icons into `index.html`, and the waiting state exists only after the script marks the page (`.has-reveal`), which it does not do under reduced motion. "How it works" is now a plain section: five numbered steps and the ledger drawn complete. New test `tools/motion-check.mjs` (`npm run motion`): scripts off, reduced motion, the 40% rule, play-once, the 600 ms limit, then 10 scroll positions top to bottom, each screenshotted twice 300 ms apart (into `shots/motion/`, git-ignored); it fails on any running or part-way animation, any block on screen that has not arrived, any scroll-driven value, or two screenshots that differ. Passes in both themes.
2. **Strike line removed.** The diagonal across the old receipt is gone from the HTML and the CSS. The old way is shown calmly: a muted header and grey rows. CornerNet's receipt carries a marigold "₹66 less · same 8 items" badge. Also removed: the struck-through app card over the lane, the struck prices, the strikes across ledger quote lines (a costlier line is now greyed, and the caption says so), the hover strike across the problem icons, the need-by marker crossing a delivery bar's label (it now passes behind), and the unused `line-through` on `.price-mrp` in `design/components.css`. The motion test also fails if a stylesheet contains `line-through`.
3. **Icons redrawn** (`problemIcon` in `basket/js/scenes.js`), one style: 1.8 px ink outline, one teal part that carries the meaning, no slashes. Commission: a ₹ coin with a slice lifted out. Hidden fees: a receipt with an extra "+ ₹" line at the foot. One shop: three numbered bags, three separate orders. Your data: your list with an eye on it.
4. **Warm light default.** `PALETTES.cornernet`: ivory `#F7F4EE`, white cards, ink `#0F1B24`, teal `#0F5C56` (action, links, focus, CornerNet's marks), marigold `#E2A93B` for savings only (the receipt badge, the savings pill, the best-split mark, the highlight under "₹748" in the hero). Moved off marigold: tags, focus rings, hover highlights, the logo's basket (now white on teal), the "Each shop gets" list (now ink). Dark stays as an option (charcoal, lifted teal `#6FC7BD`); a saved choice still wins (`basket/theme.js`).
5. **Type.** Mono capitals only on the small section eyebrow (`.micro`, 13 px). Every other label is sentence-case sans at 14 px or more (`--fs-12` is 14 px on CornerNet; explicit 10–13 px sizes raised). New `tools/type-check.mjs` (`npm run type`) walks every piece of rendered text in both themes at 1440 and 390: size, mono or capitals outside an eyebrow, any line through text, and contrast at 4.5:1 against what is actually behind it. `tools/e2e-mock.mjs --type-audit` runs the same audit on the finished board, assistant and receipt. Drawing text was enlarged so it renders at 14 px or more on a desktop (it is hidden at 860 px and below, where the drawing is too small to read; the page text says the same). Not changed, said plainly: shop signboards in the drawings stay in capitals (they are signs, and sans), and between 861 and about 1250 px wide the drawing text scales below 14 px.
6. **Shop colours.** `--shop-<id>`, `--shop-<id>-ink` and `--shop-<id>-tint` (with lifted text colours on the dark sheet; contrast-checked). Used on: numbered tags (hero legend, receipts, drawings), avatars, item chips, the three shop rows and their totals, delivery bars and names, basket headers and totals, receipt numbers, the hover slip, the ledger columns, and each shop's price card under it in the lane.
7. **Checks and pictures.** Contrast 170 pairs; `npm test` 147 tests, 0 fail; shop configs valid; motion check (light and dark); type check; `e2e-mock` three ways with `--type-audit`; `site-check --env local` 48/48; voice check; replay check; no sideways scroll at 1440 or 390; the three shops are the same picture and tokens as live. Gallery retaken in the light theme from the local build as a preview (`shots/polish-2026-12-20/gallery-preview/`, cover included); `shots/gallery/` is untouched and still matches live, and gets retaken from live after an approved deploy. `tools/gallery.mjs` now shoots light, takes `--out`, and its cover and phone sheets follow the new rules. Video: "Screen recordings" plan added to `SUBMISSION.md` (clips A–H, light theme).

Test fix found on the way: `tools/replay-check.mjs` counted "Replayed" stamps by polling every 250 ms and missed a card about half the time at 4× (it reported 2 stamped, 3 answered). It now counts stamped cards as they are added; 6 runs of 6 pass. The page was not at fault.

Removed files: `basket/js/scrollfx.js`, `tools/scroll-proof.mjs`, `tools/shoot-home.mjs` (both tools only exercised the scroll effects).

Pictures: `shots/polish-2026-12-20/` (`before-after-1-hero`, `-2-receipts`, `-3-icons`, `-4-how-it-works`: live before, local build after; `after-dark-and-phone`; `after-light-run-*` from a scripted run).

**Deployed and pushed (Dec 20, owner: "Yes, deploy and push").** `ui/apple-look` merged into `main` (fast-forward). Four zips built for the live addresses, checked not to be the scripted-model build, uploaded to Cloudflare Pages: the three shops first, CornerNet last, each "Success". After the deploy: `package-sites` reports "live already matches this build" for all four; `site-check --env prod` 48/48; the motion check, the type check and the voice check pass against https://cornernet.pages.dev. Then `shots/gallery/` and the cover were retaken from live in the light theme, and `shots/mock-*.png` (plain, one shop declined, misread price) from the local build with the scripted model; the local gallery preview was removed.

Still showing the old dark look: the walkthrough clip (re-recorded and deployed later the same day, see below) and the six scripted stand-ins in `shots/gallery/stand-ins/` (not for upload; they are replaced by the owner's real run). Re-recording the clip changes a file on the site, so it needs one more CornerNet deploy: ask first. `design/DEMO_PATH.md` still describes some older motion in its wording (chips "glide", total "counts up"): the board's own short animations are unchanged, but the hero row should be reworded in the final integration pass.

## Ledger: greyed lines made readable (Dec 20, afternoon: deployed to CornerNet and pushed, on the owner's yes)

Owner sent a picture of the ledger's three shop columns with "not even visible". The picture is the old drawing (dashed marigold lines, mono capitals, tilted stamps), which is no longer on the live site: checked in the owner's own Chrome, which serves the new drawing (no old lines, 12 shop dots). Two things found while checking:

- The owner's Chrome has "dark" saved as the theme, so it shows the dark option, not the new light default (a saved choice wins, as the brief asked). One press on the round header button switches it.
- A real fault in the new drawing: the greyed quote lines (cheaper elsewhere, out of stock) were ink at 45% opacity, which is 2.85:1 on the light sheet and 4.14:1 on the dark one. The type check did not look at contrast inside drawings, so it passed. Fixed: those lines are now the muted colour at normal weight (the lines the split uses are bold), and `tools/type-check.mjs` now checks ink and muted drawing text against the drawing's paper, softening included. Run against the live drawing it fails on exactly those lines; after the fix it passes in both themes. Picture: `shots/polish-2026-12-20/ledger-greyed-lines-fixed.png`.

Checks after the fix (local build): contrast 170 pairs, `npm test` 0 fail, motion check, type check, `e2e-mock --type-audit`. Deployed (owner: "Yes, deploy and push"): merged into `main`, CornerNet's zip uploaded (only `index.html` and `js/scenes.js` differed; the three shops already matched and were not touched), "Success". After it: all four live sites match the build; the type check (with the new drawing contrast rule), the motion check, `site-check --env prod` 48/48 and the voice check pass against the live site.

## Walkthrough clip re-recorded in the light look (Dec 20, evening: deployed to CornerNet and pushed)

Owner: "Yes, re-record" (to: re-record the clip in the light look and redeploy CornerNet with it). New `tools/walkthrough.mjs` records the seven frames from the live site with the scripted model (`--route-mock <port>`, only that test browser is pointed at it; reduced motion emulated so every frame shows the final state), checks the split is the hand-checked ₹748 before recording, adds the caption band in the page's colours ("N of 7", the step, and "Recorded with the project's scripted test model. A real run uses your own AI key and takes longer." on every frame), and builds the clip with ffmpeg: 960 × 640, 7 frames, about 19 s, 295 KB (was 519 KB). Frames go to `shots/walkthrough/` (gitignored). The shops' real addresses show in the agents panel (the old clip showed local ones). One thing to know: frame 3's status pill reads "real LLM (mock-cornernet)", the page's own label for the scripted model's name; the caption on the same frame says it is the scripted model. The page's alt text still matches the seven steps.

Checks: local build `npm test` 0 fail, shop configs valid, `site-check --env local` 48/48, `e2e-mock` pass. Deployed CornerNet only (the clip was the one file that differed; the shops already matched), "Success". After it: all four live sites match the build, the live clip is byte-for-byte the new one, `site-check --env prod` 48/48, and the type, motion and voice checks pass on the live site. Committed on `main` and pushed the same evening on the owner's "Yes, push".

## Three fixes and the motion brought back (Dec 20, night: deployed to CornerNet, not pushed yet)

Owner's paste: (1) the hero stat and badges say "₹748 · ₹66 less for the same 8 items" ("₹748 for all 9" where space is tight), never ₹748 next to a bare "save ₹66"; (2) in all receipts the shop colour stays on the numbered badges only, every price in ink; (3) "asked only after your OK · 3 shops" moves out of the receipt rows into a small note under "You pay"; then redeploy and retake the affected gallery images. Owner's own words: "and animation and scrolling things are missing". Asked what to bring back; answer: **Both** (played-once motion across the page, plus the pinned scroll story in "How it works" only).

Done:
- Wording: hero stat "₹748 · ₹66 less for the same 8 items", on phones "₹748 for all 9"; lane drawing stamp "₹748 · ₹66 less for the same 8 items" (wider stamp); ledger split "₹748 for all 9"; drawing descriptions, README and the gallery cover pill to match. The board's "₹66 cheaper on the same 8 items than…" line was already qualified and is unchanged.
- Receipts: prices and shop names in ink in the two receipts, the board's quote rows and baskets, and the data receipt; the shop colour is on the numbered badge only. The ledger's column heads are now ink names with a numbered badge (no coloured band; "Your OK" notes outlined in ink).
- "Asked only after your OK · 3 shops" is a note under "You pay" (still lights up with the hover notes).
- Motion, played once (never with scripts off or reduced motion): headline words rise; "9 items" and "₹748" count up; the lane builds itself (shops rise one by one, tags pop, list drops, prices land, the split is stamped, about 1.9 s); receipts print a line at a time with the stamp last; the arrow draws; the old-way icons pop; the closing bag's tag swings once; the promises band runs slowly sideways (stops under the pointer or keyboard; the copy is hidden from screen readers).
- "How it works" pins on screens at least 1001 × 780 with motion allowed (`basket/js/how-story.js`): scrolling steps it 1 to 5, each step adding one part of the ledger (list; which shop sells what; your OK; quotes; the split), with a thin progress bar. Phones, short windows, reduced motion and scripts off get the five steps and the finished ledger.
- Tests updated to the new rules: `tools/motion-check.mjs` (each part ≤ 600 ms, each sequence over inside 2 s, only the band is endless and it stops under reduced motion, only `how-story.js` reads the scroll, the story steps 1→5 and stays at 5, phone and reduced motion are not pinned, 10 positions with the band masked) and `tools/type-check.mjs` (also audits the pinned story at steps 3 and 5). Found on the way: my first stylesheet edit had dropped the reveal's waiting rules; the motion test caught it and they are back.
- Checks on the local build: `npm test` 0 fail, contrast 170 pairs, motion check light and dark, type check, `site-check --env local` 48/48, voice check, scripted runs plain / declined / misread (with the type audit) all pass. Pictures: `shots/fixes-2026-12-20/`. `shots/mock-*.png` retaken (board shots now hide the sticky header).
- Deployed (owner's paste: "then redeploy"): CornerNet only (5 files differed; the three shops already matched), "Success"; after it the site, motion, type and voice checks pass on the live site. Gallery and cover retaken from live (the gallery tool now shoots with reduced motion so drawings are never caught part-way; the cover's saving pill sits on its own line), walkthrough clip re-recorded from live (board prices now in ink) and deployed in a second CornerNet upload, "Success"; all four sites match the build. Committed on `main`; not pushed (ask first).

## Black and white (Dec 20, late night: deployed to CornerNet, not pushed yet)

Owner: "use just black and white as color palette, not too many colors". CornerNet only; the three shop sites keep
their own palettes.

- Tokens (`design/make-tokens.mjs`): ink `#111111` on white cards over a `#F4F4F4` sheet, muted `#595959`; primary,
  action and accent are all the ink. Dark theme is the same reversed (`#F2F2F2` on `#0D0D0D`). This replaces the
  owner's earlier teal actions, marigold savings and shop identity colours.
- Shop marks on CornerNet (`CN_MONO`): filled ink with the number or letter in white. The ledger's coloured dots are
  now small numbered marks (1, 2, 3); the "In the drawing" key says so. Status colours (success, warning, danger,
  info) are the ink on a grey tint, CornerNet only (`[data-site="cornernet"]`).
- The shared item pictures are greyscale on CornerNet only. The ₹748 highlighter band is a 2 px ink underline.
- A computed-style scan of the whole page (list, consent card, after the run; light and dark) finds no coloured
  element.
- Checks: contrast 155 pairs, `npm test`, shop validator, motion (light, dark), type, site-check 48/48, voice-check,
  e2e plain (type audit), decline, shop down, misread: all pass. Pictures: `shots/black-and-white-2026-12-20/`.
- Deployed to CornerNet (owner's yes), then the gallery (01, 02, 08, 09, phone parts), the cover and the walkthrough
  clip were retaken from live and the clip deployed in a second upload. After both: CornerNet live matches the build,
  site-check (prod) 48/48, motion, type and voice checks on live pass, the live clip equals the repo's.
- The three shop sites were not redeployed: their `tokens.css` differs from live only in CornerNet's values, which
  the shops don't use, so they look the same. Redeploy them with the next shop change.
- Still in colour: `shots/gallery/stand-ins/*.scripted.png` (awaiting the real-key run anyway).

## Black and white like Apple (Dec 21: deployed to CornerNet, not pushed yet)

Owner, on the live black-and-white site: "but it's not black and white like apple". Asked which Apple look; owner
chose **black + white bands** (like Apple's Pro pages).

- Apple's neutrals: ink `#1D1D1F`, light grey sections `#F5F5F7`, white, secondary text `#636366`. Dark theme:
  `#1D1D1F` sheet, `#2C2C2E` cards, `#A1A1A6` secondary.
- True black bands (`.band-black`, own token block): the header, the hero and its promises, "How it works" (the pinned
  story) and the closing call. White pill buttons on black, black pills on white.
- No mono type and no set capitals anywhere: eyebrows are sentence case, semibold, 17-21 px. The type check now
  fails any mono text, any capitals, and eyebrows over 22 px (the old rule required small mono capitals).
- Hero headline up to 80 px. Dark chat bubbles (the consent card) use the checked grey tint so their small grey
  line passes 4.5:1.
- Checks: contrast 213 pairs (light, dark, black band), `npm test`, shop validator, motion (light, dark), type,
  site-check 48/48, voice, replay, e2e plain (type audit both themes), decline, shop down, misread: all pass.
  Pictures: `shots/apple-bw-2026-12-21/`.
- Deployed to CornerNet (owner's yes; Cloudflare had signed out, the owner signed back in to the right account).
  Gallery (01, 02, 08, 09, phone parts) and walkthrough clip retaken from live; the cover is now a black band too,
  with its eyebrow in sentence case (`tools/gallery.mjs`). The clip went live in a second upload. After both:
  CornerNet live matches the build, site-check (prod) 48/48, motion, type and voice checks on live pass, live clip
  equals the repo's.

## v2 premium brief: diagnosis and art directions (Dec 21, branch design/v2, not deployed)

Owner pasted "CornerNet: premium UI and motion master brief". Design freeze Jan 5; live sites change only after
the owner approves screenshots and a screen recording. Work happens on branch `design/v2`.

- §1 diagnosis confirmed from the live site, with screenshots: `design/v2/DIAGNOSIS.md`. All seven points hold;
  also noted the assistant's builder chrome in the main flow, consent as a box in a chat bubble, two sets of
  shop numbers on the board (quotes vs split, both correct), the two-row phone header.
- §3 three art-direction boards: `design/art-direction.html` (pictures in `design/v2/boards/`): A Morning market
  (Fraunces + Inter, warm paper, filled shop fronts), B Neighbourhood at dusk (Bricolage Grotesque + Inter, lit
  shops on deep ink), C Apple-calm (Plus Jakarta Sans + Inter, near-white, colour tiles). Each has a hero, the
  Best basket reveal and a phone frame with real copy and numbers, and a "Play the sketch" motion idea.
  All fonts are already bundled (OFL); nothing was downloaded.
- Owner picked **A, Morning market** (Dec 21).
- Checkpoint 2 (design system v2 + static hero), on `design/v2`, not deployed:
  - Tokens rebuilt (`design/make-tokens.mjs` → `tokens.css`): warm paper `#F7F1E6`, ink `#2A2119` (every action),
    saffron `#F2B33D` for savings and success (a surface, never text), the shops' colours back on CornerNet
    (`CN_SHOPS`: mark, text ink, tint, per theme), warm statuses, "evening" dark theme; type scale to 104, radius
    10/16/24/32, three warm layered shadows, motion durations, easings and stagger as tokens. The black bands are gone.
    Contrast check: 186 pairs pass.
  - Fraunces for headlines and big money, Inter for the rest; Fraunces and Inter preloaded (Geist Mono no longer).
  - Icon set `design/icons.js` (23 icons, 24 px grid, 1.75 stroke). Filled shop fronts `shopFront()` in
    `basket/js/scenes.js` replace the line-drawn lane; key-art list for the owner in `design/v2/ASSETS.md`.
  - New static hero: the words, then the product as the picture (the example list → the three shops with their fronts
    → "You pay ₹748 / ₹66 less for the same 8 items / Delivery all by 7 pm"). Shop cards are buttons to the shop's card
    below. Copy and numbers unchanged (the hero's texts are the old ticket's and legend's words). Fits the first
    screen at 1440×900; stacks on a phone.
  - Living style guide `design/index.html` (serve the repo root). Screens in `design/v2/system/`.
  - Checks: npm test, check-shops, contrast, motion (light, dark), type (both themes, both widths, pinned story),
    site-check local 48/48, voice, replay, e2e plain + type audit, decline, down, misread: all pass.
  - Not yet: hero motion, How it works scenes, consent sheet, reveal, shops, phone bar (later checkpoints).
- Checkpoint 3 (motion, How it works, the difference, Your list), on `design/v2`, not deployed:
  - Motion layer: `design/motion.css` (spring easing from stiffness 260 / damping 26 as `linear()`, play-once
    scenes `[data-scene]` with `.sc-part` parts, reduced motion = 150 ms fades) and new `Motion.onceVisible`,
    `Motion.scene`, `Motion.countTo` in `design/motion.js`. Both are copied into every site by the build.
  - Hero story (`basket/js/hero-story.js`): about 6 s, plays once when the picture is 35% on screen: the list writes
    itself, the shops drop in on a spring and their prices land, the best basket rises and its total rolls to ₹748,
    the saving is stamped and the bars draw. WAAPI, transform and opacity only, fill backwards (the page as written
    is the final state). "Play again" (new two-word label) replays it; a press or a key jumps to the end.
  - How it works: the pinned scroll story is gone (the v2 brief bans scroll-scrubbing; it replaces the Dec 20
    "Both" choice). Five scenes, each a small piece of the product, play once in turn. Heading and the five steps'
    words unchanged. The ledger drawing and its key line ("In the drawing: …") are removed with it;
    `how-story.js` and `ledger()` deleted.
  - The difference: paper receipts with a torn edge, the old one flat, CornerNet's lifted with a rubber-stamp ring
    on the saving; shop tags in shop colours; shop cards as cards.
  - Your list: the tracker is four numbered pills; "Who sees what" folds its two lists under "Details" (new label);
    the AI-provider sentence stays visible. No copy changed.
  - Checks updated: motion-check (no scroll-tied code anywhere, hero story over inside 6.5 s, ends on ₹748, Play
    again replays, a press finishes it, scenes play once; parts up to 900 ms), type-check (audits after the story
    and after the scenes instead of the pinned steps). All checks pass: npm test, contrast, shops, motion (light,
    dark), type, site-check 48/48, voice, replay, e2e plain + type audit, decline, down, misread.
  - Recordings: `design/motion-review/` (hero story and How it works at 1x and 0.25x, hero to list at 1x;
    `node tools/motion-review.mjs` remakes them).
  - Brief says How it works in 3-4 scenes; it stays five because the heading says "Five steps" (copy unchanged).
- Checkpoint 4 (consent sheet, live tracker, Best basket reveal, data receipt, hand-off, shops), on `design/v2`,
  not deployed:
  - Consent sheet: each shop's card is a sheet with the shop's colour band and initial (in place of the runtime's
    link emoji; `site.js` marks the card with its shop), the request in italic on paper, 44 px buttons; it rises
    on the spring. On a phone the waiting sheet stays pinned to the bottom of the chat until answered.
  - Live tracker (the board's shop rows): shop-colour edge; each new state slides in once and the price pops
    (keyed in `basket-page.js`, so re-renders stay still); "Asking" is a still half-filled dot, not a shimmer.
  - Best basket reveal, once per result: the card rises, the total rolls over 700 ms, the saving stamps in, the
    deliveries draw left to right, the facts fade in, then each shop's basket rises in turn.
  - Data receipt: one paper slip with a torn edge, a dashed line per contact, the exact text on paper.
  - Shops: product cards and the cart get the warm shadows; the basket handed over from CornerNet arrives as a card
    with a check, once. Shop colours unchanged.
  - Brief: nothing loops but the voice waveform, so the promises band no longer slides (it sits, centred) and the
    skeleton shimmer is gone. motion-check now fails on any other `infinite` animation.
  - No copy changed. All checks pass (npm test, shops, motion light + dark, type, site-check 48/48, voice, replay,
    e2e type audit, decline, down, misread).
  - Recordings added: `04-ask-and-reveal` (1x, 0.25x), `05-phone-ask-and-reveal`, `06-handoff`
    (`node tools/motion-review.mjs` with the scripted model on 8091).
- Checkpoint 5 (phone bar, accessibility, speed, polish, gallery), on `design/v2`, not deployed:
  - Phone bottom bar (`basket/js/phone-bar.js`): the step you are on, from the page's own tracker, and one button
    for the next move ("Try the example list", then "Ask CornerNet", then "Best basket"; all existing words). It
    steps aside over the hero's own buttons, over the chat (its consent sheet pins there) and while you type;
    focus and jumps stop clear of it (scroll-padding). New label for screen readers: "Next step". motion-check covers it.
  - Speed: new `tools/perf-check.mjs`, a lab check with nothing to install (Playwright Chromium, 412 px phone, CPU 4x
    slower, Lighthouse's slow 4G, the built sites served brotli-compressed as Cloudflare does, median of 3).
    CornerNet LCP 1584 ms, CLS 0.000, TBT 7 ms; the three shops LCP 604-632 ms, CLS 0.000. Gate (LCP < 2.0 s, CLS <
    0.02) met. Not Lighthouse's own score: run PageSpeed Insights on the live sites after the deploy. On the local
    uncompressed dev servers CornerNet's LCP is 3.4 s and Green Leaf shows a 0.051 shift while its font swaps in; no
    visitor gets uncompressed files.
  - Accessibility: keyboard walk at 1440 and 390 px, every stop has a visible ring and a name; screen-reader tree of
    the hero (list, three shop buttons, basket group, Play again), How it works (five headed steps, pictures hidden)
    and Who sees what read cleanly; reduced motion covered by motion-check. axe not run: it is not installed here
    (a download; asked the owner).
  - Gallery preview from the local build: `design/v2/gallery/` (cover, hero, list, hand-off, shops, phone).
  - All checks pass (npm test, shops, motion light + dark, type, site-check 48/48, voice, replay, perf, e2e type
    audit, decline, down, misread). Review recordings retaken.

### v2 merged and deployed (Dec 21, night)

- Owner: "Yes, merge and deploy". `design/v2` fast-forwarded into `main` (ff3c155); prod build (router
  `https://api.otari.ai/api/v1`), zips uploaded to all four Cloudflare Pages projects, each "Success!".
- Live checks: `package-sites` says live matches the build on all four; site-check prod 48/48; motion, type and voice
  checks against cornernet.pages.dev pass; the demo path (e2e, scripted model routed in the test browser only) passes on
  live; perf-check on live: CornerNet LCP 1592 ms, CLS 0, TBT 11 ms; the shops LCP 656-700 ms, CLS 0.
- PageSpeed Insights, mobile, cornernet.pages.dev: 100 performance / 100 accessibility / 100 best practices / 100 SEO;
  FCP 1.1 s, LCP 1.1 s, TBT 0 ms, CLS 0. (Lighthouse's accessibility audits are axe rules; the separate axe-core run
  was not done, no download.) The keyless PSI API was over its daily quota, so this ran on the website.
- Gallery retaken from live (`shots/gallery/`). Still the old look: `media/walkthrough.gif` (the "See a run first"
  clip on the page) until it is re-recorded and redeployed.
- Pushed Dec 22 with the owner's yes (origin/main 9b8db82); the uptime run after the push passed.
- Walkthrough clip re-recorded in the v2 look from the live site with the scripted model (`tools/walkthrough.mjs`,
  7 frames, each captioned as the test model; 690 KB, up from 300 KB: the paper grain compresses badly in GIF; it
  loads only when "See a run first" is opened) and CornerNet redeployed (only that file changed); live matches on all
  four, site-check prod 48/48.

## Motion brief (Dec 22, branch design/motion, not deployed)

- Audit: `design/MOTION_AUDIT.md` (from a recording of every animation that ran on the sites). Seven things to fix, five
  leftovers removed. Totals were rolling in the text a screen reader reads; `Motion.countTo` now hides the moving digits.
- Rules and helpers: `design/MOTION.md`, `design/motion.js`, `design/motion.css`. Stagger 45 to 40 ms. A "Reduce motion"
  switch in every footer (a new label, named in the brief), kept in that browser only.
- Tier 1, step 1, hero story rebuilt: items fly to their shops, the three prices fly into the total. Decisions: the cards
  never disappear; prices land on their share of the bar, not over the total; the control stays "Play again", because
  "Replay" is the recorded run's word on this site.
- `tools/story-check.mjs` (new): ten stopped moments on a desktop and a phone, and no main-thread task over 16 ms with the
  CPU slowed 4x. Recordings: `design/motion-review/01-*`. axe is not installed (needs a download the owner has not OK'd).
- Owner approved the hero ("Yes, go on"). Tier 1, steps 2 to 5 built the same day (`design/motion-review/README.md` has the timings).
  Decisions: the Best basket's reveal waits until it is on screen (answers arrive while the visitor is in the chat, so it was never
  seen) and until every shop has answered; the blur behind the consent sheet goes away when you scroll, press or tab elsewhere;
  "asking" gets three passes of light, not an endless shimmer (the brief asks for both a shimmer and no loops); the runtime's
  spinner rests after about 20 s. Rows, board and receipt are no longer redrawn when nothing changed, so nothing replays.
- Found and fixed: on phones the top of the consent sheet, with the shop's name, was cut off by the chat box (it still is on the
  live site until the next deploy); the saving badge sat outside the card's margin.
- A strip of the Best basket hidden under the page's header counts as not seen; a strip really on screen is never taken away to be
  brought back. Reveal at 4x slower CPU: longest step about 14 ms, none over 16 ms in the last nine runs.
- Not run: axe (needs a download the owner has not approved) and Lighthouse on this branch.
- `tools/app-motion-check.mjs` (new) covers steps 2 to 5; `tools/scripted-model.mjs` is the shared route to the test model.
- Owner approved Tier 1 ("Yes, go on"). Tier 2, steps 6 to 9 built the same day (`design/motion-review/README.md`, takes 08 to 12).
  Decisions: no View Transition between CornerNet and a shop (different sites, and the shop opens in its own tab on purpose, so the
  comparison stays open): the shop cross-fades to the filled cart instead. Receipts print 80 ms apart, not the 40 ms stagger, which
  read as a wave. The order stamp now says "Order placed · 2–4 pm" (the brief's words). On a real phone there is still no
  waveform while listening, as before, only the red dot, which no longer pulses.
- Found and fixed on the way: the order receipt printed again on every redraw; after Add or −, a keyboard lost its place; on phones
  "Your cart" and the order's top landed under the header; the "listening" dot pulsed for ever. All four are on the live sites until
  the next deploy.
- `tools/shop-motion-check.mjs` (new) covers steps 6 to 8 and the voice check covers step 9; `tools/speech-stand-in.mjs` is shared.
- Still not run: axe, Lighthouse on this branch, and a real voice (the owner's microphone tests, by Jan 2).
- Owner chose "Build Tier 3". Steps 10 to 14 built the same day, on all four sites (`tools/craft-check.mjs`, take 13):
  buttons lift 1 px and press to 0.98; focus rings ease in; sections rise 8 px (was 12); a card's picture leans up to 3 px
  towards a mouse (the old-way tiles, the three shop cards, the shops' products), words never move, nothing on touch; the theme
  is one 300 ms cross-fade (the 600 ms circle is gone); the clock ticks when it switches between demo and live time.
- Decisions: the lift uses `translate` and `scale`, not `transform`, so it never fights an animation. The assistant's own
  buttons press but their colours do not ease: inside the closed Settings panel they kept the light theme's colours after a
  switch to dark (the dark type audit caught it at 1.01:1). The clock's parts are now made once and only their words change,
  so its button keeps the keyboard (before, every switch threw the focus away; on the live sites until the next deploy).
- At rest nothing changed: full-page pictures of CornerNet (both themes) and Green Leaf, desktop and phone, with motion reduced,
  match the Tier 2 build.
- Tier 3 checks: tests, shop configs, type, site check 48/48, replay, motion (light and dark), craft, app-motion, voice
  (three runs) and the four end-to-end runs pass.
- Frame times were measured on a saturated machine (other work: emulators and builds, load average about 150), so the
  absolute gates are not met by either build and prove nothing yet. Side by side with the Tier 2 build under the same load:
  perf, CornerNet LCP 2036 and 1984 ms (Tier 2: 3052 and 2228), shops 590 to 1070 ms, CLS 0 everywhere; hero story at 4x
  slower CPU, longest step 20.6 to 169 ms over six runs (Tier 2: 36 to 48 over five), phone 19.8 to 176 (Tier 2: 17 to 36);
  Add in a shop, longest step 15.7 to 47 ms (Tier 2: 14.9 and 16.0). No sign that Tier 3 is slower, and no clean pass:
  perf, story and shop-motion must be run again on a quiet machine before the merge.
- Take 13 recorded (`13-craft`, `13-craft-shop`, 1x and 0.25x).
- Still not run: axe, Lighthouse on this branch, a real voice. Nothing merged, deployed or pushed. Motion freeze Jan 4.

### Motion merged and deployed (Dec 22, night; not pushed)

- Owner's answer to "merge the motion work into main and deploy all four sites once the timing checks pass on a quiet
  Mac": "Yes, when they pass".
- Timing checks on a quiet machine (50 to 75% idle), code `bb75d19`: perf, CornerNet LCP 1732 ms, shops 576 to 608 ms,
  CLS 0, TBT 0 to 2 ms; hero story at 4x slower CPU, longest step 12.2 ms desktop and 8.3 ms phone, no late frame; Add
  in a shop, the press 28 ms then longest step 4.5 ms; the reveal, longest 11.4 ms. All inside the gates.
- `main` fast-forwarded to `bb75d19`. Full suite on main passed (tests, shop configs, type, site check 48/48, replay,
  craft, motion light and dark, voice, and the four end-to-end runs). Four zips built with the real service address;
  uploaded to Cloudflare Pages, "Success" four times.
- On the live sites: every file matches the build; site check 48/48; motion, type, craft, voice and end-to-end (with the
  type audit) pass; perf, CornerNet LCP 1844 ms, shops 636 to 680 ms, CLS 0, TBT 0 to 18 ms; the reveal check passes
  (one run failed "each Sent seal is stamped once", then passed twice on live and on the local build: not reproduced).
- `tools/shop-motion-check.mjs` failed on live three times: a 125 to 260 ms step after Add. A trace showed it was the
  page still starting up (one full layout when late files arrived), not the motion; the same press after the network
  had gone quiet took 5 to 16 ms. The check now waits for a quiet network and the fonts before it measures. It passes
  on live twice and on the local build.
- PageSpeed Insights, mobile, on live: CornerNet, Green Leaf and Daily Bake 100 / 100 / 100 / 100. **Ravi's 91 / 100 /
  100 / 100, layout shift 0.191, in two runs.** PageSpeed names the hero and the two font files: the page is first
  drawn in a stand-in face, then jumps when Inter and Fraunces arrive. Not from the motion work: yesterday's build
  (`43c3036`) loads its fonts the same way, and yesterday's PageSpeed run covered CornerNet only. CornerNet preloads its
  fonts; the shops never did. On this Mac the stand-in faces are close to the real ones, so no local check saw it.
- Fix: `build.mjs` writes preload tags for each shop's own faces (Ravi's: Fraunces and Inter;
  Green Leaf: Nunito; Daily Bake: Plus Jakarta Sans). Measured on a 412 px phone on a slow connection with a much wider
  stand-in face, four runs each: yesterday's build 0.103, 0.198 and 0.246; with the tags 0.078 (Ravi's, when Inter is
  later than the first paint), 0.000 and 0.000. The full suite passes on the fixed build.
- What the tags cost: the faces now load alongside the page's own files. Side by side under the same load, two rounds:
  Ravi's LCP 1072 and 1220 ms without, 1460 and 1448 with (two faces, 170 KB); Green Leaf 1116 and 1164 without (one
  run over the gate with a 0.051 jump), 1184 and 1180 with; Daily Bake 1104 and 1080 without, 1164 and 1112 with. On a
  quiet spell (71% idle) the fixed build is inside the gate: CornerNet 1624 ms, shops 688 to 808 ms, CLS 0, TBT 0 to
  41 ms; Add in a shop, longest step 15.3 ms. PageSpeed's own number for Ravi's can only be read after a deploy.
- Gallery retaken from live (`shots/gallery/`): 02 and 09 differ by a hair, the rest are the same to the byte. The
  walkthrough clip was recorded again from live and looks the same as the one on the site (frame by frame, 98 to 99.9%
  alike; the only difference is the header's shadow line), so the clip on the site stays.
- **Font fix deployed to the three shops (Dec 22, 23:40; owner: "Yes, deploy").** One file differed per shop
  (`index.html`); "Success" three times; every live file matches the build; site check 48/48 on live. PageSpeed
  Insights, mobile, after the fix: Ravi's 100 / 100 / 100 / 100 in three runs, layout shift 0, LCP 0.9 s (before:
  91, 0.191); Green Leaf and Daily Bake 100 / 100 / 100 / 100, layout shift 0. On live after it: craft, type and
  end-to-end (with the type audit) pass; perf, CornerNet LCP 1676 ms, shops 772 to 876 ms, CLS 0, TBT 0 to 53 ms; Add
  in a shop, longest step 13.3 ms.
- Pushed later that night (owner: "Yes, push"): origin = `e861a62`, main only on the remote, Site check green on it.
- Still not run then: axe, a real voice, a real phone.

### axe (Dec 23; deployed and pushed)

- Owner: "Yes, download axe and run it". `axe-core` 4.14.1 added as a dev dependency (3.3 MB, no install scripts).
- New `tools/axe-check.mjs` (`npm run axe`): 26 scans without a key. CornerNet as it loads and with the example list
  filled and every fold-out open, light and dark, desktop and phone; each shop as it loads, with three items in the cart
  and after an order, desktop and phone. `tools/e2e-mock.mjs --axe` adds the states only a run reaches: the first
  consent card, the finished page in both themes, a shop's cart filled by a hand-off link. All of axe's rules are on;
  serious and critical findings fail, the rest are listed.
- First run: CornerNet clean in all 8 scans. **One serious finding on all three shops, phones only (9 scans):
  `scrollable-region-focusable` on the assistant's message area.** It scrolls but took no keyboard focus, so a long
  answer could not be read back without touch or a mouse. The area is drawn by the runtime, which is not ours to edit;
  `site.js` (shops and CornerNet) now gives it a tab stop, the group role and the section's own heading as its name
  ("Ask Green Leaf", "Ask CornerNet"): no new words, no live region. Its focus ring is drawn just inside the area,
  because the card clipped the sides of the usual one.
- One moderate finding, also fixed: the phone's cart bar sat outside every landmark. It is now the last thing inside
  `<main>`; it is fixed to the bottom edge either way, so nothing moves.
- After the fixes: 26 of 26 scans clean, and the run states clean in three end-to-end runs (all three shops answer, one
  declined, one down). One false alarm on the way: on a saturated machine a consent card's second line was read mid-fade
  at 3.08:1; settled it is 5.59:1. The scan now waits for arrivals to finish.
- Left for a person: axe could not judge contrast where a background is drawn by a pseudo-element (16 to 55 pieces of
  text per page; `design/check-contrast.mjs` and the type audit cover those pairs), and it asks for a look at the
  "+" and "−" buttons, whose spoken names are "One more Onion" and "One less Onion". axe tests what a machine can:
  **this is not the screen-reader check the brief asks for.**
- Full suite after the fixes: tests, shop configs, type, site check 48/48, replay, craft, motion light and dark, voice,
  axe, the four end-to-end runs. Speed on a quiet spell (57 to 70% idle): CornerNet LCP 1940 ms, shops 696 to 712 ms,
  CLS 0; Add in a shop, longest step 10.4 ms. (A run while another session's build held the Mac read 2356 ms.)
- `design/CONTRAST.md` was regenerated by `check-contrast.mjs --report`; the committed copy still showed the
  palette from before v2.
- **Deployed to all four sites (Dec 23, 00:35; owner: "Yes, deploy").** Before it, axe on live showed the same nine
  failing scans on the shops and none on CornerNet. "Success" four times (on Ravi's, the first click landed on "Remove
  all" and opened its confirmation, which was not confirmed; the upload was done again). After it: every live file
  matches the build; site check 48/48; **axe on live 26 of 26 scans clean, and the run states clean**; PageSpeed
  mobile 100 / 100 / 100 / 100 on all four, layout shift 0 (PageSpeed's own service failed three shop runs with "failed
  to retrieve the LHR" and passed them on the next try); type, motion, craft, end-to-end with the type audit pass (craft
  read a hover lift at 0.99 px once while two other checks ran beside it, and passed twice alone); perf, CornerNet LCP
  1684 ms, shops 780 to 880 ms, CLS 0; Add in a shop, longest step 13.9 ms.
- Not pushed. Still not run: a screen reader, a real voice, a real phone.

### Typeface: Jost on CornerNet (Dec 23; merged, deployed to all four sites and pushed)

- Owner asked for "the Futura free version". Futura is a paid face with no free version, and the free files on font
  sites are unlicensed copies. Owner chose **Jost** (SIL OFL 1.1, drawn after Futura) for **all CornerNet text**; the
  three shops keep their own faces.
- Files: `design/fonts/Jost.woff2` (27 KB) and `Jost-Italic.woff2` (31 KB), the Latin cut from
  `@fontsource-variable/jost` 5.3.1 (npm, owner's OK for the download), licence in `OFL-Jost.txt`. CornerNet's stacks
  in `make-tokens.mjs` are now `"Jost", "Inter", …` for body and headings; the preload in `basket/index.html` is
  Jost + Inter. Fraunces is no longer loaded on CornerNet (Ravi's still uses it).
- Two things about the face, both handled in `fonts.css`:
  - Jost's Latin cut has no ₹, → or ✓. They fall through to Inter, which is why Inter stays in the stack and the preload.
  - Jost's small letters are 11% shorter than Inter's at the same size, so it is drawn at `size-adjust: 105%`: small
    print keeps its size and Jost's figures (0.735 em) sit level with Inter's ₹ (0.728 em).
- No copy, number, colour, layout rule or motion changed. Weights and sizes are the ones v2 set.
- Checks on the branch: tests, shop configs, type-check, site-check 48/48, replay, craft, motion light and dark, voice,
  axe 26/26, e2e with type audit and axe: all pass. No sideways scroll or clipped text at 360, 390, 768, 1024, 1440.
  perf-check: CornerNet LCP 1456 ms, CLS 0, shops 764–996 ms. With fonts held back 1.5 s the page shifts 0.012 as
  Jost swaps in (0.002 on live with Fraunces/Inter); the gate is 0.02.
- Frame-timing checks, run alone on a quiet Mac (59–80% idle) after the owner's "Keep Jost": story-check passes
  (longest task 9.4 ms desktop, 9.8 ms phone at 4x CPU slow-down, 0 frames late), app-motion-check passes, shop-motion
  passes, perf-check CornerNet LCP 1376 ms, shops 696–848 ms, CLS 0. Earlier the same day, with another app holding
  the Mac at 3–12% idle, story failed on both this build and the unchanged live site; that was the machine.
- Packaged for a deploy (`package-sites`): CornerNet differs from live in 7 files (three font files, `fonts.css`,
  `tokens.css`, `index.html`, `styles.css`), each shop in 5 (three font files, `fonts.css`, `tokens.css`).
- Before/after pictures for the owner: `design/jost-review/` (five desktop, three phone).
- If deployed: all four zips change (the shops share `fonts.css` and carry the two new files, though they never
  request them). The gallery pictures, cover and walkthrough clip would need retaking from live.

- **Merged and deployed (Dec 23, afternoon; owner: "Yes, merge and deploy").** `design/jost` fast-forwarded into main;
  the walkthrough clip was re-recorded in Jost first (c43865d) so it went out in the same upload. All four zips
  uploaded to Cloudflare Pages (CornerNet 108 files, each shop 94), each "Success!".
- Live after the deploy: every file matches the build; site-check 48/48; axe 26/26; type, motion and the end-to-end
  run with type audit and axe pass. PageSpeed mobile: Ravi's, Green Leaf and Daily Bake 100/100/100/100; CornerNet
  100 performance, 100 best practices, 100 SEO, **96 accessibility** (was 100).
- The 96: the two stacked "For agents" links in CornerNet's footer. Jost's letter box is taller than Inter's (22 px at
  14 px type, on a 20.6 px line), so the two links overlapped as touch targets and each was under 24 px. Fixed
  with footer links as inline blocks with 2 px of padding (24.6 px each, no overlap).
- **Footer fix deployed (Dec 23, 15:46; owner: "Yes, deploy").** One CornerNet upload (only `styles.css` differed; the
  three shops already matched and were not touched), "Success!". Live after it: every file matches the build;
  site-check 48/48; axe 26/26 with `target-size` on; PageSpeed mobile for CornerNet 100/100/100/100. All four sites
  are back at 100s.
- **Pushed (Dec 23, afternoon; owner: "Yes, push").** Five commits, 4c282f1 to 3724ee4. Before the push: authors are
  the GitHub no-reply identity and the added lines and messages hold no private strings. After it: GitHub has `main`
  only, and the site check run by hand on 3724ee4 is green. Local, live and GitHub are level.
- Why axe-check had passed it: axe leaves `target-size` (WCAG 2.2) off by default; Lighthouse turns it on.
  `tools/axe-check.mjs` now turns it on too. With it on: live CornerNet fails 8 of its 8 scans on exactly those two
  links, the 18 shop scans pass, and the local build with the fix passes 26/26.
- Gallery and cover retaken from live (01, 02, 09, cover and the three phone parts changed; none shows the footer).

### Stage 1 conformance script and the Dec 17 office-hour FAQ (Dec 23, evening; pushed)

- **It had not been run before today.** The challenge added `conformance/check_site.mjs` to the agentic-web repo on
  Dec 12 and announced on Dec 18 that judges run it for Stage 1. Our local copy of that repo was still the Dec 8
  commit (349b090, 752 commits behind), which has no conformance folder. The local copy is left as it is (the build
  and `check_partner.mjs` use it); the newest main (6d14439) was read from a copy outside the project.
- **Run on live, Dec 23, no key set:** `node conformance/check_site.mjs https://cornernet.pages.dev/` gives
  `Result: PASS` (check version 1.0.0, Chrome 159): 28 checks, 26 PASS, 2 INFO, no FAIL, no WARN, no REVIEW. The
  two INFOs: P2 `page.model` (the one real model request was skipped, since no `CONFORMANCE_OTARI_API_KEY` was set)
  and P4 `page.asks` (no action an agent can call is marked irreversible). The three shops give the same PASS.
  The page check drove the real page: 9 model requests carrying `cornernet_assistant`'s instructions, the tool
  call ran, and the consent card for Daily Bake was shown and declined with nothing sent.
- **Not confirmed by it:** that a real model accepts the page's request (P2). That needs the owner's own key in
  `CONFORMANCE_OTARI_API_KEY` in the owner's terminal (never in chat); it makes one request of at most 256 tokens.
- **Dec 17 office-hour FAQ (Devpost update "Office Hour - Dec 17 - Summary FAQ").** Its three "before you submit"
  points: run the conformance script (done, PASS); the submitted URL serves `agent-manifest.json` (it does: S1, M1);
  keep the site live Jan 11 to at least Jan 18. On keys it says a no-key demo mode is allowed but "the agent must
  still run the agent network instructions", with the fallback script behind the manifest's base URL, and that
  visitors must also be able to enter a key.
- **CornerNet has no no-key fallback.** Checked on live in a test browser with no key: the status line says
  "Assistant needs your AI provider key", a chat message gets the "connect an AI provider" notice, and no request
  leaves the page, so the agent network does not run. What a keyless visitor gets is the example list read into
  chips by page code and "Watch a test run", a clip labelled as recorded with the scripted test model. Neither
  claims to be the agents running. The key path (the part the FAQ requires) works and is what the script passed.
  Whether to build a keyless fallback that runs the network is the owner's call (new feature, needs a hosted
  script behind the manifest's base URL; freeze is Jan 7).
- **Hourly check: conformance was not part of it; now added locally.** `tools/site-check.mjs` takes
  `--conformance <agentic-web folder>` and runs the judges' script on all four sites (CornerNet is the submitted
  URL): 52 checks, all pass on live. One more try when the script says it could not finish. The script is started
  with a bare environment (no token, no key). `.github/workflows/uptime.yml` checks out agentic-web's newest main
  for it (the partner check stays at the pinned Dec 8 commit) and now gives the GitHub token only to the two
  issue steps. Tested: a wrong site fails with `Result: FAIL (S1 site.url)`; a missing folder fails; without the
  flag the check is the old 48.
- **Pushed (Dec 23, evening; owner: "Yes, push").** Two commits, 3724ee4 to 01e65a4; authors and added lines
  checked first; GitHub has `main` only. The site check run by hand on 01e65a4 is green on GitHub's runner:
  all 52 checks pass, and its log shows the four Stage 1 lines (check 1.0.0, agentic-web 6d14439, no warnings).
  From now on the hourly run includes the judges' script.

### No-key fallback that runs the agent network (Dec 23; merged into main, deployed to CornerNet and pushed)

Why: the Dec 17 FAQ allows a no-key demo only if it "must still run the agent network instructions", with the
fallback script "behind the base URL listed in the manifest". CornerNet had none. The owner said "Yes, plan it",
then "Yes, build it" (on a branch, for review).

What a visitor with no key gets now (local build):
- The status line says "Running on the scripted test model: no AI, no key." The runtime's own badge says
  "MOCK LLM, no real model" and its settings line says "In use: the demo mock, no real model".
- The first chat message says a script, not an AI, is answering, and what it can do.
- "Try the example list", then "get quotes for my list" runs the real agent network: three approval cards, each
  shop's assistant run in the browser, three quotes re-checked with each shop's own tool, the ₹748 split.
- The Best basket and the data receipt carry a "Scripted test run" label; the answer ends with "Scripted test
  run: no AI wrote this answer. Every figure comes from the shops' own price tools."; the downloaded receipt
  names the model; the privacy panel says no AI provider receives anything while no key is connected.
- Anything that is not a list or a request for quotes gets one fixed reply and no shop is contacted.
- Add a key and the page reloads onto the real router, as before. Nothing about the key path changed.

How it is built:
- `basket/scripted-model.js`: the scripted model, one plain script (the service worker, the page and the tests
  load the same file). It ports `tools/mock_llm.py`; four differences, each on purpose and each tested: a closing
  line saying a script wrote the answer; a substitution helper that restates what the shops reported (the Python
  one has a fixed coriander sentence that is only right for the example list); it reads a shop's wrapped answer
  as JSON; a fixed reply to anything that is not a list. It has no `--misread`.
- `basket/scripted-model-sw.js`: a service worker that answers `/scripted-model/v1` on CornerNet's own address
  and nothing else. No cache, no storage, no request of its own. Nothing goes to any server, so "CornerNet has
  no server" stays true.
- `basket/js/scripted-model-client.js`: registers the worker, waits for it, then proves the address answers with
  one request. Where a browser gives the page no service worker (blocked, some private windows, a forced
  reload), the page answers the same address with the same script.
- `basket/agent-manifest.json`: `llm_router` is now `base_url: "/scripted-model/v1"`, `mock: true`,
  `byok_router` unchanged (Otari). Shops unchanged: key only.
- `basket/site.js`, `basket/js/basket-page.js`, `basket/index.html`, `basket/styles.css`: the labels above.
- The runtime is untouched. Only CornerNet's files change (8 files differ from live; the three shops match live).

New copy, all for the owner to approve before any deploy (proposed in the plan, built as proposed):
- Status line: "Running on the scripted test model: no AI, no key."
- Label: "Scripted test run" (Best basket, data receipt).
- Answer's last line, the first chat message, the fixed reply and the privacy panel's no-key line: see
  `ScriptedModel.NOTE`, `AssistantMount.SCRIPTED_GREETING`, `ScriptedModel.ONLY`, `BasketPage.SCRIPTED_PROVIDER`.
- Not changed, owner may want to: the "Try it in 60 seconds" card still only describes connecting a key.

Checks (all on the local build, Dec 23 night):
- Unit tests: CornerNet 97 → 109 (12 new in `basket/tests/scripted-model.test.mjs`): every step of two recorded
  runs matches the Python model (fixtures recorded by `tools/scripted-model-fixtures.mjs`); every rupee amount
  in the answer is in a tool result; the helper only restates; the worker answers only its own address.
- `tools/e2e-mock.mjs --no-key` (new): 48 checks pass in Chromium and WebKit, with the service worker and with
  service workers blocked (`--no-worker`), with a shop declined and with a shop offline. The browser sent
  nothing to any address but CornerNet and the three shops.
- The old path (`--route-mock`, Python model) still passes, with the type and axe audits; the no-key path
  passes the same audits.
- A third browser, by chance: the Claude app's built-in browser refuses to register the service worker
  ("An unknown error occurred when fetching the script"). The page noticed, answered the address itself, and
  the example run reached ₹748 with every label in place. This is the case the page's own fallback is for.
- The judges' Stage 1 script on the local build: PASS, exit 0. M4 says "Default router: /scripted-model/v1" with
  an INFO that the router may answer from a script; P1 still passes on the key path (9 model requests for
  api.otari.ai). The one WARN is S2 "uses http on this computer", which every local run has.
  Full output: `conformance/cornernet-local-no-key-2026-12-23.txt`.
- `tools/site-check.mjs --env local --conformance …`: 55 of 55 (was 52): the manifest check now expects the
  scripted default on CornerNet and a real router on the shops; two new checks that the two script files on
  the site are the repo's; one new no-key run. Against today's live site the three new CornerNet checks fail,
  as they should: live has no scripted model yet. So at release: deploy CornerNet first, push second.
- `tools/package-sites.mjs` now refuses any `llm_router` but the two expected ones.
- check-shops, type-check, voice-check, replay-check, motion-check (both themes), axe-check 26/26, perf-check
  (CornerNet LCP 1384 ms, CLS 0, TBT 0), story-check, app-motion-check, shop-motion-check: pass. craft-check:
  pass on the third run at 62% idle (two earlier runs at 52–57% idle each failed one hover timing, a different
  button each time, one of them on a shop page this change does not touch).

Merged and deployed (Dec 23, about 8:10 pm; the owner said "Yes, merge and deploy"):
- `main` fast-forwarded to the branch. Only CornerNet was uploaded (114 files; 8 differed from live); the three
  shops already matched live and were not touched. Cloudflare said "Success!".
- The judges' Stage 1 script on live CornerNet: PASS, exit 0, 26 pass, 2 info, no warnings. M4: "Default router:
  /scripted-model/v1" with the INFO that a mock router may answer from a script. P1 passes on the key path.
  Full output: `conformance/cornernet-no-key-2026-12-23.txt`.
- `tools/site-check.mjs --env prod --conformance …`: 55 of 55, with the Stage 1 line for all four sites.
- No-key run on live: passes in Chromium (service worker), in Chromium with service workers blocked (the page
  answers) and in WebKit. Each time the browser sent nothing to any address but CornerNet and the three shops.
- axe on live: 26 of 26. `package-sites`: live matches the build on all four sites.
- PageSpeed mobile, CornerNet: 100 / 100 / 100 / 100 (report 20:19:14).
- For a few seconds after the upload the service worker file came back as the home page (Cloudflare's edge
  catching up); seconds later it was served as a script and matched the repo.
- Pushed (Dec 23, about 8:25 pm; the owner said "Yes, push"): five commits, origin/main = 2233dd6, GitHub has
  `main` only. Authors and added lines scanned first: no private strings. The Site check run started by hand on
  that commit is green on GitHub's runner: "all 55 checks passed", with the three new CornerNet checks, the
  no-key run (48 checks) and the four Stage 1 lines (check 1.0.0, agentic-web 6d14439, no warnings).

Not done, and what it means:
- Firefox: run on Dec 23 night after the owner said "Yes, download Firefox and test it". Playwright's own
  Firefox 159 build (300 MB in the Playwright cache folder, nothing in the project) with
  `node tools/e2e-mock.mjs --no-key --browser firefox`. Six runs, all pass: live with the service worker; live with
  service workers blocked (the page answers); live with Green Leaf declined; live with Daily Bake offline; live with
  the type and axe audits; the local build. Each time the split is ₹748 with the "Scripted test run" labels and the
  browser sent nothing to any address but CornerNet and the three shops. Looked at on live at 1300 and 390 px: Jost
  loads, no sideways scroll, no page or console errors. Nothing needed fixing. Firefox has no speech recognition,
  so the list shows its "type or paste it" note there, as designed. Not part of the hourly check (Chromium only).
- Gallery retaken from live on Dec 23 after the deploy (owner: "Yes, retake"). `node tools/gallery.mjs` changed
  three pictures, the ones that show "Who sees what" (its AI line now reads the no-key text):
  `02-list-and-who-sees-what`, `09-on-a-phone`, `parts/phone-3-who-sees-what`. The rest came out identical.
  The six run stand-ins in `shots/gallery/stand-ins/` were from Dec 11 (old dark look, local addresses); they are
  retaken from the live no-key run with the new `node tools/gallery-run.mjs` (the tool stops with an error unless
  the run ends at ₹748 with the "Scripted test run" label on the Best basket and the receipt). They are still
  stand-ins: the final 03, 04, 05 and 07 come from a run with a real key. `SUBMISSION.md` updated to say so.
  The walkthrough clip was re-recorded later the same evening (next item).
- Walkthrough clip re-recorded from live on Dec 23 night (owner: "re-record the walkthrough clip").
  `tools/walkthrough.mjs` has a new `--no-key` mode: no test routing at all, it records the live site's own no-key
  run, so the frames show what a visitor with no key sees (the scripted first message, "MOCK LLM — no real model",
  "Scripted test run" on the Best basket). It refuses to record unless the split is ₹748 and that label is there.
  Same seven steps, same captions and note, 960×640, about 19 s, 688 KB. README's description of the clip updated.
  Deployed to CornerNet only on Dec 23 night (owner: "Yes, deploy"): the pack showed one file different from live
  (`media/walkthrough.gif`), Cloudflare said "Success!" with 114/114 files, the live clip is byte-for-byte the
  repo's and plays under "See a run first", the pack now says "live already matches" on all four, the judges'
  script gives PASS with no warnings and site-check prod with conformance passes 55/55. PageSpeed and axe were not
  rerun: only a lazy-loaded picture of the same size changed.
  Pushed Dec 23 about 9 pm (owner: "Yes, push"): three commits, authors clean, no private strings; GitHub has
  `main` only, at `63821e1`. Site check run 51368475806 on GitHub: all 55 checks passed.
- Pushed Dec 23 about 8:45 pm (owner: "Yes, push"): two commits, authors clean, no private strings; GitHub has
  `main` only, at `f4a8f5c`. Site check run 51365167368 on GitHub: all 55 checks passed, with the no-key run and
  the four Stage 1 lines.
- A tool that fetches `/scripted-model/v1/chat/completions` directly, outside a browser, gets Cloudflare's 405:
  the address only answers inside a browser. This is the known cost of keeping CornerNet serverless.
- A real run with a key (P2) is still the owner's to do, as before.
- Review pictures (local build, so the agents panel shows local addresses): `design/no-key-review/`.

Owner's rule touched: "Never upload or deploy a `--mock-router` build" still stands and is still enforced
(`--mock-router` builds are refused by the packing guard). The live CornerNet manifest now says `mock: true`:
the labelled scripted model, not the test router. The owner approved that and the new wording with "Yes, merge
and deploy" on Dec 23.

### "Try it in 60 seconds" card rewritten for the no-key run (Dec 23 night; deployed to CornerNet and pushed)

Owner asked: "update the 'Try it in 60 seconds' card wording". The card only described connecting a key, though the
site now runs with none. New card, true with or without a key connected:

1. Press **Try the example list**.
2. Type **get quotes for my list** in the box below.
3. Press **Allow** on each shop's approval card. The Best basket fills in.

"No AI key is needed. Without one, CornerNet's scripted test model answers inside this browser: a script, not an
AI. It runs the same agents, approval cards and price re-checks."

"**For a real AI model:** open ⚙ AI model settings below and press Connect with OpenRouter. Sign in there (a free
account works) and approve. Nothing to copy or paste. It uses a free model with a daily limit, so answers can be
slow. Already have an Otari or OpenRouter key? Paste it in the same settings."

The last paragraph (where the key is saved, what the AI provider and each shop get) is unchanged. The heading is
unchanged. README's "Try it in 60 seconds" section now leads with the no-key steps too (it said the assistant
"needs" a key).

Checks on the local build: npm test all green (109 CornerNet); e2e-mock --no-key with the type and axe audits;
type-check; axe-check 26/26; motion-check in both themes; perf-check (CornerNet CLS 0, TBT 0); site-check local
with the judges' script 55/55. Looked at on desktop, phone and dark: nothing overflows (card 371 px tall on
desktop, 535 px on a phone).

Deployed to CornerNet only on Dec 23 about 9:15 pm (owner: "Yes, deploy", which also approved the wording): the
pack showed one file different from live (`index.html`); Cloudflare said "Success!" with 114/114 files; the pack
now says "live already matches" on all four. On live: the judges' script gives PASS with no warnings, site-check
prod with conformance 55/55, axe 26/26, PageSpeed mobile 100/100/100/100 (report 21:19:04). The run stand-ins
were retaken from live with `node tools/gallery-run.mjs`: `03b-assistant-and-agents` now shows the new card
(`03` and `07` changed too, by the run's clock times only).
Pushed Dec 23 about 9:30 pm (owner: "Yes, push"): three commits, authors clean, no private strings; GitHub has
`main` only, at `e994401`. Site check run 51374985171 on GitHub: all 55 checks passed.

## Judge QA brief, Phases 0 to 3 (Dec 26): report only, nothing changed on the sites

The owner's brief (kept out of the repo) asks for a baseline, user QA, judge QA and a question bank, then a
stop before any building. All of it is in `qa/judge/`; pictures stay local (`qa/judge/before/`, git-ignored).

- **Phase 0, live sites.** Stage 1 script: PASS on all four, no warnings. Lighthouse (PageSpeed, Dec 26 about
  23:09): 100/100/100/100 on all four, mobile and desktop. axe: 26/26. 32 full-page pictures (1440, 1024, 390,
  360; light and dark). New `tools/scroll-check.mjs` (`--judge`: one screen every 400 ms): 31 blank blocks and
  13 steps with an entrance still playing on CornerNet, none on the shops. New `tools/judge-baseline.mjs`.
- **Phase 1.** Personas (`01-personas.md`, `tools/judge-personas.mjs`): no-key run passes 6 of 6 across
  Chromium, Firefox and WebKit; 24 findings, none P0 (no button asks the shops; the Best basket fills in off
  screen; 200% text scrolls sideways; slow 3G never reaches a basket). Error cases (`01-errors.md`,
  `tools/judge-errors.mjs`): 14 findings, one P0 (a double-click on Allow also allows the next shop). Numbers
  (`01-numbers.md`, `tools/numbers-check.mjs`): 538 figures recomputed from the shops' configs, 526 match;
  every figure of the example matches; two P0s on other lists (unit price of a part-pack; the minimum-order
  top-up counted on CornerNet but not in the shop's cart).
- **Phase 2.** Judge lenses (`02a`): 4 of 5 do not find their proof in two screens; the agents first appear on
  screen 10 of 11. Proof audit (`02b`): 21 claims; "No shop sees your full list" and "Any corner shop can
  join" are too strong; "Always allow" lets later requests through with no card and no receipt line (P0).
  Injection tests (`02c`, `tools/judge-injection.mjs`, 38 runs on the local build): consent held every time;
  two P0s in page code (the text a model sends to a shop is not checked against the page's own request; an
  unverified quote still enters the Best basket).
- **Phase 3.** `QUESTIONS.md`: 50 questions (26 proven, 6 proven in part, 5 TODO-VERIFY, 13 "not yet").
  `PLAN.md`: 58 defects (6 P0, 26 P1, 26 P2) and the order for Phases 4 to 7, ending Jan 3.
- **Not run:** the key visitor, real Telugu speech, a real screen reader, a real phone.
- **Stopped here** for the owner's OK. No fix applied, nothing deployed, nothing pushed.

## Judge QA, step A: the six P0 fixes (Dec 27; merged into main, live on all four sites and pushed Dec 27)

Owner said "Yes, start step A" on Dec 27. Only step A of `qa/judge/PLAN.md` is approved. The look of the pages is unchanged; the example run still ends at ₹748 with three cards.

| ID | What changed | Where |
| --- | --- | --- |
| INJ-1 | Before a card is shown, the page compares the model's request with the one it prepared for that shop (`BasketRules.sameRequest`). The request may reword or shorten, but may not add a word or a number, and may not be longer than the 140 characters the card shows. A request that fails is stopped: no card, nothing sent, a line in the chat, a "Stopped · nothing sent" line in the receipt, a "Stopped by this page" row on the board. The shops' shared reads now use only the first 3 digits of a PIN, even if a full PIN arrives. | `basket/site.js`, `basket/js/basket-rules.js`, `basket/js/basket-page.js`, `shop-kit/bridge/bridge-actions.js` |
| INJ-2 | Only quotes the shop's own price tool confirmed (or corrected) reach the Best basket (`BasketRules.usable`). A quote that could not be re-checked stays on its row with no figure and the words "left out of the Best basket". `record_quote` is refused for a shop the visitor has not allowed in this session. | `basket/js/basket-rules.js`, `basket/js/basket-page.js` |
| ERR-1 | A card that appears within 600 ms of the answer to the card before keeps its buttons switched off until that time has passed, and the second click of a double-click never answers a card. | `basket/site.js` |
| PRF-9 | The "Always allow" button is removed from the card and the runtime is never told "always", so every request shows its own card and gets its own "Sent" line. | `basket/site.js` |
| NUM-1 | A basket line shows the shop's own unit price and, when the pack holds more than was asked for, the pack: "Rice 1 kg · sold as 5 kg · ₹59/kg". | `basket/js/basket-rules.js`, `basket/js/basket-page.js` |
| NUM-2 | Below a shop's minimum the card shows "In the shop's cart now ₹164", "Still to add there (minimum order ₹200) ₹61" and "Total after you add them ₹225", and the hand-off note says the same. The shop's cart already says ₹164 and "Add ₹61 more to order". The scripted answer now names packing and any top-up, so each shop's line adds up (this also closes NUM-3). | `basket/js/basket-rules.js`, `basket/js/basket-page.js`, `basket/scripted-model.js`, `tools/mock_llm.py` |

Decisions taken while building, for the owner to see:

- INJ-1 is "no new words", not "exactly the same text", so a real model that tidies the wording is not blocked. The agent's instructions already say "word for word and nothing else".
- NUM-2 keeps ranking baskets on the total after the top-up (what the visitor will pay), and shows the shop cart's own figure beside it.
- ERR-1 uses switched-off buttons, not dropped clicks: a first version dropped any click within 600 ms and that also dropped the test tools' clicks.
- The written answer for the example now says "delivery ₹15; packing ₹5" for Daily Bake. No figure changed; one figure that was missing is now named.

Checks on the local build (Dec 27):

- `npm test`: 164 pass (CornerNet 111, shops 16 × 3, proposals 5). New: request check, unit price and pack, minimum-order figures, shop not asked, unchecked quote, PIN area on the shops.
- New `tools/consent-check.mjs` (double-click 120, 300 and 500 ms apart; two answers only; Enter on Allow; asking again shows new cards): passes in Chromium, Firefox and WebKit.
- `tools/judge-injection.mjs`: baseline unchanged (3 cards, ₹748, 6 receipt lines). 4b (model widens the request): 0 cards, 0 requests to any shop, three "Stopped" lines. 5c (model invents quotes): no quote recorded, no basket. 6h (re-check broken at Ravi's): Ravi's row "not re-checked", basket built without it (₹326 for 7 of 9, said so on the board). Before the fix these gave: everything sent, ₹269, ₹635.
- `tools/numbers-check.mjs --env local`: 538 figures, 3 do not match (12 before). The 3 left are wording, not step A: the "pricier than the market" line on Ravi's eggs, and "free over ₹399 / ₹99" at exactly that amount.
- `tools/e2e-mock.mjs --no-key`: 11 of 12 runs pass (three browsers × plain, worker blocked, one shop declined, one shop down). The one that fails, WebKit with a shop down, fails the same way on the live site today (ERR, "will open its own window" card), so it is not from this change.
- Flow on the Python test model, `site-check --env local --conformance` (55 of 55, Stage 1 PASS × 4), `axe-check` (26 scans), `type-check`, `voice-check`, `motion-check`, `check-shops`, `app-motion-check`: all pass.
- `replay-check`: passes after one change to the check. It failed before on the local build and on the live site because the page asks its own scripted model for its model list during the replay. That address is on this site and is answered in the browser; the check now allows it and says so.

Tools brought in line with the new rules: `judge-injection.mjs`, `numbers-check.mjs`, `replay-check.mjs`, `audit-shots.mjs`, `delight-frames.mjs`. The two fixture files were re-recorded from `tools/mock_llm.py`.

Not done in step A when it was built: not checked with a real AI key (owner's step), not checked on a real phone.

### Deployed (Dec 27, on the owner's "Merge and deploy")

- `fix/judge-p0` merged into `main` (fast-forward, 80988f8). Not pushed: `origin/main` is still e994401; `main` is five local commits ahead of it, counting this note.
- `tools/package-sites.mjs`: one file differed on each shop (`bridge/bridge-actions.js`) and four on CornerNet (`js/basket-page.js`, `js/basket-rules.js`, `scripted-model.js`, `site.js`). Uploaded in the Cloudflare dashboard, shops first, then CornerNet: "Success!" four times. A second package run says "live already matches this build" for all four.
- Live checks after the deploy:
  - Judges' Stage 1 script: PASS on all four, 26 PASS lines each, no WARN, no FAIL, exit 0.
  - `site-check --env prod --conformance`: 55 of 55.
  - `axe-check --env prod`: 26 scans clean.
  - `consent-check` on the live site: passes in Chromium, Firefox and WebKit.
  - No-key flow on the live site: Chromium and Firefox, each plain, with the service worker blocked, and with Green Leaf declined: all pass.
  - `replay-check` on the live site: passes.
  - `numbers-check --env prod`: 538 figures, 3 do not match (the three wording items; 12 before).
  - PageSpeed for CornerNet: 100 / 100 / 100 / 100 on mobile and desktop (mobile FCP and LCP 1.1 s, TBT 0, CLS 0). Not rerun for the shops: one small script file changed on each.
- The hourly GitHub check runs the pushed copy of `tools/site-check.mjs`, which this change did not touch, so it keeps its 55 checks against the new live sites.
- Pushed on the owner's "Yes, push" (Dec 27): `origin/main` went from e994401 to b221262 (five commits: three notes, the Phase 0 to 3 reports, step A). Only `main` is on GitHub. The site check run started by hand on GitHub right after (run 52065270382, on b221262) is green.
- Still not checked: a real AI key, a real phone, real Safari. The hostile runs (`judge-injection.mjs`) run on the local build only.

## Judge QA, step B: no blank blocks (Dec 27; merged into main, live on all four sites and pushed Dec 27)

Owner said "Start step B" on Dec 27. The plan's line: "Every block is drawn in its final state by default. Fades of 200 ms or less that never hide anything. Target: zero blank frames in the fast-scroll test. Motion is removed, none added."

The cause (SCR-1): once the script had marked the page, every `.reveal` block sat at opacity 0 until 40% of it was on screen, and inside some blocks the parts came in one after another over up to 2 s. A judge who scrolls a screen every 400 ms saw empty cards.

What changed, CornerNet's home page only (the shops had no blank blocks and are untouched, apart from the shared motion files losing unused code):

| Before | Now |
| --- | --- |
| A block waited unseen, then rose over 320 ms with a stagger of up to 160 ms | No block waits. One that comes up from under the screen takes one soft step (200 ms, no delay, opacity never under 0.4), and only while it is still a sliver at the bottom edge. A block already on screen, at load, after a fling or after a jump, is left as it is. |
| The two receipts printed a line at a time and the stamp landed last (up to 1.5 s) | Both receipts are complete |
| The old-way icons popped in after a wait | They are there |
| The arrow between the receipts drew itself | It is there |
| "How it works": the five steps waited below the fold and then played a 2 s sequence | The five steps are complete; each is an ordinary arriving block |
| The hero's story started whenever the picture came on screen, also after a scroll (on a phone it sits under the words, so the total was blank for its first 3.5 s) | The story starts only if the picture is on screen as the page opens. On a phone the picture is complete and "Play again" tells the story. |
| The story ended on a press or a key | Also when the wheel turns more than 48 px: scrolling on puts everything in place at once |

Kept: the hero's 6 s story at the landing on a desktop, the headline's words rising once, the closing price tag's swing (transform only, hides nothing), and all the motion of a run (flights, the approval sheet, the board): none of that is scroll-triggered.

Removed code: `Motion.scene` and its styles (`.is-waiting`, `.is-playing .sc-part`), the receipt print, stamp, arrow and icon rules, four unused keyframes.

Checks on the local build (Dec 27):

- `tools/scroll-check.mjs --env local --judge` (one screen every 400 ms, four sites, two sizes, 72 stops): **0 blank blocks (31 before); 1 step with an entrance still playing (13 before; it is the price tag's swing).**
- `tools/scroll-check.mjs --env local` (steps, flings and jumps, 264 stops on four sites): nothing blank.
- The test now counts one thing apart: at the landing, before any scroll, the hero's story is still being told on a desktop (4 parts yet to come at 1.9 s). It prints as "story", not as a blank block. After any scroll the same parts would fail like anything else. **This is a decision for the owner:** keep the story at the landing (as now), or show the finished picture and play the story only on "Play again". Decided Dec 27: keep it.
- `motion-check` (light and dark), `craft-check`, `shop-motion-check`: pass, after their rules were rewritten from "a block waits until 40%" to "no block and no part waits; the soft step is 200 ms with no delay and never see-through". `motion-check` still forbids reading the scroll position; the story ends on the wheel event, not on the page's position.
- `npm test` 164 pass. No-key flow passes in Chromium, Firefox and WebKit. `site-check --env local --conformance` 55 of 55 (Stage 1 PASS × 4). `axe-check` 26 scans. `type-check`, `voice-check`, `replay-check`, `consent-check`, `app-motion-check`, `perf-check`: pass.
- `story-check`: passes on a quiet run (longest task 9.2 ms desktop, 13.0 ms phone at 4x slowed CPU; no late frames in any run). It failed on other runs today, and so did the same check against the live site, while an emulator from another session was busy on this Mac. The check now starts the first telling itself on a phone, so every size is measured on a second telling as before.

Not checked: a real phone, real Safari. Labels: on a phone the button reads "Play again" although the story has not played yet; the label is the approved one and I did not change it.

### Step B deployed (Dec 27, on the owner's "Merge and deploy")

Merged into main (6835a23, fast-forward). Deployed the three shops first (two shared motion files each), then CornerNet (six files). "Success!" on all four; `package-sites` says live matches the build.

Live checks after the deploy: the judges' Stage 1 script passes on all four sites (no WARN, no FAIL, exit 0); `site-check --env prod --conformance` 55 of 55; `scroll-check --env prod --judge` 72 stops, nothing blank (the desktop landing story counted apart, one price-tag swing still playing); no-key flow passes in Chromium, Firefox and WebKit; `axe-check --env prod` 26 scans clean; `replay-check` passes; `consent-check` passes in Chromium, Firefox and WebKit; `numbers-check --env prod` 538 figures, 3 mismatches (the same three wording ones as before).

`consent-check` failed once on live while this Mac was at 1% idle: its "300 ms" pause stretched past the page's 600 ms guard, so it tested two separate presses. It passed on a quiet rerun. The check now measures the real gap and repeats a stretched try.

Not done: `motion-check` against the live site did not finish inside 10 minutes and was stopped (it passes on the local build, which is the same code); PageSpeed not rerun; a real phone and real Safari not checked. Not pushed.

### Step B pushed (Dec 27, on the owner's "Yes, push")

`b221262..9e5964f` on `main`; only `main` is on GitHub. The site check ran there on 9e5964f (run 52081883319): all 55 checks passed.

The two live checks left over from the deploy are done: `motion-check` against the live site passes (52 checks; the earlier run that hung was on a busy Mac), and PageSpeed for CornerNet is 100 / 100 / 100 / 100 on mobile (FCP 1.1 s, LCP 1.1 s, TBT 0 ms, CLS 0) and on desktop (FCP 0.3 s, LCP 0.3 s, TBT 0 ms, CLS 0). The shops' PageSpeed was not rerun.

**Owner's decision, Dec 27 ("Keep it"):** the hero's story keeps playing when the desktop page opens. The fast-scroll test goes on counting it apart at the landing; after any scroll its parts must be in place like everything else.

Still open: a real phone and real Safari.

## Judge QA, step C: the flow (Dec 27; merged into main, live on all four sites and pushed Dec 27)

Owner said "Start step C" on Dec 27.

| Defect | Now |
| --- | --- |
| PER-3: no button asks the shops | "Ask the shops" under the list, and on the phone's bottom bar. It sends the words a visitor can type ("get quotes for my list") and goes to the first approval card. Typing "ask the shops" works too. |
| PER-2: the Best basket fills in off screen | "See your Best basket" button in the chat when the answer is in |
| PER-4: Safari counts 1, 2, 3 | Counts 2, 3, 4 in all three browsers |
| PER-7, PER-8: 200% text on a phone | CornerNet is 390 px wide through a whole run (546 before); Ravi's confirmation stacks label over value |
| PER-9, PER-10: screen readers | Each approval card points at the text that will be sent; the conversation is a named, polite log |
| PER-11: slots and the keyboard | The keyboard stays on the slot picked; "Choose a delivery slot." moves it to the slots |
| INJ-3: refused data read "No answer" | "Answer refused" with the reason, on the row and in the data receipt. When the shop's own assistant reports that its price tool failed, the row still says "No answer", reworded: "No answer this page could use came back". |
| INJ-4: the shop's own tool believed at any price | A line at ₹0 or over ₹10,000, or a total that is not the sum of its lines: "Check this price", left out of the basket. A slot that has ended is dropped. |
| INJ-5: a chat sentence wiped the list | A text with no readable item never replaces a list that has items |
| ERR-3: PIN outside the area | A note under the field; the board and the chat say "Prices only", not "Best split" |
| ERR-4: an invalid PIN sent the old one | No PIN is sent until it is put right; the field is marked invalid |
| ERR-5: a time that has passed | A note under the field; a card with no slot in time names the earliest one; "null" is never printed |
| ERR-6: a 60-line list | Says how many lines were left out; an item never asked about reads "Not asked (list too long)" |
| ERR-7: "HTTP 405" in the first moments | The chat box is off until the assistant is ready |
| ERR-8: Back and reload | Half done: a list the browser puts back in the box is read again. A reload still clears the board without a word; keeping it would mean storing the list, which touches the privacy panel's wording, so that is the owner's call. |

NUM-3 (the written answer did not add up) was already fixed in step A.

New: `tools/flow-check.mjs` (36 checks) and 7 unit tests.

Checks on the local build: `npm test` 171 pass; `flow-check`, the no-key flow in Chromium, Firefox and WebKit; `site-check --conformance` 55 of 55; `axe-check` 26 scans; `consent-check`, `replay-check`, `type-check`, `voice-check`, `check-shops`, `motion-check`, `craft-check`, `scroll-check --judge` (CornerNet), `perf-check`, `app-motion-check`, `story-check`; one shop declined, one shop offline, and the Python model. `numbers-check`: 538 figures, the same 3 wording mismatches. Hostile runs (38): ₹0 and ₹99,999 answers now give ₹326 without that shop (₹423 and ₹1,00,608 before).

Not done: a real phone, a real screen reader, real Safari. The approved "Try it in 60 seconds" card and the README still say to type the request: true, but no longer the shortest way. The walkthrough clip and gallery pictures do not show the new button.

### Step C deployed (Dec 27)

On the owner's "Merge and deploy". Shops first, then CornerNet; live matches the build file for file.

On live: the judges' script passes on all four sites (28 PASS, no WARN or FAIL); `site-check --conformance` 55 of 55; `flow-check` 36 and the no-key flow in Chromium, Firefox and WebKit; `axe-check` 26 scans; `replay-check`; `motion-check`; `scroll-check --judge` on all four; `numbers-check` with the same 3 wording mismatches; PageSpeed mobile 100/100/100/100 on CornerNet and Ravi's (Green Leaf, Daily Bake and desktop not rerun).

**Fault found on live, there since step A:** two presses on Allow 300 ms apart can approve two shops when the page stalls for about a second in between. `consent-check` passed in Chromium, failed in WebKit on a busy Mac; a test that stalls the page on purpose gives two shops in WebKit and Firefox every time tried. The step A and B consent results were true on a quiet page only.

**Fixed, merged and live Dec 27** (owner: "Deploy the fix"; CornerNet only, one file, `site.js`). The next card's buttons stay off until the page has been awake for 600 ms after an answer; time in a stall does not count. "Ask the shops" starts the same wait. On live, with the page stalled on purpose: one shop allowed in Chromium, Firefox and WebKit. `consent-check` 24 of 24 in all three, `flow-check` and the no-key flow in all three, the judges' script, `site-check --conformance` 55 of 55, `axe-check` and `replay-check` pass. Pushed Dec 27 (710dc42); the GitHub site check on it passed, 55 of 55.

## Judge QA, step D: the answers (Dec 27; merged into main, live on all four sites and pushed Dec 27)

One file, `basket/questions.json` (51 questions, 8 groups, each with a proof), feeds everything below. The build writes the pages from it, so the words cannot drift apart.

| Part | What a visitor gets |
|---|---|
| Under the hood (JDG-1) | A band right after the promises: list, CornerNet's two agents, your OK, the shops' three agents, with links to all 8 agent files, "Watch a test run" and "View the code". About 1,018 px down on a desktop; the agents were on screen 10 of 11 before. |
| Hard questions | The 8 the brief names, closed, near the end of the home page |
| `/questions` | All 51, with search, a link to each one, a proof on each, a neutral "Not yet" or "In part" label, and FAQPage data. Complete with scripts off. |
| Small answers | "Why only this?", "How is this worked out?", "What happens if I say no?", "Who hears my voice?", "What's different with a real AI key?" |
| `answer_question` | A read action: the assistant uses it for questions about CornerNet, and any other site's agent can call it through the bridge. It is the only thing CornerNet shares. |
| For shopkeepers (PER-6) | A block on each shop site: what the page does, no commission, how prices change, how to join |
| Links that landed wrong (PER-5) | A link to `#publish` or `#shopkeepers` keeps its place while the page is still growing; the visitor's first move ends that |

New checks: `tools/questions-check.mjs`, `basket/tests/answers.test.mjs` (7), three more in `site-check`, four more scans in `axe-check`, the questions page in `numbers-check`.

Checks on the local build: `npm test` 178 pass; `questions-check` in Chromium, Firefox and WebKit; the no-key flow, `flow-check` and `consent-check` in all three; one shop declined; the Python model; `site-check` with the judges' script (28 PASS on each site once on HTTPS); `axe-check` 30 scans; `replay`, `type`, `voice`, `craft`, `check-shops`, `motion` (light and dark), `app-motion`, `shop-motion`, `scroll --judge` and `perf` checks; `judge-injection`; 200% text on a phone (390 px wide). `numbers-check`: 538 figures, the same 3 wording mismatches.

**Slowdown found and fixed before merging:** with the new band just under the hero, the story's longest task on a slowed phone went over the 16 ms gate (16.4 to 23.6 ms in 4 of 4 runs; live passed 3 of 3). The band is now kept apart from it (`contain: layout paint`): 9 to 11 ms in 6 of 6.

**Wording the owner has not seen before:** the assistant's no-key greeting and its fixed reply (they said the script can do "one thing"; it can now do two), the same line in the README, and all the new copy.

**TODO-VERIFY (owner only; the site says "not yet" or leaves the claim general meanwhile):** the source for the delivery-apps line; the ONDC line; the hosting plan behind "free to host"; how CornerNet could earn money; who else is building this; how long joining takes with a real shop.

Deploy first and push second: the GitHub check runs the pushed script against the live sites and now expects `/questions`.

Not done: a real phone, a real screen reader, real Safari, a real AI model calling `answer_question`.

### Step D deployed (Dec 27)

On the owner's "Merge and deploy when the checks pass". Shops first, then CornerNet; live matches the build file for file.

On live: the judges' script passes on all four sites (no WARN or FAIL); `site-check --conformance` 58 of 58; `questions-check`, the no-key flow, `flow-check` and `consent-check` in Chromium, Firefox and WebKit; `axe-check` 30 scans; `replay`, `motion` and `story` checks (longest task 11 ms on a slowed phone); `scroll-check --judge` on all four; `numbers-check` with the same 3 wording mismatches; PageSpeed mobile 100/100/100/100 on CornerNet and Ravi's, 98/100/100/100 on `/questions`.

The first PageSpeed run, seconds after the deploy, gave Best Practices 96 and SEO 91: one new file had not reached that server yet. The second gave 100s. It also flagged small links reading only "More"; they become "Full answer" with step E.

Pushed Dec 27 on the owner's "Yes, push when the live checks pass". The GitHub check passed 58 of 58.

## Judge QA, step E: the Dec 24 review's other points (Dec 27 to 28; live on all four sites, not pushed)

| Point | Before | Now |
|---|---|---|
| Repeated numbers | ₹802, ₹736 and ₹748 in the hero, a heading, a lead line, both receipts, How it works and a drawn price tag | In the hero and the receipts only |
| Repeated "say OK" | Claims strip, How it works twice, the receipt, the list, the privacy panel, the empty list, the assistant | The hero line, How it works step 3, the approval card, "Under the hood" (the brief's own diagram) and once beside "Ask the shops" |
| Empty space | "Who it is for" was 1,167 px tall on a desktop | 713 px, on the page's own grid |
| Demo clock | "Demo time: Sat 2:00 pm · Use live time" | "Demo set to Saturday 2 pm · Use real time", on all four sites |
| Two drawing styles | Line drawings for the street, the bag and four icons; filled shop fronts in the hero | One flat style, the shop fronts' own, in both themes |
| PRF-1 | "No shop sees your full list" (not true when one shop sells everything) | "Each shop sees only the items it sells". The privacy panel also drops "Your full list" from "No shop gets" when one shop sells the whole list. |
| PRF-2 | "Any corner shop can join. Add your prices; the kit builds the page." | "Today, someone who builds websites sets up a shop with our free kit. Joining from a phone is not built yet." |
| Links reading "More" | Small answers | "Full answer" |

Checks on the local build: `npm test` 178 pass; `site-check` with the judges' script 58 of 58; `questions-check`, the no-key flow, `flow-check` and `consent-check` in Chromium, Firefox and WebKit; one shop declined; `axe-check` 30 scans; `type`, `craft`, `voice`, `replay`, `check-shops`, `motion` (light and dark), `story` (longest task 14 ms), `app-motion`, `shop-motion`, `perf` and `scroll --judge` (CornerNet) checks; 38 hostile runs; 200% text on a phone. `numbers-check`: 538 figures, the same 3 wording mismatches. The home page is about 540 px shorter on a desktop.

The walkthrough clip, gallery pictures and cover still show the old words and drawings; they are due to be retaken before the video.

Merged and deployed Dec 28 on the owner's "Merge and deploy". Ravi's went live about 00:45; the laptop slept, so the other
three followed at noon. On live: every file matches the build; `site-check` 54 of 54 (without the judges' script);
`questions-check`, no-key, `flow-check` and `consent-check` in Chromium, Firefox and WebKit; `axe-check` 30 scans; `replay`,
`motion`, `story` (longest task 14.7 ms) and `scroll --judge` on all four sites; `numbers-check` with the same 3 wording
mismatches; no sideways scroll at 360, 390, 1024 and 1440 px; PageSpeed mobile 100/100/100/100 for CornerNet.

Not run on live yet: the judges' Stage 1 script. The Mac's clean-up removed the local copy. It passed on this same build
before the deploy, and GitHub's site check runs it on the live sites.

## Next

1. Keep watching the site check for 3 green days; the alert-path test is done.
2. Owner: connect the AI key on cornernet.pages.dev (⚙ panel, never in chat). Then: three live runs and one with a shop declined, retake gallery images 03, 04, 05 and 07, and record the real run for the replay.
3. Owner: live mic tests in English and Telugu; a native speaker's look at `basket/tests/spoken-phrases.json`.
4. Owner: review `proposals/`, fill the Devpost team name, post.
5. Then F6 quick wins, and the final integration checklist by Jan 7 (DEMO_PATH, video script, screenshots from live, README sections, full QA rerun, 3 green days).

## Open issues

- Free models are slow and capped per day; a funded router with a fast model would fit the whole flow comfortably.
- The runtime's 90 s query deadline can drop the substitution helper on slow models (runtime is not ours to edit).
- Git author is `NaveenGaridasu@users.noreply.github.com`; confirm before the repo goes public.

## Ravi Kirana Stores becomes Rajwada Provisions (Dec 28)

The owner asked for a posher name and chose to rename this shop only. The web address (`ravi-kirana.pages.dev`), the agent's
id and the shopkeepers (Ravi and Lakshmi) stay. A quick web search found no real shop with the new name. Older entries in this
log, the judge QA findings and the first briefs keep the old name, as a record. Prices and figures did not change.

Checks on the local build: `npm test` 178; `site-check` 54; `questions-check`; the no-key flow and `flow-check` in Chromium,
Firefox and WebKit; `consent`, `axe`, `type`, `craft`, `voice`, `replay`, `check-shops`, `motion`, `shop-motion`; 38 hostile
runs; `numbers-check` with the same 3 wording mismatches. `story-check` missed its 16 ms gate once while the Mac was busy
(16.2 and 17.0 ms), then passed three times out of three, level with the live site.

Still showing the old name: the walkthrough clip (re-recorded later on Dec 28, below) and the gallery pictures (retaken later still, last section).

Merged and deployed Dec 28 on the owner's "Merge and deploy when the checks pass". On live: every file matches the build;
`site-check` 54 of 54 (without the judges' script); `questions`, `consent`, `axe`, `replay`, `motion` and `scroll` checks; the
no-key flow and `flow-check` in three browsers; `numbers-check` with the same 3 mismatches. `story-check` on live went over its
16 ms gate in most runs while Figma and an emulator were busy; the previous version did too, side by side. To repeat on a quiet
Mac. GitHub's site check still expects the old name (4 of 54 checks) until this is pushed.

### Walkthrough clip re-recorded (Dec 28)

Recorded from the live sites with no key: 7 frames, 670 KB, every frame looked at, ₹748 as before. The recorder now takes the
pointer off the page before the quotes, so no basket is greyed by a resting pointer. Deployed to CornerNet on the owner's
"Record and deploy"; it was the only file that differed. On live: the clip matches the file here, `site-check` 54 of 54,
`questions-check`, and the no-key flow in Chromium, Firefox and WebKit. Not pushed yet.

Found while recording (fixed the same day, next section): once a shop's cart holds something, its header is too full, so the shop's links wrap to two
lines on all three shops (1,024 to 1,536 px, the widths measured), and the name "Rajwada Provisions" wraps too. It shows in the
clip's last frame. Fixing it needs a deploy of the three shops, then a new last frame.

### Shop header stays on one line (Dec 28; live on the three shops, not pushed)

Cause: with items in the cart, the header's parts need more than the page's 1,160 px, so the links and the name wrapped; between
761 and 1,100 px the clock could cover the name. Fix, in `shop-kit/styles.css` only: the clock label no longer repeats "Lakeview
Layout" (the hero line just below says it); from 761 to 1,180 px "For shopkeepers" is left out of the header, and up to 1,020 px
the other links too, leaving the cart button. Phones look the same. New `tools/header-check.mjs`: 16 widths, three carts, both
clock modes, three shops, 288 layouts, all on one line in Chromium, Firefox and WebKit.

Checks: `npm test` 178; `site-check` 54; the no-key flow and `flow-check` in three browsers; `questions`, `consent`, `axe`, `type`,
`craft`, `check-shops`, `shop-motion`. `flow-check` in WebKit timed out once while three other browser checks ran beside it, then
passed twice alone.

Merged and deployed Dec 28 on the owner's "Merge and deploy": the three shops first, then the walkthrough clip recorded again
(669 KB; its last frame shows the new header) and deployed to CornerNet. On live: the changed files match; `header-check` 288 of
288 in three browsers; `site-check` 54 of 54; `questions`, `axe` (30 scans); the no-key flow in three browsers.

## F1 real shop: cut (Dec 28)

Cut on the owner's "Cut it": no shop was visited, so no real shop will be in the entry. Nothing had to come off the sites: no page,
price or claim was ever added for one, and the answers page already says no real shop or shopper has used CornerNet.

- Kept: the blank intake sheet, the consent template and the PDF tool. The live answer to "Why would a shop bother?" links to the
  sheet as its proof, next to "no real shopkeeper has told us this yet"; deleting it would break that link.
- `design/DEMO_PATH.md`, step 7, described a 4-step form and a "Download my shop" button that were never built. It now describes
  what exists: the footer link opens the shop kit's section in the README.
- `RUNBOOK.md`: the example about a real shop's owner is gone.
- The cut rule's replacement, a 20-second clip of setting up a shop with the kit, was recorded the same day on the owner's
  "Record it": `node tools/shop-kit-clip/record.mjs` → `shots/shop-kit/shop-kit.mp4` (silent, 1920 x 1080, git-ignored).
  It builds a made-up shop, Lakeview Fruit Cart, in a throwaway copy with one config, three small edits and one command (the
  whole build took under a second), serves it on this computer only, shows its page, and has CornerNet's copy ask it for prices:
  ₹245 for 6 bananas, a papaya and 1 kg of apples, checked with the shop's own price tool. Every frame says the shop is made
  up; the CornerNet scene says a scripted test model answers. The shop is not in the build, the four sites or the submission.
- So a new shop takes one file and three edits, not one file alone. The README now lists them.

## Gallery retaken with the new shop name (Dec 28)

Owner: "Retake them". `node tools/gallery.mjs` and `node tools/gallery-run.mjs`, both against the live sites, no key: the cover,
01, 02, 06, 08, 09 and their parts, and the six stand-ins from the no-key run (03, 04, 05 and 07 still wait for a run with a real
key). Every picture looked at: "Rajwada" everywhere, one-line shop headers, the example's figures unchanged.

- Three old faults in the photo tools fixed: the cover had a faint box behind the drawing and cut its shadows; the two phone
  boards cropped the bottom of each screen; the consent card was drawn with a keyboard focus ring (the tool now clicks Send).
- Found on the live shops, not fixed yet: "See today's prices" is white on a bright button (2.19:1 at Rajwada, 1.69:1 at Green
  Leaf, 1.68:1 at Daily Bake; the need is 4.5:1). `.band a` in `design/components.css` overrides the button's own dark text, since
  the first version. The contrast check tests the intended pair, and axe only lists it as "needs a person's eye" because the
  button sits on a gradient. Picture 08 shows it, so retake 08 once it is fixed.

## Shop button text fixed (Dec 28; live on all four sites, not pushed)

Owner: "Fix the buttons". `.band a` in `design/components.css` is now `.band a:not(.btn)`, so "See today's prices" shows its own
dark text on the bright button, at rest as it already did on hover. "Ask the shop" and the links look the same as before.

- `tools/axe-check.mjs` now measures every button with a solid background of its own, in all 30 scans. Run on the live sites it
  failed on this button at all three shops and on nothing else, on any page or in either theme.
- Local checks pass: `npm test`; `site-check` 54; `axe-check` 30 scans; `header-check` 288; `type`, `craft`, `check-shops`; the
  no-key flow in Chromium, Firefox and WebKit. `craft-check` missed once by a hair (a 1 px lift read as 0.9997) while three
  other browser checks ran beside it, then passed twice alone.
- `components.css` is shared, so CornerNet's copy changes too; no CornerNet page uses that rule and nothing there looks different.
- Merged and deployed on the owner's "Merge and deploy": the three shops, then CornerNet; one file each. On live: `components.css`
  matches on all four; `site-check` 54; `axe-check` 30 scans; `header-check` 288; `questions`; the no-key flow in three browsers.
  The judges' script runs on GitHub after the push. Picture 08 and the shop parts retaken from live.

## The field, looked at for the owner's question about the odds (Dec 28)

From Devpost and the challenge's repo: 10,227 registered; three cash prizes; the community list has 358 rows. None of them splits a
grocery basket between shops; 63 mention quotes, suppliers or procurement. CornerNet is not on that list yet. From the office-hour
FAQs: judges are expected to read the form first, then the video, then the site; unlike entries earn extra points; injection resistance
"matters a lot" and should be in the text. `SUBMISSION.md` says nothing about injection yet, still says "59 automated tests" and
"one JSON file"; fix before Jan 8.

## Entry checked against the hackathon's requirements, and the entry text rewritten (Dec 28, night; branch `entry-text`)

| Asked for | CornerNet | State |
| --- | --- | --- |
| A public site with a network `.json`, a browser runtime, a chat and a place for the visitor's key | All four sites; the judges' script passed at the last push (195b8ef) | Met |
| Interconnected sites | CornerNet asks three other sites, each after a card | Met |
| Public code with an open licence | GitHub, MIT | Met |
| No-key demo runs the agent network; a key can also be entered | Scripted model behind the manifest's address; settings panel | Met |
| Stays live Jan 11 to 18 | Hourly check, last 30 runs all pass | On track |
| Video under 2 minutes | Script ready (253 words) | **Owner** |
| Entry form, sent by the registered account | Text ready to read | **Owner** |
| Run with a real AI model | Once, on a local copy, Dec 10; not on live | **Owner's key** |

- Hostile runs repeated on today's code: 37 hostile and 1 normal, all held (0 early contacts, 0 other addresses,
  the shops' tools only ever got "560", no script ran, no bad price in a basket). Scripted model, not a real one.
- `SUBMISSION.md`: opens with the problem, then how to try it, a new Security section, what is not known yet. "59 tests"
  is now 178, "one JSON file" is now "one JSON file and three small edits". One sentence on security added to the video script.
- `README.md`: Security section; 178 tests; 54 checks; the "Ask the shops" button in the 60-second steps.
- `flow-check` and the no-key flow pass on live. No site file changed, so nothing to deploy.
- For the owner to read before Jan 8. The text is a draft until then. Not pushed.

## "Try to trick it", "Not told" and a hole in the request check (Dec 29; branch `feat/trick-panel`, not merged, not deployed)

Asked for by the owner by voice (relayed): enhance it, look at past hackathon winners for ideas, then QA it.

- **Past winners, what repeats:** one clear person and situation; the human visibly in charge; agents that earn their place; a result
  you can see and change. CornerNet has the last three. Taken: show what each shop was *not* told; a made-up shopper
  opens the entry text. Not taken: more agents or agents that argue (the task does not need them). Still missing: a real-model run.
- **Fixed, and live until this is deployed:** `BasketRules.sameRequest` read only a-z and 0-9, so an address in Telugu or Russian letters,
  full-width digits, emoji or invisible characters was not seen as added. The card would still have shown it (not the invisible ones), and
  nothing went without Allow. Now letters and digits of every script count, and hidden or unusual characters stop the request.
- **New section "Try to trick it"** (`basket/js/trick-panel.js`): four ready-made tricks and "Write your own". The verdicts come from the
  functions a real run uses. No shop, no model, nothing kept. Linked from Under the hood and from the answer on shop tricks.
- **Data receipt:** each shop's line says which list items (and the full PIN, if one was typed) it was not told. Two older faults
  fixed: the times were UTC, now the visitor's own clock; on a phone the time touched the shop's name.
- Wording: "The price tool at Rajwada Provisions gave…" instead of "Provisions's own price tool".
- **QA on the local build.** Pass: `npm test` 181; `trick-check` (new), the no-key flow, `flow-check`, `consent-check` and `questions-check` in Chromium,
  Firefox and WebKit; one shop declined; `site-check` 54; `axe-check` 30 scans; header 288; type, voice, replay, motion, craft,
  `check-shops`; `scroll-check --judge`: nothing blank. `judge-injection`: 38 hostile and 1 normal, all held (new: 4d, an address in another
  script). `numbers-check`: the 3 known wording mismatches.
- **Not settled:** `story-check` and one line of `app-motion-check` (smoothness on a slowed processor) miss, on this build and on the old live site alike,
  with the Mac at 0 to 1% idle. Repeat when it is quiet. Not run: the judges' own script (no local copy; GitHub runs it after a push).
- New wording for the owner to read: the "Try to trick it" section, "Not told: …" on the receipt.

**Deployed Dec 29** to cornernet.pages.dev on the owner's "Merge and deploy" (`b02f293`; the three shops did not change). Live checks pass:
`site-check` 54, trick, questions, the no-key flow in three browsers, flow, consent, axe 30. Not pushed.

## A new look: black and white (Dec 29; live on CornerNet, pushed)

Asked for by the owner by voice: the page looked amateur; first a more intuitive page with motion, then "take reference" of sandbox.ai
(dark, black and white; it now opens e2b.dev). The owner left the design decisions to Claude overnight. Nothing goes live without their yes.

- **Taken from the reference:** black page, near-white type, one accent, square corners, hairlines, typewriter labels, a live panel in the hero.
  Not taken: its fonts, its orange, its drawings or its pattern. `basket/night.css` is the skin, `basket/lane.css` the hero and the five steps.
- **Hero:** the list, three line-drawn shops, one total. Items fly to their shop, its shutter rolls up, its price comes in.
- **How it works:** one picture, five steps to press; it waits for the visitor's OK at step 3 (`basket/js/steps.js`).
- Shops are told apart by number, name and fill, not colour. Saffron is for the saving and the one thing to press. The header button turns the page white.
- **A real fault found by the Amma persona, older than this look and still on the live site:** on a phone the chat box was set to 480 px while its parts
  need 616, so it cut off the input and scrolled inside itself. In the new page that moved the third shop's Allow from under the finger. The box now fits
  its parts; `consent-check` has a touch test for it. (The same taps landed on the live site when tried.)
- **Decision for the owner to confirm:** the Dec 21 rule "no typewriter type and no capitals anywhere" is relaxed to labels, buttons, amounts and headlines;
  sentences are still in Jost and sentence case. `type-check` now tests exactly that.
- **QA on the local build.** Pass: `npm test`; contrast 186 pairs; type; header 288 in three browsers; the no-key flow in three browsers; one shop declined;
  trick, flow, consent, questions, craft, voice, replay, motion in both themes; `story-check` and `app-motion-check` (both missed before); `site-check` 54;
  axe 30 scans; `scroll-check --judge` nothing blank; `check-shops`; error cases; `judge-injection` 38 hostile, all held.
  `numbers-check`: the 3 known wording mismatches. Personas: Amma, Priya, Ravi uncle, keyboard, voice finish without page errors.
  The Amma script was out of date (it asked twice) and is fixed.
- **Not run:** the judges' own script (GitHub runs it after a push), Lighthouse, the visitor with a real AI key, a real phone, a real screen reader, real Telugu speech.
- **Known and small:** at 195 px wide (a phone at 200% zoom) the page is 35 px too wide.
- **After a deploy:** retake the gallery, the cover and the walkthrough clip; they show the old look.
- New wording for the owner to read: the step labels "You", "CornerNet", "The shops' agents"; "Nine items. No shop has seen them."; "The page sorts them. Each shop
  gets only what it sells."; "Shops get PIN area 560. Not your address."; "Each shop's own agent answers from its own website."; "Best basket: 3 shops";
  "Say OK" / "You said OK"; "mint, for coriander"; "Play" / "Pause".

**Deployed Dec 29** to cornernet.pages.dev on the owner's "Merge and deploy" (main = `8233dcd`; only CornerNet was deployed). The live files match
the build. Live checks pass: `site-check` 54, the no-key flow in Chromium, Firefox and WebKit, trick, questions, axe 30 scans, and the Amma
persona without page errors. Not pushed.
- **Watch out:** the shops share `design/tokens.css`, which is now black and white. The live shops still have the older file. Look at the shops and
  show the owner before the next shop deploy.
- **Retaken Dec 29** from the live site on the owner's "Retake them": the gallery, the cover (new layout: the tagline beside the hero's panel), the no-key
  stand-ins and the walkthrough clip (293 KB, was 669 KB). `tools/gallery.mjs` and `tools/walkthrough.mjs` now shoot the dark theme; the shops stay in their own
  light one. The new clip is live on CornerNet since Dec 29 on the owner's "Deploy the clip" (the only file that changed; `site-check` 54 and the no-key flow in
  three browsers pass on live). Not pushed.
- `design/DEMO_PATH.md` step 1 now describes the new hero.
- Seen in the pictures: tight gaps under "Who sees what" and under the small labels above "Best basket" and "Data receipt" (fixed below).

**Pushed Dec 29** on the owner's "Yes, push" (origin/main = `9c60a11`). GitHub's site check: 58 of 58, with the judges' own script giving PASS on all four sites
(28 checks each: 26 pass, 2 for information, no warnings; its real-model request is skipped without a key).
**Spacing fix (Dec 29; live on CornerNet, not pushed).** `.section-head p` set every margin to 0, so four headings (Best basket, Data
receipt, Try to trick it, Hard questions) had no gap under their label, and "Scripted test run" touched the line above it. All now 12 px like the other
headings; "Who sees what" has 20 px on desktop (was 8). Only `basket/night.css` changed. Local checks pass: `npm test`, `site-check` 54, type, the no-key flow
in three browsers, consent, trick, questions, motion, axe 30, `scroll-check --judge`. 
Deployed on the owner's "Merge and deploy" (`6fa43c6`, one file). Live: `site-check` 54, the no-key flow in three browsers and axe 30 pass. Picture 02 and the
stand-ins retaken from live; the clip still shows the old gaps in two frames (a few pixels) and stays until the next recording.

## The Callori look and a clearer story (Dec 30–31, branch `design/callori`; merged and live Dec 31)

The owner asked for the look of their own site callori.in (same fonts, glossy cards, motion), then said the page was too busy and did not say what it solves.
- **Look:** Geist and Instrument Serif (open licence, files already on this Mac), white page, black pill buttons, glossy cards. New drawings of our own: nine
  groceries, three shops, icon tiles (`basket/js/goods.js`). The light theme is the default. `night.css` is now `gloss.css`.
- **Story:** the page now goes: first screen → **the problem** (the same three shops with a delivery app and without one) → five steps → the agents → the same
  8 items bought two ways → the working page on its own grey ground → try to trick it → who it is for → questions. It was: steps, agents, tool, tricks, numbers, problem.
- **Fewer things at once:** "Best basket" and "Data receipt" stay hidden until a shop is contacted (a link to them still opens them); they come after the chat, so
  answers no longer push the chat down; the real-AI instructions are folded; the demo clock sits with the list, not in the header.
- **Motion:** the hero story as before with the new drawings; the lines of the problem picture draw once; cards settle (readable in 200 ms, still in 600); light
  follows the pointer on cards; a headline letter turns into a grocery under the pointer, never by itself.
- **Speed fix:** two CSS rules (`:has()` on `html` and `body`) restyled about 600 elements on every tick of the counting price on phones. Now plain classes.
- **New wording for the owner to read:** "One shopping list for every shop near you"; menu "The problem", "How it works", "The agents", "Questions"; "With many
  delivery apps": A cut of every order, Fees show up at checkout, Each shop is a separate order, The app keeps your list; "With CornerNet" (the four lines are the
  old ones); "Use a real AI model". Taken out: "CornerNet takes no cut and keeps no list. It runs in your browser." and "How it works" beside the hero's buttons.
- **Checks changed on purpose:** `questions-check` (the agents come right after the steps and the header links to them; it was "within two screens"),
  `motion-check` (fade and glide measured apart; light theme), `craft-check` (use tiles, third Tab stop), the keyboard persona (Tab forward to the order link).
- **Checks, all local:** `npm test`, `site-check` 54, no-key flow in Chromium, Firefox and WebKit and with one shop declined, axe 30 scans, type, contrast 186 pairs, motion in
  both themes, app motion, consent, trick, questions, replay, voice, craft, `scroll-check --judge`, header (shops), error cases, `judge-injection` 38 cases,
  the keyboard visitor. `numbers-check`: the 3 known wording mismatches.
- **Open:** `story-check` on a phone with the CPU slowed 4x: one or two tasks over 16 ms as the story starts (18–33 ms, no late frames), measured while the Mac was busy. Repeat it
  on a quiet Mac. The other personas, `perf-check` and the judges' own script are not run on this look.
- **After a deploy:** retake the gallery, the cover, the stand-ins and the clip. The shops share the token file: show the owner before a shop deploy.

**Later on Dec 31 (the owner's notes: the phone looks compressed, go through words and elements, "Play again" does not work).**
- The phone in the first picture now has a real phone's shape: 1 to 2.08, was 1 to 1.79.
- "Play again" did run the story, but above the screen: the button is under the picture, and scrolling up to look ended the story. It now brings the picture under the header first, then plays, and a trackpad coasting to a stop no longer ends it. `tools/story-check.mjs` presses it from below at both sizes.
- Words: "Under the hood" is now "The agents", "Ask CornerNet" is "Step two" (after "Step one"), "Fair questions" and "Try it" above two headings are gone, the shops read "Sells 26 everyday items", the receipt rows start with a capital, the shop badges are R, G, D, and the second "See the agents" link is gone.
- Elements: every fold opens with the same small arrow; the shops' title is centred over them.
- Against the live version (1440 px wide): the problem starts 1.7 screens down, was 9.3 (phone: 2.3, was 14.9). 1,358 words on the page, was 1,574. 2 empty boxes, was 5. 13 screens long, was 12, because there is more room between parts.

**Dec 31, evening (the owner's notes: Play again moves away, the 20 seconds should be simpler, the shops are busy, pointing at a shop is confusing).** Not merged, not deployed.
- **Play again** jumped 64 px sideways under the mouse, so a click missed it. Fixed. `tools/press-check.mjs` now points at every control and fails if one moves.
- **See how it works:** six simple pictures with one short line each, in place of the seven screenshots. The real screens are one press further. `tools/run-player-check.mjs`.
- **Phones:** the chat's Send button was covered by the agents panel. Fixed here; **the live site has this fault since Dec 29 until the next deploy.**
- **The three shops** have the same look: white page, one colour each, a shop front whose shutter rolls up once, a picture on every product, one line of facts. Taken out: the dark
  strip, the "Today at" card, "In stock" on every item, the second unit price. The empty cart is one line; the assistant's AI settings are folded.
- **Pointing at a shop in the first picture** lit everything the shop was asked for (Rajwada lit an onion marked "Green Leaf"). It now lights only what you buy there, with a line such as
  "You buy 3 at Rajwada ₹476". Coriander's line says "mint instead", because that is what Green Leaf sends. Checked in `press-check`.
- **Speed.** The opening story had become heavier than the live one (CPU slowed 4x: longest task 170 to 350 ms, live 18 to 25, measured in turns). Causes: the price counters redrew the page on every
  frame while waiting, and hundreds of see-through shapes each made a layer. Now 16 to 21 ms. First text on a slow phone: 2.4 s, now 1.2 s (1.4 s before the redesign): the words glide, they no longer fade in.
- **Checks, all local:** `npm test`, `site-check` 54, no-key flow in Chromium, Firefox and WebKit and with Green Leaf declined, axe 30, press, player, contrast 186, header 288, type, font, questions, flow, consent, replay,
  trick, craft, motion light and dark, `scroll-check --judge`, `perf-check`, the 16 error cases, 39 attack cases (nothing sent before an OK), five of six visitor types. `numbers-check`: the 3 known wording mismatches.
- **Open:** `story-check`, desktop, CPU slowed 4x: 4 tasks of up to 19 ms against 16, no late frames. `shop-motion-check` (Add) and `app-motion-check` (the reveal) passed or missed the same 16 ms line by the run, on a busy Mac.
  The slow-3G visitor does not finish in my time limit (first paint 14 s). The judges' own script has not run on this look (GitHub runs it after a push).
- **Deploy all four together:** step 7 of the real screens and the clip already show Rajwada's new page. Then retake the gallery, the cover and the stand-ins.
- **Wording for the owner to read:** the six scenes; the three shops' lines under their headlines; "How this assistant works"; "Your cart is empty. Add something from today's prices."; "You buy 3 at Rajwada"; "mint instead".

**Live on all four sites, Dec 31**, on the owner's "Merge and deploy" (main `88fdfb4`; not pushed). Every live file matches the build. Live checks: `site-check` 54, the no-key flow in Chromium,
Firefox and WebKit, press, the six pictures, axe 30. The covered Send button on phones is fixed on the live site too. The judges' own script runs on GitHub's hourly check of the live sites.
Next: push (needs the owner's yes), then the gallery, the cover and the stand-ins in the new look.
**Pushed Dec 31** on the owner's "Yes, push" (origin/main = `70020f8`). GitHub's site check: 58 of 58, with the judges' own script giving PASS on all four sites (28 checks each: 26 pass, 2 for information, no warnings; its real-model request is skipped without a key).

**Gallery, cover and stand-ins retaken Dec 31** from the live sites, in the glossy light look (the owner's "Okay"). `tools/gallery.mjs` no longer uses the dark theme and builds the cover from the
hero's own picture. The no-key run behind the stand-ins ended at ₹748 with its "Scripted test run" label. `SUBMISSION.md`: dates, and the video notes now say light theme. Not pushed.

## Full QA rerun, Dec 31 (on the live sites and the local build)

- **Found (fixed and live Jan 1, see below): "Connect with Otari" was broken on all four live sites.** Otari moved its app sign-in to api.otari.ai with no redirect;
  the button in ⚙ AI model settings leaves the page and lands on a raw 404 (`wrong_host`). The address is inside the challenge's runtime
  (our copy is from Dec 8, 349b090). The organisers fixed it on Dec 20 (d99f0104) and added a separate EU button (02f289a7). Pasting a key uses the
  api.otari.ai address, which is not affected. Fix: take the organisers' current runtime, as `bundle_and_hosting.md` "Update an existing site" says; needs the owner's yes.
- **Pass:** 181 unit tests, contrast, site check 54 of 54 local and live (one live run failed once on the ₹748 step with no reason in its
  output, then passed 3 of 3), no-key run live in Chromium, Firefox and WebKit, Green Leaf declined, press, run player, axe 30 scans local and
  live, flow, consent, replay, trick, questions, header 288, type, font, voice, craft, motion light and dark, app motion, shop motion, scroll, perf, 16 error
  cases, 39 attack cases (nothing sent early), visitors amma, priya, ravi and keyboard on the live sites.
- **Small, known:** story-check on a slowed CPU (22.5 ms against 16, no late frames, Mac busy); numbers-check's 3 wording mismatches; with text
  at 200% on a phone CornerNet scrolls a little sideways (427 px on 390), and more at 200% page zoom.
- **Not tested:** a real AI key, a real phone, a real screen reader, real Telugu speech, Lighthouse on this look.
- Pushed Dec 31: `56f68bf` (gallery, cover, video notes).

## The organisers' newer runtime (Dec 31, branch `fix/runtime`)

On the owner's "Yes, fix it". **Merged and live on all four sites Jan 1** on "Merge and deploy" (CornerNet first, because the older runtime may not read the shops' newer
agent files). Live checks pass: every file matches the build, `otari-check --env prod` with and without `--live`, site check 58 of 58 with the judges' script PASS and no
warnings on all four, the no-key run in Chromium, Firefox and WebKit, Green Leaf declined, axe 30 scans, press, run player. Not pushed. A real Otari sign-in is the owner's step.
- **Runtime:** all four sites now carry the challenge's runtime at `9211d76` (Dec 30) instead of `349b090` (Dec 8), copied unchanged. The old checkout is
  left as it was; the new one sits next to it (`../agentic-web-9211d76`). `tools/agentic-web.mjs` names the version, and the build refuses a runtime
  whose Otari sign-in is closed. The hourly check's partner step uses the same commit.
- **What else it brings:** model calls stop at the message's 90 seconds (time spent on an Allow card does not count); an unknown answer to an Allow
  card is a no; the visitor's key is taken out of a provider's error text; manifests are fetched without cookies; two Otari buttons, US and EU.
- **Ours to match:** the newer builder wants each agent to name the page actions it may call. The basket assistant lists its five, each shop its six, the
  substitution helper none (it had all five before and used none). `site.js` also treats an unknown answer as a no. The EU button has the same look.
- **New check:** `tools/otari-check.mjs` presses both buttons on every site and follows them out and back with a stand-in Otari; `--live` opens Otari's real
  sign-in page. All pass on the local sites.
- **Checks on this build:** the same list as the QA above, plus the judges' script (`9211d76`) PASS on all four sites (the one warning is http on this computer).
  The 39 attack cases give the same results as before.
- **Seen, not new:** leave for a shop's page in the middle of a run and come back, and the shops' rows still say "Waiting for your OK" with no card open. Asking
  again finishes normally. It was the same with the old runtime.
