# CornerNet: world-class UI and visual design brief for Claude Code

(Saved verbatim from the owner's message of Dec 9, 2026. Design only; behavior, rules, tests and runtime stay as they are. `CORNERNET_PIVOT.md` lives in `private/`.)

Read `CORNERNET_PIVOT.md`, `CLAUDE_CODE_PROMPT.md` and `README.md` first. This brief covers
**UI and visual design only**. The goal: CornerNet and its three shops should feel like a funded,
shipped consumer product, in the class of Swiggy Instamart, Blinkit, Zepto, Airbnb, Paytm and Atlys.
It must not look like a hackathon demo or a default AI-generated page. I'm a Lead Designer, so hold
the work to a senior product-design bar, and treat me as the design lead: propose, show, then build.

**Rules**
- Learn from the references below; **never copy** their logos, illustrations, icons, fonts you
  can't license, colors, or layouts pixel for pixel. Every shop, brand and product is fictional.
  No photos of real products or brand packaging: use original illustrations or simple SVG.
- Don't break behavior. Rules, actions, the optimizer, the demo clock, tests and the agent runtime
  stay as they are. After every step: `node build.mjs`, all tests green, validator clean.
- One screen at a time: screenshot at 1440 and 390 widths (Playwright, 2× scale), write a short
  critique against this brief, fix, re-screenshot. Keep before/after pairs in `shots/redesign/`.

## 1. What to take from each reference

| Product | What it does best | How CornerNet uses it |
| --- | --- | --- |
| **Swiggy Instamart / Blinkit / Zepto** | Product cards scannable in a second, instant add/quantity steppers, delivery promise always visible, a sticky cart. | Shop storefronts: tight product grid, a stepper on each card, the slot promise in the header ("Delivers 4–6 pm"), a sticky cart bar on mobile. |
| **BigBasket** | Deep catalogs organized by category, pack-size choices, MRP vs price. | Category tabs, pack-size chips on one card ("500 g · 1 kg") with **₹/kg shown under each**, MRP strike-through. |
| **Airbnb** | Showing the **total price** made the real cost the default; calm cards, generous whitespace, one primary action. | The **basket total with every fee** is the hero number. Fees are never hidden behind a tap. One primary action per section. |
| **Paytm** | Money that reads instantly; success, pending and failed states never ambiguous. | Strong ₹ hierarchy, tabular numbers, clear order, slot and stock states, receipt-style breakdowns. |
| **Atlys** | Confidence in a multi-step process: a visible step tracker and small moments of delight. | The basket flow as a step tracker (List → Ask shops → Compare → Order), and a satisfying reveal of the best split. |
| **Google Maps (local listings)** | Local trust: who the shop is, where, opening hours, what makes it different. | Each shop has a short "about" with owner name, years in the area and hours, plus its character in one line. |

## 2. Design principles (judge every decision by these)

1. **The real total is the truth.** Items + delivery + packing + top-ups, always visible together.
2. **Unit price makes it fair.** Show ₹/kg or ₹/L wherever two options can be compared.
3. **Show, don't tell, privacy.** Each shop's exact request is visible before you approve it.
4. **Local and human.** The shops feel like real neighbourhood shops with personalities, not SKUs on a platform.
5. **One decision per moment.** Everything else is quieter.
6. **Every state is designed:** empty list, parsing an unknown item, asking shops, one shop declined,
   out of stock, missed delivery time, the daily limit reached, error, success.

## 3. Avoid the "AI-generated website" look

Remove any you find:
- purple/blue gradients everywhere, glassmorphism, glowing blobs, emoji used as icons
- hype lines ("Revolutionize grocery shopping with AI"), generic 3-column icon feature grids
- everything centered, everything the same size, identical shadows on every card
- the default template assistant panel left unstyled
- low-contrast grey text, 12px labels, cramped buttons
- buzzword badges ("AI-powered", "next-gen")

## 4. Design system (build it first, as CSS custom properties)

`design/tokens.css` (shared) with per-site overrides; replace hard-coded values with tokens.
Document it in `design/README.md` and a visual page, `design/index.html`, that shows every token and component.

- **Type.** Self-hosted free variable fonts with `font-display: swap`. CornerNet: *Inter* or *Geist*
  (neutral, trustworthy). Ravi Kirana: a warm serif for headings (for example *Fraunces*) + Inter.
  Green Leaf: a friendly rounded sans (for example *Nunito* or *Manrope*). Daily Bake: a bright, quick
  sans (for example *Plus Jakarta Sans*). Type scale 12/14/16/18/22/28/36/48/64; `tabular-nums` for every price.
- **Color: premium palettes (use these exact values as the base).** Premium means restraint:
  warm off-white paper instead of pure white, deep ink instead of black, **one** rich primary, and
  **one** precious accent used sparingly (under 10% of any screen: savings, highlights, the winner).
  No gradients except a very subtle paper texture or a soft radial glow behind the hero card.
  Contrast was checked: every pair below passes WCAG AA, and most pass AAA.

  | Site | Mood | Ink | Primary | Accent | Paper (surface) | Muted text |
  | --- | --- | --- | --- | --- | --- | --- |
  | **CornerNet** | "Midnight ink & marigold": calm, trustworthy, neutral | `#0F1B24` | `#0F5C56` deep teal | `#E2A93B` marigold | `#F7F4EE` ivory | `#5B6770` |
  | **Ravi Kirana** | "Turmeric & terracotta": warm, traditional | `#2A1810` | `#9C3D24` terracotta | `#E0A52C` turmeric | `#FBF5EC` cream | `#6B5446` |
  | **Green Leaf** | "Morning garden": fresh, natural | `#13261A` | `#2C6236` forest | `#B5D35A` young leaf | `#F3F7EE` dew | `#4F6354` |
  | **Daily Bake & Dairy** | "Berry & butter": bright, quick, friendly | `#2A1520` | `#8A2846` berry | `#F2C14E` butter | `#FFF8EC` milk | `#6A5260` |

  Semantic colors (shared): success `#1B7346` (in stock, on time, saved), warning `#A35F0C`
  (low stock, top-up needed, today's price), danger `#B42318` (out of stock, misses your time),
  info `#1D5BA6` (substitution offered). Each with a 6–8% tint surface and a matching border.
  Build a 9-step neutral scale per site from its ink, tinted toward the paper (warm greys, never
  blue-grey). White text sits only on primaries; ink text sits on accents. Write
  `design/check-contrast.mjs` to verify every token pair, and run it in the tests.
- **Space and shape.** A 4px grid, radius scale 8/12/16/24/full, 3 elevation levels. Shape language:
  Ravi's slightly squarer (traditional), Green Leaf soft and organic, Daily Bake rounded and playful.
- **Illustration and icons.** One open-source icon set (Lucide or Phosphor), inline SVG. A small,
  consistent **original** product illustration style (simple flat SVG shapes for rice bag, onion, milk
  packet, bread…), generated once per item code and reused across shops. No emoji, no real packaging.
- **Motion.** 150–250ms ease-out, only for meaning: add to cart, price or total updating, a shop's
  answer arriving, the best split revealing. Respect `prefers-reduced-motion`.

**Components** (all states documented): Button, Quantity stepper, Product card, Pack-size chip
with unit price, Price (hero, compact, MRP strike-through, from-to), Stock pill, Slot picker,
Receipt / bill breakdown, Free-delivery progress bar ("Add ₹62 for free delivery"), Sticky cart bar,
Category tabs, Step tracker, Consent summary, Privacy "leaves / stays" list, Shop answer card,
Split-basket card, Savings badge, Data receipt row, Demo-clock chip, Inline alert, Toast, Empty state,
Skeleton loader, Form field (label, hint, error).

## 5. Screen by screen

### CornerNet basket site (the hero of the demo)

1. **Header:** logo, the **demo-clock chip** ("Demo time: Sat 2:00 pm · Lakeview Layout",
   with the live-time toggle) and one primary action.
2. **Hero:** the open-web promise in 10 words or fewer, for example "Every corner shop, one private basket".
   On the right, a **live mini split-basket card** (three shop avatars, "₹66 cheaper than one shop ·
   all by 7 pm"), not an abstract illustration. Trust line: "No commission · Your list stays in this
   browser · Open standard".
3. **Your list:** a large, friendly text box with a placeholder example, plus a "Try the example list" chip.
   As you type, parsed items appear as **chips** (quantity, unit, item illustration); unknown items appear as
   a warning chip with suggestions. PIN, "need it by" and priority (Cheapest · Fastest · Fewest shops) are
   a segmented control. Mobile: one step at a time, with a progress tracker.
4. **Who sees what:** for each shop, a card with its avatar, **only the items it will be asked about**, and
   "PIN area 560xx", plus the exact request as a quoted message bubble. A clear "Stays on this page" column:
   the full list, exact address, other shops' items. Updates live with a subtle highlight.
5. **Asking shops:** an Atlys-style step tracker with a row per shop (Waiting for your OK → Asking →
   Answered / Declined), skeleton cards while waiting, and an honest declined state.
6. **Best basket:** the **winner card first and larger**:
   - the hero total, with "₹66 cheaper than the cheapest single shop" and "₹45 in fees avoided" badges
   - "why it won" in one sentence
   - a timeline of deliveries ("Green Leaf 5–7 pm · Ravi's 4–6 pm · Daily Bake 6:30 pm")
   - per-shop sub-baskets as mini receipts (items, ₹/kg, fees, packing, top-up)
   - substitutions in an info style ("Coriander out at Green Leaf → mint offered")
   - out-of-stock and missed-time items in danger style

   Below it, the single-shop alternatives, collapsed. On desktop, a "Compare side by side" table toggle.
   A tasteful reveal animation when the board completes.
7. **Order:** one "Order from Ravi's" button per shop, each opening that shop with its cart prefilled. Show
   which ones you've opened and ordered (from the hand-off state).
8. **Data receipt:** a bank-statement-style timeline of each shop contact: time, shop origin, exact
   items sent, tools that shop ran, and the shop-verified totals. JSON download.
9. **Assistant:** restyle the runtime's chat, agents panel and settings with the tokens. The agents
   panel becomes a clean vertical trace with shop avatars. Settings becomes a friendly "Connect your AI"
   card explaining your own key in two plain sentences (Otari or OpenRouter, free model note).
10. **Footer:** "How we pick the best basket", the no-commission statement, a "Publish your shop" link to the
    kit, an open-standard link, and a demo disclaimer.

### Shop sites (Ravi Kirana, Green Leaf, Daily Bake)

- **Distinct identities:** each its own fonts, colors, shape language and an original SVG shopfront or
  brand mark. Ravi's: warm, traditional, trusted for 20 years. Green Leaf: fresh, morning, natural.
  Daily Bake: bright, quick, friendly.
- **Header:** shop name, owner line, the delivery promise (next slot), the demo-clock chip, and the cart.
- **Storefront:** category tabs and a product grid. Each card has the illustration, name, pack chips each with
  **₹/kg**, price with MRP strike-through, a stock pill, and a quantity stepper. Mark "Better value per kg"
  on the bigger pack honestly. "Today's price" tag at Green Leaf.
- **Cart:** a receipt-style bill (items, delivery, packing, total), a **free-delivery progress bar**, a
  minimum-order note at Ravi's ("Add ₹40 more to order"), and the slot picker. A sticky cart bar on mobile.
  When opened from CornerNet, a friendly banner: "Your basket from CornerNet is ready. Check and order."
- **Checkout and confirmation dialog:** brand-native styling, every fee visible, the address typed here only.
  A success screen with order code, slot and what happens next.
- **"Open agentic website" badge:** small and elegant, linking to the manifest and network.
- **About the shop:** owner, years, hours, and "Publish your own shop like this" linking to the kit.

## 5b. Delight: world-class moments (tasteful, fast, meaningful)

Delight must **explain something or reward the visitor**, never decorate. Every moment is
150–400ms, has a reduced-motion version (an instant state change), never blocks input, and never
plays twice for the same event. Build them as small reusable utilities in `design/motion.js`.

**CornerNet**
1. **List comes alive:** as you type, each recognised item pops in as a chip with its little
   illustration, a soft scale from 0.92 to 1 with a stagger of 40ms. An unknown item wiggles once.
2. **Items fly to their shops:** when the list is routed, each chip glides to the card of the shop
   that will be asked about it, which makes "each shop only sees its own items" visible. This is the signature moment.
3. **Shop "doorbell":** when a shop's agent answers, its avatar does a gentle ring and its row flips
   from Asking to Answered with a check that draws itself (SVG stroke animation).
4. **The reveal:** when all answers are in, the winner card rises into place, the total **counts
   up** to ₹748, and the "₹66 saved" badge shimmers once in marigold. A tiny burst of 6–8 marigold petals
   (SVG, not emoji) appears only the first time a basket beats every single shop.
5. **Delivery timeline:** the three delivery windows draw in left to right on a mini time ruler,
   with the "need it by 7 pm" line; anything late snaps to danger red.
6. **Privacy seal:** when you approve a shop, its consent card folds into a small wax-seal style
   stamp ("Sent: 3 items · 560xx") in the data receipt.
7. **Empty states with character:** an illustrated shopping bag that says "Paste your list. Your
   corner shops are listening."; the declined-shop state as a politely closed shop shutter.

**Shops**
1. **Add to cart:** the stepper morphs from "Add" into "− 1 +"; the item's illustration arcs into
   the cart icon, and the cart count ticks up.
2. **Free-delivery bar:** fills smoothly; when the threshold is crossed it turns success green with
   "Free delivery unlocked" and a small SVG ribbon icon (no emoji), once.
3. **Better value nudge:** when you pick the smaller pack, the bigger pack chip glows softly with "Save ₹17/kg".
4. **Minimum-order top-up (Ravi's):** a friendly inline card suggests 2–3 items that fill the gap,
   each addable with one tap.
5. **Order confirmed:** a receipt slides up and "prints" line by line, then the shop's mark stamps
   "Order placed" with the slot. Ravi's adds a warm "Thank you, see you soon!" note in his voice.
6. **Shop personality micro-touches:** Green Leaf's "Today's price" tag has a small sunrise icon
   in the morning slot; Daily Bake's 30-minute promise shows a tiny scooter that moves along a bar.

**Sound and haptics:** none by default. Optional subtle haptic on mobile add-to-cart (`navigator.vibrate(8)`)
only if supported, and off when reduced motion is on.

**Quality bar for delight:** 60 fps (transform and opacity only), no layout shift, works on a mid-range
Android, and disappears entirely with `prefers-reduced-motion`. Record a short GIF of each moment into
`shots/redesign/delight/` for my review, and for the video.

## 6. Content and micro-copy

- Plain, warm, short. Sentence case, numerals, ₹ with no space (₹748). Grocery words people use
  (toor dal, atta, curd) with an English hint where useful.
- Write every state on purpose. Examples: "Green Leaf is out of coriander today. They suggest mint
  or curry leaves." "Ravi's needs ₹200 to deliver. Add ₹40 or move these items to Daily Bake."
- CornerNet voice: calm, neutral, on your side. Ravi's: warm and familiar. Green Leaf: fresh and
  cheerful. Daily Bake: quick and upbeat.

## 7. Mobile, accessibility, performance

- Mobile first at 390px: thumb-reachable steppers and primary actions, a sticky total or cart bar,
  no horizontal scroll, and tap targets of 44px or more.
- WCAG 2.1 AA: contrast script, visible focus, logical headings, labels on every field, `aria-live` for
  totals, the board and stock changes, fully keyboard operable, and reduced motion honored.
- Lighthouse (mobile) ≥ 95 for Performance, Accessibility and Best Practices on all four sites. Self-host fonts,
  inline SVG, no layout shift when the board fills.

## 8. Process and quality bar

1. **Audit:** screenshot every screen as it is now and list the top 15 design problems, ranked. Show me before changing anything.
2. **Direction:** using the premium palettes in section 4, show 2 visual directions for CornerNet
   (for example "editorial calm" vs "warm marketplace") and each shop's identity, as one comparison
   page in `design/directions.html`. I pick one.
3. **Tokens and components** → `design/index.html`.
4. **Redesign in this order:** basket board → list and privacy → asking-shops tracker → CornerNet hero →
   shop storefront and product cards → shop cart and checkout → dialogs → assistant styling → footers.
5. **After each screen:** screenshots at 1440 and 390, a self-critique against sections 2, 3 and 5, then fixes.
6. **Final:** before/after gallery in `shots/redesign/`, contrast report, Lighthouse scores, all tests
   green, validator clean, then fresh screenshots and a 1600×900 cover image for `SUBMISSION.md`.
7. *(Optional)* If the Figma connection is available and I ask, push the key screens and tokens into a
   Figma file so I can refine them by hand.

## 9. What turns a good product into a great one

### 9.1 Design the demo path first
Before redesigning anything, write `design/DEMO_PATH.md`: the exact 2-minute journey the video and
the judges will follow, screen by screen, with what the viewer must understand at each step:
1. CornerNet hero, then "Try the example list"
2. chips fly to the shops
3. approving shops
4. the best basket is revealed
5. opening Ravi's with the cart prefilled, then the order confirmed
6. "Publish your shop" in under a minute

Every design decision is judged first by whether it makes this path flawless. Screens
off the path get the system, not custom craft.

### 9.2 Must / should / cut first
Keep a ranked list in `design/PRIORITIES.md` and follow it strictly. If time is short, finish
fewer things at 100%, never everything at 70%.
- **Must (judges will see these):** design system and palettes; CornerNet hero; list with chips;
  who-sees-what panel; asking-shops tracker; best-basket board with reveal; one shop storefront,
  cart and order confirmation done perfectly (Ravi's); the "items fly to their shops" moment;
  mobile at 390px for that path; accessibility AA on that path.
- **Should:** the other two shops at the same polish; "Publish your shop" flow; local-language list
  parsing; data receipt with seals; delivery timeline; add-to-cart arc; free-delivery bar.
- **Cut first:** petals burst, scooter, sunrise icon, haptics, side-by-side table, Kannada shop UI,
  directions page polish.

### 9.3 I design the hero screens; you build from my file
I will design the two signature screens (CornerNet hero, best-basket reveal) in Figma.
When I share the Figma link, use the Figma connection: load the Figma skills it lists
first (design-to-code), read the frames, variables and screenshots, then rebuild them faithfully
with our tokens and components. Use them as the reference for the visual language of every other screen. Where my
file and this brief disagree, my file wins; list the differences for me.
Until I share it, build from this brief and mark those two screens "awaiting Figma".

### 9.4 The shopkeeper side: "Publish your shop"
The impact story is that any corner shop can join, so make it visible. Add `kit/` (a page on the
CornerNet site, or its own small site):
1. **A friendly 4-step form** (Shop details → Items and prices → Delivery and fees → Preview),
   written for a shop owner, not a developer. A product picker from the shared item vocabulary with
   illustrations, typing prices, choosing pack sizes, delivery fee, free-delivery threshold,
   minimum order and slots.
2. **A live preview** of the shop's storefront in its chosen palette (pick from 6 premium presets).
3. **Download my shop:** generates the shop config plus the built static site as a zip, with
   one-paragraph instructions for free hosting. No server, no account.
4. A success screen: "Your shop is ready for the agentic web", showing the manifest and network files it contains.
Add tests: generated configs pass the kit's validator and build cleanly. In the video, this is the
"any shopkeeper can join in under a minute" moment.

### 9.5 Speak the neighbourhood's language
- The list parser understands common Hindi, Kannada and Telugu grocery words in Latin script
  and in their own scripts, for example *pyaaz / eerulli / ullipaya* (onion), *tamatar / tomato hannu*,
  *doodh / haalu / paalu* (milk), *atta, toor dal / togari bele / kandi pappu*, with quantities like
  "2 kilo", "1 litre", "half kg", "1 dozen". Keep the word list in the shared vocabulary (`aliases`)
  and test it thoroughly.
- Chips show the recognised item in English with the original word beneath, which is a delight moment in itself.
- *Should:* a language switch (English / ಕನ್ನಡ) on Ravi's shop. Use a font that covers Kannada
  (for example *Noto Sans Kannada*), and get the translations checked by a native speaker (me).

### 9.6 Real people, before Jan 3
Help me run 5 short tests (15 minutes each) with real people: neighbours who order groceries and,
if possible, one real kirana owner, on the deployed sites.
- Write `research/TEST_PLAN.md`: 3 tasks (build a basket from my list, order from one shop, publish a
  shop), what to observe, and 4 questions.
- After I run them, I'll paste my notes. Turn them into `research/FINDINGS.md` (top issues ranked,
  with fixes) and make the fixes.
- Collect 1–2 quotes, with the person's permission and first name only, for `SUBMISSION.md`.

### 9.7 Fresh-eyes reviews
After each round of screens, review your own work as a demanding outside design critic, a separate
pass that hasn't seen the build reasoning. Score each must-have screen 1–10 against sections 2, 3 and
5 and the 10-second test, and fix anything under 8. Then put the screenshots in `shots/review/` so I
can share them for an independent review.

**The 10-second test:** a judge opening CornerNet should understand within 10 seconds what it does, why it's
private and fair, and what the best basket costs, and want to press "Try the example list".
If a screen doesn't pass, it isn't done.

Start with step 1 (the audit) and show me the ranked list.
