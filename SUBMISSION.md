# Devpost submission kit: CornerNet

Deadline: **Jan 11, 2027, 16:00 UTC (9:30 PM IST)**. Four equally weighted criteria:
Technological Implementation, Design, Potential Impact, Quality of the Idea.

Everything below is ready to paste into the Devpost form, field by field. What still needs
you is in "Left for you" at the end.

## Checklist

- [x] Four sites on four origins (Dec 10): https://cornernet.pages.dev, https://ravi-kirana.pages.dev, https://green-leaf-veg.pages.dev, https://daily-bake-dairy.pages.dev
- [x] Public GitHub repo, MIT licence, no keys: https://github.com/NaveenGaridasu/cornernet
- [x] Lighthouse mobile 100 / 100 / 100 / 100 on all four sites (PageSpeed Insights, Dec 10)
- [x] Devpost text (this file)
- [x] Gallery, the parts that need no model: `shots/gallery/` (made by `node tools/gallery.mjs`)
- [x] Cover image: `shots/gallery/cover-1600x900.png`
- [x] Video script and shot list (below)
- [ ] One real run on the live site with your own key
- [ ] Gallery images 03, 04, 05 and 07 retaken from that run (stand-ins are in `shots/gallery/stand-ins/`)
- [ ] Record the video (under 2 minutes, your own voice, in a browser, no music) and put it on YouTube as Public
- [ ] If the live run used Otari: your Otari account email and one or two sentences on a problem you hit
- [ ] Optional: PR adding the four sites to `docs/agentic_websites.md` in the challenge repo

## Devpost form, field by field

### Project name

CornerNet

### Elevator pitch (200 characters at most)

One shopping list, every corner shop's own agent. Each shop is asked only for what it sells, with your OK, and the page works out the cheapest split with every fee counted.

### URL of the open agentic website

https://cornernet.pages.dev

### "Try it out" links

- https://cornernet.pages.dev (the basket agent)
- https://ravi-kirana.pages.dev (shop)
- https://green-leaf-veg.pages.dev (shop)
- https://daily-bake-dairy.pages.dev (shop)
- https://github.com/NaveenGaridasu/cornernet (source)

### About the project

Paste from here to the line before "Built with". Devpost reads Markdown.

## Inspiration

If AI agents only ever talk to a few giant platforms, the corner shop disappears from the agentic
web. Many apps also see your whole list and where you live, and the real cost hides in
delivery fees, minimum orders and packing charges.

The open agentic web allows a different market. A kirana, a vegetable stall and a bakery can each
publish their prices, stock and delivery slots as an agent network that any agentic website can
call. So I built the buyer's side of that market too, and made the privacy visible instead of
promised.

## What it does

CornerNet is four open agentic websites, each on its own origin.

**Three shops.** Ravi Kirana Stores, Green Leaf Vegetables and Daily Bake & Dairy are fictional
neighbourhood shops built from one reusable shop kit. Each has a full storefront (today's prices
per kg and per litre, MRP, stock, a cart with a receipt-style breakdown, a delivery check, slots
and a demo checkout), its own assistant, and a public agent network that other sites can call.

**One basket agent.** On CornerNet you type one shopping list. Then:

1. The page reads the list itself, with plain code and a shared item vocabulary. No AI is needed
   for this step.
2. The page routes each item to the shops that stock it and writes one short request per shop:
   only that shop's items, your PIN area and the time. A "Who sees what" panel shows each request
   and what no shop gets (the full list, the full PIN, your address). It also says that the AI
   provider you connect does receive the list, the PIN and the quotes, and that CornerNet keeps nothing.
3. For each shop, a consent card names the shop, its origin and that exact request. Nothing is
   fetched from a shop before you click Allow. A declined shop receives nothing.
4. Each shop's own agent answers in your browser, on your key, from its own price and delivery
   tools. The page then re-checks every relayed quote against that shop's own tool.
5. The page, not the model, works out the split: item totals, delivery fees, free-delivery
   thresholds, minimum orders, packing and a slot that meets your time. You can rank by cheapest,
   fastest or fewest shops.
6. Ordering happens on the shop's own site. "Order at Ravi Kirana Stores" opens the shop with
   that part of the basket already in its cart. Your address is typed there and never on CornerNet.

In the example, buying from one kirana first and then filling the gaps costs ₹802 for 8 of the 9
items (no shop has coriander). CornerNet buys the same 8 items for ₹736, which is ₹66 less, with
₹45 in fees avoided and everything delivered by 7 pm. It also finds Green Leaf's mint for the
missing coriander (₹12), so you pay ₹748 for all nine. The page shows these numbers side by side.

If a shop does not answer, the board says "No answer" for that shop, names the items that are left
out, and still gives the best basket from the shops that did answer.

### Where it fits: ONDC, WhatsApp and quick delivery

India already has ONDC, an open network that connects buyer apps and seller apps through one shared
protocol. CornerNet is not a replacement for it. It is about the step after: AI assistants that talk
to each shop's own agent directly, where each shop sees only the items it sells and the shopper
approves every shop. The two can work together. A shop that is already listed on an open network
could publish the same prices through a CornerNet-style agent.

Three limits I know about, and what I would try first:

- **Shopkeepers run on WhatsApp, not websites.** A real version has to take price and stock
  updates from a WhatsApp message or a photo of the price list. That is the riskiest assumption and
  the first thing to test with a real shop.
- **Three shops can mean three deliveries.** For a weekly staples list many families will trade
  speed for savings, but it is a real cost. One runner collecting from the lane is the next step.
- **The shops here are fictional.** The four websites and the agents are live and real; the shops,
  prices and orders are a demo.

A data receipt on the page lists exactly what each shop was sent, and can be downloaded as JSON.

## How I built it

- **Standard web technology only.** HTML, CSS and JavaScript modules. There is no server and no
  account. Four static sites on four origins.
- **On the spec.** Each site serves a public `.network.json` and `agent-manifest.json` with CORS,
  runs the agentify-website browser runtime with your own key (Otari, OpenRouter or any
  OpenAI-compatible router), and registers its site actions. CornerNet is a two-agent network (the
  assistant and an internal substitution helper) that calls the three shop networks as exactly
  named peers, after consent, under a closed peer policy with `allowed_peers`. Private context is
  deny-by-default: the page builds the only text a shop receives, and peers get no chat history.
- **Rules in page code, not in the prompt.** Parsing, routing, quote verification and the split
  maths are deterministic functions shared by the page, the action bridge and the tests.
- **The shop kit.** One JSON config (brand, products, fees, PIN areas, slots) becomes a complete
  agentic shop site.
- **Tested.** 59 automated tests run the real runtime and page code. A scripted model drives
  keyless end-to-end browser tests of the whole cross-origin flow, including a declined shop
  (its server receives zero requests) and a model that misreads a price (the page corrects it).
- **Design.** One design system with four brand palettes, phone layouts, a light and a dark
  theme on CornerNet,
  and Lighthouse mobile scores of 100 for performance, accessibility, best practices and SEO on
  all four sites.

## Challenges I ran into

- **Keeping the model away from the numbers.** A model that relays a price can get it wrong. The
  page now treats every relayed quote as a claim and re-checks it against the shop's own tool.
- **Making privacy something you can see.** The request each shop receives is built by the page
  before any model runs, shown in the panel, repeated word for word on the consent card, and
  logged in the data receipt.
- **An honest example.** My first example asked the kirana about eight of the nine items, which
  undercut the privacy story. The shops now stock what such shops really stock, the comparison is
  against how people really shop, and all three shops win part of the list.
- **Free models are slow.** Each shop answers on the visitor's key, and free models are capped
  and slow. Nothing on the page waits for the model except the shop answers themselves.

## Accomplishments that I'm proud of

- A shop is never asked about an item it does not sell, and you can check that yourself.
- A declined shop gets zero requests. This is a test, not a promise.
- The winner card explains why it won, what fees you avoided and what buying from one shop first would cost.
- Any shopkeeper could join with one JSON file.

## What I learned

The open agentic web makes a market structure possible that platforms do not: shops publish,
buyers' agents compare, and no middleman owns the data or the customer. The hard part is not the
agents talking. It is deciding what each one is allowed to see, and proving it on the page.

## What's next for CornerNet

- A fourth shop from the kit, and price updates by WhatsApp message or a photo of the price list,
  so a shopkeeper never has to edit a website.
- A small pilot on one lane: five shops, twenty households, two weeks. Measure how stale prices
  get, orders per shop and repeat use.
- Proposing the shared item vocabulary as a small open convention, so quotes from any shop are
  comparable.
- Real shops, with payment handled by each shop.

All shops, brands and data here are fictional. I'm a product designer.

### Built with

html, css, javascript, json, agentic-web, neuro-san, node.js, playwright, cloudflare-pages, openrouter, otari

### Additional tools shared with the community

- **Shop kit** (`shop-kit/` and `build.mjs`): one JSON config becomes a complete agentic shop
  website with a storefront, an assistant and a public agent network. https://github.com/NaveenGaridasu/cornernet#the-shop-kit-shared-tool
- **Shared item vocabulary** (`shop-kit/js/item-vocabulary.js`): item codes and units that make
  quotes from different shops comparable.
- **Keyless end-to-end test rig** (`tools/mock_llm.py`, `tools/e2e-mock.mjs`): a scripted
  OpenAI-compatible model that drives the real runtime across origins in a real browser, so the
  consent flow can be tested without a key.

### Otari (only if your live run used it)

- Otari account email: *(yours)*
- A problem you hit and how it could improve: *(one or two sentences, in your own words)*

## Gallery

Upload in this order. Devpost shows images at 3:2; each file is 2160×1440 and under 1 MB.

| # | File in `shots/gallery/` | Caption | Status |
| --- | --- | --- | --- |
| 1 | `01-cornernet-hero.png` | CornerNet: every shop on your lane, no app in between. | Retake from live after the light look is deployed (preview: `shots/polish-2026-12-20/gallery-preview/`) |
| 2 | `02-list-and-who-sees-what.png` | One list in. The page shows what each shop will be asked, and what no shop gets. | Retake from live after the light look is deployed (preview: `shots/polish-2026-12-20/gallery-preview/`) |
| 3 | `stand-ins/03-consent-card.scripted.png` | Nothing is sent to a shop until you allow it: the card names the shop, its origin and the exact request. | **Retake from your run** (shows local addresses) |
| 4 | `stand-ins/04b-best-basket-winner.scripted.png` | The page does the maths: ₹748 across three shops, ₹66 less on the same 8 items, all by 7 pm. | **Retake from your run** |
| 5 | `stand-ins/05-baskets-per-shop.scripted.png` | One basket per shop, every fee shown. | **Retake from your run** |
| 6 | `06-order-at-the-shop.png` | Ordering happens on the shop's own site, with the basket already in the cart. | Retake from live after the light look is deployed (preview: `shots/polish-2026-12-20/gallery-preview/`) |
| 7 | `stand-ins/07-data-receipt.scripted.png` | The data receipt: exactly what each shop was sent. | **Retake from your run** |
| 8 | `08-three-shops.png` | Three shops from one kit, each an open agentic website. | Retake from live after the light look is deployed (preview: `shots/polish-2026-12-20/gallery-preview/`) |
| 9 | `09-on-a-phone.png` | The same path on a phone. | Retake from live after the light look is deployed (preview: `shots/polish-2026-12-20/gallery-preview/`) |

The stand-ins come from the local build driven by the project's scripted test model. They show
the real page states, but with local addresses and a scripted model, so they are not for upload.

**Cover / thumbnail:** `shots/gallery/cover-1600x900.png` (1600×900). Use it as the YouTube
thumbnail. For the Devpost thumbnail, which is 3:2, use `01-cornernet-hero.png`.

## Video

Rules: under two minutes, you explaining the project in your own voice (not AI-generated), shown
in a browser, uploaded to YouTube as Public, no music or third-party logos.

### Before you record

- Chrome window at about 1440×900, zoom 100%, bookmarks bar hidden, no other tabs showing.
- On https://cornernet.pages.dev: light theme (the default; if the page opens dark, press the
  round button in the header once), header says "Demo time: Sat 2:00 pm".
- Connect your key first (⚙ AI model settings), then reload. Do not show the key on screen.
- Do one full practice run. Free models are slow: record the run once, then cut the waits. Cuts
  are fine; a sped-up clock or a faked answer is not.
- Open the three shop sites in tabs beforehand so they load instantly.

### Script (about 235 words, roughly 1:45 at an easy pace)

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | CornerNet hero | "Your AI agent shouldn't only know the giant apps. I'm Naveen, a product designer, and this is CornerNet: every corner shop on the agentic web, with no app in between." |
| 0:12 | The three shop sites, one after another | "These are three fictional neighbourhood shops. Each is its own open agentic website, built from one JSON file: a storefront, an assistant, and a public agent that other sites can call." |
| 0:26 | CornerNet, press "Try the example list"; point at "Who sees what" | "On CornerNet I write one list. The page reads it, no AI yet, and shows exactly what each shop will be asked: only the items it sells, my PIN area and the time. No shop sees my full list or my address." |
| 0:44 | Type "get quotes for my list"; the first consent card | "Before anything is sent to a shop, it asks me. This shop, at this address, with this exact request. I allow it." |
| 0:56 | Allow the other two; the agents panel; quotes landing on the board | "Each shop's own agent answers in my browser, on my key. The page re-checks every quote against the shop's own price tool." |
| 1:10 | The winner card, then the three baskets | "The page does the maths, not the AI. Seven hundred and forty-eight rupees across all three shops. On the same eight items that's sixty-six less than buying from one kirana first, and everything arrives by seven. No shop has coriander, so it found mint." |
| 1:30 | Press "Order at Ravi Kirana Stores"; the shop's cart | "I order on the shop's own site. The basket is already in the cart, and my address is typed here, never on CornerNet." |
| 1:40 | Data receipt, then back to the hero | "And this receipt shows exactly what each shop was sent. Shops publish, your agent compares, and no middleman owns the customer. That's the open agentic web. Thank you." |

### Screen recordings (plan for the light look, Dec 20)

Record these as separate clips and cut them together; your voice goes on top. Record them only
after the light look is live, so the video matches the site a judge opens.

| Clip | For | What to record | Notes |
| --- | --- | --- | --- |
| A | 0:00 | CornerNet from the top, held still for 4 s, then one slow scroll to the end of the lane drawing | Nothing moves with the scroll now, so any scroll speed is fine and a cut can land anywhere |
| B | 0:12 | Each shop's home page for 3 s (Ravi, Green Leaf, Daily Bake), tabs already open | Shops are unchanged |
| C | 0:26 | Press "Try the example list"; hold on the item chips, then on "Who sees what" | The chips carry each shop's colour (R, G, D): point at them |
| D | 0:44 | Type "get quotes for my list"; the first consent card; Allow | Real run with your key; cut the waits, do not speed up |
| E | 0:56 | Allow the other two; the three shop rows turning to "Answered · verified" | Each row's total is in its shop's colour |
| F | 1:10 | The winner card (₹748, the marigold "₹66 less" pill), the delivery bars, then the three baskets | Marigold appears only on the saving: let it sit for a second |
| G | 1:30 | Press "Order at Ravi Kirana Stores"; the shop's cart | |
| H | 1:40 | Data receipt, then back to the top of CornerNet | End on the headline, held for 3 s |

Optional 5-second insert after clip A, if there is time: the "Same 8 items" receipts (the old way
in grey beside CornerNet's split with its "₹66 less · same 8 items" badge), or the "How it works"
ledger. Both are still pictures now, so a 2-second hold reads cleanly.

Do not record in the dark theme for this video: the gallery, the cover and the video should all
show the same light look.

### After recording

- Check the length is under 2:00 and the first ten seconds say what it is.
- YouTube: Public, title "CornerNet: every corner shop on the agentic web (Open Agentic Web Challenge)", thumbnail `cover-1600x900.png`.
- Paste the YouTube link into the Devpost video field.

## Left for you

1. Connect a key on https://cornernet.pages.dev and run the example once. Tell me when it is
   done and I will retake gallery images 3, 4, 5 and 7 from that run.
2. Record the video. It has to be your voice.
3. The Otari fields, if you used Otari.
4. Read the "About the project" text and change anything that does not sound like you. The
   "Where it fits" part (ONDC, WhatsApp, deliveries) was added on Dec 19 after the review panel;
   it makes claims about your plans, so check that each one is true for you.
