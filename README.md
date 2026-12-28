# CornerNet: the open agentic web for neighbourhood shops

**Your AI agent shouldn't only know the giant apps.** CornerNet lets every corner shop join the
agentic web, and lets your agent shop them all, with each shop seeing only the items it sells.

CornerNet is an entry for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).
It is four interconnected open agentic websites, built to the
[Worldwide Agentic Web MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md):

| Site | What it is | Network |
| --- | --- | --- |
| **Rajwada Provisions** | A fictional family-run kirana: cheapest staples, a bit slow | `ravi_kirana` (1 agent, 6 site actions, 3 shared reads) |
| **Green Leaf Vegetables** | A fictional produce shop: today's prices, morning-first | `green_leaf_veg` (same kit) |
| **Daily Bake & Dairy** | A fictional bakery and dairy: fast, slightly pricier | `daily_bake_dairy` (same kit) |
| **CornerNet** | A neutral basket agent that asks each shop's own agent and works out the best split | `cornernet_basket` (2 agents, 4 site actions, 3 partner networks) |

All shops, brands, people, prices and the neighbourhood ("Lakeview Layout", PIN area 560) are
fictional sample data.

## Try it in 60 seconds

The live site is **https://cornernet.pages.dev**. It needs no AI key:

1. Open the site and press **Try the example list**.
2. Press **Ask the shops**.
3. Press **Allow** on each shop's approval card. The best basket should read
   **₹748 across three shops, ₹66 less for the same 8 items**.

With no key, CornerNet's scripted test model stands in for the AI model: a script, not an AI
(`basket/scripted-model.js`). It runs the same agent network, with the same approval cards and the
same price re-checks. It can do two things: work through a shopping list, and pass on CornerNet's
published answer to a question about CornerNet. The page says a script
is answering on the status line, in the chat, on the best basket and on the data receipt. It runs
inside your browser (a service worker answers the address the manifest names,
`/scripted-model/v1`), so nothing goes to any AI provider.

For a real AI model, the quickest free way:

1. Scroll to **Ask CornerNet**, open **⚙ AI model settings** and press **Connect with OpenRouter**.
2. Sign in on OpenRouter (a free account works) and approve. There is nothing to copy or paste, and
   you come back to the page connected to a free model.
3. Run the same three steps as above. The same page now runs on the real model.

Good to know:

- The free model has a daily limit and can be slow. If you already have an Otari or OpenRouter key,
  paste it in the same settings for a faster run.
- The key is saved only in your browser. On OpenRouter's keys page you can set a spending limit on
  it or revoke it at any time.

![A seven-step walkthrough: the example list, one approval card, the quotes, the best basket and the shop's cart](basket/media/walkthrough.gif)

*The walkthrough was recorded from the live site with no key, so the site's own scripted test model
(`basket/scripted-model.js`) answered inside the browser; `tools/walkthrough.mjs --no-key` records it
again. A real run shows the same steps on your own key and takes longer.*

## The problem

If AI agents only ever talk to a few giant platforms, the corner shop disappears from the
agentic web. A shopping list is also a privacy problem: many apps see everything you buy and
where you live. On the open agentic web, **each shop publishes its own agent**, and **your** agent
asks the shops that sell what you need, on your key, with your consent, sharing only what each
shop has to know.

## How it works

1. You type your list on CornerNet ("toor dal 1kg, rice 5kg, onion 2kg, 6 eggs, bread…"), your PIN,
   when you need it and what matters most (cheapest, fastest, fewest shops). The page parses the
   list with deterministic code and the shared item vocabulary; it shows what it could not read.
2. CornerNet's page code (not the AI) routes each item by item code to the shops that stock it,
   from the shops' public catalogs, and builds one short request per shop, such as
   `Quote: onion 2kg, tomato 1kg, coriander x1. Now Sat 14:00. Deliver to 560 by 19:00?`
   **A shop only ever sees the items it sells**, the PIN area and the time. The privacy panel shows
   each request live.
3. For each shop, a consent card names the shop, its origin and that exact request.
   **Nothing is fetched from a shop before you click Allow.** (Tested: a declined shop's server
   receives zero requests.)
4. Each shop's network runs in your browser, on your router, and answers with **its own tools**:
   `quote_items` (cheapest pack per quantity, unit prices, stock, substitutes, fees, slots) and
   `check_delivery`, shared through its action bridge in a hidden frame on the shop's origin.
5. Each shop's answer ends with one machine-readable line, `QUOTE {...}`, copied from its own
   `quote_items` result. CornerNet's assistant records it with `record_quote`. **The page then
   re-checks the quote with that shop's own tool**, only after you allowed that shop. A relayed
   number that differs is corrected to the shop's value and flagged on the chip.
6. **The page, not the model, works out the split:** item totals, delivery fees with free-delivery
   thresholds, minimum-order top-ups, packing, and a slot that meets your time, for every
   assignment of items to shops. The winner card says why ("₹66 cheaper on the same 8 items than
   buying from Rajwada Provisions first, then filling the gaps (₹802 vs ₹736). Everything arrives
   by 7 pm."), with "fees you avoided" and a "How we compare" line: same 8 items, ₹802 vs ₹736,
   ₹66 less; the ₹12 mint for the missing coriander is extra, so you pay ₹748. A shop that does not answer is shown as
   "No answer" and the best basket is built without it. In the example, all three shops
   win part of the list and no shop is asked about anything it does not sell. An internal **substitution helper** agent explains
   out-of-stock items and substitutes in plain words, from the quotes only.
7. Ordering happens on each shop's own site: "Order at Rajwada Provisions" opens the shop with that
   sub-basket in its cart (`#cart=toor-dal:1kg,rice:5kg,...`, no personal data). The shop's own
   assistant and checkout take it from there; `place_order` is irreversible and asks first.

A shared **neighbourhood clock** (Asia/Kolkata, whatever the viewer's zone) defaults to Saturday
2:00 pm so slots and the example split come out the same for everyone; each header has a toggle to
live time. The clock reaches a shop only as the stamp in the request.

## Spec checklist

| Spec item | Where |
| --- | --- |
| Public `.network.json` + `agent-manifest.json` with CORS (§2, §3.3) | Every site root; `_headers` sets CORS |
| Browser runtime, BYOK, no server (§3.1, §4) | `runtime/` (agentify-website runtime), Otari/OpenRouter/any OpenAI-compatible router |
| Two-agent network, internal delegation (§6) | `cornernet_basket`: `cornernet_assistant` → `substitution_helper` |
| Grounded capability via registered site actions (§3.1, §6) | `site-actions.js` on every site |
| Exact named peer networks from other origins after approval (§3.2, §6) | CornerNet → `/ravi_kirana`, `/green_leaf_veg`, `/daily_bake_dairy` |
| Consent names origin and purpose; closed peer policy (§3.2) | Consent card; `allowed_peers` + `peer_policy.mode: closed` |
| Private context deny-by-default (§2.2) | Page builds the only text sent to a shop; no shop gets the full list, full PIN or address; peers get no chat history |
| Writes / irreversible actions shown with arguments before running (§5) | `place_order` dialog with items, totals, slot, name, mobile, address |
| Fail closed; refusals change nothing; stale versions refused | `{ok:false, reason}` everywhere; `expectedVersion` on orders |
| Discovery files | `.well-known/nsdeploy*.json`, `agent-mcp.json` |

## Security: hostile shops, lists and models

Everything a shop or the model says is treated as a claim; plain code on the page decides.

- The page compares the model's request with the one it wrote for that shop. A request that adds a word
  or a number is stopped before any card is shown, and nothing is sent (`BasketRules.sameRequest`).
- Every request to a shop shows its own approval card. There is no "always allow".
- Only quotes confirmed by the shop's own price tool reach the best basket (`BasketRules.usable`). A line at
  ₹0 or over ₹10,000, a total that does not add up, or a slot that has passed is left out.
- Text from shops is shown as text; markup in it never runs. CornerNet can call only its three named partners.

`node tools/judge-injection.mjs` runs 38 hostile cases and one normal run in a real browser: injected
instructions in the list, the chat, a shop's answer and a product name, a stand-in for a model that obeys
them, bad prices, and broken or 3 MB files. On 29 Dec 2026 no case contacted a shop before its card was
allowed, sent extra data, ran a script or put a bad price in the best basket. These runs use the scripted model;
they have not been run against a real AI model yet. The first round's findings are in
[`qa/judge/02c-injection.md`](qa/judge/02c-injection.md).

On the home page, **Try to trick it** (`basket/js/trick-panel.js`) lets a visitor play the bad shop against the same
functions. It contacts no shop and uses no model; `node tools/trick-check.mjs` checks that.

<a id="publish-your-shop"></a>

## The shop kit (shared tool)

`shop-kit/` + one JSON config = an agentic shop website. `shops/*.config.json` holds the brand,
products (item code from the shared vocabulary, pack, unit, price, MRP, stock, substitutes),
delivery fee, free-delivery threshold, minimum order, packing charge, PIN areas and slots. Any
shopkeeper could publish a catalog for agents this way, and any basket agent can call it.
`shop-kit/js/item-vocabulary.js` is the shared item list that makes quotes comparable across shops.

To add a shop: write its config in `shops/`, then make three small edits: its colours and typeface in
`design/make-tokens.mjs`, its address in `deploy.config.json`, and its file name in the list at the end
of `build.mjs`. Run `node design/make-tokens.mjs && node build.mjs`. That builds the shop's site and adds
it to CornerNet's list; both sites then need publishing. `tools/shop-kit-clip/` does exactly this
with a made-up fruit cart in a throwaway copy, and records it as a 20-second clip.

## Run it locally

Needs Node.js 22+ and the challenge repo next to this folder:

```sh
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
node build.mjs                      # builds sites/ for local origins
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs sites/ravi      --port 8081 --open-as 127.0.0.1 &
node $S/serve_site.mjs sites/greenleaf --port 8082 --open-as localhost &
node $S/serve_site.mjs sites/dailybake --port 8083 --open-as 127.0.0.1 &
node $S/serve_site.mjs sites/cornernet --host ::1 --port 8084 &
```

Open http://[::1]:8084/, add your key in **⚙ AI model settings** (use one with a low spending
limit), use the example list and say "get quotes for my list". Afterwards, delete the saved setup
and close the tab. Each site uses its own host name, so a saved key is never shared with another site.

## Tests

```sh
npm test      # contrast check, then node --test for ravi, greenleaf, dailybake, cornernet and proposals/
```

There are 181 tests. They use the real runtime and the real page code with no LLM calls. They cover:
network validity and partner tools, manifest/action match, bridge reads-only with no cart or order,
the cheapest pack and unit prices, stock, substitutes and refusals, delivery PINs and slots, cart
and slot changes, the order dialog, declined, confirmed and stale orders, list parsing in many
formats, **the privacy guarantee (no shop ever gets an item it does not stock, never the full PIN,
every request fits the card uncut)**, quote re-checking (verified, corrected, unverified, a shop
that was never allowed is never contacted), the split optimizer on handcrafted cases and the
example list, ranking per priority, stale quotes, the neighbourhood clock across five viewer time
zones, live mode flagging a missed time, 68 spoken phrases in English, Telugu, Hindi and Kannada
(every phrase not in English is marked as still needing a native speaker's check), the replay
format's key and secret scan, and the draft item-vocabulary schema.

Keyless end-to-end checks in a real browser (Playwright, `npm install` first):

```sh
node build.mjs --mock-router            # TEST ONLY: points the sites at the scripted model
python3 tools/mock_llm.py &             # a scripted OpenAI-compatible model; add --misread to relay a wrong price
node tools/e2e-mock.mjs                 # full flow: consent cards, board, re-checks, shop logs, hand-off
node tools/e2e-mock.mjs --decline greenleaf
node tools/e2e-mock.mjs --down dailybake      # one shop offline: "No answer", best basket without it
node tools/shots.mjs                    # full-page screenshots at 1440px and 390px into shots/
node build.mjs                          # back to the real router. Never deploy a mock build.
```

More browser checks, none of which need a key or change the build:

```sh
node tools/site-check.mjs --env local   # or --env prod: all four sites, partner checks and the ₹748 flow (54 checks)
node tools/e2e-mock.mjs --no-key        # the flow as a visitor with no key gets it: on the site's own scripted model
                                        # add --no-worker (no service worker) or --browser webkit|firefox
node tools/replay-check.mjs             # records a scripted run, replays it, proves zero requests during playback
node tools/voice-check.mjs              # the mic controls, with a stand-in for the browser's speech service
```

`voice-check` proves the page's side of "Speak your list" (the one-time note, text into the list,
chips with the spoken word, no audio kept or sent by the page). It does not prove that a real
voice is understood; that needs a person at a microphone.

The end-to-end script proves, from the shops' request logs (serve with `--log`, files in
`~/cornernet-logs/`), that a shop receives nothing before its consent card is answered, that a
declined shop receives zero requests, and that no `Authorization` header ever reaches a shop.

## Design system

`design/` holds the shared visual system: `make-tokens.mjs` generates `tokens.css` (one palette
block per site, selected by `data-site` on `<html>`), `components.css` is the component library,
`motion.js` the small motion set, and `index.html` shows every token and component in every state
with a site switcher. `check-contrast.mjs` runs first in `npm test`: every colour pair must pass
WCAG AA, stylesheets may not use raw hex, and the accent may only colour large numbers, the
savings ribbon and icons. The report is `design/CONTRAST.md`; the brief is `DESIGN_PROMPT.md`. `tools/audit-shots.mjs` captures every
screen and state at 1440 and 390 (2×); `tools/delight-frames.mjs` records the motion moments as GIFs
(needs ffmpeg); `design/REVIEW.md` is the fresh-eyes score sheet with its screens in `shots/review/`. The home's
line-art scenes are hand-written SVG in `basket/js/scenes.js`; the build writes them into the page, and `basket/js/story.js` plays the reveals and
the short played-once sequences, and `basket/js/hero-story.js` tells the hero story (rules in `design/MOTION.md`); `tools/motion-check.mjs` checks the timings, reduced motion and the story, and screenshots the page at 10 scroll positions, failing if anything is mid-animation, and `tools/type-check.mjs` checks the type rules (14 px, sans labels, 4.5:1) in both themes; `tools/header-check.mjs` checks that the shops' header stays on one line at 16 widths with an empty, normal and very full cart; `tools/walkthrough.mjs --no-key` records the seven-frame walkthrough clip from the live site's no-key run; `tools/shoot-app.mjs --out <dir>` shoots the list, board, assistant and receipt with quotes filled in

## Deploy (4 origins)

Each site must be on its own origin, so the consent cards and cross-origin bridge are real.
The demo is live at https://cornernet.pages.dev (shops: `ravi-kirana`, `green-leaf-veg` and
`daily-bake-dairy` on `pages.dev`; Rajwada Provisions keeps its first address, `ravi-kirana`), on Cloudflare Pages by direct upload: one zip of each
`sites/<name>` folder. `_headers` works there too. On Netlify the steps are:

1. Set your four site URLs in `deploy.config.json` → `prod`.
2. `node build.mjs --env prod`
3. Drag each of `sites/ravi`, `sites/greenleaf`, `sites/dailybake` and `sites/cornernet` onto
   https://app.netlify.com/drop (or into each site's **Deploys** tab). `_headers` is included.

## Limits

- Fictional shops and sample data. No real delivery or payment; checkout is a demo order.
- The patched runtime runs `write` actions (the cart, the basket board) without a dialog. Only
  `irreversible` actions ask first. This is a known gap from the spec, documented by the agentify skill.
- Quote numbers are relayed by the model from shop answers, then re-checked against the shop's
  own tool. The re-check contacts a shop again (its items, PIN area, time and the clock stamp
  only), after you allowed that shop. The page computes totals itself, and every basket links to
  the shop.
- Each partner call runs on the visitor's key and costs more than the card's token estimate.

## Licence

[MIT](LICENSE) for the code, drawings and sample data in this repository. The typefaces in
`design/fonts/` keep their own SIL Open Font Licence (the `OFL-*.txt` files beside them). The
agent runtime is not part of this repository: the build copies it from the challenge's
`agentic-web` checkout, under that project's own licence.
