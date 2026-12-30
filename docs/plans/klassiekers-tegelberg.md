# Mahjong (first called Tegelberg): the tile-matching patience (29 Dec 2026)

**Update, Mark's mail of 29 Dec 2026 (23:30–23:53 CET):** "Noem mahjong gewoon Mahjong aub ... Maar mahjong voor
Cortibo moet meer tiles zijn? Mag beide live." So the game is shown as **Mahjong** in all five languages (tile,
title, how-to; the store texts in the go-live PR); the id, the flag, the page path `/klassiek/tegelberg/` and the saved keys stay
`tegelberg` (as Verdubbel kept `tweeling`). And the piles grew: Makkelijk 72 tiles, Normaal 104 to 120, Moeilijk the
full pile of **144**, every one of 36 faces four times, as in the classic patience. The sections below describe the
game as it is now.

Mark asked three times (17 Dec in the queue, 21 Dec, and in chat on 29 Dec 2026: "volgens mij had ik het al een
keer gevraagd, maar mahjong voor cortibo?"). The design round of 22 Dec dropped the classic game as "too close to an
existing game" and drew Glazuur instead ([new-games-2026-12.md](new-games-2026-12.md), card 5). Mark clearly wants
the classic game itself. Its rules (a layered pile, pairs of equal tiles, a tile is free when nothing lies on it and
one long side is open) are an old public-domain patience, like solitaire or sudoku. What must be ours is everything
else: the name, the layouts, the tile drawings, the wording. No product is named or imitated anywhere.

Flag `tegelberg` = `'preview'` (previews and localhost only) until Mark's word. Section **Klassiekers** (the classic
patience games live there: Schenken, Verdubbel, Legpuzzel, Schuifpuzzel); not Logica (no deduction) nor Kijken (not
a perception test).

## Rules

- Tap a free tile, then a free tile with the same face: both go. Clear the pile.
- **Free**: no tile lies on it, not even partly, and its left or its right side is open (no tile of the same layer
  touches that side). Held tiles have a darker face and a paler drawing; the free ones stand out without a colour
  meaning anything, and a screen reader hears "vrij" or "ligt vast".
- A held tile tapped says why ("er ligt iets op, of hij zit links en rechts klem"). Two unequal tiles: the second
  becomes the pick, with one calm line.

## Levels

| | Tiles | Layers | Faces | Layouts |
|---|---|---|---|---|
| Makkelijk (free, endless) | 72 | 2–3 | each of the 36 faces **once** (one pair) | Heuvel, Brug, Bloem |
| Normaal (full version) | 104–120 | 3–4 | 26–30 faces, four of each; the harder of two deals | Golf (116), Toren (120), Poort (104) |
| Moeilijk (full version) | 144 | 3–4 | all 36 faces, four of each (the full pile); the hardest of six deals | Muur, Piramide, Krater |

Every layout is a height map of at most eight by eight whole tiles (`tegelberg.js` `layersOf`: one digit per tile,
how many lie stacked there). The pile of 144 fits that square by standing two to four high, the way the classic
pyramid stands five high; a wider layout of fifteen across would leave a 390 px phone with tiles of 24 px.

**The levels play apart.** Layouts alone barely change how forgiving a pile is. So a Normaal seed tries two deals
and a Moeilijk seed six, and keeps the one that ten random games clear least often (`randomWins`, the same in every
browser, counted incrementally: a tile taken away only changes its neighbours). Measured over 40 deals per layout:
random play clears Normaal 48–53% (Golf 53, Toren 48, Poort 48) and Moeilijk 21–30% (Muur 30, Piramide 21,
Krater 22). A Moeilijk deal of 144 takes 20–40 ms on a laptop under load. The test checks the two levels stay at
least 15 points apart.

**Makkelijk can never get stuck.** With one pair per face, any order of legal moves wins: taking tiles away only
frees others, so the first pair of the deal's own solution that is still on the table is always free (both tiles
were free when the solution took them, with more tiles around). Tested over 1,500 random games. That is the free,
endless level: calm, never a dead end. Normaal and Moeilijk deal four of a face as the traditional set does, so
which two of four you take matters, and a pile can run dry.

## Every deal solvable

A deal is built **backwards**: from the full layout, take two free places at a time (a little weighted towards
tiles that hold others in, so the last tiles are seldom two on top of each other) until none are left; give each
pair one face. That order is a solution. `tests/unit/tegelberg.test.mjs` replays it for 3,000 Makkelijk, 1,500
Normaal and 1,000 Moeilijk deals with a free rule of its own (written from the places alone, not the module's), and
checks that every Normaal and Moeilijk deal holds each face exactly four times (Moeilijk all 36).

## Hint, Ongedaan, Schud

- **Hint**: a search from the current table in a worker (`tegelberg-worker.js`) with a budget of 12,000 positions,
  so a big pile never stalls the screen. First playouts over a third of the budget: games played to the end with
  sense and a little chance (safe moves first, otherwise a pair that frees many tiles, more often than one that
  frees few); on a solvable big pile one of them soon clears it. Then a depth-first search with the rest (the last
  two of a face both free, or all four free, are taken without branching; the last two of a face with one under the
  other is a dead end): on a small table it goes through every way and can prove one is stuck ('stuck' comes only
  from it). On a pile of 144 the depth-first search alone found a way from the start for only half of the Piramide
  deals; now every one (20 of 20 per layout, 5 to 16 ms on a laptop). Review (Opus, PR #132): correctness 9, overall
  8.5, no HIGH or MEDIUM; its LOW points fixed (playouts first so the search keeps two thirds for its proof, the
  star's ring off the tile's edge, a save that no longer fits starts the hardest deal, stale comments). The hint is the
  first move of a way to clear the pile; when the search proves there is none, the hint still shows a pair and says
  so ("zo wordt de berg niet leeg: schud, of maak zetten ongedaan"). Counted in the end card.
- **Ongedaan**: unlimited (400 kept), shuffles too.
- **Schud**: the tiles left are dealt again over the same places, built backwards the same way, so the result can
  be cleared. Sometimes the places themselves cannot be cleared in pairs any more (play left two tiles on top of each
  other: about one in seven stuck games, measured over 3,000 random games); then Schud first takes back the last pairs, as few as needed, and
  says how many. Tested over 600 stuck games. When no free pair is left, the status says so and Schud becomes the
  primary button. Counted in the end card.

## Tiles (our own drawings)

36 faces, drawn in SVG for a 100 x 130 box (`tegelberg-faces.js`), inspired by the traditional set but plain enough
to read at 40 px:

- **Stippen** 1–9: rings with a dot, blue, in dice-like arrangements.
- **Stokjes** 1–9: upright sticks with a knot, green (the 5, 7 and 9 carry one red stick).
- **Cijfers** 1–9: a large numeral in red with a brush stroke (instead of characters most players cannot read).
- **Winden**: four bold arrows pointing north, east, south, west (no letters, so no language).
- **Zon, Blad, Raam, Maan, Ster**: a red sun, a green leaf, a blue double frame, a blue crescent with a spark, a dark
  star in a ring (Maan and Ster since the full pile of 144: 36 faces, four of each).

Every face differs by shape and count, never by colour alone (the colours only repeat the suit), so a colour-blind
player loses nothing. The pigments have 3:1 or more on a free and a held face, light and dark
(`tests/unit/zirabo-style.test.mjs`). No flowers or seasons (any-flower-matches-any-flower is one more rule to
explain); a question for Mark.

## Screen

- Layouts at most eight tiles across and eight down (the pile of 144 too), every layer on whole tiles (a tile on top covers the one under
  it fully, so no drawing is ever half hidden), and no cliffs: a visible tile never has a stack two layers higher just
  right of it, under it or diagonally right under it (each layer up is drawn a tenth of a tile up and to the left, so
  such a stack would cover part of its drawing). A higher tile casts a longer, softer shade, so height reads. On a 390 px phone the tiles are about 40 px wide; the board takes
  the stage at the layout's own shape. Each layer up moves a side's width up and to the left, with a soft shade.
- The picked tile rises a little with an outline in the game's colour; a hint draws a dashed ring; a pair fades out
  in 0.22 s (not under reduced motion). Nothing blinks.
- Keys: one free tile is in the Tab order (the last one focused), the arrows walk to the nearest free tile that way,
  Enter picks, Escape drops the pick, Ctrl+Z undoes. A screen reader hears each visible tile with its state, row and
  column ("5 stippen, vrij, rij 2, kolom 3"); tiles with another on them are hidden from it. A hint that the search
  could not confirm in its budget says so; a hint asked about an older table (a move came first) is dropped.
- No clock unless the player turns it on; a tally (solved, and solved without hint or shuffle) only with
  Voortgang, on this device only (`kijken.js`).

## Review

Independent reviews (Opus and agy) on fun, clarity, correctness and accessibility. Round 1: Opus 7.5, agy 7.5. Fixed
after it: hints raced with moves (an answer about an older table, or two answers counted), Schud was off with two
stacked tiles left, the offset hid parts of tiles next to tall stacks (cliffs), held tiles' drawings under 3:1,
every free tile a Tab stop, covered tiles read out, double announcements, layout names untranslated, Moeilijk no
harder than Normaal, saves checked per tile left and by layout. Round 2: **Opus 8** (fun 7.5, clarity 8.5,
correctness 8.5, accessibility 8) and **agy 8.5** (fun 8.5, clarity 8.5, correctness 8.5, accessibility 8), no HIGH or
MEDIUM left; their LOW points fixed after it (a kept game rebuilds only its kept deal, the hint fallback on the latest
table, a pick kept when a hint comes, the layer in a tile's name, no Tab stop on held or covered tiles, the end card's
peek gone on an empty table). Open, for later: Golf plays easier than Toren within Normaal (random play 75% against
51%).
