# Review recordings (motion brief, Dec 2026)

Each at 1x and 0.25x on a desktop, and at 1x on a phone (`-phone`). The rules are in `design/MOTION.md`.

**01 Hero story.** Under 6 s with the last shimmer: lines write in 40 ms apart (400 ms, standard); items fly shop by shop (640 ms,
520 ms between shops, across and down on different curves); each price flies to its share of the bar (580 ms) as the total rolls 476, 616, 748.

**04 Items fly.** Each item leaves its chip 240 ms after it is read (620 ms flight) for every shop that will be asked about it, in that
shop's colour; the shop's count ticks up as it lands (260 ms spring). On a phone the shops' panel is off screen, so nothing flies.

**05 Consent sheet.** Opens on the 500 ms spring (from its corner on a desktop, up from the bottom on a phone); a 4 px blur fades in
behind it (400 ms). Allow: it folds (340 ms, standard) into a "Sent" seal that flies towards the data receipt (720 ms).

**06 Asking the shops.** Only the status line moves, 260 ms enter, once per state; three passes of light (1.4 s each) while asking, then
rest; the tick draws itself in 400 ms. The jump between the chat and the board is the recorder's, not the page's.

**07 Best basket.** Waits until it is on screen. Rises 16 px with a bloom (400 and 900 ms); the total rolls (700 ms); the need-by line, then
the deliveries draw left to right (400 ms, 90 ms apart); the saving pops last on the spring. The baskets stack in 70 ms apart.

**08 Hand-off.** One 250 ms cross-fade from the shop's front to "Your cart"; its lines settle 40 ms apart on the 500 ms spring and the
free-delivery bar fills (400 ms). Not a View Transition between the pages: browsers allow those only inside one site, in one tab.

**09 Receipts.** Lines print 80 ms apart, 6 px, 180 ms each (two beats, so it reads as printing); CornerNet's starts 480 ms after the old
way's on a desktop, and its stamp lands last on the spring. Pointing at a line lights its match softly (180 ms).

**10 Shop cart.** Add folds to the stepper's width on the spring (400 ms); the picture arcs to the cart (620 ms) and the count bumps
1, 1.15, 1 (260 ms). The free-delivery bar fills from where you last saw it (400 ms) and pulses once at the end (700 ms).

**11 Order.** The confirmation prints a line at a time (180 ms each, 80 ms apart, about 1.2 s at most), then the stamp lands on the spring.

**12 Voice.** The waveform follows real loudness (here a test tone, and a stand-in for the speech service: no real voice is shown).
Words fade in (260 ms), then travel into their chips (420 ms, 40 ms apart) before the items fly to their shops. The phone take is a desktop browser at phone width: a real phone shows the red dot, not the waveform.

**13 Craft details** (desktop only, with a drawn pointer; `13-craft` is CornerNet, `13-craft-shop` is Green Leaf). Buttons lift 1 px on
a shadow (120 ms) and press to 0.98 (100 ms); focus rings ease in from 4 px out (150 ms); the theme is one 300 ms cross-fade; the clock's
new time drops 6 px into place (260 ms) and its dot follows 80 ms later; a card's picture leans up to 3 px towards the pointer.

Takes 02 and 03 are from the v2 work and have not changed (sections now rise 8 px instead of 12).
