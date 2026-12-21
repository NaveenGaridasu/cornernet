# Why CornerNet doesn't feel premium yet (Dec 21, 2026)

Taken from the live site (cornernet.pages.dev, Apple-style black and white bands), desktop 1440 and phone 390:
`diagnosis/live-desktop-2026-12-21.png` (first screen, Step one, consent, Best basket) and
`diagnosis/live-phone-2026-12-21.png` (first screen, How it works, Step one).

## The brief's seven points, confirmed in my own words

1. **No art direction.** Black, white and hairline drawings. Apple gets away with black because the black
   frames a gorgeous photographed object; ours frames a line drawing, so the page reads as a wireframe that
   hasn't been coloured in yet.
2. **Type has no voice.** One system face, two weights. The headline and the helper text are the same family
   at different sizes, so nothing feels authored. Prices use the same weight as labels.
3. **The product isn't the hero.** The best thing we have, a messy list becoming three small baskets and one
   total, appears on the first screen as a 300 px line drawing at the bottom edge, half cut off on the phone.
4. **Too many small grey words.** Step one has a helper line under the input, a language picker, chips with
   pictures and letter badges, three quote boxes, and two bulleted privacy lists, all at 14 px grey. The
   board has a small grey line under every shop. It reads like a settings page.
5. **Flat sameness.** Every card is the same grey or white rounded rectangle, with the same radius and no
   depth. The winner card, a consent request and the privacy panel all have the same visual weight.
6. **The shops lost their personality.** On the page, Ravi's, Green Leaf and Daily Bake are now three
   identical black squares with R, G and D. Nothing says terracotta kirana, vegetable stall or bakery.
7. **Motion has no signature.** Things fade up as you scroll, and the How it works story steps along, but
   nothing shows the one idea: your list splits, goes to each shop, and comes back as one total.

## Also seen (not in the brief)

- **Admin chrome in the assistant:** "real LLM (mock-cornernet)", "Developer", "4 website actions connected"
  and shop URLs under each agent name. That's honest and useful for builders, but it sits in the main flow.
- **The consent request is a box inside a chat bubble.** It isn't a sheet, and it doesn't feel like a decision.
- **Two sets of shop numbers on the board.** The shop list shows each shop's quote for everything it sells
  (₹616, ₹128, ₹186); the baskets below show the split (₹476, ₹140, ₹132). Both are correct, but a stranger
  sees two different prices for Ravi's. The numbers stay as they are; the layout should make the difference
  obvious (quotes ≠ what you pay).
- **The phone header takes two rows** (logo + button, then demo clock + live time + theme), and the step
  tabs collapse to "✓ · 2 Ask the shops · 3 · 4".
- **The phone hero ends on a cropped drawing**, not on an action or a number.

## What this means for v2

Show the product big and warm, give the three shops their colour back (on avatars, chips and pins, never on
prices), choose a display face with character, say half as much, and give the page one signature motion:
list → shops → one total. The art-direction boards (`design/art-direction.html`) explore three ways to do it.
