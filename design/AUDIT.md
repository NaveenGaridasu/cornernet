# Design audit, Dec 9, 2026 (before any redesign)

Screens as they are today: 144 screenshots in `shots/audit/` (`node tools/audit-shots.mjs`), every
screen and state of the four sites at 1440 and 390, 2×. Judged against `DESIGN_PROMPT.md` sections 2,
3 and 5 and the 10-second test. Behaviour was not touched.

## The 10-second test, today

A judge opening CornerNet sees a navy gradient hero with a headline about fees, a text card of two
JSON links, then four identical numbered boxes. There is **no basket total on the first screen**, no
shop faces, no sense of a neighbourhood, and the "Try the example list" moment is a small underlined
link three scrolls down. On a phone the first screen is the headline alone. It reads as a tidy
hackathon page, not a product. Fails the test.

What already works and must be kept: the honest copy ("₹66 cheaper than buying the same items at
Ravi Kirana Stores alone, which has no coriander. Everything arrives by 7 pm."), the exact request
shown per shop, the stale and missed-time notices, the hand-off banner on the shop's cart, the order
confirmation text, and the demo-clock chip in every header.

## Top 15 problems, ranked by impact on the demo path

1. **The best-basket board does not tell the story.** The ₹748 sits top-right, detached from the
   "why" line; there are no "₹66 cheaper" or "₹45 fees avoided" badges, no delivery timeline; the three
   priority pills repeat "₹748 · 2 shops" three times, which reads as a bug; the sub-baskets are plain
   lists with "1 × 1" noise and **no ₹/kg**; the two basket cards are identical in weight; nothing
   reveals. (`cornernet-board-filled-*`; principles 1, 2, 5; section 5.6.)
2. **The hero makes no promise and shows no basket.** Headline is about fees, two equal buttons, a
   navy-to-teal gradient, and a text card with JSON links aimed at judges where the live mini split
   card with three shop avatars should be. No trust line. On 390 the first screen is text only.
   (`cornernet-hero-*`, `cornernet-home-full-390`; sections 3, 5.2.)
3. **No "asking shops" state exists on the page.** Between approving a card and the board filling,
   the only feedback is inside the chat panel. No step tracker (Waiting for OK → Asking → Answered /
   Declined), no skeleton cards, no declined state on the board. (Section 5.5; principle 6.)
4. **Parsed items are a list of rows, not chips.** No illustration, shop names as grey text at the
   right, nothing moves to a shop; priority is a native `<select>`; "Read my list" is a redundant
   button since the page already parses on change; unknown lines are one amber paragraph.
   (`cornernet-list-filled-*`, `cornernet-list-unknown-*`; section 5.3, 5b.1–2.)
5. **The privacy panel is a code dump.** Each request is a monospace block, "Shared" and "Stays on
   this page" are stacked lists with the second heading jammed against the first list, no shop
   avatars, no two-column leaves/stays, no live highlight. (`cornernet-list-filled-*`; section 5.4.)
6. **The template assistant panel is untouched on all four sites.** A grey system bubble, "4 website
   actions connected", a red "API key required" pill that reads as an error, a raw settings form, and
   about 1,000px of empty chat on desktop. On 390 the settings form is a wall of 11px text.
   (`*-assistant-nokey-*`; section 3, 5.9.)
7. **The three shops are one template in three colours.** Same hero layout, same gradient, same
   "Your basket agent can ask us too" card with JSON links, same card shapes and type. No owner line,
   no hours or "about", no shopfront mark, no delivery promise in the header. Daily Bake's primary is a
   pure blue, far from "berry and butter". (`ravi-hero-*`, `greenleaf-hero-*`, `dailybake-hero-*`;
   section 5 shops; principle 4.)
8. **Product cards are not scannable.** No illustration; 500 g and 1 kg are two separate cards with
   a sentence ("₹139/kg vs ₹156/kg for 500 g") instead of pack chips with ₹/kg under each; stock is
   plain green text; every card has the same full-width "Add"; ₹/kg is a small grey line. On 390 Ravi's
   nine category tabs wrap to three rows and the sticky header breaks the shop name onto three lines
   over the content. (`ravi-prices-390`, `dailybake-prices-1440`; section 1 BigBasket, 5 storefront.)
9. **Unverified quotes render as a wall of danger red.** With no key connected (the state in every
   screenshot and in the first seconds of a live run) all three chips are red error boxes with two
   lines of text each; on 390 they take a full screen before the winner. Unverified is a warning, not
   a failure. (`cornernet-board-filled-390`; principle 6, Paytm "never ambiguous".)
10. **Cart and checkout are not one flow.** The checkout form is always visible, even for an empty
    cart, with a washed-out disabled yellow button; the slot picker lives in the Delivery section, not
    the cart; no free-delivery progress bar, no minimum-order top-up suggestion at Ravi's, no sticky
    cart bar on mobile. (`ravi-cart-empty-*`, `ravi-cart-handoff-*`, `ravi-cart-small-*`; section 5 cart.)
11. **Order success is a bordered bullet list.** No receipt, no stamp, no "what happens next"
    structure; the form stays open; and the hand-off banner still says "Your basket from CornerNet is
    in the cart: 5 items" next to "Your cart is empty". (`ravi-order-success-*`; 5b shops 5.)
12. **Off-brief colour and surfaces, with no tokens.** CornerNet is navy + amber on pure white
    alternating with blue-grey sections (the brief bans blue-greys and wants ivory paper, deep teal
    and marigold); every value is hard-coded (49 hex colours in the basket stylesheet alone); heroes use
    a 160° gradient. (All screens; section 4.)
13. **"How it works" and "Shops connected" are the generic grid.** Four identical numbered boxes,
    then a bullet list with raw `http://127.0.0.1` URLs. (`cornernet-how-*`; section 3.)
14. **Type and density.** Helper copy at 12–13px grey throughout ("Opens the shop's page…", facts
    table, footer), heavy 48px headings next to light body, long line lengths in the privacy panel,
    and prices without consistent `tabular-nums` (set in 3 places, missing on the board lines).
    (Section 3, 4.)
15. **Empty states and the data receipt have no character.** "No shop has been contacted yet." as
    a bullet; the receipt stays empty after quotes arrive if the re-check could not run; the empty
    list and empty board are one grey sentence each; the footer is a dark block of bullets.
    (`cornernet-receipt-*`, `cornernet-board-empty-*`; principle 6; 5b.7.)

## Also noted (not top 15)

- Header nav repeats the primary action ("Get quotes") and three anchors; on 390 only the CTA survives
  and the clock chip is squeezed to 11px.
- Green Leaf has no "Today's price" tag on cards, only in the hero copy.
- The option pills ("Everything at my door soonest") are long sentences; they wrap to two lines on 390.
- No "Publish your shop" link anywhere yet (section 9.4).
- No states exist yet for: daily limit reached, a shop that answered with nothing in stock, the
  hand-off "opened / ordered" marks on the board (section 5.7).

## Next (step 2 of the process)

Two visual directions for CornerNet on the brief's palettes, plus each shop's identity line and
palette, as one comparison page in `design/directions.html`. Then tokens and components.
