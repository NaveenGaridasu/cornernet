# The demo path (2 minutes)

The exact journey the video and the judges follow. Every design decision is judged first by
whether it makes this path flawless. Screens off the path get the system, not custom craft.
Demo clock: Saturday 2:00 pm, Lakeview Layout. PIN 560034. Example list of 9 items.

| # | Screen | What happens | What the viewer must understand | Time |
| --- | --- | --- | --- | --- |
| 1 | **CornerNet hero, then the problem** | The page opens white: "Every shop on your lane. No app in between." over a phone with the example list, with three glossy shops round it. The items fly to their shops, the shutters roll up, the prices come back and the total lands on ₹748. One scroll down, "The problem" shows the same three shops twice: through a delivery app, and straight to you. | What CornerNet is, what is wrong today and what it does about it. | 0:00–0:20 |
| 2 | **Your list** | The example list fills the box. Nine chips pop in with their illustrations and quantities. "Coriander" is there; "unicorn horn" would be a warning chip. | The page reads the list itself (no AI needed) and knows what each item is. | 0:15–0:30 |
| 3 | **Who sees what** | Chips glide to the three shop cards. Rajwada gets 5 items, Green Leaf 4, Daily Bake 3; each card shows the exact request bubble and "PIN area 560". The "No shop gets" column lists the full list, the address and the other shops' items. | Each shop sees only its own items. Privacy is shown, not promised. | 0:30–0:45 |
| 4 | **Asking shops** | "Get quotes" in the assistant. Three consent cards, one per shop, each quoting the same request as the panel. Allow Rajwada and Green Leaf, **decline Daily Bake**. The tracker rows flip: Waiting for your OK → Asking (skeleton) → Answered, with a check that draws itself; Daily Bake shows a polite "Declined, nothing sent". | Nothing is sent before you say so. A declined shop stays out, and the demo is honest about it. | 0:45–1:10 |
| 5 | **Best basket** | The winner card rises: the total counts up to **₹748**, "₹66 less on the same 8 items" and "₹45 in fees avoided" badges, "₹66 cheaper on the same 8 items than buying from Rajwada Provisions first, then filling the gaps (₹802 vs ₹736). Everything arrives by 7 pm." The delivery timeline draws Rajwada 2–4 pm and Green Leaf 5–7 pm before the 7 pm line. Two mini receipts: Rajwada ₹608, Green Leaf ₹140 with "Mint, for coriander" in info blue. | Every fee is counted, the page (not the model) did the maths, each quote was re-checked with the shop's own price tool, and the substitution is explained. | 1:10–1:35 |
| 6 | **Order at Rajwada** | Press **Order at Rajwada**. Rajwada opens with the three items in the cart, the banner "Your basket from CornerNet is ready", free delivery unlocked, slot 2–4 pm chosen. Type the address there, place the demo order, the receipt prints and the Rajwada mark stamps "Order placed". Back on CornerNet the Rajwada button shows "Opened · ordered". | Ordering happens on the shop's own site, with the shop's own identity. The address never touched CornerNet. | 1:35–1:55 |
| 7 | **Publish your shop** | The footer link "The shop kit" opens the kit's section in the public README: one file with a shop's items, prices and slots, plus three small edits, becomes a full shop site with its own agent. Use the 20-second clip from `tools/shop-kit-clip/record.mjs` (`shots/shop-kit/shop-kit.mp4`, not in the repo), or a few seconds of it. | A builder can add a shop with the free kit; the standard is open. | 1:55–2:00 |

## Rules for the path

- No dead ends: every state on the path has designed copy (declined, unverified, stale, missed time).
- Nothing on the path depends on a fast model: the chips, the privacy panel, the board maths and
  the hand-off are page code. Only the shop answers need the model.
- Mobile (390 px) follows the same seven steps, one step per screen, with the step tracker.
- Off the path (data receipt, assistant settings, the other two shops, how-it-works) use the
  system components and get no custom craft until the path scores 8/10 or better.
