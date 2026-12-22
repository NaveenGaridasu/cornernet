# Motion rules

For anyone adding or changing movement on CornerNet or the shops. The tokens are in `tokens.css` (written by
`make-tokens.mjs`), the shared CSS in `motion.css`, the helpers in `motion.js`. Every site gets all three.

1. **The page as written is the final state.** Animations run towards it and hold nothing at the end. With scripts off,
   before scrolling, for a screen reader and with motion reduced, the page is complete and right.
2. **Motion explains.** An item goes to its shop, a shop answers, a total arrives. If it explains nothing, leave it still.
3. **Once per event, never in a loop.** Only the voice waveform runs on. Nothing follows the scroll position.
4. **Transform and opacity.** `clip-path` and blur sparingly. No layout shift: space is there before anything arrives.
5. **Never in the way.** Nothing locks a control. A press or a key during a story jumps to its end.
6. **Reduced motion** (the system setting, or the footer's "Reduce motion" switch): a fade of 150 ms at most, or nothing.
   In scripts ask `Motion.reduced()`, never the media query, so both are respected.
7. **Numbers.** Roll them with `Motion.countTo`: screen readers always find the final amount, the moving digits are hidden
   from them. Prices are in ink, never in a shop's colour.
8. **One thing at a time.** Whatever follows starts 60-120 ms later. Shop colours mean that shop; the accent means a saving.

| Token | Value | For |
| --- | --- | --- |
| `--dur-instant` / `--dur-quick` | 100 / 180 ms | press / hover, small parts |
| `--dur-base` / `--dur-smooth` | 260 / 400 ms | cards, chips, sheets / sections, prices |
| `--dur-story` | 750 ms | signature moments only |
| `--ease-standard` / `--ease-enter` / `--ease-exit` | | most changes / arriving / leaving |
| `--ease-spring`, `--dur-spring` | stiffness 260, damping 26, 500 ms | chips, sheet, badges |
| `--stagger` | 40 ms, 8 steps at most | lists |

Distances: small parts 4-12 px, cards 12-24 px; only a flight goes further.

| Helper | Does |
| --- | --- |
| `Motion.motionOK()` / `reduced()` | may it move? |
| `Motion.onceVisible(node, play)` | plays once, at 35% on screen (the brief's `reveal`); `Motion.scene(node)` for a scene of parts |
| `Motion.flip(ghost, layer, from, to)` | a shared-element flight on a bent path |
| `Motion.send(inner, from, to)` | the same across sections of the page; lands at once on a press or key |
| `Motion.whenSeen(node, moves, done)` | holds animations at their first frame until the node is on screen |
| `Motion.crossfade(update)` | one same-page View Transition, or a fade where there are none |
| `Motion.bump(node)` | a changed count: 1, 1.15, 1 |
| `Motion.spring(node, frames)` | `animate` on the spring |
| `Motion.countTo(node, "₹748")` | the accessible number roll |
| `Motion.staggerAt(i)` | the delay of the i-th item |

Check with `tools/motion-check.mjs` (rules, reduced motion, nothing half-way) and `tools/story-check.mjs` (the hero story
stopped at set moments, and its frame times) and `tools/app-motion-check.mjs` (flights, consent sheet, asking rows, reveal),
and `tools/shop-motion-check.mjs` (receipts, hand-off, the shops' cart and order); voice is in `tools/voice-check.mjs`. Record with `tools/motion-review.mjs`.
