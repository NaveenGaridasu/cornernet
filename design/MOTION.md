# Motion rules

For anyone adding or changing movement on CornerNet or the shops. The tokens are in `tokens.css` (written by
`make-tokens.mjs`), the shared CSS in `motion.css`, the helpers in `motion.js`. Every site gets all three.

1. **The page as written is the final state, and nothing waits unseen.** Animations run towards it and hold nothing at
   the end. With scripts off, before scrolling, after a fast scroll, for a screen reader and with motion reduced, the
   page is complete and right. No block of a page is hidden until the visitor reaches it, and no part of a block comes
   in after a delay (since Dec 27: `tools/scroll-check.mjs` scrolls fast and fails on any block that is on screen but
   see-through). The hero's story is the one told moment: it plays at the top, and scrolling on ends it at once.
2. **Motion explains.** An item goes to its shop, a shop answers, a total arrives, a shop's shutter opens on your OK. If it explains nothing, leave it still.
3. **Once per event, never in a loop.** Only the voice waveform runs on. Nothing follows the scroll position. "How it
   works" is one picture that goes through its five steps by itself once, the first time it is well on screen (`steps.js`,
   since Dec 29). It has a Pause button, waits at step 3 until the visitor says OK to each shop, stops when it is scrolled
   away, and never starts once the visitor has picked a step. The words of all five steps are always on the page.
4. **Transform and opacity.** `clip-path` and blur sparingly. No layout shift: space is there before anything arrives.
5. **Never in the way.** Nothing locks a control. A press or a key during a story jumps to its end.
6. **Reduced motion** (the system setting, or the footer's "Reduce motion" switch): a fade of 150 ms at most, or nothing.
   In scripts ask `Motion.reduced()`, never the media query, so both are respected.
7. **Numbers.** Roll them with `Motion.countTo`: screen readers always find the final amount, the moving digits are hidden
   from them. Prices are in ink, never in a shop's colour.
8. **One thing at a time.** Whatever follows starts 60-120 ms later. On the three shops a colour means that shop. On CornerNet
   (black and white since Dec 29) a shop is its number, name and fill: solid, striped, outline. The accent means a saving or the one thing to press.

| Token | Value | For |
| --- | --- | --- |
| `--dur-instant` / `--dur-quick` | 100 / 180 ms | press / hover, small parts |
| `--dur-base` / `--dur-smooth` | 260 / 400 ms | cards, chips, sheets / sections, prices |
| `--dur-story` | 750 ms | signature moments only |
| `--ease-standard` / `--ease-enter` / `--ease-exit` | | most changes / arriving / leaving |
| `--ease-spring`, `--dur-spring` | stiffness 260, damping 26, 500 ms | chips, sheet, badges |
| `--stagger` | 40 ms, 8 steps at most | lists |

Distances: small parts 4-12 px, cards 12-24 px; only a flight goes further.

Small things (in `motion.css`, so every site has them): a button lifts 1 px on a shadow under a mouse (120 ms) and presses to
0.98 (100 ms), with `translate` and `scale`, never `transform`, so it cannot fight an animation; nothing lifts on touch. A focus
ring eases in from 4 px further out (150 ms); the ring itself stays each part's own. A section that comes up from under the screen takes one soft
8 px step into place in 200 ms, never fully see-through, and only while it is still a sliver at the bottom edge. The
theme changes in one 300 ms cross-fade, and parts do not run their own colour transitions during it. Do not give a colour
transition to anything that can sit inside a closed `<details>`: it keeps the old theme's colour until it is opened.

| Helper | Does |
| --- | --- |
| `Motion.motionOK()` / `reduced()` | may it move? |
| `Motion.onceVisible(node, play)` | plays once, at 35% on screen (the brief's `reveal`). `Motion.scene` was removed on Dec 27: its parts waited unseen |
| `Motion.flip(ghost, layer, from, to)` | a shared-element flight on a bent path |
| `Motion.send(inner, from, to)` | the same across sections of the page; lands at once on a press or key |
| `Motion.whenSeen(node, moves, done)` | holds animations at their first frame until the node is on screen |
| `Motion.crossfade(update, node, as)` | one same-page View Transition, or a fade where there are none; the page wears class `as` meanwhile |
| `Motion.parallax(area, card, picture)` | under a mouse, a card's picture leans up to 3 px towards the pointer; never the words, never on touch |
| `Motion.tick(clock)` | the header clock after a switch between demo and live time |
| `Motion.bump(node)` | a changed count: 1, 1.15, 1 |
| `Motion.spring(node, frames)` | `animate` on the spring |
| `Motion.countTo(node, "₹748")` | the accessible number roll |
| `Motion.staggerAt(i)` | the delay of the i-th item |

Check with `tools/scroll-check.mjs` (nothing blank after a fast scroll) and `tools/motion-check.mjs` (rules, reduced motion, nothing half-way) and `tools/story-check.mjs` (the hero story
stopped at set moments, and its frame times) and `tools/app-motion-check.mjs` (flights, consent sheet, asking rows, reveal),
and `tools/shop-motion-check.mjs` (receipts, hand-off, the shops' cart and order) and `tools/craft-check.mjs` (buttons, focus
rings, card pictures, the theme, the clock); voice is in `tools/voice-check.mjs`. Record with `tools/motion-review.mjs`.
`tools/axe-check.mjs` scans the settled pages with axe-core (it waits for arrivals to finish: text read mid-fade measures as
low contrast), and `tools/e2e-mock.mjs --axe` scans the states only a run reaches.
