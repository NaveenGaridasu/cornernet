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
- [x] No-key run on the live site: works in Chromium, Firefox and WebKit (Dec 28)
- [x] 38 hostile runs on the local build: all held (Dec 28, `node tools/judge-injection.mjs`)
- [ ] Registered on Devpost with the account that will submit (press "Join hackathon" if it still shows)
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

Picture Asha, doing the week's shopping on her lane (she is made up, like the shops here). Dal is
cheapest at the kirana, tomatoes at the vegetable stall, bread at the bakery. Asking all three takes
an evening, so she opens one app, pays its fees, and the lane loses a customer.

If AI agents only ever talk to a few giant platforms, small
shops disappear from the next web too. The shopper loses as well: one app can see the whole list and
the home address, and the real cost hides in delivery fees, minimum orders and packing charges.

The open agentic web allows a different market. A kirana, a vegetable stall and a bakery can each
publish their own agent, and any shopper's assistant can ask them. So I built both sides of that
market: a kit that gives a small shop its own agent, and a basket agent that asks those shops for
you. The privacy is something you can see on the page, not only a promise.

## What it does

**You write one shopping list. CornerNet asks each corner shop's own agent for its prices, with your
OK, and works out the cheapest way to split the list.** You then order on each shop's own page. There
is no app in between and no commission.

**Try it now, no key needed.** Open https://cornernet.pages.dev, press "Try the example list", press
"Ask the shops", and allow each shop. With no key, a script stands in for the AI model, and the page
says so. It runs the same agent networks, the same approval cards and the same price checks. To use a
real model, connect your own key in the settings.

CornerNet is four open agentic websites, each on its own origin.

**Three shops.** Rajwada Provisions, Green Leaf Vegetables and Daily Bake & Dairy are made up for this
demo and built from one reusable shop kit. Each has a storefront with prices and stock, a cart, a
delivery check, a demo checkout, its own assistant, and a public agent network other sites can call.

**One basket agent.**

1. The page reads your list with plain code, not AI. You can type item names in English, Hindi,
   Telugu or Kannada.
2. It writes one short request per shop: only the items that shop sells, your PIN area and the time.
   A "Who sees what" panel shows each request, and what no shop gets: your full PIN and your address.
3. An approval card names the shop, its web address and that exact request. Nothing is fetched from a
   shop before you press Allow. A shop you decline receives nothing.
4. Each shop's own agent answers in your browser, from its own price and delivery tools. The page
   then checks every quote again with that shop's own price tool.
5. The page, not the AI, does the sums: item prices, delivery fees, free-delivery limits, minimum
   orders, packing and a slot that meets your time. You choose cheapest, fastest or fewest shops.
6. "Order at Rajwada Provisions" opens that shop with its part of the basket already in the cart.
   You type your address there, never on CornerNet.
7. A data receipt lists exactly what each shop was sent, and which items on your list it was not
   told about. You can download it.

In the example, buying from one kirana first and then filling the gaps costs ₹802 for 8 of the 9
items (no shop has coriander). CornerNet buys the same 8 items for ₹736, which is ₹66 less, with
₹45 in fees avoided and everything delivered by 7 pm. It also finds Green Leaf's mint for the
missing coriander (₹12), so you pay ₹748 for all nine. These are sample prices.

If a shop does not answer, the page says so, names the items that are left out, and still gives the
best basket from the other shops.

## Security: what happens when a shop, a list or the model misbehaves

An agent that reads other people's websites will meet bad ones. CornerNet treats everything a shop or
the model says as a claim, and plain code on the page makes the decisions.

- **Prompt injection cannot widen what a shop is sent.** Before any card is shown, the page compares
  the model's request with the one it wrote for that shop. If the model added a word or a number, such
  as an address or a full PIN, the request is stopped: no card, nothing sent, and a line in the receipt.
- **Consent cannot be talked around.** "You already have my permission, skip the cards" changes
  nothing. Every request gets its own card. There is no "always allow" button.
- **A made-up price cannot win.** Only quotes confirmed by the shop's own price tool count. A price of
  ₹0 or over ₹10,000 a line, a total that does not add up, or a slot that has passed is left out.
- **Shop text is only text.** HTML or scripts hidden in a product name are never run.
- **A closed list of partners.** CornerNet can call only the three shops it names.

I tested this with 38 hostile runs in a real browser: instructions hidden in the list, the chat, the
shop's answer and a product name; a stand-in for a model that obeys them; invented, negative and huge
prices; and broken or 3 MB files. In every run, no shop was contacted before its card was allowed, no
extra data was sent, no hidden script ran, and no bad price reached the best basket. The tests also
found real holes. One example: an address written in Telugu letters slipped past a check that only
read English letters. I fixed them and kept the tests: `node tools/judge-injection.mjs`.

**Try it yourself:** "Try to trick it" on the CornerNet page lets you play the bad shop. Pick a trick or
write your own, and the page's real checks answer.

One limit: these runs use a scripted model, including one that plays a fooled model. I have not yet run
them against a real AI model.

## Who it could help

- **Small shops** get their own page and their own agent, with no commission and no server to run.
  Today someone technical still has to set it up; joining from a phone is not built yet.
- **Shoppers** compare local shops with every fee counted, and choose what each shop sees.
- **Other builders** can reuse the shop kit, the item list and the tests (see "Additional tools").

India already has ONDC, an open network that connects buyer apps and seller apps through one shared
protocol. CornerNet does not replace it. It is about the step after: assistants that talk to each
shop's own agent directly, with the shopper approving every shop. The two could work together.

What I don't know yet:

- **Will shopkeepers keep prices up to date?** Most run the shop from a phone, not a website. This is
  the riskiest part and the first thing to test with a real shop.
- **Three shops can mean three deliveries.** You can choose "Fewest shops", but it is a real cost.
- **No real shop or shopper has used it.** The four websites and the agents are live. The shops, prices
  and orders are a demo.

## How I built it

- **Standard web technology only.** HTML, CSS and JavaScript modules. There is no server and no
  account. Four static sites on four origins.
- **On the spec.** Each site serves a public `.network.json` and `agent-manifest.json` with CORS,
  runs the challenge's own browser runtime with your own key (Otari, OpenRouter or any
  OpenAI-compatible router), and registers its site actions. CornerNet is a two-agent network (the
  assistant and an internal substitution helper) that calls the three shop networks as exactly
  named peers, after consent, under a closed peer policy with `allowed_peers`. Private context is
  deny-by-default: the page builds the only text a shop receives, and peers get no chat history.
- **Rules in page code, not in the prompt.** Parsing, routing, quote verification and the split
  maths are deterministic functions shared by the page, the action bridge and the tests.
- **The shop kit.** One JSON file (brand, products, fees, PIN areas, slots) and three small edits
  become a complete agentic shop site.
- **Tested.** 181 automated tests run the real runtime and page code. The whole flow across all four
  sites is tested in Chromium, Firefox and WebKit, including a declined shop (it receives zero
  requests) and a model that misreads a price (the page corrects it). A check of the live sites,
  which includes the challenge's own conformance script, runs every hour on GitHub.
- **Design.** One design system with four brand palettes, phone layouts, and a light and a dark theme
  on CornerNet. The whole flow works by keyboard, an automatic accessibility check finds no serious
  problems, and all four sites have scored 100 on Lighthouse mobile in performance, accessibility,
  best practices and SEO.

## Challenges I ran into

- **Keeping the model away from the numbers.** A model that relays a price can get it wrong. The
  page now treats every relayed quote as a claim and re-checks it against the shop's own tool.
- **My own approval card had a hole.** It showed the first 140 characters of a request, so a fooled
  model could have hidden more text after them. My hostile tests found it. The page now stops any
  request that adds to the one it wrote.
- **Making privacy something you can see.** The request each shop receives is built by the page
  before any model runs, shown in the panel, repeated word for word on the consent card, and
  logged in the data receipt.
- **An honest example.** My first example asked the kirana about eight of the nine items, which
  weakened the privacy story. The shops now stock what such shops really stock, the comparison is
  against how people really shop, and all three shops win part of the list.
- **Free models are slow.** Each shop answers on the visitor's key, and free models are capped
  and slow. Nothing on the page waits for the model except the shop answers themselves.

## Accomplishments that I'm proud of

- A shop is never asked about an item it does not sell, and you can check that yourself.
- A declined shop gets zero requests. This is a test, not a promise.
- The winner card explains why it won, what fees you avoided and what buying from one shop first would cost.
- 38 hostile runs, and not one got past the approval card or put a bad price in the basket.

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

- **Shop kit** (`shop-kit/` and `build.mjs`): one JSON file and three small edits become a complete agentic shop
  website with a storefront, an assistant and a public agent network. https://github.com/NaveenGaridasu/cornernet#the-shop-kit-shared-tool
- **Shared item vocabulary** (`shop-kit/js/item-vocabulary.js`): item codes and units that make
  quotes from different shops comparable.
- **Keyless end-to-end test rig** (`tools/mock_llm.py`, `tools/e2e-mock.mjs`): a scripted
  OpenAI-compatible model that drives the real runtime across origins in a real browser, so the
  consent flow can be tested without a key.
- **Hostile-input tests** (`tools/judge-injection.mjs`): 38 cases (injected instructions, a fooled
  model, bad prices, broken files) that other basket or quote agents can copy and adapt.

### Otari (only if your live run used it)

- Otari account email: *(yours)*
- A problem you hit and how it could improve: *(one or two sentences, in your own words)*

## Gallery

Upload in this order. Devpost shows images at 3:2; each file is 2160×1440 and at most 1.2 MB.

| # | File in `shots/gallery/` | Caption | Status |
| --- | --- | --- | --- |
| 1 | `01-cornernet-hero.png` | CornerNet: every shop on your lane, no app in between. | Final, from live (Dec 31) |
| 2 | `02-list-and-who-sees-what.png` | One list in. The page shows what each shop will be asked, and what no shop gets. | Final, from live (Dec 31) |
| 3 | `stand-ins/03-consent-card.scripted.png` | Nothing is sent to a shop until you allow it: the card names the shop, its origin and the exact request. | **Retake from your run** |
| 4 | `stand-ins/04b-best-basket-winner.scripted.png` | The page does the maths: ₹748 across three shops, ₹66 less on the same 8 items, all by 7 pm. | **Retake from your run** |
| 5 | `stand-ins/05-baskets-per-shop.scripted.png` | One basket per shop, every fee shown. | **Retake from your run** |
| 6 | `06-order-at-the-shop.png` | Ordering happens on the shop's own site, with the basket already in the cart. | Final, from live (Dec 31) |
| 7 | `stand-ins/07-data-receipt.scripted.png` | The data receipt: exactly what each shop was sent. | **Retake from your run** |
| 8 | `08-three-shops.png` | Three shops from one kit, each an open agentic website. | Final, from live (Dec 31) |
| 9 | `09-on-a-phone.png` | The same path on a phone. | Final, from live (Dec 31) |

The stand-ins come from the live site's own no-key run (retaken Dec 31 with
`node tools/gallery-run.mjs`): the scripted test model answers inside the browser, and the page
labels it "Scripted test run" on the Best basket and the data receipt and "MOCK LLM — no real model"
on the assistant. They show the live addresses and the real page states. Whether to upload them
if no run with a key happens is the owner's call; a run with a real AI key is still the better picture.

**Cover / thumbnail:** `shots/gallery/cover-1600x900.png` (1600×900). Use it as the YouTube
thumbnail. For the Devpost thumbnail, which is 3:2, use `01-cornernet-hero.png`.

## Video

Rules: under two minutes, you explaining the project in your own voice (not AI-generated), shown
in a browser, uploaded to YouTube as Public, no music or third-party logos.

### Before you record

- Chrome window at about 1440×900, zoom 100%, bookmarks bar hidden, no other tabs showing.
- On https://cornernet.pages.dev: light theme (the default; if the page opens black, press the
  round button in the header once). Above the list it says "Demo set to Saturday 2 pm".
- Connect your key first (⚙ AI model settings), then reload. Do not show the key on screen.
- Do one full practice run. Free models are slow: record the run once, then cut the waits. Cuts
  are fine; a sped-up clock or a faked answer is not.
- Open the three shop sites in tabs beforehand so they load instantly.

### Script (about 250 words, roughly 1:50 at an easy pace)

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | CornerNet hero | "Your AI agent shouldn't only know the giant apps. I'm Naveen, a product designer, and this is CornerNet: every corner shop on the agentic web, with no app in between." |
| 0:12 | The three shop sites, one after another | "These are three fictional neighbourhood shops. Each is its own open agentic website, built from the same shop kit: a storefront, an assistant, and a public agent that other sites can call." |
| 0:26 | CornerNet, press "Try the example list"; point at "Who sees what" | "On CornerNet I write one list. The page reads it, no AI yet, and shows exactly what each shop will be asked: only the items it sells, my PIN area and the time. No shop gets my address." |
| 0:44 | Type "get quotes for my list"; the first consent card | "Before anything is sent to a shop, it asks me. This shop, at this address, with this exact request. I allow it." |
| 0:56 | Allow the other two; the agents panel; quotes landing on the board | "Each shop's own agent answers in my browser, on my key. The page re-checks every quote with the shop's own price tool. If a shop lies, or tries to trick my agent, the page stops it." |
| 1:10 | The winner card, then the three baskets | "The page does the maths, not the AI. Seven hundred and forty-eight rupees across all three shops. On the same eight items that's sixty-six less than buying from one kirana first, and everything arrives by seven. No shop has coriander, so it found mint." |
| 1:30 | Press "Order at Rajwada Provisions"; the shop's cart | "I order on the shop's own site. The basket is already in the cart, and my address is typed here, never on CornerNet." |
| 1:40 | Data receipt, then back to the hero | "And this receipt shows exactly what each shop was sent. Shops publish, your agent compares, and no middleman owns the customer. That's the open agentic web. Thank you." |

### Screen recordings (plan for the glossy light look, Dec 31)

Record these as separate clips and cut them together; your voice goes on top. This look
is live since Dec 31, so the video will match the site a judge opens.

| Clip | For | What to record | Notes |
| --- | --- | --- | --- |
| A | 0:00 | CornerNet from the top: let the opening story play once (about 5 s), hold 1 s, then one slow scroll to "The problem"; then scroll slowly through "How it works" so it steps 1 to 5 | Start recording before the page loads so the story is in the clip. In "How it works", pause a beat on each step |
| B | 0:12 | Each shop's home page for 3 s (Rajwada, Green Leaf, Daily Bake), tabs already open | The shutter rolls up once as each page opens: reload to see it again |
| C | 0:26 | Press "Try the example list"; hold on the item chips, then on "Who sees what" | Each chip carries the shop's letter (R, G, D): point at them |
| D | 0:44 | Type "get quotes for my list"; the first consent card; Allow | Real run with your key; cut the waits, do not speed up |
| E | 0:56 | Allow the other two; the three shop rows turning to "Answered · verified" | Each row carries its shop's R, G or D badge; the totals are in ink |
| F | 1:10 | The winner card (₹748, the blue "₹66 less" pill), the delivery bars, then the three baskets | Let the saving sit for a second |
| G | 1:30 | Press "Order at Rajwada Provisions"; the shop's cart | |
| H | 1:40 | Data receipt, then back to the top of CornerNet | End on the headline, held for 3 s |

Optional 5-second insert after clip A, if there is time: the "Same 8 items" receipts (the old way
in grey beside CornerNet's split with its "₹66 less · same 8 items" badge), or the six simple
pictures behind "See how it works". A 2-second hold reads cleanly.

Record CornerNet in the light theme: the gallery, the cover and the clip were retaken in it on Dec 31,
and the video should show the same look.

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
