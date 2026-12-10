# Priorities (must / should / cut first)

Ranked. If time is short, finish fewer things at 100%, never everything at 70%.
Updated Dec 9, 2026. Direction chosen: **B, warm marketplace, with A's hairline receipt
discipline inside every money card** (totals, sub-baskets, shop carts, order receipts).

## Must (judges will see these)

1. Design system and palettes: `design/tokens.css`, `design/components.css`, `design/index.html`, `design/check-contrast.mjs` in the tests. **Done Dec 9.**
2. CornerNet hero: **awaiting Figma** (tokens applied, layout from the owner's file).
3. Your list with chips and illustrations, segmented priority, example chip. **Done Dec 9** (motion: pop-in).
4. Who-sees-what panel: shop cards with avatars, request bubbles, leaves / stays columns. **Done Dec 9.**
5. Asking-shops tracker: Waiting for your OK → Asking → Answered / Declined, skeletons, honest declined state. **Done Dec 9.**
6. Best-basket board with the reveal: **awaiting Figma** (tokens applied; winner first, mini receipts, unverified as warning not danger).
7. Ravi's storefront, cart and order confirmation done perfectly: pack chips with ₹/kg, stock pills, steppers, free-delivery bar, minimum-order note, slot picker in the cart, sticky cart bar, receipt-style confirmation. **Second pass Dec 9 night:** top-up card with three fillers, add-to-cart arc, better-value glow, receipt prints line by line and stamps.
8. "Items fly to their shops" moment (chips glide to the shop cards). **Done Dec 9 night** (`Motion.fly`, GIF in `shots/redesign/delight/items-fly.gif`).
9. Mobile at 390 px for the whole path. Second pass Dec 9 night: who-sees-what folds behind a "3 shops" toggle, timeline stacks, stamp clears the title. Reviewed in `design/REVIEW.md`.
10. Accessibility AA on the path: contrast script green, focus rings, labels, aria-live. Contrast green Dec 9.

## Should

- Green Leaf and Daily Bake at the same polish (they share the kit, so they inherit most of it).
- "Publish your shop" flow (`kit/`), section 9.4.
- Local-language list parsing (Hindi, Kannada, Telugu aliases), section 9.5.
- Data receipt with seals; JSON download. **Done Dec 9 night.**
- Delivery timeline on the winner card. **Done Dec 9 night.**
- Add-to-cart arc; free-delivery bar unlock moment. **Done Dec 9 night.**
- Fresh-eyes reviews in `shots/review/`. **Round one Dec 9 night** (`design/REVIEW.md`).
- Lighthouse mobile ≥ 95 on all four sites: not run yet (needs a one-off `npx lighthouse` install).

## Cut first

- Petal burst, scooter, sunrise icon, haptics.
- Side-by-side compare table.
- Kannada shop UI.
- Directions page polish.
