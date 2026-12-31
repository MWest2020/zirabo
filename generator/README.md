# Puzzle generator and validator

Puzzles are made offline and committed; the game only reads them. Everything runs on plain
Node 20 without dependencies.

| Command | What it does |
|---|---|
| `node generator/wordlists.mjs` | Rebuilds `data/<lang>/targets.txt` (common words) and `data/<lang>/dictionary.txt` (every real word that counts when swiped) from the pinned word sources (downloads them once into `~/.cache/honeybomb-words/`, checks sha256). Only needed when the sources, the frequency threshold or the blocklist change. |
| `node generator/groeiwoord-haiku.mjs` | Writes `data/<lang>/groeiwoord-candidates.txt` and asks Claude Haiku (paid API, capped at USD 2) about every candidate without a verdict in `groeiwoord-verdicts.json`; then `node generator/groeiwoord.mjs`. Corrections by hand: `groeiwoord-allow.txt`, `groeiwoord-deny.txt`. |
| `node generator/generate.mjs` | Extends every `public/puzzles/<lang>-<level>.json` up to `generator.backlogDays` puzzles. Existing puzzles keep their grid and words (only their `extra` list is recomputed from the dictionary), so this is safe to run when the backlog runs low or after the dictionary changes. |
| `node generator/generate.mjs --lang nl --level hard` | One language and/or one level (easy, normal, hard). The six backlogs are independent, so they can run in parallel. |
| `node generator/generate.mjs --regenerate` | Starts over. **Never after launch**: every past and current puzzle would change. |
| `node generator/validate.mjs` | Checks every puzzle and writes `reports/validation-report.md` and `.json`. Exit code 1 on any failure. CI runs this on every pull request. |

All settings live in `public/config.json` (sections `puzzle`, `difficulties` and `generator`),
the same file the game reads. `puzzle` holds the bounds for every word (also bonus words);
each level in `difficulties.levels` sets its grid sizes, words per puzzle, hidden-word length,
minimum longest word and, optionally, its own `maxBonusWords`.

## How a puzzle is made

1. Pick the word count for the puzzle (from the level's range, fixed per puzzle number) and a
   grid from the level's sizes; with both sizes (Normal): 2 rings (19 tiles) on even attempts
   when the count is 6 or less, otherwise 3 rings (37 tiles).
2. Place one long word (the level's minimum longest length) on a random path of adjacent tiles.
3. Place the other words one at a time on paths that cross tiles already used where the letters
   match: at least one shared tile, as many as the candidates allow. A word may not contain or be
   contained in another hidden word, and may not be reused within `minDaysBetweenReuse` days.
4. Fill the empty tiles with letters that add as few extra common words as possible, trying
   common letters first so fillers do not stand out.
5. Every other common word that can now be traced on the grid becomes a **bonus word** (it scores
   a few points, does not reset the fuse, and does not count toward found/total). Reject the
   attempt if a severe blocklist entry (slur, profanity) can be traced anywhere, if there are more
   bonus words than `maxBonusWords`, or if more than `maxFillerShare` of the tiles are fillers.
6. Every other real word of the dictionary that can be traced goes into `extra`; the game
   accepts those as bonus words too.

Each attempt is seeded from (language, level, puzzle number, attempt number), so the same inputs
always give the same puzzles. A puzzle takes about a second (Easy less); one backlog of 400 takes
a few minutes to about fifteen.

## Puzzle file format

`public/puzzles/<lang>-<level>.json` (`{"lang":"nl","difficulty":"hard","format":2,"count":400,"puzzles":[…]}`),
one puzzle per line:

```json
{"n":1,"rings":3,"grid":"…37 letters…","words":[{"word":"…","path":[12,13,20]}],"fillers":[0,5],"bonus":["…"],"extra":["…"]}
```

- `grid`: one letter per tile, tiles in row-major axial order (see `public/js/hex.js`).
- `words[].path`: the tile indices the generator used; the game accepts any path that spells the word.
- `fillers`: tiles that belong to no hidden word.
- `bonus`: the other common words that can be traced.
- `extra`: every other dictionary word that can be traced (accepted as a bonus word too).

## The validator

See the header of `validate.mjs` for the full list of checks. The report contains counts and
distributions only (no words), so it can be shared without spoiling puzzles.
