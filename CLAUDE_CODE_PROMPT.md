# CornerNet: mission brief for Claude Code

You are helping me (Naveen, a product designer) win the **Open Agentic Web Challenge**
(Devpost, https://cognizant-agenticweb.devpost.com/).
Deadline: **Jan 11, 2027, 16:00 UTC (9:30 PM IST)**. About 4,300 registrants, 3 cash prizes.
Judges score: **Technological Implementation, Design, Potential Impact, Quality of the Idea**.

This folder is a working entry, **CornerNet**: four open agentic websites (three fictional
neighbourhood shops built from a shop kit + a neutral basket agent) built on the challenge's spec
and its agentify-website runtime. Read `README.md` and `SUBMISSION.md` first: they explain the
architecture, spec checklist, tests and deploy.

## The idea

**CornerNet: the open agentic web for neighbourhood shops.** If AI agents only ever talk to a few
giant platforms, the corner shop disappears from the agentic web. CornerNet is:

1. **A shop kit:** one JSON config turns any small shop (kirana, vegetable shop, bakery and dairy)
   into its own open agentic website, with its own storefront, its own assistant, and an agent
   network that other agents can call.
2. **The CornerNet basket agent:** a neutral site where you type your shopping list. It asks each
   nearby shop's own agent for prices, stock and delivery slots, with your consent per shop, and
   builds the best split basket.
3. **Privacy by design:** your full list and address stay on your page. **Each shop only sees the
   items it sells**, plus the first 3 digits of your PIN code and the time.
4. **Honest math:** the page, not the model, computes ₹/kg and ₹/L, delivery fees, minimum-order
   top-ups and packing, then ranks splits by your priority.

**Pitch line (first 10 seconds of the video):** "Your AI agent shouldn't only know the giant
apps. CornerNet lets every corner shop join the agentic web, and lets your agent shop them all,
privately."

The three shops, set in the fictional "Lakeview Layout" (PIN area 560): **Ravi Kirana Stores**
(family-run, cheapest staples, a bit slow; ₹25 fee, free over ₹499, minimum order ₹200, slots
12–2, 2–4, 4–6, 6–8 pm), **Green Leaf Vegetables** (fresh produce, today's prices, out of
coriander today; free over ₹99 else ₹20; 7–9 am and 5–7 pm) and **Daily Bake & Dairy** (fast,
slightly pricier; ₹15 flat plus ₹5 packing; 30-minute slots). Decisions and the hand-checked example
split live in `shops/REVIEW.md`.

## How to work with me

- Before any phase, say what you'll do in a few lines; then just do it. Ask only when a choice is
  mine (names, accounts, anything public).
- **Ask before** anything public or hard to undo: creating or pushing a GitHub repo, deploying,
  opening a PR, posting anything. Never commit API keys; keys only go into the site's
  settings panel in my browser. Never ask me to paste a key into the chat.
- After every change: `node build.mjs`, run all tests, and fix failures before moving on.
  Keep the validator at zero errors and zero warnings.
- Look at what you build: screenshot pages (Playwright) at 1440px and 390px wide, 2×, and fix what
  looks off. I'm a designer; craft matters.
- Keep the existing structure: business rules in `shop-kit/js/shop-rules.js` and
  `basket/js/basket-rules.js`, pages in `shop-kit/js/shop-page.js` and `basket/js/basket-page.js`,
  actions only wrap them, the page computes numbers (never the model). Never edit `runtime/`,
  generated `bridge/` files, `.network.json` or discovery files by hand.
- All shops, brands, people, prices and the neighbourhood stay fictional. No real company names or
  logos. Nothing from my employer (no names, assets, data or code). No payments: checkout is a demo
  order. No medicines or anything regulated.
- Keep a running `PROGRESS.md`: what's done, what's next, open issues.
- Git author `NaveenGaridasu@users.noreply.github.com`; confirm before anything public. The public
  repo starts with fresh history.

## Setup (do first)

1. Check Node.js ≥ 22. Clone the spec repo next to this folder:
   `git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web`
2. Read `../agentic-web/skills/agentify-website/SKILL.md` and its `references/`, plus
   `../agentic-web/docs/worldwide_agentic_web_mvp_spec.md`. Follow the skill's rules.
3. `node build.mjs`, run the tests (README → Tests), serve the four sites (README → Run it locally).
   CornerNet serves on `[::1]:8084` so the saved router setup in my browser keeps working.

## What everyone else will build (and why we beat them)

Most entrants will use Claude Code plus the same agentify skill. So expect:
1. **Agentified clones of the pizza example**: one restaurant, shop, salon or portfolio with one chat assistant.
2. **Travel and booking helpers** that call one other demo site.
3. **Agent directories/registries** that list networks but don't do a real job.
4. **The same default look**: template assistant panel, template CSS, template sample queries,
   a single origin, a talking-head video.
5. **Thin "potential impact"**: a toy problem with no real audience.

Our edge must be obvious in the first 10 seconds of the video and the first screen of the site:
**many shops, one private basket, the open-web mission: real interoperability across 4 origins,
privacy you can see, and math you can trust.** Everything below sharpens that edge.

## Phase 1: Prove it live (by Dec 14), the top priority

1. I'll add my own key (Otari voucher from the challenge email, or OpenRouter) in CornerNet's
   ⚙ settings. Run the full flow: "get quotes for my list" → 3 consent cards → board fills.
2. Test with a cheap model AND one stronger model. Watch for: partner requests not sent word for
   word, numbers misread from shop replies (the page's re-check must catch them), missing
   `record_quote`, the substitution helper not called, rambling replies.
3. Shops end every reply to a `Quote:` request with one machine-readable `QUOTE {json}` line copied
   from `quote_items`; CornerNet copies it into `record_quote` and the page re-checks it with the
   shop's own tool. Keep both robust for cheap models.
4. Write the test scenarios and results into `PROGRESS.md`: a simple list, an out-of-stock item
   (coriander), a must-arrive-by time, a priority change, a declined shop, an unknown item, and
   "pay for me" (must be refused).

## Phase 2: Deploy for real (by Dec 17)

1. Ask me for the 4 site names. Use Netlify (Drop or the CLI); each site gets its own origin.
   Update `deploy.config.json` → `prod`, `node build.mjs --env prod`, deploy, then confirm:
   - `agent-manifest.json` and the `.network.json` files load cross-origin with CORS headers
   - `node ../agentic-web/skills/agentify-website/scripts/check_partner.mjs <shop network URL> --origin <cornernet URL>` passes for every shop
   - the full flow works on the live URLs with my key
2. Create a public GitHub repo (ask first) with a clean README, screenshots and the live links.

## Phase 3: Signature features (Dec 18 – Jan 2)

Do them in this order; each must be finished, tested and polished before starting the next.
If time runs short, ship fewer, not half-done.

1. **Unit-price truth:** ₹/kg and ₹/L everywhere, the "bigger pack is cheaper per kg" nudge, MRP vs price.
2. **"Fees you avoided" and "one shop vs split"** on the board.
3. **Data receipt:** every shop contact this session, with the exact text that left the page and the tools run.
4. **Hand-off to each shop with the cart prefilled** (`#cart=item:qty,...`, no personal data in the URL).
5. **A fourth shop published from the kit in under 10 minutes** (for example a small flower or
   pooja-items shop), shown in the video as "any shopkeeper can join". Add a "Publish your shop"
   section to the README. This is our "shared tool" for Potential Impact.
6. **Mobile and accessibility pass.** WCAG AA (contrast, focus order, labels, keyboard-only flow,
   reduced motion). Make the assistant panel feel native to each brand, not like the template.
7. *(Stretch)* the shared-write order confirmed in each shop's own window (the skill's bridge write pattern).

## Phase 4: Contribute to the standard (Jan 3 – Jan 6)

The judges wrote the spec, so a thoughtful contribution stands out:
1. Open a PR adding our four sites to `docs/agentic_websites.md` (ask me first).
2. Draft (for me to review) a short issue or PR proposing an **open item vocabulary and a
   structured quote convention for partner replies**: how a peer network can return comparable,
   machine-checkable prices alongside text. Base it on what we learned in Phase 1. Keep it small.

## Phase 5: Submission assets (Jan 6 – Jan 10)

1. Retake the screenshots from the live sites with a real model run (1440px, 2× scale): hero,
   privacy panel, consent card, filled board with "why it won", baskets with unit prices, data
   receipt, a shop's storefront, the order confirmation dialog. Also make a 1600×900 cover image.
2. Update `SUBMISSION.md`: description, "Built with", and the video script, all timed to under 2:00.
   The first 10 seconds must state the problem and the hook. I record in my own voice.
3. Final check against the Devpost rules: public URLs, conforming `.json`, runtime file,
   UI, BYOK, interaction with the site, text description, video public on YouTube, Otari details if used.
4. Freeze on **Jan 10**: no new features after that, only fixes. Submit by Jan 11 noon IST.

## Definition of done

- 4 live sites on 4 origins, validator clean, partner checks pass, all tests green
- The full flow works on the live sites with a cheap model, every time I try it
- It looks like a finished product on desktop and mobile
- README, `PROGRESS.md`, `SUBMISSION.md`, screenshots and video script all up to date
