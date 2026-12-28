# CornerNet design system

Direction: **B, warm marketplace, with A's hairline receipt discipline inside every money card**
(chosen Dec 9, 2026 from `directions.html`). Teal band only in the hero and footer; every other
section sits on ivory paper. Marigold on teal only for large numbers, the savings ribbon and
icons, never body text (`check-contrast.mjs` enforces it). The shops keep their own identities.

## Files

| File | What | Who loads it |
| --- | --- | --- |
| `make-tokens.mjs` | The palette table (brief section 4, exact values), fonts, radii. Writes `tokens.css`. | `npm run tokens` |
| `tokens.css` | Generated custom properties: CornerNet in `:root`, each shop under `[data-site="…"]`. Semantic colours, 9-step warm neutrals, type scale, 4 px spacing, radii, elevations, motion. | Every site, first |
| `components.css` | The component layer: base type, top bar, clock chip, buttons, avatars, chips, pills, cards, receipts, stepper, tabs, segmented control, fields, alerts, empty states, skeletons, step tracker, shop rows, progress bar, sticky cart bar, band, footer, dialogs, assistant overrides, motion classes. No raw colours. | Every site, second |
| `motion.js` | `Motion.popIn`, `wiggle`, `rise`, `countUp`, `shimmer`, `flash`: 150–400 ms, meaning only, once per event, instant under reduced motion and in Node. | Page scripts |
| `../shop-kit/js/illustrations.js` | One original flat SVG per shared item code (`illustrationFor(code)`), plus the empty bag and the shutter. | Chips, product cards, carts |
| `check-contrast.mjs` | Every token pair ≥ 4.5:1 (3:1 for accent-on-primary, large only), accent never as small text, no raw hex in the stylesheets, shop configs match the palette, `tokens.css` current. `--report` writes `CONTRAST.md`. | `npm test`, first |
| `index.html` | The visual library: every token and component in every state, with a site switcher. | You, in a browser |
| `directions.html` | Step 2: the two directions and the shop identities. | History |
| `DEMO_PATH.md`, `PRIORITIES.md`, `AUDIT.md` | Section 9.1, 9.2 and the step 1 audit. | Process |

`build.mjs` copies `tokens.css`, `components.css`, `motion.js` and `illustrations.js` into each
built site; each page's own `styles.css` holds layout only.

## Tokens

- **Colour per site:** `--ink`, `--primary`, `--primary-deep` (hover), `--primary-tint`,
  `--accent`, `--accent-tint`, `--paper`, `--card`, `--muted`, `--on-primary`, `--on-accent`,
  `--n1`…`--n9` (paper → ink). On CornerNet: `--shop-ravi`, `--shop-greenleaf`, `--shop-dailybake` for avatars.
- **Semantic (shared):** `--success`, `--warning`, `--danger`, `--info`, each with `-tint` (7% into white) and `-border` (30%).
- **Type:** `--font-body`, `--font-heading`; `--fs-12`…`--fs-64`; tabular numerals on every price (`.num`, `.price`, `.receipt dd`, …).
  CornerNet: Jost (owner's choice, Dec 23: the open-licensed face closest to Futura; Inter behind it for ₹, → and ✓,
  which Jost's Latin cut lacks). Rajwada: Fraunces headings + Inter. Green Leaf: Nunito. Daily Bake: Plus Jakarta Sans.
  Fraunces, Nunito and Plus Jakarta Sans are self-hosted under `design/fonts/` (OFL, variable,
  Latin subset plus ₹, woff2, `@font-face` with `font-display: swap` in `fonts.css`; Fraunces has
  SOFT and WONK pinned to 0). Inter is bundled too (both opsz and wght axes kept), so every site renders the same without local fonts.
  CornerNet v2's look (owner's pick, Dec 21, 2026; branch `design/v2`) is **"Morning market"**: warm ivory paper
  (`--paper` `#F7F1E6`, cards `#FFFCF6`), a warm near-black ink (`#2A2119`, also every action), muted text `#6B5E50`,
  and one accent, saffron (`#F2B33D`), for savings and success, used as a surface (pills, bars), never as text.
  The three shops have their colours back on CornerNet (`CN_SHOPS` in `make-tokens.mjs`: terracotta, leaf, berry, each
  with a darker text ink and a tint) for names, dots, chips and drawings; never for prices. Statuses are warm
  (`CN_SEMANTIC`). The dark theme is "evening" (`DARK`): the same paper turned down, lamps lit. All of CornerNet's
  words and figures are in Jost (v2 shipped with Fraunces headlines over Inter); no mono type and no set capitals anywhere (`tools/type-check.mjs`).
  Type scale 12/14/16/18/22/28/40/56/80/104, radius 10/16/24/32, three warm layered shadows, motion durations and
  easings as tokens. Icons: `design/icons.js` (24 px grid, 1.75 stroke). Shop fronts: `shopFront()` in
  `basket/js/scenes.js`. Motion: `design/motion.css` and `design/motion.js` (spring, play-once scenes, odometer);
  the hero story is `basket/js/hero-story.js`; nothing is tied to the scroll position; review recordings in
  `design/motion-review/`. The living style guide is `design/index.html` (serve the repo root to view it). The v2 layer
  at the end of `basket/styles.css` has the final word.
- **Motion:** the page is complete as written (the build writes the drawings into `index.html`), so it is right
  with scripts off, before scrolling, for a screen reader and under reduced motion. With scripts on, a `.reveal`
  block rises once, the first time 40% of it is on screen (320 ms plus a stagger of at most 160 ms), and its parts
  may follow in a played-once sequence: each part 600 ms or less, the whole over inside 2 s (the hero's words rise
  and the lane builds itself, the numbers count up, receipts print a line at a time). The promises band runs slowly
  sideways and stops under the pointer. The one thing tied to the scroll position is "How it works" on a large
  screen: it pins, and scrolling steps it from 1 to 5, each step adding one part of the ledger (`how-story.js`).
  **Out of date since Dec 27:** no block waits unseen any more. A block that comes up from under the screen takes
  one soft 200 ms step; the receipts, the old-way icons and the five steps are simply there; nothing pins. The
  rules in force are in `MOTION.md`.
  Reduced motion, phones and short windows get the steps and the finished ledger as written.
  `tools/motion-check.mjs` proves all of it, including 10 scroll positions with nothing caught mid-animation. No line crosses text anywhere: a costlier
  option is greyed, never struck.
- **Space and shape:** `--s-1` (4 px) … `--s-16` (64 px); `--radius-sm/–/–lg/–xl/–full` per site
  (Rajwada 8, CornerNet 12, Green Leaf 16, Daily Bake 20); `--shadow-1/2/3`.
- **Motion:** `--dur-fast` 150 ms, `--dur` 220 ms, `--dur-slow` 320 ms, `--ease`; all zero under `prefers-reduced-motion`.

## Rules

1. The real total is the truth: every money card is a `.receipt` (hairlines, muted labels, bold tabular amounts, the total last and largest).
2. Unit price wherever two options can be compared: pack chips carry ₹/kg; basket lines carry ₹/kg.
3. One primary action per section. The accent is for savings, once per screen; on CornerNet it is saffron, a surface and never text.
4. White text only on primaries (CornerNet's black included); ink text on the shops' accents; the band (`.band`) only for the hero and footer.
5. Every state has copy: empty, unknown line, waiting, asking, answered, declined, out of stock, missed time, stale, error, success.
6. No gradients except the soft radial glow behind the hero card (`.band-glow`); no emoji; icons are inline Lucide-style SVG.

## Awaiting Figma

The CornerNet hero and the best-basket board keep their layout with the tokens applied until the
owner's Figma file arrives (brief 9.3); they are then rebuilt from that file.
