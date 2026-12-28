# Cortibo design review (28 Dec 2026)

Mark, 17 Dec 2026: Cortibo's pages kept coming back sloppy next to Bazibo; he asked for a design pass by
the Fable model, reviewed by Opus and agy. This note is that pass: what was looked at, the ten things that
most hold the look back, a token proposal, before and after pictures, the three fixes that were built, and
what the two reviewers said. Bazibo is the bar for finish, not a model to copy: Cortibo stays calm paper,
dark ink, a serif and one colour per puzzle.

- **Looked at:** cortibo.nl (production, deployment `01201e10`, 26 Dec) and `main` at `7929e62` served
  locally, which is what a preview shows (localhost counts as a preview host, so Logigram and Raadsel are
  open). The newest branch preview on Pages at the time (`feat-taal-woorden`, 26 Dec 02:59) was older than
  production, so `main` was the newer and better subject. The fixes below are on the branch preview
  `design-review-2026-12.honeybomb.pages.dev`.
- **Pages:** home, Instellingen, Honeybomb, Backgammon, Kluis, Sudoku, Woordzoeker, Schaak, Kruiswoord,
  Rekenpuzzel, Logigram, Raadsel; at 390×844 and 1280×800; Dutch, and home, Instellingen, Backgammon and
  Kluis in German, French and Spanish; the dark theme on four pages; the how-to card.
- **Measured, not only looked at:** a script read every page at 390×844 for the computed size and weight
  of every visible text, every control smaller than 44px, and where the board's panel stands. The numbers
  below come from that run.
- **Pictures:** [design-review-2026-12-before-after.png](design-review-2026-12-before-after.png) (the three
  fixes, before and after) and `design/design-review-2026-12/tokens.html` (the token proposal drawn with
  the real `zirabo.css`; serve the repository from its root to open it).

## What is already good

Said first, because the list below is long and the base is not bad: the paper and ink are calm and every
text pair is far above AA (ink on paper 15.5:1); the drawn tiles on the home are the best thing Cortibo
has and are unlike anything of Bazibo's; raised controls and the framed board are one consistent idea; a
wide screen puts the board left and the controls in a rail, and that works on every game looked at; the
German, French and Spanish pages hold their layout (long names such as "Adivina la palabra" wrap inside
their tile). What is left is finish and consistency, not a wrong direction.

## The ten issues, by impact

1. **The board starts somewhere else in every game (rhythm).** On a 390×844 phone the gap between the
   header and the board's panel is 12px in Backgammon, 18 in Kluis, 36 in Woordraden, 71 in Rekenpuzzel,
   88 in Sudoku, 101 in Woordzoeker, 120 in Dammen, 152 in Sterren and Schuifpuzzel, 224 in Verdubbel.
   The panel is centred in whatever room is left, so a small board floats between two holes (Schaak: 90px
   above, 130px below). Going from game to game the eye never finds the board in the same place; this is
   the largest reason the games read as separate pages and not one product. *Not built: it moves every
   board, see question 1.*
2. **The home on a phone: a hole in every section, and a long way down.** Two tiles a row and sections of
   5, 7, 5 and 3 puzzles: every section ended in one tile beside an empty half row (in Dutch; a
   language that hides a game can make a section even). Twenty tiles made the
   page 2812px, more than three screens. The tagline stood in a white pill that looked like a button and
   did nothing. *Built (fix 1).*
3. **No type scale.** Across 22 pages at 390px the text a player sees has 28 different computed sizes
   between 9 and 44px (among them 13.6, 15.2, 15.5, 16.8, 17.6, 18.4, 19.2, 19.4, 20.5, 20.8, 21.6, 21.8)
   and six weights (400, 600, 650, 700, 750, 800). The floor of 15px from the KISS pass is broken where
   it matters: the labels under the tool icons of Logigram and Raadsel are 11.5px; Logigram's row and
   column names, which you read to play, are 13px; Backgammon's status sentence and "pips", and "aan zet"
   in Dammen and Schaak, are 14px; Woordraden's "Raad" key is 13.6px; the six languages in Instellingen
   were 14px. (Kruiswoord's 9px clue numbers and Schaak's 12px coordinates are captions on a board and
   fine.) Almost everything is 600 or heavier, so weight no longer tells what matters.
   *Partly built: the scale exists as tokens and Instellingen uses it (fix 3); the games move over one by
   one.*
4. **On a narrow phone a game has no name and a stray mark.** At 400px and narrower the header is back,
   a 30px mark, the time, "?" and the menu. The mark stood small and unframed beside 48px buttons and read
   as something left behind. Honeybomb's header is a third kind: a name, an NL/EN switch, no time pill and
   no menu. *Built for the mark (fix 2); Honeybomb's header is not touched.*
5. **Controls under 44px.** Instellingen's segments were 38px high (the track is 46, its padding takes 8).
   Honeybomb's level and language segments are 40px high and "NL"/"EN" 34px wide. Inline links in Over
   Cortibo are 19px high. Board squares are smaller by nature (Sudoku 37px, Kruiswoord 34, Logigram 31 at
   390px) and that is accepted for a nine-wide grid, but Logigram's 31px is the one to watch.
   *Built for Instellingen (fix 3).*
6. **A control that cannot be pressed looks broken, not resting.** Disabled is a lowered opacity, .45 on
   most buttons (.55 and .6 in a few places): 2.9:1 for the icon on the light surface at .45, and the button keeps its raised edge at half strength.
   Backgammon opens with three such ghosts in a row of five; Kluis's "Probeer" and Raadsel's "Kies" become
   a grey slab as heavy as the main button. *Proposal in the token page: sunk and flat like a cell that
   only tells, the icon in `--z-line-strong` (4.4:1).*
7. **Raadsel and Logigram on a phone (both still preview).** Raadsel's story panel scrolls inside itself:
   the question is cut by the panel's edge and all four answers are out of sight, with only a faint shade at the
   panel's foot to say there is more, while the main button waits greyed out. Logigram's clue drawer cuts the third clue
   mid-line. Both are fine at 1280px. *Not built: these are layout changes inside a game and belong in the
   games' own go-live review.*
8. **Small rows that wrap raggedly.** Kluis's legend breaks into two items and one centred under them.
   Backgammon's status sentence is squeezed onto two lines between the two pip pills. A status line sits
   above the controls in most games, between pills in Backgammon, inside the panel in Schaak.
9. **The dark theme loses the raised look.** The pressed edge is `#07080c` on a `#13161d` page: 1.11:1, so
   buttons and panels are flat there and only the hairline (`--z-rim`) holds them. Backgammon's dark
   checkers stand on a dark board by a 1px ring alone. Text contrast is fine (15.8:1, soft 10.6:1).
10. **Motion and waiting have no system.** Presses take .08s, tiles .1s, switches .12s, each written where
    it is used; there are no shared durations or easings. The how-to card, the menu sheet and a page itself
    appear at once, while the end card fades and pops. In German, French and Spanish the whole page is
    hidden (`html[data-lang-wait]`) until the language table is in: a blank paper page instead of the
    page's frame. Honeybomb's start card stands over a blurred comb with 195px of nothing under it.
    Reduced motion is respected throughout (15 blocks), which is good.

## Token proposal

The spacing scale, the five radii and the depth tokens of 17 Dec stand; this adds what was missing.
Drawn in `design/design-review-2026-12/tokens.html`.

| Kind | Tokens | Rule |
|---|---|---|
| Type size | `--z-text-xs` 13, `-s` 15, `-m` 17, `-l` 20, `-xl` 24, `-2xl` 35 | six sizes instead of twenty-eight; 15 is the floor for anything pressed or read in play, 13 only for captions that label a board (axes, coordinates, "AANWIJZINGEN"); board letters stay a share of their square |
| Type weight | `--z-weight-text` 400, `-control` 600, `-board` 700, `-display` 650 (serif) | 400 for sentences, 600 for controls and the line you act on, 700 for digits and letters on a board; 750 and 800 go |
| Spacing | `--z-space-1..6` 4, 8, 12, 16, 24, 32, and `--z-space-7` 48 (proposed, not in the stylesheet yet) | 48 for the room between a board and its controls on a tall phone |
| Radii | 8 cells and keys, 12 segments, 16 buttons, 22 panels and cards, 28 dialogs | the home's tiles use 26 today: move them to 28 |
| Tap target | `--z-tap` 44px | nothing pressed is lower, except a square of a board |
| Elevation | 0 sunk (`inset 0 1px 2px rim`), 1 raised (`--z-raised`), 2 panel (rim, edge, a long soft shade), 3 floating (dialogs and sheets: shade only) | four levels and nothing between; a thing that only tells is level 0 |
| Motion (proposal) | `--z-dur-press` 80ms, `--z-dur-move` 160ms, `--z-dur-enter` 240ms; `--z-ease` `cubic-bezier(.2, .8, .2, 1)` | press: buttons and tiles; move: switches, pieces; enter: cards, sheets, the end card |

Colours stay as they are; the measured contrast in the light theme (dark in brackets):

| Pair | Ratio | Use |
|---|---|---|
| ink `#151927` on paper `#f4f1ea` | 15.5:1 (15.8) | text |
| ink on surface `#fffdf8` | 17.2:1 (14.2) | text on cards and buttons |
| ink-soft `#3d4353` on paper | 8.8:1 (10.6) | quiet text |
| ink-soft on surface-2 `#e5dfd0` | 7.4:1 (7.6) | text in tracks and quiet cells |
| line-strong `#6b6558` on paper | 5.1:1 (6.0) | the weakest text allowed; borders that must be seen |
| line-strong on surface-2 | 4.4:1 (4.3) | the proposed disabled icon (above the 3:1 an icon needs) |
| focus `#2f5fd0` on paper | 5.1:1 (8.5) | focus ring |
| good `#1d6a44`, bad `#b3261e` on surface | 6.5:1, 6.4:1 (8.8, 7.1) | right and wrong |
| line `#cbc3b0` on paper | 1.55:1 (2.0) | decoration only, never the only sign of a control |
| surface on paper | 1.11:1 (1.11) | a card needs its edge or rim to be seen |
| pressed edge `#cdc4b0` on paper | 1.54:1 (dark `#07080c`: 1.11) | the dark edge is invisible: issue 9 |
| disabled today (ink at .45 on surface) | 2.9:1 (4.0) | under 3:1 in the light theme: issue 6 |

## Built: three fixes

All three are CSS only, in the last section of `public/css/klassiek.css`, with the tokens in
`public/css/zirabo.css`. No markup, script or text changed, so nothing about how a game plays can differ.

1. **Home.** On a phone a section's last odd tile lies across the row, its picture on the left and its
   name beside it, so no section ends beside a hole (counted over the tiles that show, with
   `:nth-child(odd of :not([hidden]))`; a browser without that selector shows the home as before). The
   tagline is a line of text (on every screen). A wide screen still ends a section with tiles beside
   empty columns (four a row); that is left as it is. With all twenty tiles the page went from 2812px to 2512px.
2. **A game's header on a narrow phone.** The mark stands on a round plate in the puzzle's soft colour:
   round, flat and smaller than the buttons (40px against 48), so it reads as "this is Kluis" and neither
   as a stray icon nor as one more button.
3. **Instellingen.** Every segment is 44px high (was 38px); the six languages stand two to a row on a
   phone and three from 480px, at 15px (was 14px).

Checked locally in Chromium with `tests/e2e/layout.spec.mjs` (nothing off screen, spilling or cut off;
rows aligned) on the touched pages at every size, `tests/e2e/kiss.spec.mjs`, `talen.spec.mjs` and
`english.spec.mjs`, and the unit tests; CI runs the whole suite in five browsers.

## What the reviewers said

Both were given the same before and after shots and asked for one score out of ten for finish, with
Bazibo's home and Schenken as the reference for a ten in craft.

| Reviewer | Before | After | Verdict on the three fixes |
|---|---|---|---|
| Opus (read the shots, the diff and this note) | 7.0 | 7.3 | home better, header mark slightly better, Instellingen better for touch and neutral to the eye; nothing to block |
| agy (Gemini; the shots only) | 6.5 | 6.8 | home better, header mark neutral, Instellingen better; nothing to block in the three fixes |

Both give the pass +0.3: three small fixes are a small step, and the score says so. The larger steps are
in "Next".

**Taken from the reviews, after they scored** (so the scores are for the version before these):

- Both read the header's mark, then a square plate as high as the buttons, as one more button. It is now
  round, flat and 40px.
- Opus: the wide tile's name was bigger than the other tiles' names and as big as a section heading; it now
  has the same size as every tile. A 17px tagline for wide screens never applied (the KISS rule of 15px
  wins) and is gone; a rule that set Instellingen's segments to the 15px they already had is gone.
- Opus, on this note: "opacity .45 everywhere" was too broad (.55 and .6 exist), "every section ended in
  one tile" holds for Dutch only, Raadsel does have a faint shade at the foot of its panel, and
  `--z-space-7` is a proposal, not in the stylesheet. All four corrected above.

**Where they differ from the ranking above:**

- Both put Raadsel and Logigram on a phone (issue 7) first: answers out of sight is a fault in use, not
  in finish. It stands at 7 here only because neither game is live; it must be done before either is.
  agy would block a release on it.
- Opus puts the disabled look (issue 6) third and the type scale fourth.
- agy saw one thing this review missed: on the Spanish home the pictures on the tiles still spell Dutch
  words (ZOEK, ZON, OVER and OEVER). The same holds for German, French and English. The pictures are
  drawings, not text that is translated; whether they should follow the language is question 3.
- agy also names Schaak's file letters under the white pieces' feet, and Backgammon's dark checkers in the
  dark theme (issue 9).

## Next, in this order

1. The board's place on a phone (issue 1), after Mark's answer to question 1.
2. The type scale in the games (issue 3): the tool labels and Logigram's names to 15px, weights to three; one game per PR.
3. The disabled look (issue 6) and the dark edge (issue 9): two token changes, every page changes a little,
   so with a full set of shots.
4. Raadsel and Logigram on a phone (issue 7): before either goes live, whatever its place in this list.
5. Motion tokens and the waiting state (issue 10).

## Questions for Mark

1. **The board in one place on a phone?** Default: yes, as a separate PR with shots of every game: the
   panel stands a fixed 16px under the header and the spare room goes between the board and its controls.
2. **Six languages two to a row in Instellingen** (taller, calmer) or back to three to a row? Default: two.
3. **The words in the tiles' pictures** (ZOEK, ZON, OVER and OEVER) are Dutch in every language. Draw
   them per language? Default: yes, with the next change to the home, for the four tiles of words only.
