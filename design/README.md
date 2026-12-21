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
  CornerNet: Inter. Ravi's: Fraunces headings + Inter. Green Leaf: Nunito. Daily Bake: Plus Jakarta Sans.
  Fraunces, Nunito and Plus Jakarta Sans are self-hosted under `design/fonts/` (OFL, variable,
  Latin subset plus ₹, woff2, `@font-face` with `font-display: swap` in `fonts.css`; Fraunces has
  SOFT and WONK pinned to 0). Inter is bundled too (both opsz and wght axes kept), so every site renders the same without local fonts.
  CornerNet's look (owner, Dec 20-21, 2026) is **black and white the way Apple does it**: Apple's near-black ink
  (`#1D1D1F`) on white and Apple's light grey (`--paper` `#F5F5F7`), secondary text `#636366`, and true black bands
  (`.band-black`, from `BLACK` in `make-tokens.mjs`: `#000` with `#F5F5F7` type and `#1D1D1F` cards) for the header,
  the hero and its promises, "How it works" and the closing call. No other colour, no mono type and no set capitals
  anywhere (`tools/type-check.mjs` enforces both); eyebrows are sentence case and semibold. `--action`,
  `--primary` and `--accent` are all the ink, so buttons, links, focus rings, the savings pill and the best-split mark
  are black (white text on them). The shops' marks on CornerNet (`--shop-<id>`, from `CN_MONO`) are black too, with the
  shop's number (01, 02, 03) or letter (R, G, D) in white: the shops are told apart by those, never by colour. Status
  colours (success, warning, danger, info) are the ink on a grey tint on CornerNet only; words and icons carry the
  meaning. Light is the default; `[data-theme="dark"]` in `tokens.css` (from `DARK`, set by the header button and
  kept in the browser) is the same black and white, reversed. Cards carry no rule: fill, radius and space
  separate them, and lines inside a card are solid hairlines. The shops do not set `data-theme` and keep their own
  palettes. CornerNet's type is the system face (San Francisco on Apple devices) with the bundled Inter everywhere
  else; no Apple font is shipped. Mono capitals (`--font-mono`, Geist Mono) are for the small section eyebrow
  (`.micro`) and nothing else; every other label is sentence-case sans at 14 px or more (`--fs-12` is 14 px on
  CornerNet). `tools/type-check.mjs` checks this on the rendered page. Bricolage Grotesque stays in `fonts.css` for
  `directions.html` only. The last sections of `basket/styles.css` ("The look" onward) hold the page-level rules.
- **Motion:** the page is complete as written (the build writes the drawings into `index.html`), so it is right
  with scripts off, before scrolling, for a screen reader and under reduced motion. With scripts on, a `.reveal`
  block rises once, the first time 40% of it is on screen (320 ms plus a stagger of at most 160 ms), and its parts
  may follow in a played-once sequence: each part 600 ms or less, the whole over inside 2 s (the hero's words rise
  and the lane builds itself, the numbers count up, receipts print a line at a time). The promises band runs slowly
  sideways and stops under the pointer. The one thing tied to the scroll position is "How it works" on a large
  screen: it pins, and scrolling steps it from 1 to 5, each step adding one part of the ledger (`how-story.js`).
  Reduced motion, phones and short windows get the steps and the finished ledger as written.
  `tools/motion-check.mjs` proves all of it, including 10 scroll positions with nothing caught mid-animation. No line crosses text anywhere: a costlier
  option is greyed, never struck.
- **Space and shape:** `--s-1` (4 px) … `--s-16` (64 px); `--radius-sm/–/–lg/–xl/–full` per site
  (Ravi's 8, CornerNet 12, Green Leaf 16, Daily Bake 20); `--shadow-1/2/3`.
- **Motion:** `--dur-fast` 150 ms, `--dur` 220 ms, `--dur-slow` 320 ms, `--ease`; all zero under `prefers-reduced-motion`.

## Rules

1. The real total is the truth: every money card is a `.receipt` (hairlines, muted labels, bold tabular amounts, the total last and largest).
2. Unit price wherever two options can be compared: pack chips carry ₹/kg; basket lines carry ₹/kg.
3. One primary action per section. The accent is for savings, once per screen on the shops; CornerNet uses no colour at all (black and white).
4. White text only on primaries (CornerNet's black included); ink text on the shops' accents; the band (`.band`) only for the hero and footer.
5. Every state has copy: empty, unknown line, waiting, asking, answered, declined, out of stock, missed time, stale, error, success.
6. No gradients except the soft radial glow behind the hero card (`.band-glow`); no emoji; icons are inline Lucide-style SVG.

## Awaiting Figma

The CornerNet hero and the best-basket board keep their layout with the tokens applied until the
owner's Figma file arrives (brief 9.3); they are then rebuilt from that file.
