# Devpost submission kit: CornerNet

Deadline: **Jan 11, 2027, 16:00 UTC (9:30 PM IST)**. Judges: Technological Implementation,
Design, Potential Impact, Quality of the Idea.

## Checklist

- [x] Deploy the 4 sites to 4 origins: https://cornernet.pages.dev, https://ravi-kirana.pages.dev, https://green-leaf-veg.pages.dev, https://daily-bake-dairy.pages.dev (Dec 10).
- [ ] Try one real run on the live site with your own key.
- [x] Public GitHub repo with this folder (no keys in it, fresh history): https://github.com/NaveenGaridasu/cornernet (Dec 10).
- [ ] Record the video (<2 min, **your own voice**, in a browser, no music) → YouTube, Public.
- [ ] Screenshots: `shots/` (see list below).
- [ ] If you use Otari for the live run: your Otari account email + 1–2 sentences on a problem you hit.
- [ ] "Additional tools" field: the reusable **shop kit** (one JSON config to an agentic shop site) and the shared item vocabulary.
- [ ] Optional: PR adding the 4 sites to `docs/agentic_websites.md` in the challenge repo.

## Title

CornerNet: every corner shop on the agentic web

## Tagline (one line)

Each shop publishes its own agent. Your agent asks only the shops that sell what you need, with your consent, and works out the best split basket with every fee counted.

## Description

**The problem.** If AI agents only ever talk to a few giant platforms, the corner shop disappears
from the agentic web. The big apps also see your whole list and where you live, and the real cost
hides in delivery fees, minimum orders and packing charges.

**The idea.** On the open agentic web, a kirana, a vegetable shop and a bakery can each publish
their catalog, prices, stock and delivery slots as an **agent network** that any agentic website
can call. CornerNet is a neutral basket agent that does exactly that. It asks each shop's own
agent for a quote, then works out the cheapest, fastest or fewest-shops split, fees included.

**What I built.** Four interconnected open agentic websites, each on its own origin:
- **Ravi Kirana Stores, Green Leaf Vegetables and Daily Bake & Dairy**, three fictional shops
  built from a reusable *shop kit*. Each has a full storefront (today's prices with ₹/kg and ₹/L,
  MRP, stock, a cart with a receipt-style breakdown, delivery check, slots, demo checkout) plus its
  own assistant. Each publishes its network and shares three read-only tools with other agent
  sites through its action bridge.
- **CornerNet**, the basket agent. It's a two-agent network: the assistant plus an internal
  substitution helper. It calls all three shop networks as peers.

**Private by design.** Your list, full PIN and address stay on the CornerNet page. The page
itself, not the AI, routes each item by item code to the shops that stock it and builds one short
request per shop: only that shop's items, the PIN area and the time. A live panel shows exactly
what each shop will be asked. A consent card names each shop, its origin and the exact request,
and nothing is fetched from a shop before you click Allow. Shop networks run in your browser, on
your own key, and get no chat history. Ordering, with your address, happens on the shop's own site.

**Honest by design.** Every price comes from the shop's own `quote_items` tool, and the page
re-checks each relayed quote against it. The CornerNet page, not the model, computes item totals,
delivery fees and free-delivery thresholds, minimum-order top-ups, packing and slots, and ranks
every split by *your* priority. The winner card says why it won, what fees you avoided and what
one shop alone would cost. On shop sites, the order is an irreversible action with a confirmation
dialog showing items, every fee, slot, name, mobile and address.

**Built on the spec.** Public `.network.json` + `agent-manifest.json` with CORS, the browser
runtime with BYOK (Otari, OpenRouter or any OpenAI-compatible router), registered site actions, a
closed peer policy with `allowed_peers`, exact named peer networks from other origins after
consent, deny-by-default private context, fail-closed refusals, and version checks on orders. 59
automated tests run the real runtime and page code, and a scripted model drives keyless
end-to-end browser tests of the full cross-origin flow, including a declined shop and a model that
misreads a price.

**Why it matters.** Groceries are an everyday problem for everyone, and small shops are the ones
the agentic web is most likely to leave out. CornerNet shows the market structure the open agentic
web makes possible: shops publish, buyers' agents compare, and no middleman owns the data or the
customer. The shop kit lets any shopkeeper publish a catalog for agents with one JSON file, and
the shared item vocabulary is a small open convention that makes quotes comparable.

**About me.** I'm a product designer. All shops, brands and data here are fictional.

## Built with

HTML, CSS, JavaScript (ES modules), JSON, the Worldwide Agentic Web MVP spec, the agentify-website
browser runtime (nsdeploy-based), Neuro SAN HOCON, Node.js test runner, Playwright, Mozilla Otari (BYOK router).

## Video script (target 1:50; record your screen, speak naturally)

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | CornerNet hero | "Your AI agent shouldn't only know the giant apps. I'm Naveen, a product designer, and this is CornerNet: every corner shop on the agentic web, and your agent shopping them all, privately." |
| 0:12 | Ravi's, Green Leaf, Daily Bake sites | "Here are three fictional neighbourhood shops. Each one is its own open agentic website, built from one JSON config: its own storefront, its own assistant, and a public network other agents can call." |
| 0:27 | CornerNet "Your list" + privacy panel | "On CornerNet I paste my list. This panel shows exactly what each shop will be asked: only the items it sells, my PIN area and the time. My full list and address never leave the page." |
| 0:45 | Type "get quotes for my list"; consent card | "Before anything is sent, it asks me: contact Ravi's, at this origin, with this exact request. I allow it." |
| 1:00 | Agents panel, board fills | "Each shop's own agent runs in my browser, on my key, using that shop's live price and delivery tools. The page re-checks every quote against the shop's own tool and the answers land on the board." |
| 1:15 | Winner card, baskets, fees avoided | "The page does the math, not the AI: the cheapest split is ₹748 across all three shops, ₹66 less than the usual way of filling up at the kirana first, everything by 7 pm. Green Leaf is out of coriander, so it offers mint." |
| 1:35 | "Order at Ravi Kirana Stores" → shop cart, order dialog | "Ordering happens on the shop's own site, with the basket already in the cart and a confirmation that shows every fee." |
| 1:43 | Back to CornerNet | "Shops publish, your agent compares, and no middleman owns the customer. That's the open agentic web. Thanks!" |

## Screenshots (in `shots/`)

1. `page-cornernet-1440.png`: hero, how it works, list + privacy panel
2. `mock-consent.png` / `mock-chat.png`: consent card and agents panel
3. `mock-board.png`: winner card with why, fees avoided, one-shop comparison, baskets
4. `mock-handoff.png`: the shop's cart filled from the hand-off link
5. `page-ravi-1440.png`, `page-greenleaf-1440.png`, `page-dailybake-1440.png`: shop storefronts

Retake 2 and 3 from your live deployed run with a real model before submitting.
