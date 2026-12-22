# Motion audit, Dec 22, 2026 (before the motion brief's work)

What moves on the four sites today, recorded in Chromium (every CSS animation, transition and script animation that
started while the page was loaded, scrolled, used for a full ask-and-reveal, and a shop order), then checked against
the source. The three shops share one kit, so they are one table.

**Status, Dec 22:** 1 to 5 in the table below are fixed (Tier 1). 6 and 7 wait for their steps in Tiers 2 and 3.

**Short version.** Nothing follows the scroll position and nothing found here freezes half-way. The motion system the
brief asks for mostly exists already (tokens, easings, the 260/26 spring). Seven things break the brief's rules and
should be fixed; five leftovers should go. The biggest gap is the story itself: in the hero nothing travels from the
list to the shops, or from the shops to the total.

## Fix

| # | What | Why | When |
| --- | --- | --- | --- |
| 1 | Rolling totals (hero ₹748, Best basket total) | The rolling digits are the real text. Mid-roll a screen reader finds "₹171", and the Best basket is a live region, so it can read out half-way amounts. | With the helpers |
| 2 | "Sent" seals in the data receipt | They stamp again on every redraw: 18 stamps for 3 seals in one run. Rule: once. | Tier 1, step 3 |
| 3 | Tick marks in the asking rows | They redraw too: 6 for 3 shops. | Tier 1, step 4 |
| 4 | "Try the example list" scroll | Glides even under reduced motion. | With the helpers |
| 5 | Agent panel spinner and step dots (the agent runtime's own) | Endless loops while the agent works (0.8 s and 1 s). Rule: only the voice waveform loops. Ours to restyle, not to edit. | Tier 1, step 4 |
| 6 | "Listening" dot | Pulses forever next to the waveform. The waveform already says it is listening. | Tier 2, step 9 |
| 7 | Theme change | A 600 ms circle wipe. The brief asks for a 300 ms cross-fade. | Tier 3, step 13 |

There is also no "Reduce motion" switch on any site; only the system setting is respected.

## Remove (leftovers; nothing on the pages uses them)

The ticker bar styles, the skeleton shimmer, and the keyframes `m-up`, `m-drop` and `cn-drop`. Also `grow` on the
delivery timeline: it only ever ran when the Best basket was redrawn, so it replayed a moment already seen.

## CornerNet: everything that moves

| Element | Trigger | Time, easing | Can freeze / block / ignore reduced motion | Verdict |
| --- | --- | --- | --- | --- |
| Hero headline, word by word | load | 520 ms, 55 ms apart, standard | no / no / no | Keep |
| Hero copy rise and fade | on screen, once | 320 ms, standard | no / no / no | Keep |
| Hero story (list, wires, shops, prices, total, saving) | 35% on screen, once; "Play again" | about 5.8 s; parts 260-700 ms, enter + spring | no / no (a press jumps to the end) / no. Cards blink out before they arrive | Rebuild (Tier 1, step 1) |
| How it works, five scenes | 35% on screen, once | parts 260-500 ms, enter + spring | no / no / no | Keep |
| Receipts: lines, stamp, arrow | 40% on screen, once | lines 360 ms, 70 ms apart; stamp 520 ms | no / no / no | Keep, retune in step 6 |
| Receipt line highlight | hover, focus | 180 ms | no / no / no | Keep, add the glow in step 6 |
| Section reveals, problem icons, shop tag swing | on screen, once | 320-600 ms | no / no / no | Keep; rise becomes 8 px in step 11 |
| Example list types itself | "Try the example list" | about 1.5 s | no / no (any press or key finishes it) / no | Keep |
| Item chips pop, then fly to their shops | an item is recognised, once per item | 260 ms; flight 520 ms, 70 ms apart | no / no / no | Keep the idea, rebuild in step 2 (chips have no shop colour, no count ticks up) |
| Shop card flash | a chip lands | 400 ms | no / no / no | Replace with the count tick in step 2 |
| Consent sheet | a shop is about to be asked | 500 ms spring rise | no / no / no | Extend in step 3 (blur, fold into the seal) |
| Asking rows: slide in, price pop | state change, once per state | 260-500 ms | no / no / no | Keep, extend in step 4 |
| Avatar shake on an answer | answer arrives | 500 ms, five swings | no / no / no | Remove in step 4 (the tick is enough) |
| Best basket: rise, badges, timeline, sub-baskets, total | all answers in, once per result | 260-700 ms, over about 1.5 s | no / no / no | Keep, extend in step 5 |
| Agent panel spinner, step dots | agent working | endless | **loops** | Fix (5) |
| Voice waveform | listening | live | allowed loop | Keep |
| Theme change | the theme button | 600 ms | no / no / no | Fix (7) |
| Phone bar | hero leaves the screen | 180 ms, exit | no / no / no | Keep |
| Buttons, cards, links | hover, press | 100-260 ms | no / no / no | Keep |

## Shops (Ravi, Green Leaf, Daily Bake)

| Element | Trigger | Time, easing | Can freeze / block / ignore reduced motion | Verdict |
| --- | --- | --- | --- | --- |
| Product picture arcs into the cart | "Add" or + | 620 ms | no / no / no | Keep; add the count bump in step 8 |
| "Add" becomes − 1 + | "Add" | none: it swaps at once | – | Add in step 8 |
| Free-delivery bar | cart total changes | animates `width`, 400 ms | no / no / no, but width is laid out every frame | Fix in step 8 (scale instead) |
| Free-delivery shimmer | unlocked, once | 900 ms | no / no / no | Keep |
| Better-value pack glow | the smaller pack is picked | 900 ms, box-shadow | no / no / no | Keep, retune |
| Cart note from CornerNet | hand-off | 400 ms rise | no / no / no | Keep; the page change itself is a hard cut (step 7) |
| Order confirmation prints, stamp settles | order placed, once | lines 90 ms apart, stamp 420 ms | no / no / no | Keep, retune in step 8 |
| Page load, sections | – | nothing moves | – | Leave the shops calm |

## Already right

No scroll-driven code (the motion check bans it), the page as written is the final state, and nothing locks a control.
`--stagger` is 45 ms; the brief says 40.
