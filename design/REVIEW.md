# Fresh-eyes review, round one (Dec 9, 2026, night)

Read as a demanding outside critic who has not seen the build reasoning. Each must-have screen is
scored 1–10 against brief sections 2 (principles), 3 (the AI-generated look), 5 (screen by screen)
and the 10-second test. Anything under 8 was fixed in the same sitting and re-scored; the second
number is the score after the fix. Screens: `shots/review/*-1440.png` and `*-390.png`; motion
proof: `shots/review/*.gif` (frames in `shots/redesign/delight/`).

The 10-second test on CornerNet's home: the headline says what it is ("Every corner shop, one
private basket"), the trust line says why it is private and fair, the card shows the price
(₹748, ₹66 cheaper, all by 7 pm) and the marigold button is the only loud thing. Pass.

| # | Screen | Score | What a stranger sees | What held it back, and what changed |
| --- | --- | --- | --- | --- |
| 1 | CornerNet hero (`cornernet-hero`) | 9 | Promise in six words, a real split-basket card with three shop rows, one accent button, trust line. Nothing centered, no gradient, no icon grid. | Awaiting the owner's Figma layout; nothing to fix on the system. |
| 2 | Your list + who sees what (`cornernet-list-filled`) | 8 | Chips with original illustrations and the shop dots that say who will be asked; the panel beside it shows each shop's exact request as a quote. | Chip wrap at 390 leaves ragged rows (accepted). On phones the panel is a fold ("3 shops") so the list stays one step. |
| 3 | Asking the shops (board top) | 7 → 8 | Row per shop, tick, amount, status. | The unverified note read like an error paragraph ("Couldn't verify with … (it was not contacted in this session)"). Shortened to "Not re-checked with Ravi Kirana Stores: … Check its page before you order." In the live flow the rows show Answered · verified. |
| 4 | Best basket (`cornernet-board-filled`) | 8 | ₹748 and three badges, one sentence why it won, a delivery timeline with the 7 pm line, two mini receipts, the single-shop alternative folded away. | Earlier the timeline bars said "by 4 pm" because recorded quotes dropped slot starts; fixed in the rules. Awaiting Figma for the final layout. |
| 5 | Missed time (`cornernet-board-missed-time`) | 8 | Rank pills say "misses your time", the timeline shows "No slot in time" against the 3 pm line, two warning alerts explain. | Two stacked alerts is one too many on a phone; left as is because each says a different thing (stale and missed). |
| 6 | Data receipt (`cornernet-receipt-filled`) | 8 | Bank-statement rows: time, avatar, shop, a seal "Sent · 8 items · 560xxx", the exact text in mono. Declined stays grey. | Tools-ran column is still only in the JSON download. |
| 7 | Assistant (`cornernet-assistant-nokey`) | 6 → 8 | Chat bubbles, consent cards, the agents trace with shop avatars, "Connect your AI" copy in two sentences. | The template's empty chat yawned over 720 px before any message and the settings card repeated the runtime's generic key copy. Chat pane capped at 520 px (460 on phones). The runtime's own hint paragraph remains at the bottom of settings (runtime text, not ours to edit). |
| 8 | Footer (`cornernet-footer`) | 8 | "How we pick the best basket", no-commission line, publish-your-shop, open-standard links, demo disclaimer. | Fine. |
| 9 | Ravi's hero (`ravi-hero`) | 9 | Fraunces headline, "since 1994", a facts card with the next slot in the brand red, the open-agentic line small and quiet. | Fine. |
| 10 | Ravi's storefront (`ravi-prices-in-cart`) | 8 | Tabs, cards with pack chips carrying ₹/kg, MRP strike-through, stock pills, steppers on in-cart items, "Better value, saves ₹17/kg" only where true. | The add-to-cart arc never fired: the card re-rendered before the picture was measured. Fixed by measuring first (`arc ghosts created: 1` in the delight tool). |
| 11 | Ravi's small cart (`ravi-cart-small`) | 8 | Free-delivery bar, the receipt, and a top-up card: "Add ₹154 more to order" with three real fillers and Add buttons. | Mobile sticky bar overlaps the slot heading when the card is open (one line; accepted for now). |
| 12 | Ravi's hand-off cart (`ravi-cart-handoff`) | 8 | Banner "Your basket from CornerNet is in the cart: 5 items", receipt, free delivery unlocked, slot picker, checkout. | Fine. |
| 13 | Order placed (`ravi-order-success`) | 7 → 9 | The receipt prints line by line, then the green "Order placed" stamp lands; address and slot in the receipt; Ravi's sign-off. | The stamp sat on the title on phones; the title now leaves room and the stamp moves up. Long address wrapped badly; receipt values now wrap. |
| 14 | Green Leaf storefront (`greenleaf-prices`) | 8 | Nunito, lime button, "Today's price" pill beside the pack. | Inherits the kit; nothing specific. |
| 15 | Daily Bake hand-off cart (`dailybake-cart-handoff`) | 8 | Packing fee visible in the receipt, Plus Jakarta Sans. | Fine. |

## Delight moments, verified

| Moment | Proof | State |
| --- | --- | --- |
| List comes alive (chips pop in, unknown wiggles) | `items-fly.gif`, first frames | Done |
| Items fly to their shops | `items-fly.gif`; 15 ghosts for 9 items (shared items fly to two shops) | Done, signature moment |
| Reveal (count-up, badges, timeline bars grow) | `board-reveal.gif` | Done |
| Add-to-cart arc + cart badge tick | `add-to-cart-arc.gif`; 1 ghost | Done after the measuring fix |
| Better-value glow | `better-value-glow.gif`; probe shows `.pack.glow` on the 10 kg chip | Done |
| Receipt prints line by line + stamp | `receipt-prints.gif` | Done |
| Doorbell (avatar ring + self-drawing tick) | not captured; plays only in the live flow | Built earlier, unreviewed |
| Free-delivery unlock shimmer | not captured | Built earlier, unreviewed |

## Fresh-eyes review, round two: the home rebuilt (Dec 9, 2026, late night)

Reviewed by a critic who had not seen the build (the brief's sections 2, 3, 5 and the 10-second
test), on `shots/heron/desk-*.png` and `phone-*.png`. Scores before → after the fixes made in the
same sitting. Phone 10-second test went from fail (price below the fold) to pass: scene, headline,
then the ₹748 ticket all sit in the first screen.

| # | Screen | Score | What held it back, and what changed |
| --- | --- | --- | --- |
| 1 | Hero | 6 → 8 | Phone letterboxed the drawing and pushed ₹748 off the first screen; the eyebrow said "[00]"; two differently styled primary buttons. Scene is now natural height on phones, the ticket sits under the headline, the eyebrow is plain, the nav button is an outline. |
| 2 | Intro statement | 6 → 8 | Repeated the hero lead and ran nine lines; the ₹748 tag hid behind the dal jar; "Sells 29 of the 53 shared items" was internal talk. Four new lines that say something different, tag moved clear, "29 of the 53 list items · has its own agent". |
| 3 | The old way grid | 6 → 7 | Reads as the four-column icon grid the brief warns against, only in line art; titles sat at different heights; "+ FEES?" was 8 px. Titles now share a baseline, the fee note is 13 px bold. The grid itself stays: the problems are real and short, and the hairline sheet keeps it off the template look. |
| 4 | Ledger story | 7 → 8 | Beat 5's marks had no meaning (circles, a stray arrow, an X). Now struck rows = cheaper at Green Leaf, X = fees lost it, underline = the two that deliver, with that key in the caption. Quote mono 11 → 12.5 px. Caption sits beside the ledger, not over it. Phones drop the ledger (it was a thumbnail) and read the five beats as a list. |
| 5 | Step row | 4 → cut | A second how-it-works straight after the story. Removed; its two best lines moved into beats 1 and 5. |
| 6 | Use cases | 6 → 8 | No people in "people on the lane"; cycle too big with the basket floating; 88-character lines. A person at the door, the cycle smaller with the basket on a rack, copy capped at 58 ch. |
| 7 | CTA sheet | 5 → 8 | Centred on a left-aligned page, "three shops" contradicted the hero, an orphaned "DOES" on phones, unreadable coordinates. Left-aligned under a "Try it · [05]" label, "Three shops asked, two deliver", no forced break, coordinates gone. |
| 8 | Footer | 7 → 8 | The slogan appeared a third time and "How we pick" ran four paragraphs. Brand cell says CornerNet; four short lines; disclaimer capped at 80 ch; wordmark coordinates hidden on phones. |

Kept from the critic's praise: the drafting-sheet system, the ledger making "each shop sees only
its items" visible, the honest numbers, the shop personalities, the chrome-free hero ticket.

### Addendum: motion and interaction (Dec 10)

The owner's first look at the rebuilt page: "that scrolling and interaction is missing". Fair: the
page had reveals and five discrete beats, nothing that answered the hand. Added, all presentation,
none of it hijacking native scroll: eased scroll-linked parallax (hero in three layers, the two
grid-2 drawings, the old-way cards drifting at four rates), a marquee that leans with scroll
speed, route dashes that march through the story, a progress bar and a 1–5 rail in the caption,
a wordmark that draws itself at the foot, shop hover on the lane (tags, shopfronts and legend
lines light one shop; click jumps to its card), a drafting cursor on the sheets. Reduced motion
turns every one of these off; phones keep the drawings still. Proof: `tools/scroll-proof.mjs`,
`shots/heron/desk-hero-hover-02.png`, `desk-story-rail-4.png`, `scroll-through.gif`.

### Addendum: the first two folds (Dec 10)

Owner, after the motion pass: "still need more scrolling effect and UI effect, should understand
what we solving in the first 2 folds". The hero said the brand line and the problem only arrived
on sheet [02]. Now fold one states it in the headline, "Every shop on your lane. No app in
between.", and shows it: the app in between hangs over the lane as a dark card, struck through
on load, lifted off by the first scroll. Fold two is the proof in two receipts, the same nine
items at one shop alone (₹802, one item missing) and split by the page (₹748, all nine, fees
₹0), written in row by row as you scroll with the total counting down and the stamp landing.
The 10-second test now answers "what is this and why" without scrolling, and the second screen
answers "does it work" with the demo's own numbers. Shots: `shots/heron/desk-fold1.png`,
`desk-fold2-mid.png`, `phone-fold1.png`, `phone-fold2.png`.

### Addendum: the excellence pass (Dec 10)

Owner: "is this the best you can do? I want the best and top notch." Honest answer was no, and the
gap was the signature moment: the hero stated the problem but the answer only happened on scroll.
Now the lane plays the product in six seconds: the app between you and the shops drops, is struck
and lifts off; a list writes itself; its items fly to the shops that sell them; prices land after
your OK; the losing quote is struck for its fees; the best split is stamped and the ticket in the
copy answers. The rest of the pass is craft: masked headline lines, crosshairs that set
themselves, stamps that slam in the ledger, an ink closing sheet, buttons that lift onto a
drafting shadow. What would take it further still: a hand-drawn pass over the SVG line work so
the strokes vary in weight.

### Addendum: the typeface (Dec 10)

The headlines were Inter, which is the face every generated page uses (brief section 3). The
owner picked Bricolage Grotesque for display and Geist Mono for the drafting labels, both OFL.
Bricolage is set a little narrow (86%) in capitals, which is what signboard painters do to fit a
shop name on a fascia, and it gives the sheets one voice from the shop signs in the drawing to the
totals on the receipts. Inter stays for body copy, where it is doing its proper job. The mono now
renders the same on Windows and Linux as on a Mac. Checked: both faces carry ₹ and tabular
figures; the hero still fits the first fold at 1440 × 900.

## Addendum: dark theme, contextual hovers (Dec 10)

The owner's question was right: the cursor coordinates, rulers and crosshairs were decoration from another trade. They are gone. What replaced them only ever says something about the basket: who was asked, what they saw, what they charged, why a line sits where it does. Against section 3 (avoid the AI look) the dark theme was kept flat: one near-black, one raised surface, hairline rules, no gradients on components, no glow, white reserved for type and the one button per group, marigold for the saving's stamp. The light theme stays as an option and uses black buttons.

Still worth a second look: three white selected states can sit near a white button (tracker step, priority switch, active tab); the quote slip covers the shopfront it describes; the light theme has had one pass only since the change.

## Addendum: calm dark (Dec 10, evening)

The first dark pass kept the drafting voice (capitals, heavy condensed type, ink rules, hard shadows) and only changed the colours, which is why it still did not read as premium. This pass changes the voice: one quiet sentence at a large size, surfaces instead of outlines, space instead of rules. Section 3 check: no gradients, no glow, no glass cards; one accent; one solid button per group.

Still worth a second look: the hero paragraph is six lines at 1440 and could lose a sentence; mono capitals remain on receipt heads and badges and could go quieter still; the light theme needs its own pass.

## Addendum: motion, round two (Dec 10, night)

Section 5b asks for delight that means something. Each addition was held to that: the cycle is the delivery, the lit window is the family at home, the bag is the nine items, the typed list is the page reading as you type. Left out on purpose: cursor glows, confetti, magnetic buttons, scroll hijacking.

Worth a second look: the cycle in the hero rides once and stays put, so a reader who scrolls back sees it parked by Green Leaf; the word-rise delays make the longest headline take about a second to finish.

## Addendum: the hero as a stage (Dec 10, late night)

The reference's lesson is that a scene held still reads as more considered than a page sliding past. The hero now holds while its own story plays. Risks to watch: the page now has two pinned passages (this one and "how it works"), which is a lot of scrolling before the product; the three stage lines say in brief what the story says in detail. If it feels long, shorten the hero track (190vh in `basket/styles.css`) before cutting anything.

## Still open

- Home: round two done (above). Phones have no ledger drawing; a stacked phone ledger is the next delight to draw. The audit's `#how` element shot is mostly blank by design: the section is five viewports tall and pins its stage.
- Best-basket board: rebuild from the owner's Figma file.
- Lighthouse mobile ≥ 95: not run (installing `lighthouse` was blocked in this session).
- The runtime's hint paragraph under the settings card is runtime text and stays.
