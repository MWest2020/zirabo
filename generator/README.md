# Puzzle generator and validator

Puzzles are made offline and committed; the game only reads them. Everything runs on plain
Node 20 without dependencies.

| Command | What it does |
|---|---|
| `node generator/wordlists.mjs` | Rebuilds `data/<lang>/targets.txt` from the pinned word sources (downloads them once into `~/.cache/honeybomb-words/`, checks sha256). Only needed when the sources, the frequency threshold or the blocklist change. |
| `node generator/generate.mjs` | Extends `public/puzzles/<lang>.json` up to `generator.backlogDays` puzzles. Existing puzzles are kept, so this is safe to run when the backlog runs low. |
| `node generator/generate.mjs --lang nl` | One language. |
| `node generator/generate.mjs --regenerate` | Starts over. **Never after launch**: every past and current puzzle would change. |
| `node generator/validate.mjs` | Checks every puzzle and writes `reports/validation-report.md` and `.json`. Exit code 1 on any failure. CI runs this on every pull request. |

All settings live in `public/config.json` (sections `puzzle` and `generator`), the same file the
game reads.

## How a puzzle is made

1. Pick the word count for the puzzle (5-8, fixed per puzzle number) and a grid: 2 rings (19
   tiles) on even attempts when the count is 6 or less, otherwise 3 rings (37 tiles).
2. Place one long word (7+ letters) on a random path of adjacent tiles.
3. Place the other words one at a time on paths that cross tiles already used where the letters
   match: at least one shared tile, as many as the candidates allow. A word may not contain or be
   contained in another hidden word, and may not be reused within `minDaysBetweenReuse` days.
4. Fill the empty tiles with letters that add as few extra common words as possible, trying
   common letters first so fillers do not stand out.
5. Every other common word that can now be traced on the grid becomes a **bonus word** (it scores
   a few points, does not reset the fuse, and does not count toward found/total). Reject the
   attempt if a severe blocklist entry (slur, profanity) can be traced anywhere, if there are more
   bonus words than `maxBonusWords`, or if more than `maxFillerShare` of the tiles are fillers.

Each attempt is seeded from (language, puzzle number, attempt number), so the same inputs always
give the same puzzles. A puzzle takes about one second; 400 puzzles per language take a few
minutes.

## Puzzle file format

`public/puzzles/<lang>.json`, one puzzle per line:

```json
{"n":1,"rings":3,"grid":"…37 letters…","words":[{"word":"…","path":[12,13,20]}],"fillers":[0,5],"bonus":["…"]}
```

- `grid`: one letter per tile, tiles in row-major axial order (see `public/js/hex.js`).
- `words[].path`: the tile indices the generator used; the game accepts any path that spells the word.
- `fillers`: tiles that belong to no hidden word.
- `bonus`: the other common words that can be traced.

## The validator

See the header of `validate.mjs` for the full list of checks. The report contains counts and
distributions only (no words), so it can be shared without spoiling puzzles.
