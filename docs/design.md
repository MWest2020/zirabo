# Honeybomb design note

Short notes on how the puzzles are made, the choices taken, and where the words come from.

## Puzzle generation

Puzzles are made offline by `generator/generate.mjs` and committed as `public/puzzles/<lang>.json`
(400 per language). The game never generates anything; it only picks the puzzle for today.

1. **Word count and grid.** Each puzzle number gets a fixed word count of 5-8. Small grids
   (2 rings, 19 tiles) are tried for up to 6 words; big grids (3 rings, 37 tiles) for the rest
   or when the small grid does not fit. If a puzzle keeps failing, the count drops by one per
   100 attempts.
2. **Long word first.** One word of 7+ letters goes on a random path of adjacent tiles.
3. **Crossing words.** Every next word must share at least one tile with the words already
   placed, where the letters match. Among the paths found for a candidate, the one with the most
   shared tiles wins, which keeps the grid dense. A word may not contain another hidden word or
   be contained in one ("plane"/"planet"), and may not have been hidden in the last 180 days.
4. **Fillers.** Tiles that no word uses get letters chosen to add as few extra common words as
   possible. Common letters are tried first, so a filler does not stand out as a rare letter.
5. **Checks.** A severe blocklist entry (slur, sexual profanity, also a three-letter root such
   as "kut") traceable anywhere rejects the attempt. So do more than 12 (EN) or 14 (NL) bonus words, or more than 35% fillers.

Each attempt is seeded from (language, puzzle number, attempt), so the generator is reproducible.
Once the game is live, run it only with the default "extend" mode: it keeps the existing puzzles.

The validator (`generator/validate.mjs`, run in CI on every pull request) checks every rule
again, independently of the generator: it re-traces every word, rebuilds the bonus list, checks
coverage of every tile and the numbering. Its report (`reports/validation-report.md`) holds no
words.

## Bonus words: yes

The spec allows either avoiding accidental words or accepting them as bonus words. On a hex grid
every tile touches up to six others, so a dense grid always spells some extra words. Some
come from the hidden words themselves ("charm" inside "charming"), so not all of them can be
avoided. Honeybomb therefore:

- keeps them few (fillers are chosen to avoid them; max 12 EN / 14 NL per puzzle; about 10 on
  average);
- accepts them: a bonus word scores 5 points, does **not** reset the fuse (`bonusWordsResetFuse`
  in the config) and does not count toward found/total, so the share result is about the hidden
  words only;
- only counts common words (the same frequency-filtered list as the hidden words). An obscure
  real word gets "not one of today's words".

## Speed game details

- The fuse is per word: `perWordTimerMs` (5 s). A hidden word resets it to full.
- A false start during "Set…" takes `falseStartPenaltyMs` (1 s) off the first fuse. Only the
  first false start counts; later touches in Set just say "wait for Go".
- Touching during "Ready…" is ignored (with a hint), as the spec says looking is allowed.
- Score per hidden word: `pointsPerLetter` × length + up to `speedBonusMax` for the fuse left.
- Result tile: 🟩 found in under `fastWordMs` (3 s), 🟨 slower, ⬛ missed; found words in the order
  found, then the missed ones. Time per word counts from Go or from the previous word.
- Typing: letters must form a path on the grid (otherwise the letter is refused with a shake). A
  hidden word is taken as soon as it is complete; Enter submits anything else (bonus words).

## Share link and OG image: the function option

The spec prefers an image made on the fly; Cloudflare Pages Functions make that possible
without a separate server, so that is what Honeybomb uses:

- `/r/<n>?s=<found>-<total>-<avg tenths>-<statuses>` is rendered by `functions/r/[n].js` with the
  Open Graph and Twitter tags in the HTML. Link previews do not run JavaScript, so the tags have
  to be there. Statuses are `g`/`y`/`x` per word. Nothing from the puzzle is in the link.
- `/og/<n>.png?s=…` is drawn by `functions/og/[file].js`. To stay inside a Pages Function's CPU
  budget, no image or font library runs at request time. The base picture (honeycomb, logo,
  card, fixed text) and the glyphs for digits and "#/.·savg" are rendered once at build time by
  `scripts/build-og-assets.mjs` with Chromium. The function copies the base, stamps the number,
  "6/8 · 3.8s avg" and the coloured squares, and encodes a palette PNG with a small run-length
  deflate (`functions/_lib/png.js`). About 6 ms per image in Node; 1200×627; about 90 KB, well
  under WhatsApp's preview limit. Images are cached by URL (`Cache-Control: immutable` and the
  Cache API).
- A link with a missing or malformed `s` still works: the page and image show only the puzzle
  number and "Can you beat it?".

The static fallback (one image per puzzle number) is not needed. If the function were ever
switched off, `public/img/og-default.png` is the generic image the static pages already use.

## Embedding

`/embed/` is the same game without the footer; links open in a new tab. Only `/embed/` may be
framed, and only by `https://westerweel.work`, `https://www.westerweel.work` and Honeybomb itself
(`Content-Security-Policy: frame-ancestors`, in `public/_headers`); every other page sends
`frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`. When storage is blocked in the frame
(Safari's third-party rules, private mode), the game still plays and shows a small note that no
streak is kept. Recommended height: 700 px. The game fits from 320 to 800 px wide (at 320 px the wordmark hides
and only the logo shows); the result card then scrolls into view inside the frame.

## Word lists and licences

Details and verbatim notices: `data/LICENSES.md`. In short, every source allows commercial use:

| Language | Words from (spelling) | Common-word filter | Licence |
|---|---|---|---|
| English | 12dicts 6.0.2 (Alan Beale): `3of6game`, `2of4brif` | at least 80 occurrences in Tatoeba's English sentences | public domain (12dicts); CC BY 2.0 FR (Tatoeba, only counts used) |
| Dutch | OpenTaal Nederlandse woordenlijst, commit b250510 | at least 8 occurrences in Tatoeba's Dutch sentences | Revised BSD (OpenTaal); CC BY 2.0 FR (Tatoeba, only counts used) |

Not used on purpose: 12dicts' `2+2+3frq` frequency bands (derived from a commercial BYU/COCA
database) and the AGID-derived `2of12inf`. The site ships the notices at `/licenses.txt`
(OpenTaal's licence verbatim, the 12dicts acknowledgement, the Tatoeba attribution).

Blocklists (`generator/blocklist/`) are written for this project: offensive words never hidden;
severe ones never traceable; archaic forms and the words inside the fixed share text ("honey",
"bomb", "beat", …) kept out as hidden words.

## Privacy

No accounts, no analytics, no external scripts or fonts (system fonts only; the CSP is
`default-src 'self'`). Streak and history live in `localStorage` under `honeybomb:v1:*` on the
player's device. The share link holds only counts, an average and colours.

## Known limits

- The puzzle file for a language holds the whole backlog, so someone reading the network tab can
  see future puzzles. Acceptable for a free daily game. Splitting it per day would only hide the
  file names, not the content.
- After 400 days the backlog repeats; run `node generator/generate.mjs` (extend mode) well before
  that (it keeps existing puzzles).
- Dutch "ij" is two tiles (i, j), like typing it.
