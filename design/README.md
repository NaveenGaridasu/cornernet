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
  CornerNet's look is an Apple-style sheet (Dec 20, 2026): a light grey page (`--paper`), white cards, near-black type,
  and one blue: `--action` fills buttons (white text on it), `--primary` colours links, `--accent` marks the drawings,
  tags and focus rings. Light is the default; `[data-theme="dark"]` in `tokens.css` (from `DARK` in `make-tokens.mjs`,
  set by the header button and kept in the browser) gives a black page with charcoal cards. Cards carry no rule: fill,
  radius and space separate them, and lines inside a card are solid hairlines. `--line`, `--band`, `--on-band` and
  `--shade` remain for hairlines and soft head strips. The shops do not set `data-theme` and keep their own palettes.
  CornerNet's type is the system face (San Francisco on Apple devices) with the bundled Inter as the fallback
  everywhere else; no Apple font is shipped. Mono (`--font-mono`: the system mono, then Geist Mono) is kept for the
  exact words sent to a shop and for addresses. Bricolage Grotesque stays in `fonts.css` for `directions.html` only.
  The last section of `basket/styles.css` ("The look") holds the page-level rules.
- **Space and shape:** `--s-1` (4 px) … `--s-16` (64 px); `--radius-sm/–/–lg/–xl/–full` per site
  (Ravi's 8, CornerNet 12, Green Leaf 16, Daily Bake 20); `--shadow-1/2/3`.
- **Motion:** `--dur-fast` 150 ms, `--dur` 220 ms, `--dur-slow` 320 ms, `--ease`; all zero under `prefers-reduced-motion`.

## Rules

1. The real total is the truth: every money card is a `.receipt` (hairlines, muted labels, bold tabular amounts, the total last and largest).
2. Unit price wherever two options can be compared: pack chips carry ₹/kg; basket lines carry ₹/kg.
3. One primary action per section. On the shops the accent appears once per screen, for savings; on CornerNet the one blue is the action, the link and the mark.
4. White text only on primaries (and on CornerNet's blue); ink text on the shops' accents; the band (`.band`) only for the hero and footer.
5. Every state has copy: empty, unknown line, waiting, asking, answered, declined, out of stock, missed time, stale, error, success.
6. No gradients except the soft radial glow behind the hero card (`.band-glow`); no emoji; icons are inline Lucide-style SVG.

## Awaiting Figma

The CornerNet hero and the best-basket board keep their layout with the tokens applied until the
owner's Figma file arrives (brief 9.3); they are then rebuilt from that file.
