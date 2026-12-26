# Judge QA, Phase 1: the personas

Run on 26 Dec 2026 against the live sites: cornernet.pages.dev, ravi-kirana.pages.dev,
green-leaf-veg.pages.dev and daily-bake-dairy.pages.dev. Nothing was changed, built, deployed or pushed.
This file covers the personas only. The "Errors" row and the number recompute are in another report.

## How it was run

- Playwright 1.65.2 with Chromium, WebKit (Safari's engine) and Firefox 159, all with no AI key, so every run
  is the site's own scripted test run.
- Scripts (new, QA only): `tools/judge-personas.mjs` (one run per persona) and
  `tools/judge-personas-probe.mjs` (small follow-up looks). The existing `tools/e2e-mock.mjs` and
  `tools/voice-check.mjs` were run as they are.
- Pictures: `qa/judge/before/personas/` (git-ignored). File names start with the persona and the browser.
- axe-core 4.14.1 from `node_modules`, on three states: an approval card open, the finished run, and a
  placed order on a shop's page.

## What was not run, and what the numbers can and cannot say

- **Key visitor: not run: needs the owner's key in the site's settings panel.**
- **Real Telugu speech: not tested.** No voice was played into a browser. I tested what the page does:
  the language choice, the note where a browser has no speech, and Telugu, Hindi and Kannada words typed in.
- **Real screen readers: not run.** No VoiceOver and no NVDA session. I drove the keyboard, read the page's
  roles, names and live regions, and ran axe. What a screen reader really says is `TODO-VERIFY`.
- **Real phones: not used.** "Amma" is a 390 px wide browser window in phone mode.
- **Text at 200%** was done two ways: the root text size doubled at 390 px ("text 200%", what a larger
  default text size does; text the page sets in px does not grow), and a 195 px wide page ("zoom 200%",
  what page zoom at 200% does on a 390 px window). Zoom 200% is harder than the WCAG rule asks (320 px).
- **Seconds are rough.** The Mac was busy (load average about 29) during the runs. Seconds from a script
  are the fastest the page allows, not what a person takes. A person's time is marked as an estimate.

---

## 1. Amma, 58, Telugu speaker, phone

Setup: 390 × 844 phone mode, no key. Chromium, WebKit and Firefox. Then again with text at 200%.

### Step by step (text at 100%)

| # | What she sees | What she thinks it means | What she does | Where she gets stuck |
| --- | --- | --- | --- | --- |
| 1 | "Every shop on your lane. No app in between." Under it: "Write one shopping list. Your nearby shops send their prices. You get the cheapest mix, with no delivery app in the middle." One dark button, "Try the example list". Below: "Watch a test run", "How it works", "CornerNet takes no cut and keeps no list. It runs in your browser." and a small example list. | One list, the nearby shops give prices, I get the cheapest. | Taps "Try the example list". | Everything is in English. The line above the headline, "Open agentic web · Lakeview Layout", means nothing to her. "Demo time: Sat 2:00 pm · Use live time" in the header is unexplained. |
| 2 | The page jumps about 9,000 px down to "Your list". The list types itself in. Nine item chips appear, each with small letters R, G or D. Tracker: ✓, "2 Ask the shops", 3, 4. A bar at the bottom: "2 Ask the shops" and a button "Ask CornerNet". | My list is in. | Looks for the next thing to press. | The step is called "Ask the shops" but the button beside it says "Ask CornerNet": two names for one move. The letters R, G, D on the chips are not explained on this screen. |
| 3 | "Who sees what" is folded on a phone. Its button says only "3 shops". Open, it shows each shop, "5 items · PIN area 560xxx · by 7 pm", and the exact request. | Each shop gets only its own items. | Opens it, reads, closes it. | The button "3 shops" does not say that it opens anything. The request reads like code: "Quote: toor-dal 1kg, rice 5kg, … Now Sat 14:00. Deliver to 560 by 19:00?" |
| 4 | Taps "Ask CornerNet". The page jumps to "Ask CornerNet" with the cursor in a text box. Above it: "Type "get quotes for my list". It asks each shop after your OK." | I have to type that. | Types the English sentence and presses Send. | There is no button that asks the shops for her. She must type an English sentence on a phone keyboard. "Speak your list" does not work for this box. |
| 5 | A card: "Contact Ravi Kirana Stores on your behalf?", then "ravi-kirana.pages.dev · est. ~202 tokens (~$0.00 (mock))", the request, and three buttons: Allow, Always allow, Decline. All three fit on screen and are 44 px tall. Two more cards follow. | The shop wants my OK. | Taps Allow three times. | "tokens" and "$0.00 (mock)" mean nothing to her, and a dollar price may worry her. The difference between "Allow" and "Always allow" is not said. |
| 6 | Chromium and Firefox: she is left in the chat, at the end of a long text answer. Around it: "MOCK LLM — no real model", "Developer", "4 website actions connected". The Best basket is about 4,200 px above. The bottom bar, which would say "Best basket", is hidden while the chat is on screen. WebKit: the page sits lower on the board and the bar shows "4 Order · Best basket". | "Where is my answer?" | Scrolls up, or reads the long text. | This is the worst moment of her visit. See PER-1. |
| 7 | Best basket: "Best split · 3 shops · all by 7 pm", "₹748", "₹66 less on the same 8 items", "Scripted test run", then why. | This is the cheapest. | Scrolls on. | Nothing blocks her here. |
| 8 | One card per shop with its items, a total and "Order at Ravi Kirana Stores". Under it: "Opens the shop's page with these items in its cart. You type your address there, never here." | I order from each shop. | Taps the button. | Clear. |
| 9 | Ravi's page opens in a new tab at the cart: "Your basket from CornerNet is in the cart: 3 items. Check it, pick a slot and type your address below." | My things are in the cart. | Picks a slot, types name, mobile, address and PIN. | Clear. No slot is picked for her. |
| 10 | "Thank you, your order is in · Order RK-2041 · Cash or UPI on delivery (demo: nothing is charged)". | Done. | | Two more shops to go. She has to find the CornerNet tab again, and each shop asks for her name, mobile, address and PIN again. CornerNet does not mark which shops she has already ordered from (I found no such marker in the page's script). |

A script did steps 1 to 10 for one shop in 22 to 27 seconds in each browser. That is not her time.

### Text at 200%

- **CornerNet scrolls sideways.** The page becomes 546 px wide on a 390 px screen. The cause I measured is
  the example-list figure in the hero (554 px wide).
- **Header:** "Use live time" is cut to "U".
- **Bottom bar:** the step name is squeezed to "2 A" and overlaps; in Chromium the button is cut ("Ask Cor").
- **"What matters most":** "Fewest shops" is cut to "Fewest".
- **Order button:** the label does not wrap. It reads "er at Ravi Kirana St".
- **Approval card:** 900 px tall on an 844 px screen. The three buttons can still be reached by scrolling.
- **Shop's order confirmation:** the address is squeezed to one letter per line, with a wide empty space beside it.
  The shop pages themselves do not scroll sideways.
- **Chromium phone mode only:** once the page was wider than the screen, my scripted taps on "3 shops",
  "Ask CornerNet" and "Allow" did not land (WebKit and Firefox taps did). `TODO-VERIFY` on a real Android
  phone at the largest text size: this may be the test tool, not the page.
- **Zoom 200% (195 px wide):** both CornerNet (304 px) and the shop (268 px) scroll sideways. This is past what
  WCAG asks. At the WCAG width of 320 px the three shops are clean and CornerNet is 2 px too wide after a run.

### Telugu and voice

- The page offers four languages to speak in: English (India), తెలుగు · Telugu, हिन्दी · Hindi, ಕನ್ನಡ · Kannada.
  The help line says "Telugu, Hindi and Kannada words work too."
- **Typed** phrases from the project's own list (`basket/tests/spoken-phrases.json`) read correctly in all
  three browsers: Telugu 18 of 18, Hindi 18 of 18, Kannada 16 of 16. One Hindi phrase is refused on purpose
  ("दूध आधा किलो"), with the message "Milk is sold by the l, not by the kg."
- A typed Telugu list shows chips like "Onion ఉల్లిపాయలు 2 kg": the English name with her word under it.
- `tools/voice-check.mjs` on the live site: 62 checks, 0 failed. It uses a stand-in for the speech service,
  so it proves the buttons and the page's side only.
- **Real Telugu speech was not tested.** `TODO-VERIFY` with a Telugu speaker at a microphone.
- Firefox has no speech, hides the mic and says: "Speaking your list works in Chrome and Edge. In this
  browser, type or paste it." That is right for Firefox.
- WebKit shows the mic and all four languages. Whether Safari understands Telugu or Kannada is `TODO-VERIFY`.
- The rest of the page is English only: headline, buttons, approval cards, the answer.

### The five checks

1. **One sentence after 10 seconds?** Yes, if she reads English: "I write one list and the nearby shops give
   me the cheapest prices." The headline and button are readable about 1.3 s after landing.
2. **Any moment she did not know what to press?** Yes, three: after the list is filled (step 2), at the chat
   box where she must type (step 4), and after the last Allow (step 6).
3. **Numbers:** not checked here (another report). One thing I saw in passing is PER-3: the step numbers in
   WebKit.
4. **Labels clear without the paragraph above?** Not all: "3 shops" (opens Who sees what), "Ask CornerNet",
   "Always allow", "Update", "MOCK LLM — no real model", "Developer", "4 website actions connected".
5. **Anything shown that is not true for her?** The approval card shows "est. ~202 tokens (~$0.00 (mock))"
   on a run that uses no AI and no tokens. Telugu is offered for speech in WebKit without proof it works there.

---

## 2. Priya, busy professional, desktop

Setup: 1440 × 900, motion on, no key, no reading. Chromium, WebKit, Firefox.

| # | What she sees | What she thinks | What she does | Where she gets stuck |
| --- | --- | --- | --- | --- |
| 1 | Headline, one line of text, "Try the example list", and a picture of a list going to three shops and "You pay ₹748". | A price comparer for local shops. | Clicks "Try the example list" (click 1). | Nothing. |
| 2 | The page scrolls about 6,000 px to "Your list", filled in, with "Who sees what" beside it. Tracker: "2 Ask the shops" is lit. | Now ask the shops. | Looks for a button. | **There is none.** The lit step "Ask the shops" is not a button. The chat box is 2,600 px further down. The line that says what to type is down there too. |
| 3 | Scrolls to "Ask CornerNet", clicks the box (click 2), types "get quotes for my list" and Enter (23 keys). | | | She has to type. |
| 4 | Three approval cards, one after another. | Fine. | Clicks Allow three times (clicks 3 to 5). | "Always allow" is not explained. I did not test what it does. |
| 5 | Chromium and Firefox: she is left at the chat box with a long text answer. The Best basket filled in 2,200 px above. WebKit: the board is partly on screen. | "Where is the result?" | Reads the text, or scrolls up. | Nothing on screen points to the Best basket. |

**Count:** 5 clicks and 23 key presses.

**Seconds, script speed, landing to Best basket filled:** Chromium 5.9 s, Firefox 6.1 s, WebKit 6.6 s. The
first button was on screen 0.3 to 1.0 s after landing.

**A person, my estimate (not measured):** 30 to 45 seconds if she finds the chat box, so under 60. If she
does not read the line above the chat box she has no way to know what to type.

**What she can type:** "get quotes", "compare prices", "cheapest basket please", "quotes for my list" and
"find the best price for my list" all start a run. **"ask the shops"**, the page's own name for the step,
does not: it gets the script's fixed reply. "go" does not either.

**"Watch a test run"** opens a 20-second recorded clip further down. It is labelled as recorded with the
scripted test model. The same caption is shown twice, once in the clip and once under it.

### The five checks

1. **One sentence?** Yes: "It compares prices across my local shops and splits my list."
2. **Did not know what to press?** Yes: after the list is filled, and after the last Allow.
3. **Numbers:** not checked here.
4. **Labels clear?** "Update" and "Add guidance while the agents work…" replace "Send" during a run with no
   explanation. "Always allow" is unexplained.
5. **Not true for her?** No, apart from the token estimate on the approval card.

---

## 3. Ravi uncle, shopkeeper

Setup: opens ravi-kirana.pages.dev directly, phone and desktop, Chromium. The "Publish your shop" link was
also followed in WebKit and Firefox.

| # | What he sees | What he thinks | What he does | Where he gets stuck |
| --- | --- | --- | --- | --- |
| 1 | "Demo shop · sample prices", "The cheapest staples on the street, since 1994.", "See today's prices", "Ask the shop", "Open agentic website · manifest · network", and a card "Today at Ravi's". | This is a shop's page for customers. | Scrolls. | Nothing is said to him as a shopkeeper. "Open agentic website", "manifest" and "network" are not his words. |
| 2 | Prices, a cart, delivery slots, a delivery check, "About Ravi's", an assistant. | Customers can order here. | Scrolls to the end. | The one line about agents is for customers: "Your basket agent can ask us too: prices, stock, fees and slots are published as an open agent." |
| 3 | In the footer: "Publish your own shop like this. This storefront and its agent were built from one shop config with the CornerNet shop kit. Any corner shop can do the same: no server, no account." Link: "Publish your shop". | Maybe I can have one. | Taps the link. | "config", "kit", "agent", "server" are a developer's words. |
| 4 | The link goes to cornernet.pages.dev/#publish. In Chromium (phone and desktop) and Firefox (desktop) he lands about 1,000 px **above** that block, on "Agents working for you" and "AI model settings". In WebKit and in Firefox at phone size he lands on it. | "This is not about my shop." | Leaves, or scrolls. | See PER-4. |
| 5 | The block itself: "Publish your shop. Any corner shop can join. Add your prices; the kit builds the page." Two links: "The shop kit" and "Source", both to GitHub. | I need someone technical. | | There is no form, no phone number, no plain steps. Joining means building a page from a file with a kit from GitHub. |

**Commission:** the word "commission" does not appear anywhere on ravi-kirana.pages.dev. "No commission.
Free to host." is on CornerNet's own page, under "Shopkeepers", and "CornerNet takes no cut" is in
CornerNet's hero. He never sees either unless he goes to CornerNet's home page.

**Honest labels:** the shop page says "Demo shop · sample prices" at the top and, in the footer, "Ravi Kirana
Stores is a fictional Lakeview Layout shop built for the Open Agentic Web Challenge. Products, prices and
orders are sample data."

### The five checks

1. **One sentence?** For the shop page, yes: "A shop's page with prices and ordering." For CornerNet, no: his
   shop's page does not say what CornerNet is.
2. **Did not know what to press?** Yes: there is nothing for a shopkeeper until the footer.
3. **Numbers:** not checked here.
4. **Labels clear?** Not for him: "Open agentic website", "manifest", "network", "shop config", "shop kit".
5. **Not true for him?** "Any corner shop can join" is true only with a technical helper. Whether a real shop
   has joined is `TODO-VERIFY` (the owner's shop visit); the page does not claim one has.

**He cannot, from his own shop's page, learn what it does for him, how he would join in plain steps, or that
there is no commission.** The brief asks for all three.

---

## 4. No-key visitor

`node tools/e2e-mock.mjs --no-key [--no-worker] --browser <b> --basket https://cornernet.pages.dev --no-logs --no-shots`

| Browser | Service worker allowed | Service worker blocked |
| --- | --- | --- |
| Chromium | 48 of 48 pass | 47 of 47 pass |
| Firefox | 48 of 48 pass | 47 of 47 pass |
| WebKit | 48 of 48 pass | 47 of 47 pass |

What those checks cover: the status line says "Running on the scripted test model: no AI, no key."; the first
chat message says a script, not an AI, is answering; the Best basket and the data receipt both carry
"Scripted test run"; the answer ends "Scripted test run: no AI wrote this answer. Every figure comes from the
shops' own price tools."; the split is the same; nothing is sent to any address but CornerNet and the three
shops; no shop is contacted before its card is allowed; with the worker blocked the page answers the same
address itself.

| # | What they see | What they think | Where they get stuck |
| --- | --- | --- | --- |
| 1 | "Running on the scripted test model: no AI, no key." and a badge "⚠ MOCK LLM — no real model". | It is a test mode. | Two names for one thing: "scripted test model" and "MOCK LLM". |
| 2 | "Try it in 60 seconds": three steps, then "No AI key is needed." | I can try now. | Clear. |
| 3 | The run, as in Priya's steps. | | Same two stuck moments as Priya. |
| 4 | A question that is not a list gets: "I'm CornerNet's scripted test model, not an AI, so I can do one thing: work through a shopping list…" | Honest. | Clear. |

### The five checks

1. **One sentence?** Yes.
2. **Did not know what to press?** Same as Priya.
3. **Numbers:** not checked here; the e2e check's own split checks passed.
4. **Labels clear?** "Scripted test run" is clear. "MOCK LLM — no real model" is a developer's phrase.
5. **Not true for them?** The approval card's "est. ~202 tokens (~$0.00 (mock))": no tokens are spent on a
   scripted run. The page also shows "Connect with Otari", "Connect with OpenRouter" and an API key box; those
   are true choices, not false ones.

---

## 5. Key visitor

**Not run: needs the owner's key in the site's settings panel.**

---

## 6. Screen-reader and keyboard-only user

Setup: 1440 × 900, keys only (Tab, Shift+Tab, Enter, Space), Chromium, Firefox and WebKit. In WebKit, plain
Tab reaches form fields only, as in Safari, so the WebKit run used Option+Tab. No real screen reader was run.

### The whole flow by keyboard: it can be done, in all three browsers

| Step | Result |
| --- | --- |
| Skip link | First Tab stop. Visible when focused. "Skip to your list" goes to the list. |
| Example list | One Tab after the skip link, Enter fills it. Focus stays on the button. |
| To the chat box | 13 to 16 Tab presses from the list. Every stop had a focus ring except the clock icon inside the browser's own time field. |
| Approval cards | Focus moves into each card by itself. "Allow" is one Tab away. Enter works, Space works. |
| After the run | Focus is back in the chat box. |
| To an order link | 6 Shift+Tab presses back to "Order at Daily Bake & Dairy". |
| Shop's page | Opens in a new tab. Focus starts at the top of the page. 32 Tab presses to the Name field. |
| Order | Space picks a slot, the four fields take typing, Enter places the order. Focus moves to the order confirmation. |
| axe | 0 failures on all three states, in all three browsers (47 to 50 rules passed each). |

### What a screen reader is given

| Thing | In the page | Verdict |
| --- | --- | --- |
| Approval card | `role="group"`, `aria-label="Contact Ravi Kirana Stores on your behalf?"`, focus moved to it. No `aria-describedby`. Not in a live region. | The question is announced. **What will be sent is not tied to the card**: the user must read on to hear it, and "Allow" is the very next stop. |
| Shop rows on the board | `ul#board-quotes`, `aria-live="polite"`. Each row's text holds the shop, the state and the price. | Announced as they change. |
| Best basket | `div#board-winner`, `aria-live="polite"`. Text starts "Best split · 3 shops · all by 7 pm ₹748 ₹66 less on the same 8 items Scripted test run…". | Announced. The counting digits are hidden from screen readers and the true figure is given once. Good. |
| Status line | `p#assistant-status`, `role="status"`. | Announced. |
| List chips and list errors | `aria-live="polite"` and `role="alert"`. | Announced. |
| Chat messages | `div#ns-msgs`: `role="group"`, `tabindex="0"`, **no name, no live region**. | Replies in the chat are not announced. That includes the script's fixed reply to a question and "No shop here sells anything on your list yet." |
| Per-shop baskets and the data receipt | Not live. | Fine: they are read in place. |
| Shop: "Your basket from CornerNet is in the cart" | No role, not live, not focused. | Not announced on arrival. |
| Shop: order errors | `role="alert"`. | Announced. |
| Shop: order confirmation | Focus moves to it. | Announced. |

### Focus order problems

- Without the skip link it is **35 Tab presses** from the top to the list's button. 13 of them are rows of
  the "Same 8 items" comparison (12 list rows and one line of text). They take focus but do nothing and have
  no role.
- After "Try the example list" in the hero, the page scrolls to the list but focus stays on the hero's
  button, about 6,000 px above.
- On a shop's page, **picking a delivery slot with Space drops focus to the top of the document** (all three
  browsers): the slot list is rebuilt. No slot is picked at the start; passing the slots without pressing
  Space gives "Choose a delivery slot." and focus stays on the PIN field.
- Arriving from CornerNet, focus starts at the top of the shop's page, not at the cart. The skip link there
  goes to prices, not to the cart. The cart link in the header is the seventh stop.
- WebKit: the slot buttons showed no focus ring to my check. `TODO-VERIFY` by eye in Safari.
- Heading order is clean: one h1, then h2 and h3 with no jumps.

### The five checks

1. **One sentence?** Yes: the h1 and the first paragraph say it.
2. **Did not know what to press?** After the list is filled, nothing in the Tab order says "now ask": the
   next stops are the list fields, "Details", "See a run first", "Developer", "4 website actions connected".
3. **Numbers:** not checked here.
4. **Labels clear?** "3 shops" as a button name; "Update"; the unnamed chat group.
5. **Not true?** No.

---

## 7. Slow network

Setup: Chromium, 390 px phone mode, Chrome's "Slow 3G" preset (2 s delay on every request, 400 kbit/s).

### Loading

| | CornerNet | Ravi's shop |
| --- | --- | --- |
| First paint | 5 to 7 s | 5.2 s |
| Page's script ready | about 12 s | about 8 s |
| Assistant ready | about 35 s ("Connecting the assistant…" until then) | not measured |
| Downloaded | 466 KB, 70 requests | 385 KB, 54 requests |
| Blank sections on screen after first paint | none in 10 samples | none in 10 samples |

- Before first paint the screen is white for 5 to 7 seconds. After it, the first paint is the whole hero:
  headline, text and button, with fonts.
- At about 12 s, when the script arrives, **the headline that has been readable for 5 seconds is hidden and
  fades back in word by word.** (On a fast line the same thing happens between 0.5 and 1.3 s.)
- The example-list button worked when tapped after the assistant was ready. I did not tap it earlier.

### A run on Slow 3G

Two runs on Slow 3G, both the same. One run on Chrome's "Fast 3G" preset for comparison.

| | Slow 3G | Fast 3G |
| --- | --- | --- |
| Assistant ready after landing | 34.7 s and 34.9 s | 9.9 s |
| Approval cards | all three within 2 s of asking | all three within 2 s |
| After the last Allow | shops stay at "Asking…" | first price at about 18 s |
| End | **no basket** | ₹748, 33 s after the last Allow |

What a Slow 3G visitor sees after pressing Allow three times:

1. The three shops show "Asking…" for about 18 seconds. The page gives up on loading each shop's files
   (the browser log shows the page cancelling `runtime/actions.js`, `form-actions.js` and
   `discovered-actions.js` on all three shops).
2. A **second** card appears for each shop: "Ravi Kirana Stores will open its own window, so you can check and
   finish this there. Opens on ravi-kirana.pages.dev", with "Open Ravi Kirana Stores" and "Cancel". It does
   not say why.
3. If the visitor does nothing, the shops stay at "Asking…". I waited 8 minutes.
4. If the visitor presses "Open" on each, a small window opens for each shop and closes again. About a minute
   after the last Allow the chat says "No shop answered, so there is nothing to split yet." and the three rows
   change to "No answer".

So on Slow 3G the visitor cannot reach a basket. The page is honest about it at the end, and nothing is made
up. On Fast 3G the run works and the rows read "Answered · not re-checked" for a few seconds before
"Answered · verified".

The throttle was put on the page and on every frame and window it opened. A real slow phone line was not
used: `TODO-VERIFY` on one.

### The five checks

1. **One sentence?** Yes, from about 7 seconds in.
2. **Did not know what to press?** Yes: while the status says "Connecting the assistant…" for half a minute,
   and when the second set of cards appears with no reason given.
3. **Numbers:** not checked here.
4. **Labels clear?** "Connecting the assistant…" gives no sense of how long.
5. **Not true?** No.

---

## Open items I could not verify

- `TODO-VERIFY` Real Telugu, Hindi and Kannada speech in Chrome, and any speech in Safari.
- `TODO-VERIFY` What VoiceOver and NVDA really say on the approval cards, the board and the chat.
- `TODO-VERIFY` Taps at the largest text size on a real Android phone (PER-6).
- `TODO-VERIFY` The focus ring on the shop's slot buttons in Safari.
- `TODO-VERIFY` Whether a real shop has joined, and whether real people have tested it. The page claims neither.
- Key visitor: not run.

---

## Defects

P0 = wrong numbers, broken flow, privacy. P1 = blank or confusing states, accessibility failures. P2 = polish.
No fix has been applied.

| ID | Priority | Persona | Browser | Steps to reproduce | What happened | Suggested fix (not applied) |
| --- | --- | --- | --- | --- | --- | --- |
| PER-1 | P1 | Slow network | Chromium (Slow 3G) | Throttle to Chrome's Slow 3G. Try the example list, type "get quotes for my list", Allow three times. | Shops stay at "Asking…". After about 18 s a second card per shop says it "will open its own window", with no reason. Left alone, nothing more happens (8 minutes). With "Open" pressed on each, the run ends in about a minute with "No shop answered" and no basket. On Fast 3G the same run works in 33 s. | Give the shops longer to answer on a slow line, or load fewer files before the first answer. Say on the row that the shop is slow. Give the second card a reason and offer "Try again". |
| PER-2 | P1 | Amma, Priya, no-key visitor | Chromium, Firefox (phone and desktop) | Run the example list to the end and press the last Allow. Do not scroll. | The visitor is left in the chat at the end of a long text answer. The Best basket filled in above, out of sight: about 2,200 px up on desktop, 4,200 px on a phone. On a phone the bottom bar that says "Best basket" is hidden while the chat is on screen. WebKit leaves part of the board on screen. | When the answer is in, show a clear "See your Best basket" button in the chat and keep the phone bar visible, or move the page to the Best basket once (no animation needed). |
| PER-3 | P1 | Priya, Amma, no-key visitor, keyboard user | All three | Press "Try the example list". Look for the next button. | No button asks the shops. The lit step "Ask the shops" is not a button. The visitor must find the chat box (2,600 px down on desktop) and type a sentence. Typing "ask the shops", the page's own name for the step, gets the script's fixed "I can do one thing" reply. On a phone the bar's button is called "Ask CornerNet" and only moves to the chat box. | Put one button under the list, "Get quotes from these shops", that sends the request. Make the scripted model accept "ask the shops". Use one name for the step and its button. |
| PER-4 | P1 | Amma, Priya (anyone on Safari) | WebKit | Press "Try the example list" and look at the four-step tracker. | Done steps are not counted. The tracker reads ✓, 1, 2, 3 where Chromium and Firefox read ✓, 2, 3, 4. At the end it reads ✓ ✓ ✓ 1. On a phone the tracker says step 1 while the bar under it says step 2. | Count on the list item, not on its `::before` (move `counter-increment: step` from `.tracker li::before` to `.tracker li`). |
| PER-5 | P1 | Ravi uncle | Chromium (phone and desktop), Firefox (desktop) | Open ravi-kirana.pages.dev, go to the footer, press "Publish your shop" (it opens cornernet.pages.dev/#publish). | The page stops about 1,000 px above the "Publish your shop" block, on "Agents working for you" and "AI model settings". The block is off screen. WebKit and Firefox at phone size land on it. | Make the page settle on `#publish` after late content has grown (scroll to it again once the assistant has mounted), or give "Publish your shop" its own short section or page. |
| PER-6 | P1 | Ravi uncle | All | Open ravi-kirana.pages.dev and read it as the shopkeeper. | The word "commission" is nowhere on the shop's page. Nothing is addressed to a shopkeeper. The only way in is a footer note in developer words ("shop config", "shop kit", "agent", "no server") and two GitHub links. He cannot learn what the page does for him, how to join in plain steps, or that there is no commission. | Add a short plain block for shopkeepers on each shop page and on CornerNet: what you get, that CornerNet takes no commission, and the real steps to join today. Do not promise a sign-up that does not exist. |
| PER-7 | P1 | Amma | Chromium, WebKit, Firefox | Phone width 390 px with the root text size at 200%. Open CornerNet and go through the flow. | The page is 546 px wide and scrolls sideways (the hero's example-list figure is 554 px). "Use live time" is cut to "U". The bottom bar's step name is squeezed to "2 A" and its button is cut in Chromium. "Fewest shops" is cut. "Order at Ravi Kirana Stores" reads "er at Ravi Kirana St". In Chromium phone mode scripted taps stopped landing (`TODO-VERIFY` on a real phone). | Let the hero figure shrink or stack at large text. Let button labels wrap. Let the header row and the bottom bar wrap or drop the step name when there is no room. |
| PER-8 | P1 | Amma | Chromium, WebKit | Same text size. Place an order on Ravi's page and read the confirmation. | The address in the "To" row is squeezed to one letter per line, with a wide empty space beside it. | Let the confirmation's rows stack (label above value) when the value does not fit. |
| PER-9 | P1 | Screen-reader user | All three | Start a run by keyboard and wait for the first approval card. | The card is a group named "Contact Ravi Kirana Stores on your behalf?" and takes focus, so the question is announced. What will be sent (the request text) is not tied to the card, and "Allow" is the next Tab stop. `TODO-VERIFY` with a real screen reader. | Point the card at its request text with `aria-describedby`, so the items and PIN area are read with the question. |
| PER-10 | P1 | Screen-reader user | All three | With no key, type a question that is not a list, or ask for quotes with an empty list. | The reply appears in the chat. The chat's message area is a focusable group with no name and no live region, so the reply is not announced. (Shop rows and the Best basket are in live regions and are announced.) | Give the message area a name ("Conversation") and make it a polite log, or copy each new reply into the existing status line. |
| PER-11 | P1 | Keyboard and screen-reader user | All three | Open a shop from CornerNet. Tab to the delivery slots. Press Space on one. | The slot is picked but focus drops to the top of the document, because the slot list is rebuilt. No slot is picked at the start; passing the slots without Space gives "Choose a delivery slot." and focus stays on the PIN field. | Keep focus on the chosen slot after the list is redrawn. On that error, move focus to the first slot. |
| PER-12 | P2 | Keyboard and screen-reader user | All three | Press "Order at Daily Bake & Dairy" by keyboard. | The shop opens in a new tab with focus at the top. "Your basket from CornerNet is in the cart" is not announced. It takes 32 Tab presses to reach the Name field. The skip link goes to prices, not to the cart. | When a cart arrives in the address, move focus to the cart note (or its heading) and give the note `role="status"`. |
| PER-13 | P2 | Keyboard user | All three | Tab from the top of CornerNet to the list without the skip link. Then press the hero's "Try the example list". | 35 Tab presses. 13 of them are rows of the "Same 8 items" comparison, which take focus but do nothing and have no role. After the hero button, the page scrolls to the list but focus stays on the hero button. | Take the comparison rows out of the Tab order (keep the hover effect). After the example list is filled, move focus to the "Your list" heading. |
| PER-14 | P2 | Amma, no-key visitor | All | Read an approval card and the assistant's header on a no-key run. | The card says "est. ~202 tokens (~$0.00 (mock))" on a run that uses no AI and spends no tokens. The request reads like code ("toor-dal 1kg… Now Sat 14:00. Deliver to 560 by 19:00?"). "Always allow" is not explained. The same mode is called "scripted test model" in one place and "MOCK LLM — no real model" in another, beside "Developer" and "4 website actions connected". | On a scripted run drop the token line. Add one plain line above the request ("Ravi's will see: 5 items, your PIN area, by 7 pm"). Say what "Always allow" does. Use one name for the test mode. |
| PER-15 | P2 | Amma | All (phone) | On a phone, fill the list and look at "Who sees what" and the bottom bar. | "Who sees what" is folded behind a button that says only "3 shops". The bar's step is "Ask the shops" but its button is "Ask CornerNet". | Name the button "Show what 3 shops will see". Match the bar's button to the step name. |
| PER-16 | P2 | Amma | All | Open CornerNet as a Telugu reader. | Telugu, Hindi and Kannada work for the list only. The headline, buttons, approval cards and answer are English only, and the page does not say so. | Either say plainly near the list that the page itself is in English, or add Telugu for the hero line and the main buttons. Do not add this before the freeze unless the owner wants it. |
| PER-17 | P2 | Priya, slow network | All | Load CornerNet and watch the headline. | The headline is readable at first paint, then the script hides it and fades it back in word by word (0.5 to 1.3 s on a fast line; at about 12 s on Slow 3G, after it has been readable for 5 s). | Do not re-hide the headline once it has been painted: skip the entrance if the script arrives late, or drop it. |
| PER-18 | P2 | Amma | WebKit; Chromium | Open the list in each browser and look at the voice controls. | WebKit shows the mic and all four languages. Whether Safari understands Telugu or Kannada is not known. The note for browsers without speech names only Chrome and Edge. Real Telugu speech was not tested in any browser. | `TODO-VERIFY` with a Telugu speaker in Chrome and in Safari. Offer only the languages that are proven in that browser. |
| PER-19 | P2 | Amma | All | Type "दूध आधा किलो" (or "milk half kg") in the list. | The message reads "Milk is sold by the l, not by the kg." | Write "by the litre". |
| PER-20 | P2 | Amma | All | Finish a run and order from all three shops. | Three orders, each in a new tab, each asking for name, mobile, address and PIN again. CornerNet does not mark which shops are done. | Mark a shop's card "Opened" after its order button is pressed. Say "3 shops, 3 short orders" above the cards. |
| PER-21 | P2 | Amma | All (phone) | Measure the header's controls at 390 px. | Theme button 32 × 32 px, "Use live time" 99 × 29 px, header "Try the example list" 146 × 35 px. All pass the 24 px rule but are under 44 px. | Give the three header controls 44 px of height on a phone. |
| PER-22 | P2 | Amma | Chromium | Window 320 px wide. Finish a run. | CornerNet is 2 px too wide (the per-shop basket cards reach 322 px). The three shops are clean. | Take 2 px off the basket cards' width at this size (check their border and margin). |
| PER-23 | P2 | Priya | All | Press "Watch a test run". | The same caption is shown twice: once inside the clip and once under it. | Keep one. |
| PER-24 | P2 | Slow network | Chromium (Slow 3G) | Load CornerNet on Slow 3G and watch the status line. | "Connecting the assistant…" stays for about 35 seconds with no sign of progress. | Say "This can take half a minute on a slow connection" after 5 seconds. |

No P0 was found in the personas. Numbers were not recomputed here.
