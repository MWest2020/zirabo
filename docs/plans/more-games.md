# More games for Zirabo: the plan (16 Dec 2026)

Mark's mail of 16 Dec 2026: "Ja, bouw alles met preview, zoals we voor Bazibo doen. Verder dacht ik
aan lingo, boggle, scrabble-like games. Iets met pattern recognition, kamertje verhuren, dammen,
schaak kan ook allemaal. Aparte secties."

Built so far, each behind its own flag ('preview'): the home in sections (`home-secties`), Sterren,
Kruiswoord, Woordraden. This note is the rest, in the order we would build it. Every game is our own
design with our own name and art; no other game's name, look or wording, here or on the page.

## The same for every game

- **One flag per game** in `platform.flags` (`preview` until Mark says "live"); a tile in its section
  with `data-flag` that starts `hidden`; `startPage({ flag })` sends the player home when it is off
  ([design](../design.md#the-home-in-sections-and-new-games-behind-flags-16-dec-2026)).
- **Free / €1** as for every game (`needsUnlock`): endless new puzzles at the easiest level; the full
  version adds new puzzles at the other levels and the archive. Since KISS step 2 (Mark, 17 Dec 2026:
  "Dagpuzzel mag ook weg") there is no puzzle of the day outside Honeybomb (flag `kiss`; until it goes
  live, today's puzzle is still free at every level). For the board games: the easiest computer level
  free, the others in the full version.
- **Made on the device** from the date or a seed (`rng.js`), offline (`sw.js`), zero tracking.
- **NL + EN** for word content (a language switch, like Kruiswoord and Woordraden). The platform's
  own words (levels, the unlock card, Instellingen) are still Dutch only: see the gaps below.
- **Done means** unit tests (rules, generator, uniqueness where it applies), an e2e that plays the
  puzzle of the day on desktop and touch, contrast tests for new colours, docs, a roadmap item with
  evidence, an independent review, every check green.

## Woorden

| Game | What | Engine / data | Size |
|---|---|---|---|
| **Letterrooster** | A 4×4 or 5×5 grid of letters; find as many words as you can by joining neighbouring squares (also diagonally) within three minutes; every square once per word. | Honeybomb's path finder and its word lists (`data/<lang>/dictionary.txt`, offensive words out) already do almost exactly this on a hex grid: a square grid is a smaller change. The day's grid: seeded dice of our own letter frequencies, kept only when it holds enough common words (`targets.txt`). | M |
| **Woordladder** | Change one word into another, one letter at a time, every step a real word (e.g. 4 or 5 letters). The puzzle: start and end word and the shortest number of steps. | A breadth-first search over the 4/5-letter lists (`data/<lang>/dictionary.txt`); the day's pair: two common words (`targets.txt`) 4 to 7 steps apart, with the shortest path as the answer to check against (any valid path of that length counts). | S |
| **Letterbord** | A board game with letter tiles: lay words on a 11×11 board with bonus squares, crossing what is there, against the computer or as a daily solo puzzle ("the best move with these seven letters"). Our own board, own tile values (from our own letter frequencies), own name. | The daily solo puzzle first (S-M): a seeded rack and a half-filled board, scored against the best move found by a move generator over the word list. A full game against the computer later (L). | M-L |

## Logica

| Game | What | Engine | Size |
|---|---|---|---|
| **Beeldpuzzel** | Fill squares from the numbers beside every row and column (runs of filled squares) until a picture appears. 5×5 to 15×15. | Pictures: our own small drawings (or random pictures at the small sizes); a line solver checks that the numbers give exactly one picture that logic alone reaches (no guessing). | M |
| **Rekenpuzzel** | Sums in a crossword: fill digits 1-9 so each run adds up to its clue, no digit twice in a run. | A generator that fills a pattern of runs with digits, then checks uniqueness with a solver (like Sudoku's). | M |
| **Patronen** | Pattern recognition: number sequences ("what comes next?") and 3×3 picture matrices with one square missing (shapes, counts, rotations; choose from six). | Rules as small functions (add, multiply, alternate, rotate, count, colour) combined by a seeded generator; every puzzle carries its rule, shown after answering. Pictures drawn as inline SVG from the rule, so no image files. | M |

## Bordspellen (a new section on the home)

| Game | What | Engine | Size |
|---|---|---|---|
| **Kamertje verhuren** | Draw lines between dots; close a box and you draw again; the most boxes wins. Against the computer. | Bazibo's `web/games/kamertje` (`rules.js`, `ai.js`: our own implementation, MIT, the same maker) is pure and tested; reuse it with grown-up sizes (6×6 to 10×10) and its hard level (chain counting) as the top level. | S-M |
| **Dammen** | Draughts on 8×8 only (Mark, 22 Dec: "dammen 8 x 8. niet 10x10"), with the international rules on that board (Brazilian draughts: flying kings, take the most), against the computer. | Bazibo's `web/games/dammen` (`rules.js`, `ai.js`, `ai-worker.js`, `think.js`): both boards and three levels (alpha-beta up to 8 plies, in a worker) exist; reuse, with a stronger top level for adults (a deeper budget). | S-M |
| **Schaak** | Chess against the computer, three levels. | Bazibo has its own complete engine (`web/games/schaak/rules.js`: the FIDE laws incl. castling, en passant, promotion, automatic draws; `ai.js`: alpha-beta with quiescence up to 6 plies, in a worker). It is ours (MIT, same maker), small, and tested: reuse it rather than writing a third one; only the levels and the look change for adults. | M |

The board games have no puzzle of the day; their tile plays a game at once (the free level). No
"Dagpuzzel" (KISS step 2).

## Order

1. Woordladder (small, reuses the lists) and Letterrooster (reuses Honeybomb).
2. Kamertje verhuren, Dammen, Schaak (the engines exist: mostly page work), which opens Bordspellen.
3. Beeldpuzzel and Rekenpuzzel (new generators with uniqueness checks).
4. Patronen.
5. Letterbord (the daily solo puzzle first, the full game later).

## Gaps and questions

- ~~The platform's own words are Dutch only.~~ Done 17 Dec 2026 behind `taal-en`
  ([design](../design.md#english-for-the-whole-platform-17-dec-2026)). Woordzoeker's word lists are still
  Dutch only: an English theme list is still to be written.
- Store art (feature graphics, screenshots) still shows four tiles; regenerated when the games go live.
- Woordraden's Dutch word list holds verb forms; a hand-picked answer list would be nicer.
- Kruiswoord has 249 Dutch and 220 English words with clues; more words make the days more varied.
