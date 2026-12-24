# New games for Cortibo: the design round (22 Dec 2026)

Mark, 22 Dec 2026: "pick up all open work". Earlier asks (16, 17 and 21 Dec; the queue in
[status-2026-12.md](../reference/status-2026-12.md)): schaken, dammen, backgammon, mahjong (own tiles, own
name; mahjong solitaire itself was judged "too close"), logic riddles, kakuro, futoshiki, codebreaker,
anagrams, bagh-chal. His rule for big new things: **designs first**. So this note builds nothing: one design
card per game, a mockup of each at 390 and 1280 in Cortibo's own design system, a build order, and a fix
design for the phone on its side. Nothing here goes live; every game would come behind its own flag
(`preview` first), as every game before it.

- **Mockups:** `design/new-games-2026-12/<id>.html` (static, styled with the real `zirabo.css` and
  `klassiek.css`, so they use the platform's own header, panel, switch and rail), drawn by the Fable model.
  Contact sheet: [new-games-2026-12.png](new-games-2026-12.png) (every mockup at 390x844 and 1280x800, the
  home with a Bordspellen section, the landscape fix at 640x360 and 844x390). The single shots are not
  committed (6 MB); `shots-a.mjs`, `shots-b.mjs` and `landscape-proof.mjs` in that folder write them to
  `design/new-games-2026-12/shots/` again (with `public/` served on :8811 and the worktree on :8812), and
  `sheet.mjs` draws the sheet. Each mockup opened with `#tegel` shows its home tile.
- **Critic:** agy (Gemini), on the concepts and on the contact sheet; what was taken is under
  [Review](#review).
- **Concepts, not copies:** every game below has our own name (or a generic one: schaak, dammen,
  backgammon, bagh-chal), our own pieces and our own look; no other product's name, art, layout or wording.

## The same for every game

- **Free and full** (the rule of every Cortibo game, `needsUnlock`): the easiest level free, new puzzles as
  often as you like; every other level in the full version (€1 once, or a Bazibo code). Board games: the
  easiest computer level free, on every board and side; the stronger computers in the full version. No
  puzzle of the day (KISS step 2), no archive for board games.
- **Made on the device** from a seed (`rng.js`), offline (`sw.js`), zero tracking. Computer players in a
  worker with a budget of positions and a time limit, so a slow phone never stalls (Bazibo's `think.js`).
- **NL and EN** for every text; word content in both languages (Groeiwoord, Speurwerk).
- **One look:** the shared header, level switch, framed panel, status line, tool row and the wide rail;
  the shared end card (`endcard.js`) and a how-to card with the game's own drawing (`art.js`).
- **Done means** (as in [more-games.md](more-games.md)): unit tests for rules, generator and uniqueness,
  e2e that plays to the end card on desktop and touch, layout and both-language tests, contrast tests for
  the new colours, docs, a roadmap item with evidence, an independent review, every check green.

## The cards

Effort is agent work for the whole "done" above, with what Cortibo and Bazibo already have:
**S** about a day, **M** two to three days, **L** four or more.

**Colours chosen** (light; each mockup carries a dark proposal, not yet checked): schaak `#8f2536`,
dammen `#3f7a26`, backgammon `#783383`, baghchal `#846800`, glazuur `#1c40a6` (glazes cobalt `#1c40a6`,
celadon `#2c7f63`, ochre `#a96a10`), speurwerk `#0f7868`, rekenpuzzel `#5d4ac7`, trapjes `#4b7a1c`, kluis
`#47677a`, groeiwoord `#c2560e`; each with a soft, an ink and white on the strong one, every pair AA by a
script (not yet by `tests/unit/zirabo-style.test.mjs`, which they join when built).

### 1. Schaak · EN Chess · `schaak`

- **Rules (our words):** two players, sixteen pieces each, on 8x8; the full laws: castling, taking in
  passing, promotion (a choice of piece), check, mate, stalemate, and the automatic draws (threefold
  repetition, fifty moves, too little material). You play white or black against the computer.
- **Levels:** Makkelijk (free), Normaal, Sterk, Meester (full version). For adults Bazibo's easy level is
  too weak (mostly random), so Makkelijk becomes a short search with some noise.
- **Engine:** **reuse Bazibo's own engine** (`~/bazibo/web/games/schaak/rules.js`, `ai.js`, `ai-worker.js`;
  MIT, same maker, tested): alpha-beta with quiescence, iterative deepening up to 6 plies, move ordering,
  in a worker. Makkelijk = 2 plies with noise, Normaal = 4, Sterk = deepening to the budget.
  **Meester (optional, not in the first build):** Lozza (`op12no2/lozza`, a JavaScript UCI engine, about
  3,200 by its author's estimate). Its licence is one informal line, "Please feel free to use Lozza as you
  like, with or without attribution" (no warranty, no patent clause). Only its v12.0 network (released 17
  Dec 2026) is "grown over nine generations of self-play … booted from a random init"; earlier releases'
  nets have other training data, so only v12 would do, pinned by checksum. The weights are a separate
  release file of about 1.6 MB (768x1024 int16), and v12 runs WebAssembly, so the pages' CSP would need
  `'wasm-unsafe-eval'`. We would credit it in `/licenses.txt` anyway. Checked and **not usable**: Stockfish, stockfish.js and
  stockfish.wasm (GPL-3.0: the app would have to be GPL, and GPL conflicts with the App Store's terms),
  Sunfish (GPL-3.0). Usable but not needed: chess.js (BSD-2-Clause, rules only; ours exist),
  js-chess-engine (MIT, no stronger than ours).
- **Screen:** the board in two calm tones of the game's colour (not a tournament green or wood), our own
  solid piece drawings, the last move as two tinted squares, a picked piece's moves as dots, the
  computer's line ("Computer · Normaal", "denkt na…"), taken pieces, a quiet move list in the rail.
  Tools: Ongedaan maken, Hint, Draai bord, Opgeven.
- **How-to card:** the board with one knight and its eight squares: "Speel tegen de computer. Tik een stuk,
  tik waar het heen mag. Schaakmat wint."
- **Hint:** the move the Normaal computer would play, shown as an arrow; it counts in the end card.
- **Effort:** M-L (page, levels, worker wiring, promotion choice, draw claims, touch and keys, tests; Lozza
  adds M: worker, CSP, the weights' download and cache, an audit).
- **Risks:** Bazibo's top level (6 plies) is a club player's game at best: fine for most, thin for strong
  players (hence Meester). A piece set must read at 390 px (44 px squares): solid silhouettes, no thin
  lines. Promotion and draw rules must be explained in the how-to, not in a manual.

### 2. Dammen · EN Draughts · `dammen`

- **Decided 22 Dec 2026 (Mark):** "dammen 8 x 8. niet 10x10. Cortibo gewoon de spellen hoe ze zijn in dit
  geval." Built on 8x8 only, with the rules below (on 8x8 that is Brazilian draughts); no 10x10, no board switch.
  The 10x10 text below is the design round's card, kept for the record.
- **Rules:** the international game on 10x10 (twenty men each, men move one step diagonally forward,
  capturing is compulsory and also backwards, you must take the most, a multi-capture is one move, a king
  flies along a whole diagonal) and a small 8x8 board with **the same international rules** (twelve men,
  flying kings, take the most; the 8x8 game played this way is a known variant). Bazibo's 8x8 is a
  children's mix (backward captures, but no flying kings and no "take the most"); for adults one rule set
  on both boards is clearer, and Bazibo's `rules.js` already has both switches per board. Win by taking or blocking every piece; draws by repetition and quiet king
  moves.
- **Levels:** Makkelijk (free), Normaal, Sterk. (The card had a second switch 10x10 / 8x8; dropped, 8x8 only.)
- **Engine:** **reuse Bazibo's** (`~/bazibo/web/games/dammen`: `rules.js` with both boards, `ai.js`
  alpha-beta to 8 plies, `ai-worker.js`, `think.js`; MIT, same maker, tested). For adults: Makkelijk = 2
  plies (Bazibo's easy is random), Sterk with a bigger budget (in a worker). Checked and not used: Scan
  (GPL-3.0), py-draughts (GPL-3.0); rapid-draughts (MIT) plays the English 8x8 game, not the
  international rules.
- **Screen:** flat round men with a ring, a king with a drawn crown mark; a compulsory capture shown by
  lighting the piece that must take and drawing its path as a dotted line, the jumped men faded; the
  count of men for both sides.
- **How-to card:** a man jumping two men in one move: "Slaan moet, en je slaat zoveel als je kunt."
- **Effort:** S-M (the engine is done; page, adult levels, capture path drawing, tests).
- **Risks:** "take the most" surprises casual players: the lit piece and the path must make the forced
  move obvious before they try another; when two captures of the same length cross, the path is drawn
  only after the first tap (one path at a time). 10x10 at 390 px gives 34 px squares: tight but readable
  (Sudoku's cells are 38 px).

### 3. Backgammon · EN Backgammon · `backgammon`

- **Rules:** two players, fifteen checkers each, race them round a board of 24 points into your home and
  off. Two dice: move one checker per die (doubles four times), a point with two or more of the other
  colour is closed, a single one is hit to the bar and must come in again first; you must use both dice if
  you can (else the larger). Bear off once all fifteen are home. A gammon (the loser bore off none) counts
  double, a backgammon three times. The doubling cube and the Crawford rule, as the standard rules have them
  (Mark, mail 24 Dec 2026: "Ik wil geen eigen regels. [...] Standaard regels."; this card first left the cube out).
- **Levels:** Makkelijk (free), Normaal, Sterk; a second switch: Eén spel / Tot 5 punten.
- **Engine: our own.** Nothing licence-clean and strong exists in JavaScript: GNU Backgammon is GPL-3.0;
  a search for permissive engines found only small unmaintained repositories. Ours: a full move generator
  (dice orders, doubles, the "use both dice" rule, bar and bear-off), and a hand-written evaluation (pip
  race, blots weighted by the shots that hit them out of 36 rolls, made points, primes, anchors, home board,
  bear-off). Makkelijk = the evaluation with noise, Normaal = the evaluation, Sterk = one roll ahead (the
  21 distinct rolls, best reply each) in a worker. Later, if wanted: our own weights trained by self-play
  (our data, our net).
- **Dice:** thrown by the player's tap; both sides' dice from the same random source; a "Worpen" list in
  the end card, so nobody has to believe the computer.
- **Screen:** points as slender rounded tapers in two quiet tones, the bar in the middle, the bear-off trays
  at the side, flat checkers with a ring, our own dice, the selected checker's targets lit, both pip counts
  as quiet cells. On a phone the board lies across a portrait panel (see the mockup for how it reads).
- **How-to card:** two dice and an arrow along the points: "Gooi, loop je stenen naar huis en speel ze af.
  Eén losse steen kan geslagen worden."
- **Effort:** L (new rules with many edge cases, new engine, board drawing for a phone, tests). A
  one-roll-ahead evaluation plays a fair club game but misjudges priming battles: fine for Normaal,
  thin for Sterk; trained weights would be a later step.
- **Risks:** the most rule edge cases of all ten (forced moves, bar, bear-off with higher dice): a rules
  test suite first. "The dice are rigged" is the classic complaint: the throw list and one random source
  answer it. The board is wide; on 390 it must stay readable (34 px checkers at most).

### 4. Bagh-chal · EN Bagh-chal (tigers and goats) · `baghchal`

- **Rules:** the traditional game from Nepal on a 5x5 grid of points with diagonals. Four tigers start in
  the corners; twenty goats come in one by one, then move. A tiger moves one step along a line or jumps
  a goat (one at a time, not compulsory); goats never jump. The tigers win after five goats are taken; the
  goats win when no tiger can move. You choose a side.
- **Levels:** Makkelijk (free), Normaal, Sterk; Speel als: Geiten / Tijgers.
- **Engine:** **reuse Bazibo's** (`~/bazibo/web/games/baghchal`: `rules.js`, `ai.js` alpha-beta to 8 plies,
  plays either side; MIT, same maker, tested). Adult levels as for Dammen. Perfect play is known to be a
  draw, so a strong computer as the goats is hard to beat: say so in the how-to.
- **Screen:** the point grid with its diagonals, our own calm tiger and goat tokens (drawn heads in round
  tokens, no cartoon), "Geiten te plaatsen 9", "Geslagen 2".
- **How-to card:** a tiger jumping a goat, a ring of goats closing a tiger: "Tijgers slaan, geiten sluiten
  in."
- **Effort:** S.
- **Risks:** little known in NL: the how-to has to carry it. Small value for adults (agy: "clutter"; it
  would cut it); cheap because the engine exists. Last in the order; Mark asked for it, so it stays on
  the list.

### 5. Glazuur · EN Glaze · our own tile-matching game · `glazuur`

Mahjong solitaire (pairs from a layered pile with the "free tile" rule) was judged too close to an
existing game. Glazuur keeps what people love (a calm table of pretty tiles, clearing pairs, an empty
table at the end) with our own rules and tiles.

- **Rules:** square glazed tiles stand in columns, like a tiled wall. Tap two tiles with the same motif
  and glaze that **see each other**: in the same row or column with only empty space between them. They
  clear, and the tiles above them **sink down** into the gap. Clear the wall. There is no "free tile" rule,
  no layers, no turns in a path.
- **Tiles:** our own motifs (tulip, fish, boat, pear, bird, leaf, key, moon, bell, shell, star, wave, and
  more for the big sizes), each motif always in **one** of three glazes (cobalt, celadon, ochre): flat
  painted squares with a glaze highlight, Dutch wall tiles, not ivory bricks, no characters, no suits.
  **Two tiles match when their motif is the same**; the glaze only repeats it in colour, so a player who
  cannot tell the glazes apart loses nothing (agy found the first version, with every motif in three
  glazes, not colour-blind safe).
- **Levels:** 6x6 (free), 8x8, 8x10 (full version); more tiles of one kind at the bigger sizes, so the
  choice of which pair to take matters (with gravity, the order changes what can see what).
- **Generator:** every deal is solvable by construction: built backwards from an empty wall, putting pairs
  in that could see each other (pushing the column up), then checked by a solver that also gives the Hint.
  Schudden (once) reshuffles what is left into a solvable wall the same way. Undo without limit.
- **Screen:** the wall in the panel, a picked tile raised, its visible partners lit, a cleared column
  sinking with a short trail (none under reduced motion), "Paren 7/18".
- **How-to card:** two equal tiles in one row with empty room between, the tiles above them dropping: "Tik
  twee gelijke tegels die elkaar zien. Wat erboven staat zakt."
- **Effort:** M-L (generator by reverse play with gravity, solver, up to 24 tile drawings, page, tests).
  **First a one-day playtest prototype** (plain squares, no art): straight sight with gravity may leave
  too few moves at the start; if it plays cramped, allow one turn in the line of sight, or drop the game.
- **Risks:** honestly: the closest relatives are path-connecting pair games (two equal tiles joined by a
  path with up to two turns), and some of those have gravity levels. Straight sight is a stricter rule and
  the wall look is ours, but agy calls it "legally safe, not novel": a family resemblance, not a copy, and
  no "free tile" rule from a layered pile (what Mark judged too close). The motifs must stay distinct at
  390 px (40 px tiles at 8 columns). Name: check BOIP/EUIPO before it is public.

### 6. Speurwerk · EN Deduce · logic riddles · `speurwerk`

- **Rules:** a short story ("Vier buren aan de Lindelaan hebben elk een huisdier en een hobby…") and
  numbered clues. Every person has exactly one of each category. Work it out in the cross-grid: a cross
  for "no", a tick for "yes"; a yes crosses the rest of its row and column by itself (faint, so you see
  what follows). Solved when every yes is found.
- **Levels:** 3 people x 3 categories (free), 4 x 4, 4 people x 5 categories (full version). Clue kinds
  grow with the level: "is", "is not", "lives next to", "lives left of", "either … or", "neither".
- **Generator: our own content.** A random solution from our own lists (first names, pets, hobbies,
  drinks, house numbers, NL and EN), then clues drawn from it and added until a logic-only solver (no
  guessing: elimination, the one left in a row or column, links across categories, order clues) finds one
  answer; then every clue that is not needed is dropped. Sentences from our own templates in both
  languages; the level also follows how many solver steps it takes.
- **Screen:** the full cross-grid (every pair of categories) is 6 columns wide at 3x3, 12 at 4x4 and 16
  at 4x5. The mockup shows the whole staircase at 4x4 on a 390 phone (22 px cells: usable); at 4x5 a cell
  would be 18 px, too small. So at 4x5 on a phone the grid shows **one pair of categories at a time** (a switch "Naam × Huisdier", "Naam × Hobby", …, at 56 px cells), with the
  automatic crosses carried across pairs; from 600 px wide the whole staircase grid. Every level is
  playable on every phone (the €1 buys the same everywhere). The clues stand as a strip above the grid (one
  at a time, arrows, "Alle aanwijzingen" opens the list); at 1280 the list stands in the rail. Used clues can be struck out. Tools:
  a pen switch Kruis / Vinkje, Ongedaan maken, Hint (which clue to look at next, never the answer).
- **How-to card:** a small 3x3 grid with one tick and its crosses: "Lees de aanwijzingen, zet kruisjes en
  vinkjes."
- **Effort:** L (the solver, clue templates in two languages, grading, two grid views, tests).
- **Risks:** sentence quality in two languages (templates, read by a person once); a clue that is
  ambiguous in words breaks the puzzle, so every template has a test with its exact meaning. Grading by
  solver steps is only an estimate of how hard it feels to a person.

### 7. Rekenpuzzel · EN Sum Grid · the kakuro kind · `rekenpuzzel`

- **Rules:** fill the white squares with 1 to 9; every run across or down adds up to the number in its clue
  square, and no digit appears twice in a run.
- **Levels:** 6x6 (free), 8x8, 10x10 (full version); harder levels have longer runs and fewer
  "one-way" sums.
- **Generator:** a pattern of clue squares (symmetric, every run 2 to 9 long, connected), digits filled
  without repeats in a run, then a solver (sum tables of the run combinations plus Sudoku's
  candidate approach) checks that the clues give one answer and grades it. Sudoku's solver is 9x9-only, so
  this is a new small constraint solver in its style.
- **Screen:** clue squares split diagonally (across and down), a picked run tinted with a small helper
  "17 in 2: 8+9", pencil marks, the digit pad (Sudoku's: a row on a phone, 3x3 in the rail).
- **How-to card:** one run of two squares with "4" and the answer 1+3: "Elke rij telt op tot zijn getal,
  geen cijfer dubbel."
- **Effort:** M-L.
- **Risks:** generators that loop on unique solutions at 10x10 (a budget, made in a worker, fall back to a
  smaller pattern); the split clue squares at 10x10 on 390 px are 34 px with two numbers each: the
  numbers at 11-12 px are the floor, so 10x10 may need a pan or to be offered from 600 px (as
  Legpuzzel's sizes); the helper is off by default above the free level (a setting).

### 8. Trapjes · EN Steps · the futoshiki kind · `trapjes`

- **Rules:** fill an N x N grid with 1 to N, each once per row and column; between some neighbours a sign
  says which one is bigger.
- **Levels:** 4x4 (free), 5x5, 6x6, 7x7 (full version).
- **Generator:** a random Latin square, then signs and a few givens added until a solver finds one answer,
  then thinned out; graded by the techniques needed (signs only, chains of signs, pairs).
- **Screen:** our own chevrons between the squares (they make "little stairs", hence the name); a broken
  sign turns the bad colour; pencil marks; pad 1 to N.
- **How-to card:** a row of three with two chevrons: "Elk cijfer één keer per rij en kolom; het trapje wijst
  naar de kleinste."
- **Effort:** S-M (small solver, reuses Sudoku's page, pad and pencil marks).
- **Risks:** few: well known, small. 7x7 on a phone with signs between squares: 38 px squares at 390 px
  wide fit.

### 9. Kluis · EN Vault · codebreaker · `kluis`

- **Rules:** the computer hides a code of four symbols out of six. Guess a row; for each guess you get one
  dot per symbol in the right place and one ring per right symbol in another place (not which ones). Crack
  it in ten rows.
- **Symbols:** each a colour **and** a shape (circle, square, triangle, diamond, hexagon, star), so it
  works for colour-blind players; our own dot and ring marks with a small legend. No pegs, no board like a
  boxed game.
- **Levels:** 4 of 6 (free), 5 of 7, 6 of 8 (full version); a symbol can appear more than once in the code
  only at 6 of 8 (the how-to says so).
- **Generator:** a seeded code; feedback is a pure function; Hint offers a guess that fits everything so far
  (a small consistency search).
- **Screen:** the rows in the panel, the current row half filled, the symbol tray to tap, the legend; at 1280
  the tray and tools in the rail.
- **How-to card:** one row with one dot and one ring explained.
- **Effort:** S.
- **Risks:** the mechanic is the old public-domain number game (bulls and cows) that the boxed versions
  are built on: clearly a classic, not new. The name of the best-known boxed version is a trademark: never used, never its pegs, colours or
  board. Ten rows plus a tray must fit 360x640: rows of 32 px.

### 10. Groeiwoord · EN Growing Words · anagram ladder · `groeiwoord`

- **Rules:** a ladder of words that grows by one letter a rung: 4 letters, then 5, 6, 7, 8. Every next word
  uses all letters of the word before plus one new letter, shuffled. Example from our own word list:
  OVER, OEVER, VOERDE, VERMOED, MEERVOUD. Any real word with exactly those letters counts.
- **Levels:** 4 to 7 (free), 4 to 8, 5 to 9 (full version); NL and EN (a language switch, like
  Kruiswoord).
- **Generator:** chains from our own lists (`data/<lang>/targets.txt` for the answers,
  `dictionary.txt` for what else counts; offensive words out, as in Honeybomb). A first count: 1,881 Dutch
  chains from 4 to 8 letters in which no step just adds a letter at the start or end; enough for a long time,
  more with the English list.
- **Screen:** solved rungs as filled rows, the current rung as shuffled tiles to tap into its slots, the new
  letter marked ("nieuwe letter: M"); Hussel, Wis, Hint (one letter in its place).
- **How-to card:** OVER and OEVER with the E lit: "Elke trede: dezelfde letters plus één nieuwe."
- **Effort:** S-M (the chains are counted; picking fair ones in two languages takes a person's look).
- **Risks:** the add-a-letter anagram ladder is a known puzzle form (also a classroom exercise in NL):
  generic, not ours alone. Verb forms in the common list (VOERDE, VERMOED) feel less fair than nouns: a hand-checked answer
  list later (the same gap as Woordraden's). Names close to existing branded jumble games avoided on
  purpose ("Jumble" is a trademark).

## The phone on its side (Legpuzzel's bottom row)

**The fault:** at 640x360 (a phone on its side) Legpuzzel stacks header, level switch, the table, the tool
row and the bar; the page is 562 px high in a 360 px window, so the tools and "Nieuwe puzzel" are below the
fold, and the board itself is cut. Every game page has the same stack: the wide rail only starts at 960 px
wide (`klassiek.css`, "the wide layout"), and `tests/e2e/layout.spec.mjs` never opens a landscape phone (its
sizes are 360x640, 390x844, 768x1024, 1280x800 and wider).

**The fix (design):** a fourth size class, **short landscape**, for every game page:

- **Size class:** `@media (orientation: landscape) and (max-height: 500px)`, after the wide layout in
  `klassiek.css`; it stops where the wide rail starts (960 px), so 640 to 932 px wide phones on their side
  get it.
- **Grid:** the page is exactly the window (`height: 100dvh`): a slim header across the top (40 px:
  back, mark, name, a level chip, timer, "?"), the stage on the left as high as the room under the header,
  and the tool row turned into a vertical rail of 44 px icon buttons on the right
  (`grid-template-columns: minmax(0, 1fr) 44px; grid-template-areas: "top top" "stage rail"`). A game with
  keys (Sudoku's digits, later Rekenpuzzel, Trapjes) gets a third column between board and rail with the
  status line over a 3x3 pad (`:has(> .sd-pad)`).
- **Folded:** the level switch becomes a chip in the header ("16 stukjes ⌄") that opens the levels as a
  menu; the bar under the game (Nieuwe puzzel, Eigen foto, Archief) goes behind one "Meer" button at the
  foot of the rail. The status line stays for games with keys and is read out (not shown) for the others.
- **Proven on the real pages:** the rule (the first style block of `design/new-games-2026-12/landschap.html`)
  laid over the live Legpuzzel and Sudoku pages by `landscape-proof.mjs`: at 640x360 and 844x390 the page is
  exactly the window high and no button or panel ends below the fold (today Legpuzzel is 562 px high in
  360). Shots `shots/proof-*.png`. Legpuzzel's own table code already puts the tray beside the board in
  the wide, short stage. What CSS alone does not do: the level chip and the "Meer" button need a few lines
  in the shell (`shell.js`: render `#levels` as a menu, toggle `.kl-more[data-open]`); until then levels and
  the bar are hidden in this size class, so the chip and "Meer" are part of the fix, not optional.
- **Mockups:** `landschap.html` (Legpuzzel, with `#meer` for the open "Meer" card) and
  `landschap-sudoku.html`, at 640x360 and 844x390.

- **Tests:** add 640x360, 740x360, 844x390 and 915x412 to `layout.spec.mjs` (nothing below the fold,
  nothing clipped, the board as high as the window less the header) for every game, and Legpuzzel's table
  at those sizes (it already picks board beside tray when the table is wide).
- **Effort:** S-M (one CSS block, the chip and "Meer" in the shell, per-game checks at four new sizes;
  Kruiswoord's keyboard and Honeybomb's own page need their own look in this class).

## Build order

Value for adult puzzle players against the effort, with what exists:

| # | Game | Value for adults | Effort | Why here |
|---|---|---|---|---|
| 0 | **Phone on its side** (fix) | every game | S-M | Every new game would inherit the fault; fix the shell first |
| 1 | **Dammen** | high (NL) | S-M | Asked twice; the engine exists; opens the Bordspellen section |
| 2 | **Trapjes** | mid-high | S-M | Sudoku's sibling: its page, pad and pencil marks |
| 3 | **Groeiwoord** | high | S-M | Words are Cortibo's core; lists exist, NL and EN |
| 4 | **Schaak** | high | M-L | The flagship board game; the engine exists; no Meester yet |
| 5 | **Kluis** | mid | S | Small, language-free variety |
| 6 | **Rekenpuzzel** | high | M-L | Deep for sudoku players; a new generator with uniqueness |
| 7 | **Speurwerk** | high | L | A big draw, but the most content work (templates in two languages) |
| 8 | **Backgammon** | high | L | Loved by adults; the only new engine and the most rule cases |
| 9 | **Glazuur** | unproven | M-L | Our own concept: a one-day playtest decides before any art |
| 10 | **Bagh-chal** | low | S | Cheap, but niche; last |

agy's order differs in two places: it would put Trapjes and Groeiwoord before Dammen and cut Bagh-chal.
We keep Dammen first because Mark asked for it twice and it opens Bordspellen with little work.

**Reuse from Bazibo** (MIT, same maker, pure and tested): Dammen (`web/games/dammen`), Schaak
(`web/games/schaak`) and Bagh-chal (`web/games/baghchal`), each with rules, computer player, worker and
`think.js`; Pachisi's seeded throws are a pattern for Backgammon's dice, nothing more. Not reusable:
Bazibo's `codeer` (a programming game for children, not a codebreaker) and `zweeds` (picture clues for
children). From Cortibo itself: Sudoku's page, pad, pencil marks and solver style (Rekenpuzzel, Trapjes),
Honeybomb's word lists (Groeiwoord), Kruiswoord's language switch.

## Review

Two rounds by agy (Gemini), the raw answers in `~/.local/state/experiments/cortibo-designs-1222/`
(`agy-concepts.txt`, `agy-sheet.txt`).

**Concepts** (on the first draft of the cards). Taken: Lozza only as an optional later level, with its
v12 self-play net, the size and the CSP named; one rule set (international) on both draughts boards;
Glazuur matches by motif only (colour-blind safe) and gets a playtest before any art; Speurwerk's grid per
pair of categories on a phone (agy's sum: 18 px cells at 4x5); Rekenpuzzel's clue size at 10x10; Kluis's
repeats only at the top level; efforts raised (Schaak M-L, Backgammon and Speurwerk L, Glazuur and
Rekenpuzzel M-L); English names; honest notes on what each concept is close to. Not taken: cutting
Bagh-chal (Mark asked for it; it goes last), putting Trapjes and Groeiwoord before Dammen.

**Mockups** (the contact sheet and six phone shots): **6.5/10**: "cohesive, calm design system
foundation, held back by phone tap-target failures, stock board-game pieces, and control drift". Fixed
here: Glazuur's tools now in the shared order (undo before hint). For the build, the list:

1. **Speurwerk at 390:** 21 px cells at 4x4 are too small to tap: the per-pair view on a phone from 4x4 up
   (the mockup still shows the whole staircase), the staircase only at 3x3 and from 600 px wide.
2. **Small type:** Rekenpuzzel's split clues, Trapjes' pencil marks and chevrons, chess coordinates and
   Kluis's dots and rings drop under the 15 px floor at the bigger levels; size them from the board
   (`cqw`) with a floor, and offer the biggest levels by the room a screen has (as Legpuzzel does).
3. **Pieces:** our chess pieces are drawn from plain shapes (not a copied set), but agy reads them as
   "generic Staunton"; the draughts men and backgammon checkers share one ringed disc and read
   "mass-market". A second pass on the pieces gives the board games more of Cortibo's own face.
4. **Dammen:** the capture path and faded men are low in contrast on the green board.
5. **Backgammon:** the gold targets sit hard on the mauve points; the bear-off trays need a label or a
   count; the turned board on a phone is the right call for size but needs the how-to to say "your home is
   bottom right".
6. **Bagh-chal:** the dark tiger tokens weigh too much against the goats and the grid.
7. **Glazuur:** too many signals at once (three glazes, corner marks, a dashed ring, a dotted line, a
   trail): keep the glaze and one selection mark.
8. **Kluis:** the row card is narrow on a phone (room left at both sides) and its dots and rings are
   small; "Probeer" is shown disabled (flat) because the row is not full, which agy read as off-system.
9. **Controls:** the bar under the game says "Nieuw spel" (board games) or "Nieuwe puzzel" (+ "Archief"
   where a game has one): one wording per kind; the second switch row (Bord, Partij, Speel als) is a new
   small component (`.bs-switch`) that goes into `klassiek.css` once, not per game.
10. **Landscape:** the level chip with its menu is a new control and needs the shell's look (the mockup's
    chip is close, its open menu is not drawn yet).

## Gaps

- **Not designed in this round** (in Mark's queue, the status note's table): the Swedish crossword, the
  cryptic crossword and harder Kruiswoord clues. They are content work more than screens; one design note
  each, as the status note's question 5 proposed.
- **Mockups are static:** light theme and Dutch only, at 390x844 and 1280x800 (360x640 and 768x1024 not
  looked at); no how-to cards drawn (their text is on each card); dark values proposed but unseen; the
  boards are believable positions, not checked games (Glazuur's wall is not proven solvable, Speurwerk's
  riddle text is a placeholder).
- **Names** (Glazuur, Speurwerk, Trapjes, Kluis, Groeiwoord and the English ones) are not yet checked in
  BOIP/EUIPO; that check comes before any of them is public.
- **Lozza** (the optional Meester level) is not audited beyond its licence line, README and release notes.
- **Landscape:** proven as CSS on the real Legpuzzel and Sudoku pages only; Kruiswoord (grid plus keyboard),
  Woordraden and Honeybomb's own page are not designed for it yet.
- **Effort** is an estimate from how long the eleven live games took, not a plan with dates.

## Questions for Mark

Also as issue #72 (`waiting-on-mark`), with these defaults; work goes on with the defaults.

1. **The order:** the phone on its side first, then Dammen, Trapjes, Groeiwoord, Schaak, Kluis,
   Rekenpuzzel, Speurwerk, Backgammon, Glazuur, Bagh-chal? Default: yes, each behind its own flag
   (`preview`), one at a time with a preview for you.
2. **Glazuur** as our own tile-matching game (straight sight plus sinking tiles; related to the
   path-joining pair games, not to the layered pile)? Default: a one-day playtest prototype in a preview
   first, the art only if it plays well.
3. **Schaak's Meester level with Lozza** (a free engine with an informal licence line, 1.6 MB, needs a CSP
   change)? Default: no; our own engine only, Sterk as the top.
4. **Dammen's 8x8** with the international rules (flying kings, take the most), unlike Bazibo's children's
   mix? Default: yes.
5. **Backgammon without the doubling cube**? Answered by Mark, 24 Dec 2026: no, the standard rules, the cube
   included (docs/design.md, "Backgammon").
