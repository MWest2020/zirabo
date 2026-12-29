# Lichtspoor: tap the trail of light again (design note, 29 Dec 2026)

Flag `lichtspoor` (`preview`). Tile in a new home section **Onthouden**. Mark's mail of 29 Dec 2026 ("Laten we die
Testora-achtige apps aanpakken"; the second slice of the proposal in
`~/.local/state/experiments/cortibo-testora/voorstel-nl.md`, puzzle 8, default yes, preview only). Our own boards
and trails; no item, board layout or norm table of any test.

## What the player sees

- A square board of calm tiles, nudged off a grid (each tile in its own cell of 4 × 4 or 5 × 5, moved up to a
  tenth of a cell, every row and column used), so the board is irregular as Corsi's was and no two rounds have the
  same board. Over the board one line: "4 vakjes · vooruit" (and "· tweede kans" on a second try).
- **Start** shows the trail: after a pause of 0.8 s the tiles light up one by one, each for 0.7 s, one a second.
  Lit is the game's colour with a ring and a white (dark, in dark mode) dot in the middle: the dot and the ring
  tell a lit tile without colour. The light comes and goes in a fade of 0.18 s. While it shows, the tiles cannot be
  tapped and a screen reader hears each tile's name ("vakje 4", an assertive live region).
- Then the player taps the tiles again. **Vooruit**: in the same order. **Achterstevoren**: from the last to the
  first. Each tap shows its number on the tile. **Wis** (or tapping the last tile again, or Backspace) takes the
  last tap back; **Klaar** (or Enter) checks once all are tapped. Keys 1–9 tap the tiles in reading order on the
  board of nine; every tile is a button in the tab order on every board.
- Right: "Goed! Nu 5 vakjes." A miss: the trail's order stands on the board in numbers (a tile tapped at its right
  place ringed in the good colour; one missed dashed in the game's colour; a tap that was no part of the trail a
  dashed cross in the bad colour), and "Nog een kans met 4 vakjes." (the numbers show the order to tap, so the
  reversed order in Achterstevoren). A second miss in a row ends the round, as does the longest length right.
  **Volgende** shows the next trail at once (the player sets the pace; it waits 0.4 s after Klaar, so a double tap
  never skips the verdict); **Uitslag** the card. A tap on the tile just tapped within 0.3 s is a bounce, not a
  tap back. After an answer the tiles stay in the tab order, so their names (the right order) can be read.
- The card: "Ronde klaar", the longest trail ("Langste spoor: 6 vakjes"), the tries right ("4 van 6"), the time
  only with the clock on, a line in words ("Je tikte een spoor van 6 vakjes na."); the tick medal only when some
  trail was right. With **Voortgang** on, one more row on the card: "Langste op dit toestel: 7 vakjes"
  (turned on after a round, that round counts too). The method stands under the board, not on the card (on a
  360 px phone the card has no room for it). Nothing about a brain, an age, an IQ or other players.
- A trail shown while the player looks away (the menu, the how-to card, another app) stops and shows again from
  the start; a reload goes back to the start of the try it was in (the round so far is kept, per order).

## The rules

| Level | Board | First length | Longest |
|---|---|---|---|
| Makkelijk (free, endless) | 9 tiles on 4 × 4 | 2 | 9 |
| Normaal | 12 tiles on 4 × 4 | 3 | 10 |
| Moeilijk | 16 tiles on 5 × 5 | 4 | 12 |

The order (**Vooruit** or **Achterstevoren**) is a switch beside the levels (in the menu while playing), on every
level, kept per device like Schijn's Kies/Schuif. A trail never uses a tile twice and is never a plain run in
reading order or its reverse (with three tiles or more), and a second chance is never the trail just shown in
numbers. Each order has trails of its own (the mode is in the seed), so Achterstevoren after Vooruit on the same
board shows no trail seen before. After a right answer the trail is one tile longer; after a
miss the same length once more; a second miss in a row ends the round. So a round never lasts more than two tries
per length.

**Why a new section Onthouden (question 3 of the brief).** The proposal names four areas (Kijken, Ruimte,
Patronen, Onthouden) and the Oefenplan will let the player pick areas; Lichtspoor is the first game of
Onthouden, and "Wat is er anders" (proposal, puzzle 9) is the second. Put in Kijken it would make that section mean
two things (seeing and remembering) and would have to move again when the Oefenplan comes. A section with one
tile looks thin on the home for now (one tile on a phone's row of two), but only on the previews: with the flag
off the section is empty and hidden (`layoutHome`), so cortibo.nl does not change. Reeksen goes in Logica.

## Exactly one right answer

`lichtspoor.js isRight(seq, mode, taps)`: the taps must equal the trail (Vooruit) or the trail reversed
(Achterstevoren), tile for tile. Because a trail never uses a tile twice, its reverse is never the same tapping,
so in each order exactly one tapping is right. `tests/unit/lichtspoor.test.mjs` checks, over 600 seeds per level
and every length: the trail's length, no tile twice, no plain run, the same seed the same trail; the board (the
right number of tiles, all inside, a gap of at least a tenth of a cell between any two, every row and column used,
reading order, at least 43 px a tile on the 304 px board of a 360 px phone held upright, measured (on its side Moeilijk's tiles are 36 px); WCAG 2.5.8 asks 24 px);
the length rule (grow, second try, end); that every tile starts a trail now and then; the trails per order and
the second chance.

## Flashing

One tile at a time, on for 0.7 s and off for 0.3 s: one change of light each way a second on a tile that covers
under 2 % of a phone's screen, far under WCAG 2.3.1's three flashes a second (and under its area threshold). The
lit tile is the game's colour mixed with the surface (72 %), not white. No `@keyframes` in `lichtspoor.css` (the
unit test checks it); under reduced motion the fade is left out (klassiek.css), the light is not. Measured on the
preview with the cortibo-prod-flash tools (390 px light and 1280 px dark), see the mail of the slice.

## Accessibility

Every tile is a button named "vakje 4" (with "getikt als 2" while tapping, and "nummer 3 van het spoor" or
"hoorde niet bij het spoor" afterwards); the trail is said tile by tile for a screen reader; focus rings on every
tile; Wis, Klaar and Start at 44 px or more; the colours of the game (`--z-trail`, indigo) checked at 4.5 : 1 for
text and 3 : 1 for lines in light and dark (`tests/unit/zirabo-style.test.mjs`); the right/missed/out-of-turn
marks differ in line (solid, dashed) and sign (number, cross), not in colour alone.

## Methode en bronnen

Mark, mail 29 Dec 2026 13:06 CET: "waar het kan, beroepen op open standaarden en bewezen methodiek". Lichtspoor
uses the paradigm, never a published board or sequence set, and gives no norm or score for anything but the round
itself. After the first answer one line under the board names it: "Blokjes nawijzen, naar de Corsi-taak (Corsi,
1972; Kessels e.a., 2000); achterstevoren naar Kessels e.a. (2008). Eigen borden." ("naar": our variant, see
below.)

- **The task.** Corsi, P. M. (1972). *Human memory and the medial temporal region of the brain* (Doctoral
  dissertation). McGill University, Montreal. Nine blocks on a board; the examiner taps a sequence, the person
  taps it back; the sequence grows.
- **Its standard form.** Kessels, R. P. C., van Zandvoort, M. J. E., Postma, A., Kappelle, L. J., & de Haan, E. H.
  F. (2000). The Corsi Block-Tapping Task: Standardization and normative data. *Applied Neuropsychology, 7*(4),
  252–258. https://doi.org/10.1207/S15324826AN0704_8. Their norms are not used (they hold for their board and their
  administration, not for ours).
- **Backwards.** Kessels, R. P. C., van den Berg, E., Ruis, C., & Brands, A. M. A. (2008). The backward span of the
  Corsi Block-Tapping Task and its association with the WAIS-III Digit Span. *Assessment, 15*(4), 426–434.
  https://doi.org/10.1177/1073191108315611.
- **Pace and the second try.** One block a second and two tries at a length (the round over when both miss) are the
  common way the task is given; I did not read them in the full text of Kessels et al. (2000), so the page does not
  attribute them to it. Our variant moves on after the first right try (no second try at a length already right),
  which keeps a round short.

## Progress (opt-in)

The longest trail per level and order (`span:lichtspoor`, `{ "makkelijk:vooruit": 6, ... }`) is kept only while
the player keeps progress (the shared switch "Voortgang", `kijken.js`; off by default, this device only); turning it
off forgets it with the other games' tallies. Off, the card says only this round.

The answers of the round in progress (and the taps of its last try) are kept per puzzle, as in every Cortibo game,
so a reload resumes it; that is the game's state, not progress, and it is never sent anywhere.

## Reviews

Round 1 (29 Dec 2026), independent Opus and agy reviews of the code and the running page: Opus 7 (fun 7, clarity
7, correctness 7, accessibility 6), agy 7 (fun 8, clarity 7, correctness 7, accessibility 7). Fixed after it: the
keys 1–9 then Enter took the last tap back (focus moved back to the tile); the kept best line hid behind the end card,
and turning Voortgang on after a round did not count it; a double tap on Klaar skipped the verdict; a phone on its
side hid the line that says what to do; KISS's equal-width tool row; the clock started on a tab switch before Start
(shell.js stopwatch: only once a game started it, and not while the menu is open); the medal for a round with
nothing right; the method line ran off the card; the 44 px claim (now 43 px, measured board); both orders showed
the same trails; a second chance could repeat the trail just shown; Volgende then Start (now Volgende shows the
trail); bounces; the wording of "De nummers tonen de goede volgorde", the how-to (two misses in a row), and "naar"
in the method line.
