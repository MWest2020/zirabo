# Cortibo design note

Cortibo is the puzzle platform (Mark, 15 Dec 2026: "honeybomb mag Zirabo gaan heten"; 18 Dec 2026: "Zirabo moet Cortibo gaan heten"); Honeybomb is
its honeycomb word game and keeps its name. Most of this note is about Honeybomb; the platform starts at
[Puzzle platform: Klassiek](#puzzle-platform-klassiek-14-dec-2026).

Short notes on how the puzzles are made, the choices taken, and where the words come from.

## Puzzle generation

Puzzles are made offline by `generator/generate.mjs` and committed as
`public/puzzles/<lang>-<level>.json`: one backlog per language and difficulty level, 400 puzzles
each. The game never generates anything; it only picks the puzzle for today. Every step below
uses the rules of the level (see [Difficulty levels](#difficulty-levels)).

1. **Word count and grid.** Each puzzle number gets a fixed word count from the level's range.
   A level with one grid size always uses it; Normal has both: small grids (2 rings, 19 tiles)
   are tried for up to 6 words, big grids (3 rings, 37 tiles) for the rest or when the small grid
   does not fit. If a puzzle keeps failing, the count drops by one per 100 attempts.
2. **Long word first.** One word of the level's minimum longest length (Easy 6, Normal 7,
   Hard 8) goes on a random path of adjacent tiles.
3. **Crossing words.** Every next word must share at least one tile with the words already
   placed, where the letters match. Among the paths found for a candidate, the one with the most
   shared tiles wins, which keeps the grid dense. A word may not contain another hidden word or
   be contained in one ("plane"/"planet"), and may not have been hidden in the last 180 days.
4. **Fillers.** Tiles that no word uses get letters chosen to add as few extra common words as
   possible. Common letters are tried first, so a filler does not stand out as a rare letter.
5. **Checks.** A severe blocklist entry (slur, sexual profanity, also a three-letter root such
   as "kut") traceable anywhere rejects the attempt. So do more bonus words than the level's cap
   (12 EN / 14 NL; Hard 16 / 18), or more than 35% fillers.

Each attempt is seeded from (language, level, puzzle number, attempt), so the generator is reproducible.
Once the game is live, run it only with the default "extend" mode: it keeps the existing puzzles.

The validator (`generator/validate.mjs`, run in CI on every pull request) checks every rule
again, independently of the generator: it re-traces every word, rebuilds the bonus list, checks
coverage of every tile and the numbering. Its report (`reports/validation-report.md`) holds no
words.

## Difficulty levels

Mark asked for levels after playing the preview (5 Dec 2026): "different difficulties, and a bit
more time on the shared one". Every number is in `public/config.json` under `difficulties`:

| | Easy (Makkelijk) | Normal (Normaal) | Hard (Moeilijk) |
|---|---|---|---|
| Grid | 19 tiles | 19 or 37 tiles | 37 tiles |
| Words per puzzle | 4-5 | 5-7 | 6-8 |
| Word length | 4-7 | 4-9 | 5-10 |
| Longest word at least | 6 | 7 | 8 |
| Fuse per word | 18 s | 14 s | 10 s |
| False-start penalty | 1 s | 2 s | 3 s |
| Bonus words at most (EN/NL) | 12/14 | 12/14 | 16/18 |

- **Every puzzle is the shared daily puzzle.** There is no practice mode, so "more time on the
  shared puzzle" means a longer fuse per level: Normal (the default) went from Mark's original
  5 s to 7 s, Easy had 9 s, Hard kept the original 5 s.
- **Twice as long (5 Dec 2026, 17:04).** After playing again Mark asked to make the time twice as
  long ("maak de tijd 2x zo lang"). Every fuse doubled: Easy 18 s, Normal 14 s, Hard 10 s. The
  false-start penalties doubled with them (1 / 2 / 3 s), so a false start still costs the same
  share of the first fuse (about a twentieth on Easy, a seventh on Normal, almost a third on
  Hard) instead of becoming a token penalty.
- **One daily puzzle per language per level**, the same for everyone who picks that level. The
  number is the same for all levels (days since launch, Amsterdam time); each level has its own
  backlog file, so Easy #12 and Hard #12 are different grids. A player can play all three each day.
- **Choice:** three buttons on the start screen, default Normal, remembered on the device
  (`honeybomb:v1:pref:level`). After a round the result card offers the other levels. A
  shared link carries `d=<level>`, and its Play button opens that level (`/?d=hard`).
- **Streak: one per language**, not per level. A day counts when any level was played, so trying
  another level never breaks the streak; each level can still be played only once per day.
  Stored as `honeybomb:v1:stats2:<lang>` (history per day per level). The old key `stats:<lang>`
  from before the levels is ignored: those puzzles were regenerated.
- **Bonus words** keep the global word range (4-10 letters), also on Hard where hidden words have
  at least 5: a common 4-letter word on the grid is still a bonus word. Big Hard grids with long
  words always spell more extra words, hence the higher cap there.
- The level names are part of the share text, so they (and words inside them, like "lijk") are
  never hidden words.

## Bonus words: yes

The spec allows either avoiding accidental words or accepting them as bonus words. On a hex grid
every tile touches up to six others, so a dense grid always spells some extra words. Some
come from the hidden words themselves ("charm" inside "charming"), so not all of them can be
avoided. Honeybomb therefore:

- keeps them few (fillers are chosen to avoid them; max 12 EN / 14 NL per puzzle, 16 / 18 on
  Hard; about 10 on average);
- accepts them: a bonus word scores 5 points, does **not** reset the fuse (`bonusWordsResetFuse`
  in the config) and does not count toward found/total, so the share result is about the hidden
  words only;
- lists the common ones (the same frequency-filtered list as the hidden words) in the puzzle's
  `bonus` field; that list is what the cap and the filler choice are about;
- and since 5 Dec 2026 accepts **every other real word** on the grid too (see below).

## Words that count (5 Dec 2026)

Mark, after his second round: "zag wel woorden die niet gelden" (saw words that did not count).
Until then only hidden words and common bonus words counted, so a real but less common word
(English "plank" or "wades", Dutch "atoom") got "not one of today's words". Now:

- **Every real word counts.** Each puzzle carries an `extra` list: every word of the broad
  dictionary (`data/<lang>/dictionary.txt`) of 4-10 letters that can be traced on the grid and
  is not hidden or a listed bonus word. The game accepts those exactly like bonus words (5
  points, no fuse reset, shown under "Bonus words" after the round). The dictionary is the whole
  commercially usable word list: for Dutch all of OpenTaal (about 138,000 plain words of 4-10
  letters), for English every 12dicts list that Alan Beale released to the public domain (2of12,
  3esl, 6of12, 2of4brif, 3of6all, 3of6game, 5d+2a, 2of5core, neol2016; about 67,000 words),
  without the AGID-derived lists and without words 12dicts gives only as an abbreviation. A word needs
  a vowel (no "http", "zmlk"). `extra` depends only on the grid and the dictionary, so the
  generator recomputes it for every puzzle on every run, also after launch.
- **Offensive words never count.** The blocklist still applies to the dictionary. Because the
  broad lists hold far more words than the common list, they were scanned for slurs and vulgar
  words: about 145 English and 120 Dutch entries were added. Slurs and explicit sexual words are
  severe (`!`), so they can never be traced on a grid either; crude but milder words are plain
  entries (never hidden, never counted).
  A new kind of entry, `~word` or `~*root` (soft), is for fine words that are odd as hidden
  words (archaic forms like "thou" or "zijt", the words of the share text like "honey" or
  "bomb", "kerk", "dood"): they are never hidden or listed, but count when swiped.
- **A non-word gets gentle feedback.** A swipe or typed word that is not a word says "Not a word"
  / "Geen woord" in neutral colour, without the shake or the red flash, and costs nothing.
- **Audit of hidden and bonus words.** 50 random puzzles per language and level (300 in all,
  about 1,600 different words per language) were read through. Most words were fine; the odd
  ones were names: words that are also in the dictionary in lower case ("harry", "matt",
  "ford" in English, "chris", "sara", "robert", "caesar", "khan" in Dutch) but that Tatoeba
  writes with a capital even in the middle of a sentence. Also odd: "kanji" (Tatoeba has many
  Japanese learners), "billy", "dick", "virgin", "idioten", and a few archaic Dutch forms ("zake",
  "harte", "waart"). The filter is tightened: of the occurrences of a common word inside a
  sentence (not first in the line and not right after . ! ? … or :), at most half may be
  capitalised (`generator.frequency.<lang>.maxCapitalShare`). That leaves out 79 English and 93
  Dutch words, mostly names and place or language names ("china", "mars", "engels", "noord"),
  plus a few fine words that Tatoeba often capitalises ("earth", "north"); those still count as
  other real words. With the blocklist changes the common lists went from 6,099 to 6,028 (EN)
  and from 5,747 to 5,661 (NL) words, and all backlogs were regenerated (the game is not live
  yet, so no played puzzle changed).

## Speed game details

- The fuse is per word: the level's `perWordTimerMs` (18 / 14 / 10 s). A hidden word resets it to full.
- A false start during "Set…" takes the level's `falseStartPenaltyMs` (1 / 2 / 3 s) off the first fuse. Only the
  first false start counts; later touches in Set just say "wait for Go".
- Touching during "Ready…" is ignored (with a hint), as the spec says looking is allowed.
- Score per hidden word: `pointsPerLetter` × length + up to `speedBonusMax` for the fuse left.
- Result tile: 🟩 found in under `fastWordMs` (3 s), 🟨 slower, ⬛ missed; found words in the order
  found, then the missed ones. Time per word counts from Go or from the previous word.
- Typing: letters must form a path on the grid (otherwise the letter is refused with a shake). A
  hidden word is taken as soon as it is complete; Enter submits anything else (bonus words).
- A traced path that is no word: "Not a word" / "Geen woord", neutral, no penalty.

## Share link and OG image: the function option

The spec prefers an image made on the fly; Cloudflare Pages Functions make that possible
without a separate server, so that is what Honeybomb uses:

- `/r/<n>?s=<found>-<total>-<avg tenths>-<statuses>&d=<level>[&l=nl]` is rendered by
  `functions/r/[n].js` with the Open Graph and Twitter tags in the HTML. Link previews do not run
  JavaScript, so the tags have to be there. Statuses are `g`/`y`/`x` per word. The page title and
  heading name the level ("Honeybomb #12 · Normaal") in the link's language. Nothing from the
  puzzle is in the link.
- `/og/<n>.png?s=…` is drawn by `functions/og/[file].js`. To stay inside a Pages Function's CPU
  budget, no image or font library runs at request time. The base picture (honeycomb, logo,
  card, fixed text), the glyphs for digits and "#/.·savg" and one badge per level and language
  (one to three filled hexagons and the name, e.g. "⬢⬢⬡ Normaal") are rendered once at build time
  by `scripts/build-og-assets.mjs` with Chromium. The function copies the base, stamps the number,
  the level badge, "6/8 · 3.8s avg" and the coloured squares, and encodes a palette PNG with a small run-length
  deflate (`functions/_lib/png.js`). About 6 ms per image in Node; 1200×627; about 90 KB, well
  under WhatsApp's preview limit. Images are cached by URL (`Cache-Control: immutable` and the
  Cache API; the Cache API key holds only the valid parameters plus a render version, bumped
  in `functions/og/[file].js` whenever the picture changes).
- A link with a missing or malformed `s` still works: the page and image show only the puzzle
  number and "Can you beat it?". A missing or unknown `d` leaves the level out.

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

| Language | Common words (hidden, listed bonus) | Common-word filter | Dictionary (other real words that count) | Licence |
|---|---|---|---|---|
| English | 12dicts 6.0.2 (Alan Beale): `3of6game`, `2of4brif` | at least 80 occurrences in Tatoeba's English sentences, mostly lower case | every public-domain 12dicts list, without abbreviations | public domain (12dicts); CC BY 2.0 FR (Tatoeba, only counts used) |
| Dutch | OpenTaal Nederlandse woordenlijst, commit b250510 | at least 8 occurrences in Tatoeba's Dutch sentences, mostly lower case | the whole OpenTaal list | Revised BSD (OpenTaal); CC BY 2.0 FR (Tatoeba, only counts used) |

Not used on purpose: 12dicts' `2+2+3frq` frequency bands (derived from a commercial BYU/COCA
database) and the AGID-derived `2of12inf`. The site ships the notices at `/licenses.txt`
(OpenTaal's licence verbatim, the 12dicts acknowledgement, the Tatoeba attribution).

Blocklists (`generator/blocklist/`) are written for this project: offensive words never hidden
and never counted; severe ones never traceable; soft (`~`) entries such as archaic forms and the
words inside the fixed share text ("honey", "bomb", "beat", …) kept out as hidden words but
counted when swiped.

## Privacy

No accounts, no analytics, no external scripts or fonts (system fonts only; the CSP is
`default-src 'self'`). Streak and history live in `localStorage` under `honeybomb:v1:*` on the
player's device. The share link holds only counts, an average, colours and the level.

## Known limits

- The puzzle file for a language holds the whole backlog, so someone reading the network tab can
  see future puzzles. Acceptable for a free daily game. Splitting it per day would only hide the
  file names, not the content.
- With the `extra` lists a puzzle file is 230-490 KB, 70-155 KB compressed (Cloudflare sends it
  compressed). Only the file of the chosen language and level loads.
- After 400 days a backlog repeats; run `node generator/generate.mjs` (extend mode) well before
  that (it keeps existing puzzles, for every language and level).
- Dutch "ij" is two tiles (i, j), like typing it.

## Puzzle platform: Klassiek (14 Dec 2026)

Mark, 10 Dec: more puzzles than Honeybomb alone, at least a kruiswoordraadsel and woordzoekers in a
section "Klassiek", then sudoku and more, with a €1 unlock. Proposal (issue #10, mail of 14 Dec):
one app, a free puzzle of the day per game, €1 once for the rest. Built first, as a private
preview: woordzoeker and sudoku. The platform's name is **Cortibo** (Mark, 15 Dec 2026); the home is
"Cortibo · Puzzels" (`/puzzels/`), Honeybomb is one of its games. Next: the kruiswoordraadsel with our own Dutch clues.

**Pages.** `/puzzels/` is the home: Honeybomb, the Klassiek cards (woordzoeker, sudoku,
kruiswoordraadsel "binnenkort") and the full-version card. `/klassiek/woordzoeker/` and
`/klassiek/sudoku/` are the games. Honeybomb itself stays on `/` (share links, embed and OG image
depend on it) and gets a "Meer puzzels" link in its footer. Klassiek is Dutch only (Dutch word
lists; the clues of the kruiswoordraadsel will be Dutch too).

**The gate.** `platform.klassiekPublic` in `config.json` is `false`: on the public domain
(`site.canonicalOrigin`) the Klassiek pages say "nog niet open" and the footer link stays hidden,
so Honeybomb can go live alone. Previews (`*.honeybomb.pages.dev`, behind Cloudflare Access) and
localhost always show them. Going live with Klassiek = set it to `true` and deploy (rollback: back
to `false`).

**Puzzle of the day.** Both games generate their puzzles on the device, from a seed: today's date
in Europe/Amsterdam (`?datum=` for the archive, `?nr=<seed>` for an extra puzzle) plus the level.
The same date and level give the same puzzle in every browser (32-bit integer PRNG, no
`Math.random`). Nothing is fetched besides the word list, so both games work offline.

**Free and full.** Since 16 Dec 2026: see [Play as often as you like](#play-as-often-as-you-like-16-dec-2026).
Today's puzzle at every level is free, and so are endless new puzzles at each game's easiest level.
The full version adds new puzzles at every level and the archive (the 30 days before today,
`platform.archiveDays`). `platform.unlock.mode` decides how it opens:

- `off`: nothing for sale; the locked parts say "binnenkort".
- `stub`: preview only; a button opens everything on this device without paying, so Mark
  can try the locked parts. On the public domain it behaves as `off`, whatever the config says.
- `code` (since 15 Dec 2026, the preview's mode): Bazibo's own code, see
  [One code for everything](#one-code-for-everything-15-dec-2026). On previews and localhost
  only, until `unlock.codePublic` is `true`.

**Woordzoeker.** Our own word lists by theme (`data/woordzoeker/nl.txt`, 16 themes, about 500
words, written for this project), every word checked against OpenTaal by
`node generator/woordzoeker.mjs`, which writes `public/klassiek/woordzoeker/thema-nl.json`. The
theme of the day is shared by all sizes and runs through every theme before one repeats. Sizes:
Klein 10×10 with 10 words, Middel 13×13 with 14, Groot 16×16 with 18. Words run in all 8
directions; long words go first, a placement that crosses one or two letters is preferred. Fillers
follow Dutch letter frequency and are re-rolled until every hidden word appears exactly once, and
no hidden word contains another one ("boom"/"boomgaard"), so a selection is never ambiguous. Play:
drag from the first to the last letter (the line snaps to the 8 directions), or tap both ends. The
timer runs only while the page is visible.

**Sudoku.** A random solved grid, then cells emptied in symmetric pairs as long as the puzzle keeps
exactly one solution (a bit-mask solver counts up to 2). A grader then solves it like a person:

| Level | Givens | Needs |
|---|---|---|
| Makkelijk | 36-40 | naked and hidden singles |
| Normaal | 28-32 | naked and hidden singles |
| Moeilijk | 22-28 | locked candidates or naked pairs as well |

A puzzle that needs guessing is never used. The unit tests check uniqueness again with an
independent naive solver. Play: pencil marks (a placed digit clears that mark from its row, column
and box), undo (500 steps), clashes in red, the row, column, box and equal digits of the selected
cell lightly marked, keyboard (arrows, 1-9, Backspace, N for notes, Ctrl+Z). Since 17 Dec 2026 a
digit or Wissen on a given square says "Dit cijfer staat vast. Kies een leeg vakje." instead of
nothing, and the same digit again takes it out (like a pencil mark; undo brings it back).

**Progress** lives in `localStorage` only (`honeybomb:v1:klassiek:…`): per puzzle the found words
or the grid with notes and the time, and the finished puzzles with their time. No account, no
server, no analytics.

**Offline.** `/sw.js` (registered by the puzzle pages): network first, cache as fallback. Online
every deploy shows at once; offline the pages and files seen before keep working. `/r/` and `/og/`
are never cached.

## One code for everything (15 Dec 2026)

Mark, 15 Dec: "1 code voor alles. dus bazibo en het puzzelplatform. zorgt ervoor dat ouders er wat
aan hebben en dat we sneller meer users krijgen?" One €1 web code opens Bazibo and the puzzles.
Nines stays out; store purchases (Play, App Store) stay per app.

**The code is Bazibo's, unchanged.** Format v1 (`BZB1.` + base64url payload + `.` + base64url
signature; payload: version 1, product, issued day, 10-byte code id; Ed25519 over
`"bazibo-unlock-v1" || payload`), minted by the issuer in internetnl-cli (api.westerweel.work, the
Stripe webhook and the claim page; `bazibo-mint` for codes by hand). `public/js/klassiek/unlock-code.js`
is Bazibo's verifier (`web/js/unlock-code.js` there), trimmed to the offline check and the deep
link, with the same public key. `tests/unit/unlock-code.test.mjs` verifies a code made by the
issuer's own `mint()` (from a public test seed), so the two codebases agree byte for byte.

**Product 1, no new product value.** Product 1 already means "the full version"; it now means
Bazibo and the puzzles. A new value ("all apps", 2) was the other option, but every Bazibo build in
the field (bazibo.nl, the Android and iOS apps from 1.17) refuses any product but 1, so a code with
a new value would not open Bazibo on those devices, and the codes buyers already have would need a
second code to open the puzzles. Reusing 1 lets every existing buyer benefit, needs no issuer
change and leaves how Bazibo verifies untouched. If a puzzles-only code is ever sold, it gets a new
value that only this site accepts (`PUZZLE_PRODUCTS`); Bazibo would refuse it, as it should.

**What it opens.** The full version of the puzzles: the archive and endless new puzzles, in every
game at every level (today's puzzle is always free). Honeybomb's own daily game has no paid part.

**Entry.**
- On `/puzzels/`: "Ik heb al een code"; on a locked part (the archive, "Nieuwe puzzel"): "Kopen of
  code invullen". Both open the code card at once: no adult question since 21 Dec 2026 (Mark:
  "die hoeft natuurlijk niet, Cortibo is voor volwassenen"; until then `gate.js`, Bazibo's
  parental-gate style). The code card shows how to buy (four steps, "Naar betalen (€1)" to
  `unlock.payUrl`, Bazibo's live Stripe Payment Link, in a new tab without opener; only
  `https://buy.stripe.com/` links are shown) and a field for the code or the mail's link.
- The link `https://<host>/puzzels/#unlock=<code>` (also on any Klassiek page, also `?unlock=`):
  like Bazibo (whoever opens it took it from the buyer's mail). The code is taken
  from the address and the address cleaned (`history.replaceState`) before anything else runs; a
  tab that already shows a page handles it on `hashchange`. The code is never logged.

**Storage and checks.** The code itself is kept in localStorage (`honeybomb:v1:klassiek:unlock`,
`{kind: "code", code, at}`), never a bare "open" flag. Every page start checks it offline again
(`loadUnlock`); a kept code that no longer verifies (tampered, another key, revoked) is removed.
A browser without Ed25519 in WebCrypto (before Chrome/Edge 137, Firefox 129, Safari 17) gets
"Deze browser is te oud voor codes" and a kept code stays for when it is updated. A device that is
open keeps its first code: another code is checked but not stored ("Je hebt de volledige versie
al"). "Code van dit apparaat verwijderen" on `/puzzels/` locks the device again.

**Revoking.** `public/js/klassiek/revoked.js` is this site's copy of Bazibo's `web/js/revoked.js`:
a code revoked there is added here in the same week (a PR in this repo), with the date and why.
`bazibo-mint --revoke <code_id>` revokes it at the issuer too (that stops new activations, in Bazibo
and, with the flag `code-tellen`, here; a device counted before keeps its code until this list has it).

**Activation (since 16 Dec 2026, behind a flag).** See [The code's devices](#the-codes-devices-16-dec-2026):
with the flag `code-tellen` on, a code that passes the offline check is counted once at the issuer.
Until the flag is `"on"`, the public domain sends nothing (CSP `connect-src 'self'`).

**Flag.** `unlock.mode: "code"` works on previews and localhost only until
`unlock.codePublic: true`; the public domain shows "binnenkort" until then. Rollback: `mode: "stub"`
or `"off"` and deploy; kept codes stay in the browsers and open again when the mode returns.

**Tests.** The e2e tests sign codes with a key of their own: `window.__hbUnlockTestKey` replaces the
issuer's key on `localhost` and `127.0.0.1` only (`isLocalHost` in `platform.js`), never on a
preview or the public domain.

**Honest limits.** Like Bazibo's website: everything runs in the visitor's own browser, so someone
who edits the page can open it without paying. The code keeps honest people honest.

## Android app (15 Dec 2026)

Mark, 15 Dec: "top, dan richting een app gaan, en kan ik die bij de store gaan aanmelden". The puzzle
platform as an Android app, **Cortibo** (`work.westerweel.zirabo`; until the rename of 15 Dec 2026
`work.westerweel.honeybomb`, never uploaded), built as Bazibo builds its app: Capacitor
around the same pages, no server, offline from the first start. How to build and release:
[docs/how-to/android.md](how-to/android.md).

- **Same pages, one switch.** `isNativeApp()` (Capacitor's bridge, Android) makes `klassiekOpen` true
  and `unlockMode` `store`. Nothing else in the pages knows about the app, except sharing (Android's
  share sheet, links to `site.canonicalOrigin`) and the service worker (not registered in the app).
- **Store mode.** The Google Play in-app product `full_unlock` (non-consumable, restore) through
  `cordova-plugin-purchase`, Bazibo's adapter; plus a code the player already has, checked offline as
  on the site. Owned when either says so; a store answer never relocks a code, a code never relocks a
  purchase. The site's code card, its steps, price and Stripe link never show in the app (Google
  Play's Payments policy, as Bazibo applies it), and the build removes the link from the app's files.
- **Folder pages.** Capacitor serves the root `index.html` for any path without a file name;
  `MainActivity` maps folder paths to their own `index.html`, so links stay as on the site.
- **Own art.** The icon is Honeybomb's mark (the hex bomb of `public/img/logo.svg`) on a cream
  honeycomb, drawn for this app (`design/app/`); Cortibo's icon until it has a mark of its own. The
  feature graphic says "Cortibo".
- **Privacy page.** `/privacy/` (Dutch and English, no script), the privacy policy Play asks for;
  the app ships it too, so it names no way to pay outside Google Play (`tests/unit/pages.test.mjs`).
  `PRIVACY.md` is the same text for GitHub. Its public address is https://zirabo.westerweel.work/privacy/,
  on Cortibo's public site (a separate Pages project with only the landing page and this page,
  docs/how-to/public-site.md).
- **The code's devices** ([below](#the-codes-devices-16-dec-2026)): in the app the flags are decided at
  build time; a normal build has them off (a code is checked offline only, CSP `connect-src 'self'`).


## Cortibo's own face (15 Dec 2026)

Mark, 15 Dec: "Heeft het ook al een beetje tiles? Styling? Screens?" Cortibo now looks like itself,
not like Honeybomb and not like Bazibo (no characters, no cut paper).

- *(Replaced on 16 Dec 2026 by [Play as often as you like](#play-as-often-as-you-like-16-dec-2026): no
  state lines, Instellingen behind a gear.)*
- **Home in tiles** (`/puzzels/`): one big tile per puzzle (Honeybomb, Woordzoeker, Sudoku,
  Kruiswoord "binnenkort"), two a row on a phone, four on a tablet in landscape and on desktop. Each
  tile has its puzzle's colour (a band on top, a soft fill), a drawn mark (`public/img/marks.svg`, two
  tones from the page: `color` and `fill`) and today's state at its foot: *Nog niet gespeeld*,
  *Bezig · 1:36* or *Klaar in 5:12* (done at any level; the level in the title). Below: the
  full-version card and Instellingen.
- **Instellingen › Weergave**: Automatisch (the system's), Licht, Donker. Kept as
  `pref:theme` on the device; `js/theme.js` (a plain script in `<head>`, before the styles paint)
  sets `data-theme` on every page, Honeybomb's included.
- **Colours** (`public/css/zirabo.css`): warm paper `#f4f1ea`, ink `#1c2130`; per puzzle a strong,
  soft and ink colour (honey, sage green, indigo, terracotta). Dark: ink-blue `#13161d` with lighter
  accents. Every text pair is AA (4.5:1) or better and lines and marks 3:1, in both themes;
  `tests/unit/zirabo-style.test.mjs` computes them from the CSS, so a colour change that breaks it fails CI.
- **Type**: Newsreader (headings, served as "Cortibo Serif": a calm newspaper serif, the puzzle page of
  a paper) with Public Sans (text, letters and digits in the grids, "Cortibo Sans": plain, open, clear
  digits). Both SIL OFL 1.1, cut to Latin by `scripts/subset-fonts.sh` (66 kB together), served from
  this site (`font-src 'self'`); credited in `/licenses.txt`, the licences beside the fonts.
- **One header and one button for every puzzle**: a round back button, the puzzle's mark in its
  colour, the name in the serif, the timer in a pill; switches (levels, sizes, theme) are one
  segmented control with the chosen part in ink; buttons 44 px high. Honeybomb keeps its honey
  colours (they are its tile's colour) and gets the fonts and the round back button to the home
  where the platform is open (not in the embed).
- **Icon**: three variants in `design/app/variants/` (A "Raster": a 4x4 grid whose filled cells spell
  a Z, the diagonal in honey as a found word; B "Tegels": the four puzzle colours with a Z; C
  "Monogram": a Z beside a honey crossword cell). A is the default: it says "puzzle" and "Z" at once,
  stays readable at launcher size and is unlike Bazibo's. `node scripts/icon-sheet.mjs` draws the
  contact sheet; `npm run app:icons` renders the launcher icons, launch screens, Play icon and the
  feature graphics (nl, en) from the chosen one.
- **Since the rename to Cortibo (18 Dec 2026)** the icon (`design/app/foreground.svg`) and the mark
  (`public/img/zirabo.svg`) are A without the Z: the same 4x4 grid, every cell filled, one diagonal in
  honey. A stopgap, no letter of the old name; Cortibo's own icon comes with the styling pass. The
  variants in `design/app/variants/` still show the Z (history).

## Play as often as you like (16 Dec 2026)

Mark, 16 Dec, after trying the preview: "De app heeft nog wat liefde nodig. Ik wil een soortgelijke
easy-to-see stijl als Bazibo. Tiles for games, settings tandwiel. Niet een 'vandaag nog niet
gespeeld'-zooi. Kan een daily op de tile, maar mensen moeten zo vaak kunnen spelen als ze willen."

**The home** (`/puzzels/`), laid out like Bazibo's home in Cortibo's calm colours: a gear top right
(a raised square, as in Bazibo), the icon, the name and one line in the middle, then one big white
tile per puzzle with a picture and the name, a pressed edge in the puzzle's colour (two a row on a
phone, four on a tablet or desktop). No sections: four puzzles fit in one group (sections came with
more games, see [the home in sections](#the-home-in-sections-and-new-games-behind-flags-16-dec-2026)). No state lines
("Nog niet gespeeld", "Bezig", "Klaar in"). The pictures are inline SVG in the page (classes only,
coloured by `klassiek.css` from the theme's tokens, so they follow light and dark): a honeycomb
with a lit fuse, a letter grid with two found words, a sudoku box with the picked cell, a crossword
corner. Kruiswoord is a dashed tile with "Binnenkort".

- **A tap on a tile plays at once.** Woordzoeker and sudoku open `?nieuw`: the new puzzle left
  unfinished is continued, otherwise a fresh one (a random seed); the address becomes
  `?niveau=…&nr=…`, so a reload keeps it. Finishing it forgets it (`pref:extra:<game>`), and opening
  a new one removes the saved progress of the older new puzzles of that game, so they never pile up.
  Honeybomb opens `/?lang=nl&nieuw=1`: **Vrij spel**, a random puzzle from the backlog (never today's,
  none of the last 60 played at that level), not counted in the stats or the streak, no share; at
  the end "Nog een puzzel" or "Dagpuzzel". Vrij spel exists only where the platform is open (the
  previews, the app), never on the public Honeybomb site and never in the embed.
- **"Dagpuzzel"**, a small badge at the foot of each tile, opens today's puzzle. Inside a game
  "Nieuwe puzzel" comes first, then "Puzzel van vandaag" and the archive; a finished daily
  Honeybomb offers "Nieuwe puzzel" (Vrij spel). Moving between puzzles inside a game replaces the
  page in the history, so the back button (the Android app's too) goes to the home.
- **Instellingen** (`/puzzels/instellingen/`, behind the gear): Weergave (Automatisch, Licht,
  Donker), the full version (what is free, buy or restore through Google Play in the app, a code,
  remove the code) and Over Cortibo (privacy, Over Honeybomb, licences). The home still takes a code
  link (`#unlock=`) and says what it did.

**Free and paid (proposal, Mark decides; the default until he does):**

| | Free | Full version (€1 once) |
|---|---|---|
| Today's puzzle (Dagpuzzel) | every game, every level | the same |
| New puzzles, as often as you like | at each game's easiest level: Honeybomb Makkelijk, Woordzoeker Klein, Sudoku Makkelijk | at every level |
| Archive (the 30 days before today) | no | yes |

Why: the free part must let people play again and again (Mark's words), and the easiest level is
enough for that; the full version keeps something worth €1 for those who like the harder ones. A new
puzzle above the easiest level shows a lock on its level button (that opens the offer) and a locked
page with "Nieuwe puzzel (gratis)" for a stale link. Rules: `needsUnlock(pick, level, levels)` and
`freeLevel(levels)` in `public/js/klassiek/platform.js`; Honeybomb's own in `public/js/app.js`
(`practiceOpen`). Alternatives if Mark wants another split: everything free except the archive
(new puzzles at every level free), or new puzzles free a few times a day.

## The code's devices (16 Dec 2026)

Mark, 16 Dec (issue #13): "Ja bouwen. Straks moet een aankoop overal onze apps kunnen vrijgeven,
zolang het niet in strijd is met de T&C van de stores. En we moeten een mechanisme hebben dat een code
niet x keer gebruikt wordt, en daar moeten we duidelijk over zijn." Later the same day: a code has a
home app, where it was bought; 10 devices there, 3 in each of our other apps.

- **One code, every app.** The same `BZB1.` code (from the website's Stripe link, a Google Play
  purchase or, later, the App Store) opens Bazibo and Cortibo. The format does not change: the home app
  is kept by the issuer, not in the code, so the offline check stays as it is. A Bazibo code (every
  code sold so far) works on 10 Bazibo devices and 3 Cortibo devices; a code from a Cortibo store
  purchase on 10 Cortibo devices and 3 in each other app. The issuer revokes a code by itself at 50
  activations in all.
- **Three calls, three flags** (`platform.flags` in `public/config.json`;
  `public/js/klassiek/devices.js`, ported from Bazibo's `web/js/unlock-code.js` `activate`/`deviceId`,
  not imported):

  | Flag | Call | Body |
  |---|---|---|
  | `code-tellen` | `POST https://api.westerweel.work/bazibo/activate` | `{"code","device","app":"zirabo"}` |
  | `apparaten-vergeten` | `POST …/bazibo/devices/forget` | `{"code","device","app":"zirabo","scope":"others"\|"this"}` |
  | `code-ophalen` | `POST …/bazibo/store-claim` (the app only) | `{"store":"play","package":"work.westerweel.zirabo","product":"full_unlock","token"}` |

  `device` is a random 128-bit id made once and kept in localStorage under `zirabo:v1:device`
  (never derived from the device, never Bazibo's key). Nothing about the player is sent; for the claim
  only Google Play's purchase token (a Play transaction's `purchaseId`, `billing-native.js`
  `purchaseProof`). The Apple path is ready but unused: `{"store":"apple","bundle","product","transaction"}`
  with the original transaction id, sent only once `APPLE` in `devices.js` names a bundle and product
  (there is no Cortibo iOS app yet).
- **Flag values.** `"off"`; `"preview"`: on the website's previews and localhost only, and in the app
  only in a test build (`ZIRABO_TEST_FLAGS=1 node scripts/build-app.mjs`, or the workflow `android`'s
  input `test_flags`: `scripts/build-app.mjs` writes `"on"` or `"off"` for every `"preview"` into the
  app's config); `"web"`: on the website (the public domain too), never in a store build (`build-app.mjs`
  writes `"off"`, `"on"` in a test build); `"on"`: everywhere. **`code-tellen` is `"web"` since 24 Dec 2026**
  (Mark's mail: "Code live"): cortibo.nl counts a code, the store builds do not until the forms change; the
  other two are `"preview"`. Going live in the apps: Play Data safety and App Privacy first (store/forms.md
  step 11, `PrivacyInfo.xcprivacy`; `tests/unit/ios.test.mjs` fails on a code flag `"on"`), then `"on"`;
  the main CSP in `public/_headers` allows the address of each flag that is `"on"` or `"web"` (a unit test
  checks it) and the privacy page says what is counted where.
- **Never in the way.** Only 409 `limit`, 403 `revoked` and 400 `invalid` refuse a code at entry.
  Anything else (no network, 5 s without an answer, 429, 5xx, 503 `off`, 403 `origin`) opens it and
  marks it `pending`; the next start counts it once more in the background, and a `limit` or `revoked`
  then removes the code (a Google Play purchase is never touched) and Instellingen says why. A code
  kept before counting was on has no `pending` mark and is never sent.
- **Clear about it** (Mark: "daar moeten we duidelijk over zijn"). Wherever a code is entered or
  shown, once counting is on: with a Bazibo code (also when the issuer does not say the home) "Deze
  Bazibo-code werkt op 3 apparaten in Cortibo. Je kunt oude apparaten zelf weghalen."; with a Cortibo
  code "Werkt op 10 apparaten in Cortibo. In onze andere apps op 3 apparaten per app. Je kunt oude
  apparaten zelf weghalen." (no other app named as an example: Mark, 24 Dec 2026) (English in `devices.js` `wording` and on the privacy page).
  Without the forget flag the last sentence is left out. When the answer carries counts: "Dit apparaat
  is 1 van N (max M)", M being this app's limit from the answer.
- **Forgetting devices** (Instellingen): "Andere apparaten vergeten"
  (scope `others`: this device stays) and, for a code kept here, "Dit apparaat vergeten" (scope `this`:
  the code is also removed from this device, since it no longer counts). On the 409 message:
  "Andere apparaten vergeten", after which this device is counted again at once. "Dit apparaat
  vergeten" is not offered there: a refused device was never counted (the issuer would answer 404).
- **A store buyer's code** (the app, a Google Play purchase, Instellingen):
  "Mijn code voor andere apparaten" shows the code as plain, copyable text with the
  wording line. Store rules (Google Play Payments policy; Apple 3.1.1 and 3.1.3(b) for a later iOS
  app; Bazibo's compliance note:
  [store-compliance.md](https://github.com/MWest2020/bazibo/blob/main/docs/reference/store-compliance.md)):
  no link, no price, nothing about buying anywhere else. Other apps (and the website) are named only
  after a code was accepted or claimed: the code card's result, the 409 message, the claim's result.
  On the empty code field in the app only "Je kunt oude apparaten zelf weghalen."; the paywall never
  says it. Device limits are for codes only: a Google Play purchase or restore is never counted or
  blocked. A 402 `not-paid` (a purchase Google Play has not acknowledged yet) says to try again in a
  minute. The answer
  is checked offline like any code before it is shown, and kept, so the next look needs no network. A
  refund clears it. The issuer's labels (`not-paid`, `refunded`, `store`, …) become plain sentences.
- **CSP.** The website: `public/_headers` gives the previews (`https://honeybomb.pages.dev/*`,
  `https://:branch.honeybomb.pages.dev/*`) `connect-src 'self'` plus exactly the activate and forget
  addresses; the public domain keeps `connect-src 'self'`. The app: `scripts/build-app.mjs` adds the
  address of each flag that is on in the built app, and nothing else.
- **Origins at the issuer.** The app runs at `https://localhost` (Capacitor, Android). The website
  runs on the acceptance site `https://honeybomb.pages.dev` and its previews
  `https://<branch>.honeybomb.pages.dev` (behind Cloudflare Access), later the public
  `https://honeybomb.westerweel.work`. The public site `https://zirabo.westerweel.work` has no script
  and never calls the issuer. An origin the issuer does not know answers 403 `origin`, which opens the
  code without counting it.
- **Tests.** `tests/unit/devices.test.mjs` (exact request bodies, every reply, flags off = no call and
  no device id, the retry, forgetting, the claim, the app build's flags and CSP, `_headers`);
  `tests/e2e/devices.spec.mjs` (the issuer mocked with `page.route`, the CSP bypassed: count and
  "1 van N", the 409 with "Andere apparaten vergeten", "Dit apparaat vergeten", the store buyer's code
  without link or price, flags off: no call, no button). `window.__zbTestFlags` forces a flag on
  localhost with a port only (never the real app, never a preview).


- **Which apps take the code** (flag `code-andere-apps`, Mark 23 Dec 2026: "als mensen hun code opzoeken dan
  ook vermelden dat het bij andere apps te gebruiken is? En daar een page voor maken op westerweel.work?"; and his
  mail of 24 Dec 2026: "Deze code werkt bij meerdere apps, zie link. En ook ergens in de over ons pagina in de app.
  Niet 1 app noemen."). Without the flag Cortibo says "Dezelfde code opent ook Bazibo." after a code and in
  Instellingen; with it "Deze code werkt in meerdere apps van ons." (`shell.js` `OTHER_APPS`), and Over Cortibo gets
  "Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps." (`ONE_CODE`,
  `settings.js` `renderAboutCode`: the website always, the app only once the full version is open). On the website
  each is followed by a link "Zie welke apps" (EN "See which apps") to `platform.unlock.codePage`
  (https://westerweel.work/code/, English /en/code/; `shell.js` `codePageLink`), in a new tab without opener and
  referrer. Never in the app, not even the address as plain text: that page names the website versions of our apps,
  which sell the code (Google Play Payments policy section 4: no "buttons, links, messaging ... or other calls to
  action" that lead to another payment method; App Store 3.1.1(a)/3.1.3), so `scripts/build-app.mjs` removes
  `codePage` from the app's config and `FORBIDDEN` fails an app build that carries the address. Nothing is loaded
  from the page. `"on"` since 24 Dec 2026 (Mark's mail: "Code live"): with it the website's lines before a code
  name no single app either ("Een code van onze andere apps werkt ook.", `ONE_CODE_BEFORE`, `ONE_CODE_SETTINGS`,
  `OTHER_APPS_TIP` in `shell.js`); without the flag they say "Bazibo" as before.


## The home in sections, and new games behind flags (16 Dec 2026)

Mark, 16 Dec (mail): "Ja, bouw alles met preview, zoals we voor Bazibo doen. [...] Aparte secties."
More games are coming (a crossword with our own clues, a star puzzle, a word-guessing game, a
picture-logic grid, word ladders, sum puzzles, number patterns and board games), so the home groups
its tiles under headings:

| Section | Games (as they are built) |
|---|---|
| **Woorden** | Honeybomb, Woordzoeker, then Kruiswoord, Woordraden, Letterrooster, Woordladder, Letterbord |
| **Logica** | Sudoku, then Sterren, Beeldpuzzel, Rekenpuzzel, Patronen |
| **Bordspellen** | Kamertje verhuren, Dammen, Schaak |

- A heading is the display face (Newsreader) with a quiet rule to the right; under it the same tiles
  as before, two a row on a phone, four on desktop.
- **A game that is not built has no tile** (no "Binnenkort" any more). A section shows only when it
  has at least one tile that is open here; Bordspellen therefore is not on the page yet.
- **Every new game is behind a flag** in `platform.flags` (the same `off` / `preview` / `on` as the
  code's flags): its tile carries `data-flag="<flag>"` and starts `hidden`; `hub.js` shows it only
  where the flag is on, and the game's own page sends the player home when it is off. `preview` is
  on in the website's previews and on localhost, and in the app only in a test build
  (`ZIRABO_TEST_FLAGS=1`); the app for production turns every `preview` flag off
  (`scripts/build-app.mjs`).
- The sections themselves are behind `home-secties` (`preview`): off, the tiles stand in one grid
  without headings, as before.

## Sterren (16 Dec 2026)

A star puzzle for adults, Cortibo's own: an n×n board split into n coloured regions. **Put one star
in every row, every column and every colour; two stars never touch, not even corner to corner.**
Flag `sterren` ('preview'); tile in **Logica**; page `/klassiek/sterren/`.

- **Sizes as levels:** 6×6, 7×7, 8×8 (the default), 9×9, 10×10. Free: today's puzzle at every size
  and endless new puzzles at 6×6; the full version adds new puzzles at the other sizes and the
  archive (the same rule as every game, `needsUnlock`).
- **Generator** (`public/js/klassiek/sterren.js`): the rules, solver and region growth follow
  Bazibo's Dogudoku (`MWest2020/bazibo`, `web/games/dogudoku/rules.js` and `generate.js`, MIT, the
  same maker), grown up: no bushes, boards to 10×10, seeded with Cortibo's `rng.js` (a date or a seed
  gives the same board everywhere). A random solution (stars never touching), n regions grown from
  the stars (the smaller of two random regions grows, so fewer giant regions), then a hill-climb
  moves border squares between regions until exactly one solution is left. The solver works row by
  row with bit masks and drops a branch as soon as a region whose last row is passed has no star;
  a 10×10 board takes about 0.1 s on a laptop (worst seen 0.7 s), so the phone makes it on the spot
  (the page paints "Even een puzzel maken…" first). At most one region of a single square.
- **Play:** a tap cycles a square: empty, cross (×), star (★); keys: arrows, space/Enter, X, S,
  Backspace. The keys play while a square has the focus or nothing has (a click on a square in
  Safari does not focus it), and after a tap on a tool all but space and Enter, which stay the
  tool's own (17 Dec 2026); a finished board leaves the keys to the page. **Hulpkruisjes** (on by
  default, kept on the device) puts a dot on every square a star
  rules out; the dots are drawn, never saved. Two stars in each other's way turn red with a ring
  (the shape tells it without colour). **Hint**: a wrong star first, then a wrong cross, then a star
  from the solution; the result line counts the hints. Undo, and Leeg (empties the board; undo
  brings it back). Progress, time and hints are kept per puzzle like the other games.
- **Colours:** ten soft hues round the colour wheel (`--z-rg0..9`, light and dark), handed out so
  that regions side by side get hues far apart (`regionColours`). Thick lines in the ink mark every
  border between regions, so the board reads without colour too. The ink stays AA on every hue in
  both themes (stars, crosses and dots are all in the ink); the red of a clash, the solved stars and
  the focus ring keep 3:1 (`tests/unit/zirabo-style.test.mjs`).
- **Tests:** `tests/unit/sterren.test.mjs` (every size, several seeds: exactly one solution by an
  independent brute force, n connected regions, determinism, timing, clashes, hints);
  `tests/e2e/sterren.spec.mjs` (tile in Logica, clash and ring, hint, undo, solving today's board by
  tapping, keyboard, the keys without a square in focus and after a tool, the free 6×6 and the
  locked 10×10, flag off = no tile and the page goes home).

## Kruiswoord (16 Dec 2026)

A crossword with **our own clues**, in Dutch or English. Flag `kruiswoord` ('preview'); tile in
**Woorden**; page `/klassiek/kruiswoord/`.

- **Words and clues** (`data/kruiswoord/nl.txt`, `en.txt`, "woord | omschrijving"): written for
  Cortibo, never taken from another puzzle. 249 Dutch and 220 English words of 4 to 10 letters;
  `node generator/kruiswoord.mjs` checks every word against the language's full list
  (`data/<lang>/dictionary.txt`: OpenTaal, 12dicts), refuses a clue that holds its own word, and
  writes `public/klassiek/kruiswoord/woorden-<lang>.json`. The unit test runs the same checks and
  compares the built files with the sources. Short words (2-3 letters) are left out: the full lists
  start at 4 letters, so they could not be checked.
- **The grid** (`public/js/klassiek/crossword.js`) is open (free-form), built on the device from the
  date or a seed: a first word across the middle, then, in a seeded random order, each word at the
  spot with the most crossings. A new letter may never touch another word's letter unless they
  cross, and the squares before and after a word stay empty, so every run of letters in the grid is
  a word with a clue (tested on every level and both languages). Levels: **Klein** (7-9 words in a
  9×9 box, free for new puzzles), **Normaal** (11-13 in 11×11, the default), **Groot** (15-18 in
  13×13). Numbers in reading order, shared when an across and a down word start on one square.
  About 1 ms per crossword.
- **Language:** the NL/EN switch next to the date picks the word list (kept on the device). Each
  language has its own crossword for the day and its own progress; finishing either counts the day
  as done. The page's own words (buttons, the clue bar) stay Dutch, like the rest of the platform.
- **Play:** tap a square (again: the other direction); type on the page's keyboard (QWERTY, ⌫) or a
  real one (letters, Backspace, arrows, space for the direction). No Enter anywhere (17 Dec 2026):
  a letter walks on to the next empty square of the word, past filled squares; after the word's
  last one to the first empty square of the next word that has one, in clue order, wrapping round
  (`nextSquare` in `crossword.js`). A hint letter is never typed over: typing on it goes to the next
  empty square of the word; a hint that completes a word walks on like a letter. Backspace clears
  the square, or on an empty one goes one square back in the
  word and clears that (`prevSquare`). The arrows go to the next square that way and turn the
  direction with them (left/right across, up/down down, when there is a word that way); they and
  space work on a square or with nothing in focus, the arrows also after a tap on the page's keys,
  the clue bar, a clue or a tool. The clue
  bar above the keyboard shows the current clue with ‹ › to step; both clue lists sit below (tap to
  go there; filled words greyed). **Controleer** marks wrong letters red with a stripe through the
  square (shape, not only colour); **Hint: letter** fills one square of the current word
  (underlined, counted in the result line).
- **Tests:** `tests/unit/crossword.test.mjs` (lists, built files, every level in both languages on
  several seeds: word count, box, no run without a clue, one connected grid, numbering,
  determinism, speed); `tests/e2e/kruiswoord.spec.mjs` (tile in Woorden, wrong letter + Controleer,
  hint, solving today's crossword on desktop and touch, typing past filled squares and hint letters
  to the next word, Backspace back, the arrows and space, English, Backspace, free Klein / locked
  Groot, flag off); `nextSquare` and `prevSquare` in the unit test.

## Woordraden (16 Dec 2026)

Guess the hidden word in six tries; Cortibo's own game and look. Flag `woordraden` ('preview'); tile
in **Woorden**; page `/klassiek/woordraden/`.

- **Levels by length:** 4 letters (free for new puzzles), 5 letters (the default), 6 letters. Six
  tries at every length. NL/EN switch next to the date (kept on the device); each language its own
  word of the day and its own progress.
- **Words** (`node generator/woordraden.mjs` -> `public/klassiek/woordraden/<lang>-<n>.json`): the
  word to guess comes from Cortibo's own common-word lists (`data/<lang>/targets.txt`: frequent in
  Tatoeba, no names, no offensive words; NL 610/815/1078, EN 791/1074/1160 for 4/5/6 letters), in a
  fixed shuffled order: one per day from the launch date, so no word comes back before the whole
  list was used. A guess must be a real word of that length (`data/<lang>/dictionary.txt`, offensive
  words already out). A new puzzle picks a word by its seed.
- **Marks by shape as well as colour** (colour-blind safe): **square** tile in the game's colour =
  right letter, right place; **round** tile with a ring = in the word, another place; **flat, struck
  through** = not in the word. The legend above the board says it in words; every tile and key
  carries it in its label for a screen reader. A letter that occurs twice is marked only as often as
  the word has it (right places first). The keyboard keeps each letter's best mark.
- **Play:** type on the page's keyboard (Raad, ⌫) or a real one (letters, Enter, Backspace). The
  last letter of the row is the guess itself (Mark, 17 Dec 2026: "laatste letter intoetsen is gewoon
  een poging, een extra Enter is irritant"); Enter and Raad still work, and on an empty row (right
  after the last letter guessed) they do nothing, so a quick Enter never guesses twice. A word that
  is not in the list is refused with a line, a red row and one gentle shake (none with reduced
  motion); the row stays as typed, Backspace edits it, and it costs no try. Winning counts the day
  as done; losing shows the word.
- **Tests:** `tests/unit/guess.test.mjs` (marks with double letters, keyboard marks, the word of the
  day and its order, the built lists); `tests/e2e/woordraden.spec.mjs` (tile in Woorden, a refused
  word: the shake, still editable, no try used; Enter on a short row; no double guess; reduced
  motion; marks and their shapes, guessing today's word on desktop and touch, six misses, English,
  locked 6 letters, flag off).
- **Known limit:** the Dutch common-word list holds verb forms (WOONT, KREEG) as well as base words;
  a hand-picked answer list would be nicer and can replace it without code changes.

## Tweeling (17 Dec 2026), Verdubbel since 18 Dec 2026

Renamed **Verdubbel** (English **Double Up**) on 18 Dec 2026 for the first production version (Mark's
default in issue #46). Only what a player sees changed: the tile, the page title, the heading, the
board's name for screen readers and the store texts. The id `tweeling` stays everywhere it is stored or
addressed (the flag, `data-game`, `/klassiek/tweeling/`, `pref:tweeling:best:<n>`, the how-to key,
`tileTweeling`), so saved games and best scores carry over. The text below keeps the old name.


Mark, 17 Dec: classic games belong in Cortibo too ("Dat soort klassiekers wil je"), each with our own
name and look. Tweeling is the sliding number game: the whole board slides at once, and two equal
tiles that meet become one tile of twice the value ("tweeling": two become one). Flag `tweeling`
('preview'), page `/klassiek/tweeling/`, a tile in the new section **Klassiekers** on the home.

- **Rules** (`public/js/klassiek/tweeling.js`, no DOM): a move slides every tile as far as it goes
  in one direction; equal neighbours join once per move, from the wall outwards (2 2 2 → 4 2), and the
  new value is added to the score. After every move that changed the board one new tile appears on an
  empty square: a 2, one time in ten a 4. The game ends when no move changes the board. There is no
  last tile to reach and no "you won": play on as long as it goes.
- **The same game for the same seed.** The new tiles come from mulberry32 with its whole state kept
  as one number in the game state (`rng`), seeded from `tweeling:<seed>:<size>`. Undo restores the
  board, the score and that number, so taking a move back and making it again brings the same new
  tile: undo never re-rolls. Undo is one step back; it is there again after the next move.
- **Levels are board sizes:** 4×4, 5×5, 6×6. An endless game: no puzzle of the day, no archive
  (`startPage({ archive: false })`). Free: 4×4 as often as you like; 5×5 and 6×6 with the full version
  (`needsUnlock` as for every game: a new game above the first level).
- **Play:** a swipe anywhere on the board (pointer events, at least 24 px, the longer way of the finger
  decides; `touch-action: none` so the page does not scroll), the arrow keys or W A S D, Ctrl+Z for
  undo. A move that changes nothing says so in the status line ("Naar links schuift niets.").
- **The look is our own:** rounded tiles in a calm ramp of eleven tones from Cortibo's own colours
  (`--z-tw1`..`--z-tw11` in `public/css/zirabo.css`): pale tones with ink for the small values, the
  deep puzzle colours (sudoku blue, sterren violet, rose, brick, teal) with white for the big ones; in
  the dark theme the other way round. Numbers in Cortibo Serif. Above the eleventh tone a tile keeps the
  top colour with a ring. A new tile fades in and two that joined grow a little, once; nothing moves
  with reduced motion. Every number is AA (4.5:1) on its tile in both themes
  (`tests/unit/zirabo-style.test.mjs`). The game's own colour (its tile, mark and end card) is moss green
  (`--z-twin`), apart from Schenken's rose next to it in Klassiekers.
- **The end card** is calm, on the page under the board (no pop-up): "Geen zet meer", the score, the
  best on this device for this size (`pref:tweeling:best:<n>`), the biggest tile and "Nieuw spel".
  Undo still works after the end. The game in progress is saved per size on the device, so a reload
  or the tile continues it.
- **Tests:** `tests/unit/tweeling.test.mjs` (slide and join per line and per direction, one join per
  move, score, new tiles 2/4 on empty squares only, determinism by seed, undo restores the generator,
  the end, saved games checked, levels and flag); `tests/e2e/tweeling.spec.mjs` (tile in Klassiekers,
  arrow keys, swipe on touch, undo once, the same new tile after undo, the end card and the best after
  a reload, Nieuw spel, locked 5×5, flag off).

## Schenken (17 Dec 2026)

Mark, 17 Dec: classic casual games are welcome in Cortibo, as our own design with our own name. Schenken
("pouring") is a colour sort puzzle: tubes hold up to four coloured layers; tap a tube, then another,
and the top layers of one colour pour over, onto an empty tube or onto the same colour, as many as fit.
Done when every tube is empty or holds four of one colour. Behind the flag `schenken` ('preview'), in a
new section **Klassiekers** on the home.

- **Rules, generator, solver** (`public/js/klassiek/schenken.js`, pure): a puzzle has n colours in n
  full tubes plus two empty ones. The layers are dealt from the seed (`rng.js`); a deal is kept only
  when no tube starts with three of a colour together and the solver finishes it. The solver is a
  depth-first search over positions (tubes in any order count as one), skipping pours that cannot
  help (a single-colour tube into an empty one; a choice between empty tubes), best pours first. A
  10-colour puzzle is made and checked in a few milliseconds.
- **Levels:** 4, 6, 8 and 10 colours. An endless game: no puzzle of the day and no archive
  (`startPage({ archive: false })`). Free: 4 colours, as often as you like; the full version (€1)
  opens 6, 8 and 10.
- **Colour-blind safe:** ten colours of our own (`--z-pr0..9` in `zirabo.css`, light and dark, the ink
  AA on every one), and every colour also has its own shape in the ink on each layer (rondje,
  driehoek, vierkant, ruit, ster, plus, ring, streep, zeshoek, maan). A tube's accessible name reads
  its layers bottom up as colour and shape ("Buis 2: van onder naar boven rood rondje, geel vierkant").
- **Playing:** tap or click; the picked tube rises and takes the game's colour. Keyboard: 1-9 and 0
  pick a tube anywhere on the page, the arrows move between tubes, Enter or space picks and pours,
  Escape drops the pick, Ctrl+Z undoes. A pour that does not fit does nothing ("Dat past daar niet.").
  Undo (up to 300 steps) and Opnieuw (itself undoable); a move counter and the clock; a calm card
  when solved with the moves, the time and "Nieuwe puzzel". With no pour left the status line says so.
- **Look:** own tubes (rounded bottoms, no glass, no liquid effects), flat layers with a shape each,
  the game's own berry colour (`--z-pour`), its own mark and tile art.
- **Tests:** `tests/unit/schenken.test.mjs` (pour rules, determinism, 280 seeds over all levels fair
  and solved by a replay of the solver's pours, stuck positions, speed, colours and shapes with
  contrast, wiring); `tests/e2e/schenken.spec.mjs` (tile in Klassiekers, shapes and names, a refused
  pour, undo and Opnieuw, solving by tapping on desktop and touch, keyboard and reload, locked levels,
  flag off).

## KISS (17 Dec 2026)

Mark, 16 Dec: "too much info in kleine letters overal ... Wat een tooltip kan zijn, of een enkele
modal voor het spelen is goed. KISS-principe." Like Bazibo's "Zo werkt het" card. Flag `kiss`
('preview': previews and localhost; off on the public domain and in the app), so the live Honeybomb,
Woordzoeker and Sudoku do not change for players until Mark says live. Only presentation and text;
every game plays as before.

- **One how-to card per game** (`public/js/klassiek/howto.js`, `public/css/kiss.css`): the game's
  mark, "Zo werkt het", at most three short lines (Woordraden: one line plus its three marks as
  tiles), one button. Shown once before the first play (kept on the device per game; with storage
  blocked every time), again from the round "?" in the header. The stopwatch waits while it is open.
  Dutch, or English when Honeybomb's EN/NL switch says English (Honeybomb: its own language).
  Honeybomb's "?" opens the card instead of About (About stays in the footer); its button is "OK",
  because Honeybomb's start card has Spelen.
- **No small print on the pages:** the rules line (Sterren), the legend (Woordraden), "Gratis: ..."
  under the puzzles, Honeybomb's how-to sentence and level details, the theme note in Instellingen
  are hidden the sr-only way (screen readers still read them). The first status line only counts
  ("Nog 51 vakjes.") or says nothing; Kruiswoord's clue list folds behind "Alle omschrijvingen" (the
  bar above shows the clue being played). The unlock and code cards are one line and three short
  steps. Anything visible is at least 15px.
- **Icon buttons with a popover:** Notities, Wissen, Ongedaan (Sudoku); Hulpkruisjes, Hint,
  Ongedaan, Alles leeg (Sterren); Controleer, Hint (Kruiswoord). The caption becomes the button's
  aria-label and its popover (hover after 0.35 s, keyboard focus, or a long press, which never also
  presses the button). Honeybomb's level buttons carry their details in the popover; the gear says
  Instellingen.
- **Tests:** `tests/unit/kiss.test.mjs`, `tests/e2e/kiss.spec.mjs` (the other specs start with the
  cards seen: `tests/e2e/how-seen.json`).

### KISS step 2: no Dagpuzzel (17 Dec 2026)

Mark, 17 Dec: "Dagpuzzel mag ook weg. Keep it as simple as possible, not simpler." Under the same flag
`kiss`, so nothing changes for players until Mark says live.

- **The home:** no "Dagpuzzel" badge on any tile; a tap just plays (`simplifyTiles` in
  `public/js/klassiek/home.js`). The Klassiek tiles open a new puzzle, or continue the new one left
  unfinished, as before.
- **Honeybomb keeps its puzzle of the day**, because the daily honeycomb (the same puzzle for
  everyone, the streak, the share line) is the game itself. Its tile opens today's puzzle at the
  remembered level (`/?lang=nl`); when today's is played, its result card offers "Nieuwe puzzel"
  (Vrij spel), and the end of a Vrij spel round offers "Nog een puzzel" only.
- **The other games have no puzzle of the day.** An address without a puzzle of its own (no `nr`, no
  archive date: an old bookmark, the back button to `/klassiek/sudoku/`) plays like the tile: the
  unfinished new puzzle, or a fresh one at the asked (`niveau`), remembered or default level when
  the full version is open, else at the easiest level. "Puzzel van vandaag" is gone from the bar
  under a game and from the locked page; the line above the board says nothing for a new puzzle
  (only "Archief · ma 14 dec" for a day from the archive).
- **Endless games** (`startPage({ archive: false })`, the Klassiekers that follow) have no puzzle of
  the day and no archive with the flag on or off: a bare address always plays a new puzzle, so a
  level above the easiest is never free through a daily address.
- **Free and €1 under KISS:**

| | Free | Full version (€1 once) |
|---|---|---|
| Honeybomb | today's puzzle at every level; new puzzles at Makkelijk, as often as you like | new puzzles at every level |
| The other games | new puzzles at the easiest level, as often as you like | new puzzles at every level, and the archive (the puzzles of the 30 days before today) |

  The unlock card already said "Eén keer €1: elk niveau en het archief, in elk spel." and still
  matches; the screen-reader line under a game says "Gratis: zo vaak je wilt een nieuwe puzzel op
  makkelijk. Elk niveau en het archief horen bij de volledige versie." `needsUnlock` is unchanged:
  without a daily pick, every level above the easiest needs the full version.
- **Tests:** `tests/unit/kiss.test.mjs` (`simplifyTiles`, the bar without "Puzzel van vandaag"),
  `tests/e2e/kiss.spec.mjs` (no badge on the home, Honeybomb's tile opens today's, a bare game
  address plays a new puzzle, locked levels, the end of Vrij spel). Specs that play a game's puzzle
  of the day force `kiss: false`: that is the live behaviour until Mark says live.

### Honeybomb: open clock (17 Dec 2026)

Mark, 17 Dec: "Honeycomb: de tijd maar openhouden, dus score op snel oplossen in plaats van sluiten."
Under the same flag `kiss` ('preview'), so the live Honeybomb and the embed (which never has `kiss`)
keep the fuse until Mark says live.

- **No fuse, no bomb.** The round no longer ends when time runs out. In the fuse's place the bar above
  the grid shows a clock that counts up from Go (m:ss, `formatClock` in `public/js/game.js`), calm: no
  flicker, no red, no wobble. The fuse stays in the page, hidden by `data-clock="open"` on `#app`.
- **Score on speed.** Each hidden word scores `pointsPerLetter` × length plus a speed bonus that shrinks
  with the seconds since the previous word (or Go): `speedBonus` = `speedBonusMax` × (1 − ms ÷ the
  level's `perWordTimerMs`), full at once, nothing from 18 / 14 / 10 s on, never negative. Bonus words
  score `bonusWordPoints` as before.
- **The end.** The round ends when every hidden word is found ("Alle woorden gevonden!") or when the
  player taps **Afronden** / **Finish** (while a round runs; "Geef op" was too harsh, and "Klaar" is
  already the Ready callout). Afronden shows the missed words, as the bomb did. The result card shows the
  words, the round's whole time (instead of the average per word) and the points. Since 21 Dec 2026
  Afronden is a honey pill (the chosen language's yellow) in the header's second row, in the corner beside
  the number and the level, and the bar is just the time and the points (Mark, 21 Dec 2026: "zet deze in
  de hoek naast '#17 Easy' in een gele kleur ... zodat het opvalt"; it sat between the two cells and
  looked like one of them). On a wide screen it follows the level in the header's one row.
- **The "?" mid-round** (21 Dec 2026; Mark: "Tooltip werkt niet bij Honey", tapped during a round): the
  "?" opens the how-to card during a round too, and the round waits while it is open (`Round.pause` /
  `resume`: the countdown, the clock and the next word's speed bonus stand still). Before, the "?" did
  nothing mid-round, a rule from the fuse (which would have burned on); with the fuse it still does
  nothing mid-round.
- **The rest as before.** Ready… Set… Go! and the false start stay: the penalty goes on the clock (and
  on the first word's time, so on its bonus), "Valse start! +2s op de klok". The share line and the
  /r/ link keep their format (`s=found-total-avg-statuses`; 🟩 under `fastWordMs`, 🟨 slower, ⬛ only
  for words missed when the player stopped; an average above 99.9 s, possible only now, reads 99.9 s in
  the text as in the link). Streak and stats as before (the stored result also keeps `timeMs`, whole
  milliseconds rounded down like the clock); Vrij spel plays the same way. The how-to card says it in one line: "De klok loopt: hoe
  sneller, hoe meer punten." The level popover drops "s per woord".
- **Tests:** `tests/unit/game.test.mjs` (the speed bonus never negative, points and total, no end by
  the clock, stop, the false start on the clock, flag off still booms), `tests/unit/kiss.test.mjs`
  (wired to `kiss`, never in the embed), `tests/e2e/honeybomb-open.spec.mjs` (far past the old fuse
  the round runs on, all words found ends with time and points, Afronden shows the missed words,
  Dutch, Vrij spel, flag off via the config: the fuse still ends the round). `tests/e2e/game.spec.mjs`
  plays the live fuse with `kiss: false`.

### Honeybomb: the words in the result card (18 Dec 2026)

Mark, 18 Dec (mail 19:42): "honeybomb ook na afloop de woorden laten zien". Behind the flag
`honeybomb-woorden` (**'preview'**: previews and localhost; Honeybomb is live in the app and on the public
domain, so their card stays as it is until Mark's word; then 'on').

- **What it shows.** Under the numbers the card lists **Gevonden woorden** (in the order found), **Gemiste
  woorden** (short to long; a tap shows the word's place on the comb, as the pills did) and, when there are
  any, **Bonuswoorden**, each with its count, as quiet pills (found: a soft green rim, missed: the outlined
  pill, bonus: a honey tint), 14 px bold capitals. A group without words is left out. A reload (one play
  per day) shows the same words.
- **Once.** While the card is up, the pill row above the comb steps aside (`data-end-words`), so every
  word stands once and the card fits a phone better.
- **Tests:** `tests/e2e/honeybomb-woorden.spec.mjs` (found, missed in order, bonus, the pill row hidden, a
  tap on a missed word, inside the window and no word cut off at 360×640, 390×844, 768×1024 and 1280×800,
  a reload, Dutch, flag off), `tests/unit/honeybomb-woorden.test.mjs` (the flag, the strings, the wiring).

## Kiezels (17 Dec 2026)

Mark, 17 Dec: "Dat soort klassiekers wil je." A calm falling game for the new section
**Klassiekers**, behind the flag `kiezels` ('preview'). The first version had its own small groups of
one to three pebbles. Mark, 17 Dec (mail, 10:39), after playing it: "WAAROM EEN BLOKJE VAN 1??????
Dit kan echt niet.", and it had to be the classic game (its name left out here on purpose). So the
pieces are now the classic set: every group is four
pebbles, in the seven ways four cells can join side by side, with the usual feel. Our look, name and
pace stay.

**The rules** (`public/js/klassiek/kiezels.js`):

- **Seven groups of four** (`SHAPES`): a straight four, a square, and the five bent ones, each in its
  own square box (4, 2 or 3 cells wide). No group of one, two or three exists any more.
- **A bag of seven.** The groups come in bags of all seven, shuffled from the game's seed (`pieceAt`):
  fair (never more than twelve others between two of the same group) and the same for the same seed,
  so a saved game needs only its counter.
- **Turning** a quarter at a time inside the group's box (four turns, the square looks the same in
  each); arrow up and X turn clockwise, Z the other way. When the turned group does not fit, it tries a
  few small shifts (`KICKS`: one column either way, one row up, two columns, one row down, two rows up
  or down, so the straight four turns upright on the floor too) and stays as it was when none fits.
- **Soft and hard drop.** Arrow down (or a slow drag down on the tray) moves one row and gives a
  fresh row of time; space (or a quick swipe down) drops it all the way.
- **Rows.** A full row clears and **every row above moves down as a whole**: the classic behaviour.
  The first version's rolling pebbles (each pebble falling down its own column after a clear, with
  chains) are gone: with groups of four they would break the shapes the player builds and make the
  board hard to read.
- **Score.** 1 point for every group that rests; 10, 30, 60 or 100 for one, two, three or four rows
  at once. The first version's one-colour bonus is dropped: with one colour per group a full row of
  11 in one colour can hardly happen, so the calm reward is clearing more rows at once.
- **The end** comes when the next group has no room at the top.

**Why the classic shapes are fine, and what keeps it ours.** The seven shapes of four cells, falling,
turning and clearing full rows are a game mechanic: rules, not protectable expression. What a US court
counted as protected in 2012 (the case about a close copy of the best-known game of this kind) was the
look: its board of 10 by 20, square bevelled coloured blocks, the shadow piece showing where a piece
lands, and so on. We keep all of that distinct:

- **Round pebbles** in Cortibo's calm style (a soft rim, no bevel, no square blocks).
- **A tray of 11 by 18**, not 10 by 20, with rounded corners on the tray's paper tone.
- **No ghost or shadow piece**, no flashing: a full row fades out in a quarter of a second (not at all
  with reduced motion).
- **Our own colours and marks**: seven soft pebble colours, one per group (`--z-kz1` … `--z-kz7` in
  `public/css/zirabo.css`), and every colour carries its own ink mark (dot, ring, bar, cross, triangle,
  two dots, diamond), so nobody needs to tell the colours apart.
- **Our own name**, Kiezels, and no other game's name anywhere in the code, the texts or the docs.
- **Calm, fixed speeds**: Rustig 1 s, Gewoon 0.7 s, Vlot 0.45 s per row, never faster during a game.

**Playing.** Touch: a tap on the tray turns the group, a sideways drag moves it column by column, a
slow drag down moves it down row by row, a quick swipe down lets it fall; the buttons below (left,
turn, right, drop, pause) are icon buttons with their name as label and popover. Keys: arrows left and
right, arrow up or X to turn, Z to turn the other way, arrow down one row, space to drop, P to pause.
"Hierna" shows the next group in a box of 4 by 2. The game holds while the page is hidden, the how-to
card or a dialog is open, or on pause, and keeps its place on the device (`saveProgress`: board,
counter, score, the falling group's turn and place). The save carries a format version (`v: 2`); a save
of the first version (8 by 14, no version) is refused and the player starts a fresh game, never a broken
one. The end is a quiet card in the page: points, rows, the best score on this pace
(`pref kiezels:best:<level>`, on the device only) and "Nieuw spel".

**Free and €1:** endless, so no puzzle of the day and no archive (`startPage({ archive: false })`):
Rustig is free as often as you like; Gewoon and Vlot belong to the full version.

**Tests:** `tests/unit/kiezels.test.mjs` (the tray of 11 by 18; seven groups of four connected cells,
seven different shapes and 19 fixed turns; four turns, the other way back, small shifts at the walls,
the floor and the top, boxed in no turn; the bag of seven, fair and the same per seed; entering in
the middle; rows clear and the rows above move down whole; four rows at once; the end; a kept game,
tampered and old-format saves refused); `tests/unit/zirabo-style.test.mjs` (seven different pebble
colours, the ink mark AA on each in both themes, seven different marks); `tests/e2e/kiezels.spec.mjs`
(tile in Klassiekers, keys including both turns and the fixed pace, touch tap, drag, slow drag down,
swipe and buttons, one and four rows through a test hook on localhost only, the 4-by-2 preview, pause
on the card, P and the background, the end card and the best after a reload, a kept game and an old
save refused, locked paces, flag off); `tests/e2e/layout.spec.mjs` (the tray at four sizes).

## The layout grid (17 Dec 2026)

Mark, 17 Dec (mail, after trying the previews, with two screenshots): "Overal moet de app er echt
beter uitzien. Dit is slordig werk, zie de screens. Geen aligning van CSS, schots en scheef." Sudoku's
tool buttons overlapped and spilled their labels, Schenken's tubes stood in a ragged left-hand grid
with the counter, undo and "Nieuwe puzzel" each somewhere else. Bazibo is the bar.

- **One column per page** (`public/css/klassiek.css`, "the layout grid"): every game page is one
  centred column, and everything in it is exactly as wide as the board: the header, the level switch,
  the status line, the tool row, the bar under the game. On a phone the column is the screen minus
  16px each side; at most 560px; on a short, wide screen (a laptop) it narrows until the board and its
  rows fit the height (`--play` from `--reserve`, the height of everything around the board, per game).
  The column is a size container, so boards measure the column (`cqw`), not the window.
- **One spacing scale** (4, 8, 12, 16, 24) and **one height per kind of control**: every button 48px,
  every switch 44px. A row of buttons shares the width equally (the tool row is a grid of equal
  columns, the bar under the game splits evenly, a card's buttons grow to full width when they wrap).
- **The level switch** spans the column in equal parts (a longer label takes what it needs); a level
  of the full version carries a small drawn lock in the text colour instead of the emoji (which
  differed per phone and pushed the label onto two lines). Kruiswoord and Woordraden put the puzzle's
  language beside the levels, or on its own centred row under them on a phone.
- **Per game:** Schenken's tubes stand in one row up to seven, otherwise two equal rows (8: 4+4, 10:
  5+5, 12: 6+6), each tube as wide as its share of the column (at most 60px); the move counter is a
  quiet cell in the tool row. Tweeling's points, best and undo are one row above the board. Kiezels'
  tray stands in the middle with "Hierna" in a quiet row above it. Woordraden's board follows the
  height, so board and keyboard fit together. Woordzoeker's word list, every status line and the locked
  page are centred. The archive's select carries our own chevron, inset like the buttons' padding. The
  home's gear lines up with the right edge of the tiles. Honeybomb's header keeps one row on a phone
  (the logo makes room for "Vrij spel" and the level).
- **Board text follows the column** (`cqw`), not the window, so a board narrowed to fit a laptop's
  height keeps its letters inside its squares.
- **The status line keeps its room** under the board even when empty, so the rows below never jump
  when a message appears.
- **Header:** the name takes the room between the round buttons and ends in "…" rather than pushing
  them out; on a phone the puzzle's mark makes room for the name.
- **Tests:** `tests/e2e/layout.spec.mjs` opens every page (home, Instellingen, Honeybomb, every game,
  the unlock card) at 360×640, 390×844, 768×1024 and 1280×800 in every browser of the suite and fails
  when anything sticks out of the window, a label spills out of its button, switch, pill or title,
  the buttons of a row differ in top or height, a row is not exactly as wide as the header, or the
  column or the play area is off centre; and checks Schenken's rows for 6, 8, 10 and 12 tubes.
  `node scripts/page-shots.mjs <dir>` takes the same pages at the four sizes in light and dark, Dutch and
  English, for a look by eye; `node scripts/contact-sheet.mjs` puts shots side by side.

## Bazibo's craft in Cortibo's colours (17 Dec 2026)

Mark, 17 Dec 15:55 (mail, after #34-#38, with a shot of Schenken in English): "Is dit opgeknapt? Kijk eens
hoe we dit in Bazibo deden. Daar is alles stukken netter. Dit soort slordigheden kunnen niet door naar
productie." The tops of the tubes looked cut off, a big empty area stood under the board, the board was
unframed. So not another alignment tweak: Bazibo's visual system, ported to Cortibo's own colours and fonts.

**What Bazibo does** (`~/bazibo/web/css/style.css`; reference shots from bazibo.nl in
`~/.local/state/experiments/shots-zirabo-parity/bazibo/`):

- *Header:* back left, title in the middle, one action right; the buttons are 60px raised squares (radius
  22, white, a 5px pressed edge in a tint of the brand plus one soft shadow) that sink 4px when pressed.
- *Depth:* everything tappable is raised the same way (a pressed edge and one soft shadow); nothing has a
  hard 1-2px outline. Cards and sheets radius 32, tiles and icon buttons 22, cells 14, chips 8.
- *Play area:* the board stands framed (a card with a tinted border, or a thick board edge with a pressed
  edge under it) in the middle of the screen; the controls are one group under it. Glasses have a rim that
  stands out past the walls, a glint and a rounded foot: nothing looks cut off.
- *Pickers:* level cells and segmented pills with a 3px border; the chosen one filled.
- *Spacing:* a 4px grid (4, 8, 12, 16, 24, 32, 48); one type scale (1.25 on 16px), heavy weights.
- *End cards:* a centred card with a big title and one full-width main button.

**What Cortibo now does** (`public/css/zirabo.css` tokens, `public/css/klassiek.css` components; the same
for every game page, so all games look like one product):

- *Tokens:* five radii (`--z-radius-xs` 8 cells/keys, `-s` 12 switch segments, `--z-radius` 16 buttons,
  `-l` 22 panels/cards, `-xl` 28 dialogs), the spacing scale `--z-space-1..6`, and depth: `--z-edge` (the
  pressed edge), `--z-edge-primary`, `--z-rim` (a hairline), `--z-shade`, combined in `--z-raised` and
  `--z-sunk`; `--z-glint` for glass. Light and dark each have their own values.
- *Header:* back, "?" and the gear are 48px raised squares (radius 16) that sink 2px when pressed; back is
  a drawn chevron (the link keeps its label); no rule under the header. Honeybomb's own header buttons
  (style.css) take the same shape in its honey colours.
- *The play panel:* a game page is at least as tall as the window (`.kl[data-game]`, `100dvh`) and its
  `<main>` is a framed panel (surface, radius 22, hairline, pressed edge, one soft shade) that hugs its
  board. The panel with the controls under it (and a line that belongs to the board, like Woordzoeker's
  theme or Tweeling's points) stands as one group in the middle of the room under the header: the room
  above and below is shared, never one dead area under the game, and the panel is never a stretched
  empty card. The panel is a size container (`cqw`), so the board measures the panel's inside; `--pp`
  is its padding and `--play` (the board's width) leaves room for it. Every game page fits 390x844 and
  1280x800 without scrolling, except Kruiswoord (grid, clue bar, keyboard and clue list).
- *Buttons:* no outlines; raised (`--z-raised`), radius 16, 48px; the main one in the ink with its own
  edge; pressed tools in the puzzle's soft colour with a 2px ring; disabled faded (the shape stays). The archive select,
  Sudoku's number pad and the keyboards' keys are raised the same way.
- *Switches:* a track in the quiet surface with the segments inside (radius 12); the chosen segment
  raised in the ink. Kruiswoord's and Woordraden's language switch is the same track.
- *Schenken:* every tube is a glass: open top with a rim drawn past both walls (by shadows, so it takes
  no room and is never cut off), a glint, a foot as round as the tube is wide. Six tubes stand as 3 + 3 on
  a tall phone (max-width 480px, min-height 740px), so the glasses are big and fill the panel; a short
  phone and wider screens keep one row; 8, 10, 12 tubes as before.
- *Woordzoeker:* the words are chips; a found one in the puzzle's colour, struck through.
- *End cards* (Schenken, Tweeling, Kiezels): one look, the puzzle's soft colour, a display-face title,
  one main button up to 280px wide. *Dialogs* and the how-to card: radius 28, no border, a deep shade.
- *Instellingen:* its cards have the panel's look. The home's gear is the header's square.
- *Focus rings* never cut off: Sudoku's cells (in a board that clips its corners) and Honeybomb's language
  pill draw the ring inside.

**Tests:** `tests/e2e/layout.spec.mjs` adds a clipping check on every page at every size: no element's
box, outer shadow (blur counted half) or focus ring (each control is focused in keyboard mode and its
ring measured) reaches past the padding box of any ancestor that clips it (overflow hidden or clip; a
scroller's sides; a scroller that does not scroll, like an open dialog, also up and down). Schenken: rows per count and size (3 + 3 on a tall phone, 6 on a short one and on a
laptop), and every glass with its rim inside the panel, also a picked one. Evidence:
`~/.local/state/experiments/shots-zirabo-parity/` (every page at 390x844 and 1280x800, light and dark, NL
and EN; the Bazibo references; `parity.png` side by side).

## The visual language: stage, rail and one family (17 Dec 2026)

Mark, 17 Dec (mail): Cortibo still looked sloppy next to Bazibo. After #40 five gaps were left: Kruiswoord
scrolled, a laptop showed one narrow column, Honeybomb looked like another product, the controls were plain,
small boards stood in wide empty panels. This pass replaces the per-game height guesses (`--reserve`,
`--play`) of the two sections above; the rest of them still holds.

**The visual language in ten lines**

1. *Calm paper, dark ink, one colour per puzzle.* Newsreader ("Cortibo Serif") for names, titles and end
   cards; Public Sans ("Cortibo Sans") for everything you press or read while playing. Never an emoji as an icon.
2. *Everything you can press is raised* (a hairline, a pressed edge, one soft shade) and sinks when pressed;
   everything that only tells (time, points, moves) is a quiet sunk cell. No hard outlines.
3. *The board is the page.* It stands in a framed panel (`.kl-panel`) that hugs it, in the middle of the
   stage (the page's `<main>`); the stage takes all the room the rows around it leave and the board sizes
   itself to it (container units), so a page fits its window by construction.
4. *Three sizes of one rhythm:* a short phone is compact (44px controls, 8px gaps), a tall phone roomy (56px,
   16px), a wide screen (960px and wider, landscape) puts the stage left and every control in a rail on the
   right, in the middle of the board's height: Sudoku's digits become a three-by-three pad, the keyboard
   and the clue stand beside the grid.
5. *One spacing scale* (4, 8, 12, 16, 24, 32, 48), five radii (8, 12, 16, 22, 28), one height per kind of
   control per size (`--z-btn-h`, `--z-switch-h`, `--z-key-h`, `--z-head-h`).
6. *Type scale:* 15px is the floor (switch labels), 17px for buttons and lines you act on, 24–26px serif for
   page names and card titles; a board's letters are a fixed share of its square (they grow with the board).
7. *Pictures, drawn by us:* each puzzle has one illustration in its own colours (the home's tiles, bigger on
   a wide screen) and one mark (headers, how-to cards); end cards carry a medal in the puzzle's colour.
8. *End cards lie over the board* (Tweeling, Kiezels, Schenken): the board shows through, nothing on the
   page moves when a game ends; a title in the serif, the numbers in one tidy list, one main button.
9. *Honeybomb is family:* the same paper, header, raised controls, framed board and two-column layout; honey
   stays where it means something (the comb, the chosen level, Play, the panel's pressed edge). Only under
   the flag `kiss` (`<html data-family>`, `.app[data-kiss]`), so the public Honeybomb is untouched.
10. *Tested, not eyeballed:* `tests/e2e/layout.spec.mjs` checks every page at four sizes for spilling, clipping
    and alignment, that every game fits without scrolling (360×640 to 1920×1080),
    the rail beside the board on a wide screen, the panel hugging its board, and the end card inside its panel.

**Second pass (17 Dec, later):** the list of what was still short, worked off.

- *One end card for every game* (`js/klassiek/endcard.js`, `.z-end`): Sudoku, Sterren, Woordzoeker,
  Kruiswoord and Woordraden now end with the same card as Tweeling, Kiezels and Schenken: the medal (a tick,
  or a flag when the game is over rather than won), the title in the serif, the numbers as one list of
  label and value, one main button and, on a puzzle, "Bord bekijken". The medal pops and eight small dots
  leave it once (0.8 s; nothing under reduced motion). The card takes the focus, not its button, so an Enter
  typed out of habit never starts a new puzzle unseen. A puzzle opened again later shows its status line only.
- *How-to cards carry the puzzle's own drawing* (`js/klassiek/art.js`, the home's tiles; a unit test keeps
  them equal). The unlock card is built like the how-to card: a medal, centred, buttons one under the other.
- *Schenken is liquid:* the layers lie wall to wall and on each other, equal colours run together, the top
  one has a light meniscus; the shape per colour stays. *Narrow boards* (Kiezels, Woordraden) get a stage as
  wide as their panel on a wide screen, so board and rail stand together in the middle.
- *Honeybomb:* on a phone the result card lies over the comb (nothing scrolls after a round); the missed
  words stand once, as the dark pills; on a wide screen the rail carries the words as a card with their
  count, the word being made in its own field, and bigger numbers.
- *Kruiswoord* fits 360×640 (lower keys, tighter rows); *Woordraden's* switch reads "4 letters · 5 · 6", so
  the language stands beside it on every phone.

**Reviewed** by agy (Gemini) as a strict designer on the contact sheets, five rounds: 5.5 and 6.5 in the
first pass, then 7, 8 and 8 out of 10 against Bazibo in the second (the aim was 8.5: not reached). Taken
from the last rounds: Honeybomb's result in the shape of the end card, missed words as quiet pills, links in
the ink, the locked card with a title and its main button first, the clue list as a button, nothing doubled
beside an open end card, one header place on a wide screen, softer board lines in the dark, Kruiswoord's
squares apart from their ground.

**Still short of Bazibo** (agy's last list, and ours): the pieces stay drawn rather than illustrated (no
characters, no sound) and the celebration is one small burst; Sterren's five sizes sit tight in their
switch; Kiezels' "Hierna" box is small; an end card in Woordraden's narrow four-letter panel is tight; a
board on a tall phone is limited by the width, so room is left above and below it (most on Schenken and
Tweeling, and above Honeybomb's start card); Kruiswoord's squares on a 360×640 phone are small.

**Contrast and both languages (17 Dec, 22:25 and 22:52, Mark after the preview):** "Iets meer contrast in
de kleuren" and "niet alles is in Nederlands en Engels". The palette went a notch up in both themes (deeper
ink and soft ink, firmer lines, edges and quiet surfaces, a stronger coloured edge under the panels and
tiles; every pair still AA or better). For the languages a second test reads every page and every card
(how-to, unlock, the end cards, one of them really played) in Dutch and in English and fails on any text
that is the same in both and is not a shared word (`tests/e2e/english.spec.mjs`, "both languages"); it
found nothing left on the Cortibo pages. Woordzoeker's word lists are Dutch only: the English page now says
so ("Theme (Dutch words)"). What a player on the public site or in the app sees is decided by the flags
`taal-en` and `kiss` (both 'preview'): with them off everything but Honeybomb is Dutch only.

## English for the whole platform (17 Dec 2026)

Mark's screenshot of 17 Dec showed Sudoku's tools as "✎ Notes / Knowledge / Undone": his browser had
machine-translated the Dutch page ("Wissen" read as German). The platform's own words were Dutch only
(the gap in [more games](plans/more-games.md#gaps-and-questions)). Behind the flag `taal-en`
('preview'), every Cortibo page now speaks Dutch or English.

- **Which language** (`public/js/klassiek/lang.js`, `chooseLang`): the player's choice in
  Instellingen › Taal (Automatisch, Nederlands, English; kept as `pref:taal`), else Honeybomb's EN/NL
  choice on the device, else the browser's first language that is Dutch or English, else Dutch. A firm
  choice in Instellingen also sets Honeybomb's, so the honeycomb opens in the same language; the home's
  Honeybomb tile and "Over Honeybomb" pass it along. `<html lang>` follows, so a browser no longer
  offers to translate. Flag off: Dutch, exactly as before.
- **How:** the pages stay written in Dutch. In English, `startLang` swaps every fixed Dutch line of the
  page (texts, `aria-label`, `title`, `data-tip`, the title and description) through one table (`EN`),
  and a MutationObserver does the same for anything set later (a status line, a dialog, the unlock
  card) before it paints. A sentence with a number or a name in it is written in both languages where
  it is made (`tx(nl, en)`). The puzzle's own words are never swapped (`data-no-swap`, `lang="nl"`).
  An English page waits unpainted (`data-lang-wait`, set by `js/theme.js` from the same choice, only
  where the flag was on at the last visit) until its words are swapped, at most 1.5 s, so it never
  flashes Dutch; with the flag off nothing waits. Instellingen › Taal › Automatisch clears Honeybomb's
  choice too; a page brought back by the back button in an older language reloads.
- **Content:** Kruiswoord and Woordraden start in the platform's language (their own NL/EN switch
  still picks the words); dates use `en-GB`. Woordzoeker's word lists were Dutch only until 2 Jan 2027; since then sixteen English
  themes that read the same in the US and the UK, under the flag `en-neutraal` (README, "English for the US and the UK").
- **English names** of the games: Word Search, Crossword, Word Guess, Sudoku, Stars, Pour, Pebbles,
  Double Up (Twins until 18 Dec 2026; Honeybomb stays Honeybomb); sections Words, Logic, Classics.
- **Tests:** `tests/unit/lang.test.mjs` (the choice, the swap, every visible line of every Cortibo page
  has its English, the flag); `tests/e2e/english.spec.mjs` (every page, the locked
  page, the unlock card and the code card in English without a Dutch word left on the page or in a
  button's name; Instellingen › Taal both ways; flag off stays Dutch). The rest of the suite plays in
  Dutch (`pref:taal` in `tests/e2e/how-seen.json`).

## German, French and Spanish (25 Dec 2026)

Mark, 25 Dec 2026: "I think we need Cortibo to also work with German, French and Spanish." Behind the flag
`taal-defres` ('preview': the website's previews and localhost only, never the app; 'on' only after Mark's word).

- **Message tables per language.** The pages stay written in Dutch, and every language has one table keyed by
  that Dutch text: `EN` in `public/js/klassiek/lang.js`, German, French and Spanish in `lang-de.js`,
  `lang-fr.js`, `lang-es.js` (each also carries its how-to cards and their words). Only the page's language is
  loaded (a dynamic import; `startLang` is async and the three pages that start it await it).
- **msg instead of tx pairs.** A sentence made in code is `msg('Nog {left} {left|poging|pogingen}.', { left })`:
  the table's line for the Dutch template, `{name}` filled in (numbers through `Intl.NumberFormat`, a thousands
  mark only from 10 000 on), `{n|one|other}` by `Intl.PluralRules` (French 0 is singular). The ~375 `tx(nl, en)`
  pairs were turned into `msg` keys with their English moved into `EN`. `tx` stays as the way for a word from a
  game's data (a symbol, a colour, a piece, a picture): the Dutch, the English, and in another language the
  table's line for the Dutch. Logigram still uses `tx` pairs: it is Dutch and English only (Raadsel moved to `msg` on 28 Dec 2026).
- **Which games a language has.** `GAME_LANGS` in lang.js: Honeybomb, Woordzoeker, Kruiswoord, Woordraden,
  Groeiwoord (their word lists) and Logigram, Raadsel (their clues and stories) were Dutch and English only (Raadsel in
  every language since 28 Dec 2026).
  In German, French and Spanish their tiles are hidden (`home.js`, the section Woorden with them) and their
  pages send the player home (`shell.js startPage`); thirteen games remain. Phase 2 adds a language to a game
  once its word lists are in (licences in data/LICENSES.md practice).
- **The choice.** Instellingen › Taal adds Deutsch, Français and Español (made by settings.js only under the
  flag, three to a row); else the browser's first language Cortibo speaks. Honeybomb's own EN/NL choice is only
  written for Dutch or English. A German choice made on a preview is ignored where the flag is off (the next
  rule decides). `theme.js` holds the page unpainted until the table is in, as for English.
- **Notation.** Chess moves in each language's piece letters (de K D T L S, fr R D T F C, es R D T A C);
  backgammon's bar and borne off per language (`PLAY_WORDS`). Dates through `locale()`.
- **Tests.** tests/unit/lang.test.mjs: every key of EN and every data word in every table with the same
  placeholders, no swap that turns into another key, a how-to card for every game a language plays, numbers
  and plurals, chess letters; tests/unit/msg-keys.mjs lists every `msg` key of the code. tests/e2e/talen.spec.mjs:
  every page and card a language offers has no text left that is the same as in Dutch or English, nothing spills
  out at 360 px and on a desktop, the games of words hidden, the switch, the flag off.
- **Translations.** Written per language from the Dutch and the English with one glossary (game names,
  du / vous / tú), proofread by a second model (agy) and fixed. Store texts for the release that turns the flag
  on: store/talen/.

## The games of words in German, French and Spanish (26 Dec 2026)

Phase 2 of `taal-defres` (docs/plans/talen-woordenlijsten.md). Mark, mail 26 Dec 2026 00:59 CET: "Ja, akkoord".

- **The letters** (`public/js/klassiek/letters.js`, shared by the pages and the generator): Dutch, English and
  French a to z (French folds every accent); German a to z plus Ä Ö Ü, ß written SS; Spanish a to z plus Ñ.
  `fold()` puts a word into the alphabet, `KEYBOARDS` gives each language its keyboard (QWERTZ with Ü Ö Ä,
  AZERTY, QWERTY with Ñ), `keyLetter()` takes a typed key (a French keyboard's é counts as E).
- **The lists** (`generator/wordlists-more.mjs` through `generator/wordlists.mjs --lang de,fr,es`): spelling
  list plus Tatoeba counts as for Dutch and English; German's name filter looks at what comes before a
  capitalised word, since every German noun has a capital. `generator/blocklist/<lang>.txt` plus the
  LDNOOBW lists at build time.
- **The games:** on a German, French or Spanish page Woordraden, Groeiwoord, Kruiswoord and Woordzoeker play
  in the page's language, without the NL/EN switch (Dutch and English pages keep theirs). Their files per
  language: `generator/woordraden.mjs`, `generator/groeiwoord.mjs`, `generator/kruiswoord.mjs` (our own clues,
  `data/kruiswoord/<lang>.txt`) and `generator/woordzoeker.mjs` (16 themes, `data/woordzoeker/<lang>.txt`;
  filler letters by the language's letter frequency). `GAME_LANGS` in lang.js opens a game per language.
  Honeybomb and Logigram stay Dutch and English for now; Raadsel plays in all five since 28 Dec 2026.
- **The read-through before going live (26 Dec 2026;** Mark, mails 26 Dec 09:47 and 10:15 CET: "Laat maar goed
  nalezen en dan live", "Ja mag live"): every German, French and Spanish text a player sees (the three tables,
  the crossword clues, the word-search themes and their solutions, store/talen/) read by agy as a native-level
  editor (all of it) and by an Opus reviewer per language (a 40% sample, then everything agy flagged and every
  fix); real errors fixed, taste-only rewordings left. Gameplay fixes from it:
  - **ß types SS** (`letters.js keyLetter`: a German keyboard's ß typed nothing): Woordraden types both letters
    only if both fit in the row, Groeiwoord takes two S from the pool or none, Kruiswoord only where
    both land in the selected word (the square and the open one after it; never over a crossing letter or a hint).
  - **The word-search list in each language's own spelling**: `data/woordzoeker/de.txt`, `fr.txt`, `es.txt`
    write every word and solution as a reader writes it (German nouns with a capital and ß, French accents and
    œ, Spanish accents); `generator/woordzoeker.mjs` folds them for the grid (`SPELLED`) and gives the page a
    `show` map per theme, so the list says Löffel, Straße, élève, calabacín instead of löffel, strasse, eleve,
    calabacin. Dutch is unchanged. The spellings came from the dictionary sources ranked by Tatoeba, checked by
    the reviewers in context (serre, brise, côte, foret, tallo, salto).
  - **Spanish words RLA-ES lacks** (`generator/wordlists-more.mjs ES_EXTRA`: judo, kiwi, tucán, brócoli,
    calabacín with their plurals; in the RAE's dictionary, Wiktionary and Tatoeba): back in the themes.

## The first production version (18 Dec 2026)

Mark, 17 Dec 2026 (issue #46): "zirabo kiss live", "live" for the games, and after the preview
"really starting to look like something … can go to the play store for a first prod version". So the
nine platform flags in `public/config.json` are `"on"`: `home-secties`, `kiss`, `taal-en`, `sterren`,
`kruiswoord`, `woordraden`, `schenken`, `tweeling` (Verdubbel) and `kiezels`. They call nothing outside
the site, so the app's CSP stays `connect-src 'self'` and the Play Data safety answer stays `No`.

- **The app** (`scripts/build-app.mjs` keeps `"on"`): what the preview showed, in Dutch or English
  (the device's language decides, Instellingen › Taal overrides), the new Honeybomb, nine games.
- **The website:** the acceptance site `honeybomb.pages.dev` (behind Access) gets the same. The public
  domain is not attached yet, and `klassiekPublic: false` still keeps Klassiek off it.
- **Not on:** the three code flags (`code-tellen`, `code-ophalen`, `apparaten-vergeten`) stay
  `"preview"` until the Data safety form is changed first (store/forms.md step 11).
- **The test build** stays out: `scripts/check-no-test-build.mjs` runs on `public/`, `app/www/` and
  the AAB as before (docs/how-to/test-build.md).

## Legpuzzel (18 Dec 2026)

Mark, 18 Dec (mail, 10:04): "Zirabo mag een preview legpuzzel krijgen met 16, 32 of 64 vlakjes. Kijken of
dat werkt." A jigsaw of our own pictures, behind the flag `legpuzzel` (**'preview'**: the branch previews,
`honeybomb.pages.dev` and localhost; off on the public domain and in the app, `scripts/build-app.mjs`), in
**Klassiekers**. English name: Jigsaw.

- **Levels: 16, 32, 64 pieces.** 4×4; 8×4 on a wide picture and 4×8 on a tall one; 8×8. Endless
  (`startPage({ archive: false })`): 16 free as often as you like, 32 and 64 in the full version (`needsUnlock`,
  the same rule as every game).
- **Pictures** (`public/klassiek/legpuzzel/img/`): six of our own, 4:3 or 3:4 (a polder, a still life, a dune
  path, painted tiles, a beech wood, a flower stall), made with Imagen through agy for this project; prompts,
  checksums and how: `data/legpuzzel/PROVENANCE.md` (also in `data/LICENSES.md`). No stock photo, no artist's
  style, no brand. 180-330 KB each; the service worker caches a picture once it is seen.
- **The pieces** (`public/js/klassiek/legpuzzel.js`, pure): our own generator. Every inner edge is one curve
  shared by the two pieces beside it: a round head on a narrow neck on one side, the same curve as the blank
  on the other, its place along the edge, size and a slight wave from the seed (`rng.js`). Outer edges are
  straight. A piece is an SVG: its outline filled with the picture (one shared pattern, so the picture is fetched and decoded once) and the cut drawn over it.
- **The table** (`tableLayout`): the board takes at most 60% of the table one way (under or beside it,
  whichever gives the bigger board); the tray is the rest. The tray packs its pieces row by row without gaps,
  centred (`trayFit`, `packTray`): as big as they fit (at most the board's size), never smaller than a cell
  of 32 px; a slot holds a piece's cell and a tab's reach, so a tab never lies on another face. When the
  pieces do not all fit at that size (32 and 64 on a phone), the tray shows them in turns: **Meer stukjes** shows
  the next turn, and the next one comes by itself once a turn is laid. A piece taken from the tray leaves its
  slot open, so nothing else moves; finished, the picture takes the whole table.
- **Playing:** drag a piece; let go within half a cell's shorter side of its place (at most 40 px, at least
  18 px but never more than 65% of the cell: a fingertip's error; Mark 18 Dec: "32 stukjes werkt niet", the
  12-17 px of 40% was too tight on a phone) and it snaps in (`snaps`). A finger carries a piece smaller than
  56 px just above itself (12 px over its top), so it stays in sight; a finger that moves less than 10 px is a
  tap (a mouse 6 px); let go on the table it lies there at full size (it keeps its share of the table after a
  resize); let go in the tray it goes back into the tray. Or tap a piece and then its
  place ("Daar hoort dit stukje niet." for another one). Keys: Tab to the tray, the arrows choose a loose
  piece, Enter or space picks it up, the arrows move a ring over the board, Enter lays it, Escape puts it back.
  A piece's name says only its number in the tray and whether it is an edge piece.
- **Tools** (icon buttons with a popover): the count (3/16), **Meer stukjes** (only when the tray shows its
  pieces in turns), **Plaat bekijken** (the whole picture over the
  board until pressed again), **Alleen randstukjes** (only edge pieces in the tray; off by itself once they
  all lie), **Voorbeeld op de plaat** (the faint picture on the board, on by default, kept on the device).
- **The end:** the shared end card over the board ("Klaar", pieces, time, the picture's name), "Bord bekijken"
  shows the finished picture. Progress (the pieces laid, where the loose ones lie for the same table size,
  the time) is kept per puzzle on the device.
- **Look:** its own colour (`--z-jig`, a warm wood brown, light and dark, AA), its own mark and tile (a board
  with a picture and one piece lifted out), the shared panel, rail, header and tool row.
- **Tests:** `tests/unit/legpuzzel.test.mjs` (grids per picture, determinism, the pieces tile the picture
  exactly by area, tab and blank on every inner edge and straight outer edges, interlocking, edge counts,
  layout, scatter on the table and off the board, the snap, the pictures' size and provenance, free and €1,
  the flag, wiring); `tests/e2e/legpuzzel.spec.mjs` (tile, a 16-piece puzzle dragged to its end card, a
  piece let go elsewhere stays loose, tap and tap, the keys, a reload, edge filter, peek, faint picture,
  locked 32/64, 32 on a phone in turns and a piece back into the tray, a phone that never offers 64 and plays a
  64 begun elsewhere as 32, the smallest phone with 16 only, flag off); `tests/unit/foto.test.mjs` and
  `tests/e2e/legpuzzel-foto.spec.mjs` (a JPEG with EXIF orientation 6 comes out upright and 3:4, red on top,
  kept on the device, no request leaves the page, reload, the last photo back, a file that is no picture, the
  camera input, flag off and a photo that is gone); `layout.spec.mjs` (16 and 64 at six sizes), `english.spec.mjs` (the page and its
  end card in both languages).
- **Reviewed** by agy (Gemini): code and shots. Taken: the packed tray in turns (no holes at the start, no
  pieces in thin strips beside the board, none smaller than 32 px), peek off when a piece is picked, placed
  pieces under loose ones after a reload, a drag that loses its pointer, a resize that keeps the pieces on
  the table, saved places checked, the finished picture centred, one lighter shadow.
- **Sizes a screen can hold** (Mark, 18 Dec: 64 pieces are tiny on a small phone, "iets van een herkenning
  van device? en dan die puzzles nooit tonen?"): decided by the table the page really has, in CSS pixels, not by
  the kind of device. A level is offered only when its board cells stay big enough for both picture shapes (4:3
  and 3:4): 64 needs 36 px, 32 needs 30 px (`LEVEL_MIN_CELL`, `levelsThatFit`), 16 always. Measured in Chromium:
  320×568 offers 16; 360×640, 390×844, 412×915 and a phone on its side offer 16 and 32; 768×1024 and up offer
  all three. A level asked for that does not fit (a link, the tile's remembered level, a 64 begun on a bigger
  screen) plays the same picture in the biggest size that fits and says so in the status line; as with every
  new puzzle, the tile then goes on with that one (the platform keeps one unfinished new puzzle per game). A
  window made smaller mid-game keeps the size being played in the switch; the switch follows the table on every
  resize.
- **Your own photo** (flag `legpuzzel-foto`, 'preview'; Mark, 18 Dec: "een leuke feature is een foto maken en
  die puzzlen? Of uit gallery"): **Eigen foto** under the game opens a card with **Foto maken** (`<input type=file
  accept="image/*" capture="environment">`: the camera where there is one) and **Uit galerij kiezen** (the same
  without `capture`: the browser's or the app's own picker). The project has no Capacitor camera plugin, so the
  app uses the same inputs in its WebView: on Android Capacitor's file chooser starts the camera app by an intent
  through the existing FileProvider, without the `CAMERA` permission (which stays undeclared; the manifest's `<queries>`
  for `IMAGE_CAPTURE` lets Android 11+ show it the camera app); iOS builds never
  carry the flag (no test builds), so `Info.plist` declares no camera yet (docs/how-to/ios.md has the NL/EN usage
  strings for the day it goes on; `tests/unit/foto.test.mjs` guards both). The photo (`public/js/klassiek/foto.js`) is read as a
  data URL (the pages' policy allows `data:` images, not `blob:`), decoded by an `<img>` (the browser turns it
  upright by its EXIF orientation), cut to 4:3 or 3:4 from the middle, at most 1200 px, a JPEG at 0.82, and kept
  in this device's storage only (one photo; a new one takes its place). Nothing is uploaded or sent: no request
  in the code, checked by the tests (no request leaves the page while a photo is chosen). Its puzzle has a seed
  of its own (`foto` and eight characters, which `randomSeed()` never makes), so the address, a reload and the
  tile go on with it; **Je vorige foto** brings it back from another puzzle. A photo puzzle whose photo is gone
  plays one of our pictures and says so; a saved game belongs to its picture (`pic`). The privacy page says it
  ("nu alleen in testversies").
- **Not (yet):** pieces do not join each other off the board (only onto it); no rotation.

## Schuifpuzzel (18 Dec 2026)

Mark, 18 Dec (mail, after the Legpuzzel preview): "Mooi werk! Ik bedoelde ook een slider puzzle, maar deze
zeker houden." The sliding tile puzzle, behind the flag `schuifpuzzel` (**'preview'**: the branch previews,
`honeybomb.pages.dev` and localhost; off on the public domain and in the app), in **Klassiekers**. English
name: Sliding puzzle.

- **Sizes: 3×3, 4×4, 5×5**, one empty place. Endless (`startPage({ archive: false })`): 3×3 free as often as
  you like, 4×4 and 5×5 in the full version (the same rule as every game).
- **Always solvable** (`public/js/klassiek/schuifpuzzel.js`, pure): a seeded shuffle of the whole board; when the
  parity says it cannot be solved (the permutation's parity plus the empty place's distance from the bottom
  right must be even), the first two tiles swap. Never solved at the start, at least half the tiles out of
  place. The unit test checks the rule against a full search of all 362,880 3×3 boards (exactly the 181,440
  reachable ones are solvable), keeps it through 400 random slides on 4×4 and 5×5, and refuses Sam Loyd's
  swapped 14-15.
- **Playing:** tap a tile in line with the empty place: it and the tiles between slide one place (each counts
  as a move); or drag it (a third of the way is enough, less goes back); or the arrows (the tile beside the
  empty place moves the way the arrow points); Tab reaches the tiles that can move, Enter slides one. Undo
  (500 steps, Ctrl+Z). Solved: the gaps close, the last part fills the empty place, the shared end card
  (moves, time, the picture's name).
- **The look:** one of Legpuzzel's six pictures (`data/legpuzzel/PROVENANCE.md`), the same for every size of a
  seed, cut to a square from the middle (`pictureSlice`: CSS background size and position per tile, the picture
  fetched once), or **Cijfers** (numbers; a number in its own place turns the puzzle's colour). The choice is
  kept on the device; **Voorbeeld bekijken** shows the whole picture over the board.
- **Your own photo** (Mark, 18 Dec 19:29: "de foto-optie moest ook bij de schuifpuzzel"): the same **Eigen foto**
  card as Legpuzzel's (`public/js/klassiek/foto-kaart.js`, one module for both) behind the same flag
  `legpuzzel-foto` (one switch). The photo is read on the device, turned upright, cut to a **square** from the
  middle (`cropBox(w, h, 'square')`), made smaller (at most 1200 px, once more at 900 px when the storage is
  full) and kept under its own key (`SQUARE_KEY`), so a slider photo never replaces the jigsaw's. The puzzle of
  a photo has a seed `foto…`; a photo puzzle always opens with the picture (the numbers stay one tap away). A
  photo that is gone (a newer one, the flag off, cleared storage): one of our pictures, with a line that says
  so. Nothing is sent anywhere (the privacy page says so for both games).
- **Look:** its own colour (`--z-slide`, a clear blue, light and dark, AA), mark, tile (a 3×3 with one tile
  sliding into the gap) and how-to card; the shared panel, header, tool row and rail. Progress (the board,
  moves, undo, time) is kept per puzzle on the device.
- **Tests:** `tests/unit/schuifpuzzel.test.mjs` (the parity rule against a full 3×3 search, deals, slides of one
  and of a line, the arrows, the picture's parts, free and €1, the flag, wiring); `tests/e2e/schuifpuzzel.spec.mjs`
  (the tile, taps, a line slide, out of line, undo, a drag and a short drag, the arrows and Enter, the end card,
  a reload, numbers kept, the whole picture, 4×4/5×5 locked and 5×5 with the full version, flag off);
  `tests/e2e/schuifpuzzel-foto.spec.mjs` (a JPEG with EXIF orientation 6 comes out upright and square, red on
  top, kept on the device under its own key beside a jigsaw photo, no request leaves the page, the picture shown
  even after Cijfers was chosen, a reload, the last photo back, solved to the end card, a file that is no
  picture, flag off and a photo that is gone); `layout.spec.mjs` (3×3 and 5×5 at six sizes),
  `english.spec.mjs` (the page and its end card).


## A phone on its side (22 Dec 2026)

Mark, 22 Dec 2026: "pick up all open work"; the fix designed in
[plans/new-games-2026-12.md](plans/new-games-2026-12.md#the-phone-on-its-side-legpuzzels-bottom-row). Before it,
every game page at 640x360 stacked header, switch, board, tools and bar into a page 560 to 614 px high: the
tools and "Nieuwe puzzel" were below the fold and the board was cut.

- **The size class:** `@media (orientation: landscape) and (max-height: 500px)`, at the end of `klassiek.css`
  (and of `style.css` for Honeybomb). Phones on their side are 640 to 932 px wide, under the wide layout's
  960 px, so the two never meet.
- **The grid:** the page is exactly the window (`100dvh`). A slim header (40 px: back, mark, name, the level
  chip, timer, "?") across the top; the stage on the left, as high as the room under the header; the rows a
  game has beside its board in a middle column, in the middle of the board's height (Sudoku's digits as a 3x3
  pad, Kruiswoord's clue bar, keys and clue list, Woordraden's keys, Woordzoeker's words, Verdubbel's scores);
  the tools as one rail of 44 px icon buttons at the right edge, under the "?". The status line is shown for
  the games with keys and read out (not shown) for the others; the small lines and Woordraden's legend fold away.
- **The level chip** (`shell.js`, `levelChip`): the chosen level and a chevron in the header; it opens the
  page's own switch (with the puzzle's language, for Kruiswoord and Woordraden) as a card under it. A choice
  goes to that level as before; a locked level opens the unlock card.
- **"Meer"** (`shell.js`, `moreButton`): the three dots at the foot of the rail open the bar under the game
  (Nieuwe puzzel, Eigen foto, Archief) as a card beside the rail. A game without a tool row gets a rail with
  only "Meer" (`.ls-rail`).
- Both cards close on a choice, a tap elsewhere, Escape (the focus goes back to the button) and when the phone
  turns upright. Upright and on a laptop the chip, "Meer" and the rail are not there: nothing changes.
- **Honeybomb** (its own page): one header row (name, number, level, Afronden, NL/EN, "?"), the comb on the
  left, the time, the words and the word being made beside it; the result card lies over the comb.
- **Kruiswoord:** the opened clue list takes the keys' place (a keyboard still types), closed the keys return.
- **Tests** (`tests/e2e/layout.spec.mjs`): every page at 640x360 and 844x390 through the whole layout check
  (nothing off screen, spilling or cut off; nothing below the fold; header, panel, side rows and rail never
  overlap; the rail under the header's right edge); every game fits without scrolling at 640x360, 740x360,
  844x390 and 915x412; the chip and "Meer" open their cards inside the window for every game; "Nieuwe puzzel"
  from "Meer" works; upright (360x640, 390x844) and at 1280x800 no chip and no "Meer"; Honeybomb on its side
  during a round.

## Dammen (22 Dec 2026)

Mark, 22 Dec 2026: "pick up all open work"; the design card and mockup in
[plans/new-games-2026-12.md](plans/new-games-2026-12.md#2-dammen--en-draughts--dammen), issue #72's defaults (the
international rules). The same evening: "dammen 8 x 8. niet 10x10. Cortibo gewoon de spellen hoe ze zijn in dit
geval." So one board, 8×8; the 10×10 board and its switch are gone (23 Dec). Behind the flag `dammen` (`preview`: previews and localhost; not on
cortibo.nl, not in the apps), the first game of the section **Bordspellen** on the home.

- **Rules** (`public/js/klassiek/dammen.js`): 8×8, twelve men each, with the international rules on that board,
  the rule set known as **Brazilian draughts** (Braziliaans dammen; `RULES_NAME`): men step diagonally forward, capture compulsory and also backwards, a
  multi-capture is one move, you must take the most pieces (a king counts as one), jumped men stay until the
  move ends and are never jumped twice, a man that passes the far row during a capture stays a man, kings fly.
  A player who cannot move loses; a draw by the third repetition or 25 moves each with only kings and nothing
  taken. You play the light men and move first.
- **Reused from Bazibo** (MIT, same maker; credited in each file and in `/licenses.txt` item 5): the rules
  module, the computer (`dammen-ai.js`), its worker (`dammen-worker.js`) and the worker wrapper (`think.js`:
  cancel, timeout, fall back to the page). Changed for Cortibo: one board (8×8) with the grown-up rules; levels for
  grown-ups (Bazibo's easy is random): **Makkelijk** 2 plies with noise (it picks among moves at most 60 points,
  about half a man, worse than its best), **Normaal** 4 plies, **Sterk** deepening to 8 plies with 150,000
  positions; every search also stops at 2 s, in a worker, so a slow phone never stalls.
- **Free and full:** Makkelijk is free, new games as often as you like; Normaal and Sterk with
  the full version (the shell's `needsUnlock`, as every game). No game of the day, no archive.
- **Screen:** the board in two tones of Dammen's green (`--z-draughts`, AA-checked in `zirabo-style.test.mjs`),
  flat round men with a ring and a pressed edge, a king with a drawn crown; above the board the computer
  ("Computer · Makkelijk", "denkt na…", its men), under it you ("aan zet", your men). The men that must take are
  lit with a ring; a picked man's squares get a dot; a multi-capture is tapped jump by jump, its stops ringed
  and the men it takes faded; the last move is tinted. Keys: arrows over the dark squares, Enter or space taps.
- **Tools:** undo (your move and the computer's answer), Hint (the move Normaal would play, counted in the
  end card), Opgeven (two taps). The switch row: the computer's level (no board switch: one board). A game kept
  on the old 10×10 board is dropped and a new 8×8 game starts. The bar says "Nieuw spel".
- **Kept:** the game (board, turn, repetitions, the last 20 positions for undo, time, hints) per level and
  game in the device's storage, so it goes on after a reload or offline; a finished game shows its end.
- **Tests:** `tests/unit/dammen.test.mjs` (rules on 8×8 incl. compulsory, majority and multi-capture,
  flying kings, crowning, draws; the computer only plays legal moves, never gives a man away, Normaal beats
  Makkelijk, Sterk stops at its time limit; the worker wrapper; the flag, tile, offline list, mark, colour and
  licence) and `tests/e2e/dammen.spec.mjs` (a move and the computer's answer, compulsory and majority capture
  tapped jump by jump, a won end card, undo and resume after a reload, 8×8, hint, resign, the locked levels).
- **Not yet:** playing the dark men or turning the board ("Draai bord" in the mockup), a move list, a second
  pass on the pieces (agy's review item 3), the capture path drawn as a dotted line across the board (the stops
  and faded men show it now).

## Trapjes (23 Dec 2026)

Mark, mail of 22 Dec 2026: "goede games zsm online brengen, met de unlock combo van bazibo". The design card and
mockup: [plans/new-games-2026-12.md](plans/new-games-2026-12.md#8-trapjes--en-steps--the-futoshiki-kind--trapjes).
Behind the flag `trapjes` (`preview`: previews and localhost; not on cortibo.nl, not in the apps); tile in
**Logica**; page `/klassiek/trapjes/`; EN name *Steps*.

- **Rules:** fill an n×n grid with 1 to n, each digit once in every row and every column; between some
  neighbours a chevron (the "trapje") points at the smaller of the two. Some squares may be given.
- **Levels:** 4×4 (free: new puzzles as often as you like), 5×5, 6×6, 7×7 (full version: Bazibo's code, one for
  every app, or the store purchase; the shell's `needsUnlock` and the archive, as every Klassiek game). The
  default for a player with the full version is 5×5.
- **Generator** (`public/js/klassiek/trapjes.js`, our own): a random Latin square (row by row with
  backtracking, seeded with `rng.js`), every sign between neighbours, a given added where reasoning gets stuck,
  then every clue (the givens first, then the signs, each in a random order) taken away while the puzzle still
  solves **by reasoning alone**, down to a floor of signs per size (4, 6, 9, 12), so it stays a puzzle of
  signs. The reasoning (`reason`) is what a person does: a digit leaves its row and column; a digit with one
  place left in a row or column goes there; a sign keeps the smaller square under the bigger one's highest
  candidate and the bigger above the smaller's lowest (repeated, this follows chains of signs); from 6×6 also
  naked pairs (tier 2). Since every step is a sound deduction, a puzzle that reasoning fills has exactly one
  solution; the tests check that again with an independent search.
- **Stats** (`node` over 300 seeds per size, laptop): 4×4 1.1 ms (worst 19 ms), 0.7 givens, 5.2 signs; 5×5
  2.2 ms, 0.6 givens, 9.8 signs; 6×6 6.8 ms (worst 135 ms), 1.5 givens, 15.1 signs, a quarter needing pairs;
  7×7 12 ms (worst 32 ms), 2.1 givens, 23.2 signs, 40 % needing pairs. Made on the device, no wait.
- **Play** (Sudoku's page, pad and pencil marks): tap a square, then a digit (the same digit again takes it
  out); the pencil (N) for notes, a placed digit clears that note from its row and column; Wissen; undo (500
  steps, Ctrl+Z); keys 1 to n, arrows, Backspace. **Hint:** a wrong digit goes first ("op rij 2, kolom 3 hoort
  geen 4"), else the selected empty square gets its digit, else the square reasoning pins down first; the end
  card counts hints. **Fouten tonen** (on by default, kept on the device): a digit twice in a row or column and
  a sign that does not hold between two filled squares turn the bad colour (the sign on a small plate, so it
  reads without colour), and the line says why ("4 is niet kleiner dan 3."); off, nothing is marked.
- **Screen:** squares as quiet sunk cells with the gaps between them a third of a square for the signs; type and
  chevrons measure the board (`cqw`) with floors (digits 18 px, notes 10 px, chevrons 9×15 px); the pad is one
  row of 1 to n on a phone (three a row in the wide rail and on a phone on its side). At 360×780 (Galaxy S23) a
  7×7 square is about 34 px. Colour `--z-steps` (`#4b7a1c`), AA-checked in `zirabo-style.test.mjs`.
- **Tests:** `tests/unit/trapjes.test.mjs` (4×4 300 seeds, 5×5 300, 6×6 150, 7×7 60: a Latin square, givens
  and signs agree, exactly one solution by an independent depth-first search that shares no code with the
  generator, the generator's own solver agrees, reasoning within the level's tier solves it, the floor of
  signs; determinism; 7×7 under 400 ms; conflicts; hints alone solve a puzzle), `tests/e2e/trapjes.spec.mjs`
  (tile, clash and broken sign, the error switch, undo, pencil marks, hints, solved to the end card by taps,
  keys and resume, locked 7×7, flag off), and the layout, focus and English suites.
- **Not yet:** a hand grading beyond tiers (all sizes are solved by singles, signs and pairs; no harder
  techniques), a "highlight the same digit" aid as in Sudoku, the dark colours looked at on a device.

## Groeiwoord (23 Dec 2026)

Mark, mail of 22 Dec 2026: "goede games zsm online brengen, met de unlock combo van bazibo". The design card and
mockup: [plans/new-games-2026-12.md](plans/new-games-2026-12.md#10-groeiwoord--en-growing-words--anagram-ladder--groeiwoord).
Behind the flag `groeiwoord` (`preview`: previews and localhost; not on cortibo.nl, not in the apps); tile in
**Woorden**; page `/klassiek/groeiwoord/`; EN name *Growing Words*.

- **Rules:** a ladder of words that grows one letter a rung. The first rung is given; every next rung uses all
  letters of the word above plus one new letter (shown: "nieuwe letter: M"), shuffled. Any real word with
  exactly those letters counts (OVER, OEVER, VOERDE, VERMOED, MEERVOUD). Behind flag
  `groeiwoord-woorden` only words players recognise count (Mark, 30 Dec 2026: "postten" is no word): the rung
  words, those Claude Haiku judged recognisable (one pass, `data/<lang>/groeiwoord-verdicts.json`) and the
  hand-kept allow list, minus the deny list.
- **Levels:** 4 tot 7 (free), 4 tot 8 and 5 tot 9 (full version: Bazibo's code or the store purchase, as every
  game; the archive too). NL and EN ladders: the puzzle's language has its own switch (as Kruiswoord), its
  first choice the platform's language; progress is kept per language.
- **The ladders** (`generator/groeiwoord.mjs`, run by hand; the tests check the built files equal the build):
  the rungs are common words (`data/<lang>/targets.txt`: OpenTaal (BSD) or 12dicts (public domain), frequent
  in Tatoeba (CC BY 2.0 FR, counts only), no names, offensive words out by `generator/blocklist/<lang>.txt`);
  a step never just puts a letter in front or behind (OVER to OVERS is no puzzle), and no rung contains an
  earlier rung whole. Every such chain is found by a full search; for variety a start word and a last word are
  used at most five times per level (twelve where a level has few chains). What else counts on a rung: every
  word of `data/<lang>/dictionary.txt` with its letters, shipped per rung (`accept`), so the page needs no
  dictionary. An agy (Gemini) read of every word in the built files (23 Dec) found a few that are fine words but
  not for a ladder (drugs, the body, swearing, slavery); they are kept out by the game's own `OUT` list, as is
  PLAATSE (only used in "ter plaatse").

  | | 4 tot 7 | 4 tot 8 | 5 tot 9 |
  |---|---|---|---|
  | NL: ladders shipped (of all chains) | 550 (1,961) | 285 (1,300) | 159 (209) |
  | EN: ladders shipped (of all chains) | 565 (2,378) | 178 (972) | 54 (74) |

  Files: `nl.json` 60 kB, `en.json` 46 kB, cached for offline.
- **A puzzle** (`public/js/klassiek/groeiwoord.js`): a date or a new puzzle's seed picks a ladder and shuffles
  each rung's letters (never in the answer's order), the same in every browser.
- **Play:** tap the letters into the rung's places (or type them; Backspace takes the last back); a tap on a
  laid letter takes it back. A full rung is checked at once: a word that counts lights the rung (its new letter
  on the strong colour) and the next rung opens; any other shakes and says so ("… kennen we niet als woord").
  **Hussel** reorders the keys, **Wissen** takes the laid letters back, **Hint** puts the first wrong or empty
  place right (that letter stays; the end card counts hints).
- **Screen:** the ladder grows to the right like a flight of steps; the tile follows the stage (`--len` across
  at the longest rung, `--rows` high, at most 68 px); on a phone, where the width decides, a tile stands a quarter
  taller than wide and its letter grows with it (Fable pass: 31x39 px tiles and 19 px letters for 5 tot 9 at 360x780,
  36x44 and 22 px for 4 tot 8). The keys stand in two rows of one size for the whole puzzle (four across, five when
  the last word has nine letters), so a key is a real finger target and nothing moves when a rung adds a letter.
  Colour `--z-grow` (`#c2560e`), AA-checked in `zirabo-style.test.mjs`.
- **Tests:** `tests/unit/groeiwoord.test.mjs` (the built files equal the build; every ladder a valid path of
  common words with no plain front/back step and no rung inside a later one; nothing offensive in the ladders
  or the accepted words; at least 400/150/40 ladders a level; puzzles deterministic, their letters a shuffle;
  another real word counts, a non-word does not; hints), `tests/e2e/groeiwoord.spec.mjs` (tile, a non-word,
  Wissen, Hussel, a hint, the ladder climbed to the end card by taps and keys, resume, another real word
  counting, the English ladder, locked 5 tot 9, flag off), and the layout, focus and English suites.
- **Not yet:** a hand-checked answer list (verb forms such as VOERDE feel less fair than nouns: the same gap
  as Woordraden's); only 54 English ladders at 5 tot 9 (they repeat sooner); Dutch IJ is two letters here.

## Kluis (24 Dec 2026)

Mark, mail of 22 Dec 2026: "goede games zsm online brengen, met de unlock combo van bazibo". The design card and
mockup: [plans/new-games-2026-12.md](plans/new-games-2026-12.md#9-kluis--en-vault--codebreaker--kluis).
Behind the flag `kluis` (`preview`: previews and localhost; not on cortibo.nl, not in the apps); tile in
**Logica**; page `/klassiek/kluis/`; EN name *Vault*.

- **Rules:** the old public-domain game of right and almost-right guesses (bulls and cows), with our own symbols and
  marks; no boxed game's name, pegs, colours or board. The computer hides a code; lay a symbol in every place of
  the row and press **Probeer**. Since 24 Dec 2026 **each place gets its own mark, on its symbol** (Mark, mail 24
  Dec: a filled dot shown first made him think place 1 was right; "erg verwarrend"): a filled dot and a green edge
  = right symbol, right place; an open ring and an amber edge = in the code, at another place; the symbol faded,
  no mark = not in the code. A symbol laid more often than the code holds it gets a ring only as often as the code
  still has it, right places first (the word-game rule). Rows per level: **7 at 4 of 6, 8 at 5 of 7 and 6 of 8**
  (were ten for the count: a mark per place tells far more).
- **Symbols:** eight, each a colour **and** a shape (circle, square, triangle, diamond, hexagon, star, cross,
  heart), so the shape alone tells them apart for a colour-blind player; `--z-ks0` to `--z-ks7` in `zirabo.css`,
  each 3:1 or more on the board, a place and a key in light and dark (`zirabo-style.test.mjs`).
- **Levels and variants:** 4 of 6 (free: new codes as often as you like), 5 of 7 and 6 of 8 (full version:
  Bazibo's code, one for every app, or the store purchase; the archive too). Every level comes in two variants, a
  switch beside the levels: **1×** (every symbol at most once in the code) and **2×** (repeats allowed). The
  default follows the card (1× at 4 of 6 and 5 of 7, 2× at 6 of 8); the player's choice is kept per level, and
  progress per variant. In 1× a symbol already in the row is shown pressed in on the tray and refused.
- **Code and answers** (`public/js/klassiek/kluis.js`, our own): a code from the seed, the level and the variant
  (`rng.js`), the answer a pure function. **Hint:** a whole row that fits every answer so far (a search over every
  code of the level: 360 to 262,144), keeping the symbols the player laid where it can; never a wasted row. Among
  the codes that tie it picks one by the seed over all of them (reservoir sampling; before the go-live review the
  first 4,096 in order, so every first hint at 6 of 8 2× began with two circles); the first hint, with no answers
  yet, is a fair draw without the search. A
  player who only takes hints cracks every code within the level's rows (unit test, seeds per level 300/150/80, 20
  at 6 of 8 2×; marks per place, 24 Dec 2026; the count version needed up to 9 of 10):

  | | 4 of 6 | 5 of 7 | 6 of 8 |
  |---|---|---|---|
  | rows | 7 | 8 | 8 |
  | 1×: rows, mean (worst) | 2.96 (5) | 3.38 (5) | 3.61 (5) |
  | 2×: rows, mean (worst) | 3.65 (6) | 4.01 (7) | 4.80 (6) |
  | slowest hint (laptop) | 5 ms | 7 ms | 66 ms |

- **Play:** tap a symbol (or 1 to n on a keyboard): it goes to the ringed place, then on to the next empty one;
  a tap on a place makes it the next one (a symbol in it comes out); **Wissen** and Backspace take the symbol at
  the ringed place or the one before it; arrows move the ring; Enter is **Probeer**, also with the focus on a
  tray symbol or a place once the row is full (with places left, Enter there is that button's own); a place
  tapped by keyboard keeps the focus on the board. A half row says how many
  places are empty and shakes. The status line counts the rows; after the last wrong row it shows the code, and
  the end card ("Gekraakt" or "Niet gekraakt", with the code drawn) counts tries, time and hints.
- **Screen** (Fable pass; marks per place since 24 Dec 2026): 7 or 8 rows of places, the mark in each played
  place's lower corner (a dot or a ring, a third of the place) with its edge in green or amber, a miss faded; no
  answer column, so the places are larger; one size, the place, from the stage. The legend under the board names
  the three (not on a phone on its side, at any length: at 4 of 6 it squeezed the header off the top; the "?" card
  has it). A screen reader hears each played symbol with its mark ("cirkel: zit elders in de code"), and after
  Probeer the status reads the count and then every place's mark (that part not shown). The row being
  played on the soft colour, the next place with a thick ring and a dot. Eight symbols stand on the tray as two
  rows of four. A phone on its side puts the rows in two columns (four and four, or four and three) when that makes them bigger, the tray
  two across beside them. Colour `--z-vault` (`#47677a`).
- **Tests:** `tests/unit/kluis.test.mjs` (answers against an independent count over 20,000 pairs; codes seeded, in
  range, no repeat in 1×, repeats in 2×, no bias per place; every code of each level and variant once; kept games
  checked and cut off when tampered with; the hint fits and keeps laid symbols; hints alone crack every code
  within the level's rows; marks per place by hand and against a long-way count), `tests/e2e/kluis.spec.mjs` (tile,
  laying and taking out, a repeat refused, a half row refused, each place's mark and its words, 2×, the hint
  fits, cracked by taps and by keys, all rows wrong show the code, resume, the tray cross-out, locked 6 of 8, flag
  off), and the layout, focus and English suites.
- **Games kept before #101** (ten rows a level): one with more guesses than its level's rows now keeps the old
  ten (`rowsFor`), so a code cracked in row 9 stays cracked and a game in play keeps its rows.
- **Tray cross-out** (24 Dec 2026): a long press on a tray symbol (a right click, Shift + its number) crosses it
  out as the player's own note; again brings it back; kept with the progress.
- **Not yet:** the names
  Kluis and Vault are not checked in BOIP/EUIPO yet (as for every new name in the design round).
## Rekenpuzzel (24 Dec 2026)

Mark, mail of 22 Dec 2026: "goede games zsm online brengen, met de unlock combo van bazibo". The design card and
mockup: [plans/new-games-2026-12.md](plans/new-games-2026-12.md#7-rekenpuzzel--en-sum-grid--the-kakuro-kind--rekenpuzzel).
Behind the flag `rekenpuzzel` (`preview`: previews and localhost; not on cortibo.nl, not in the apps); tile in
**Logica**; page `/klassiek/rekenpuzzel/`; EN name *Sum Grid*.

- **Rules:** fill the white squares with 1 to 9; every run across or down adds up to the sum in the square before
  it (split by a diagonal: down in the lower left, across in the upper right), no digit twice in a run.
- **Levels and shapes:** 6×6 (free: new puzzles as often as you like), 8×8 and 10×10 (full version: Bazibo's code
  or the store purchase; the archive too). Harder levels have longer runs (at most 4, 6, 7) and fewer one-way
  sums (sums with one set of digits only: no limit, 45 %, 40 %). The grid's shape follows the screen
  (`shapeFor`): square on a tablet or a computer; **a phone held upright gets at most seven squares across** (eight
  with the sums, 40 px each at 360 wide with the panel's padding at 2 px), the bigger levels taller instead (8×8:
  9 rows of 7, 10×10: 11 rows of 7); a phone on its side gets the same shape turned. A puzzle begun keeps its
  shape (it is kept with the progress, so a reload needs no generator).
- **Generator** (`public/js/klassiek/rekenpuzzel.js`, our own): a point-symmetric pattern of sum squares (no run of
  one, none longer than the level allows, connected), digits filled with no repeat in a run, each run leaning to
  low or high digits (sums near the ends of their range have few sets, so a person gets a foothold). Then a
  person's reasoning runs: for every run, keep in each square only the digits that turn up in a full filling of
  the run with its sum (the combination tables, also across crossing runs), until nothing changes. Where it gets
  stuck, a few single-digit changes in the stuck squares are tried and the one that leaves the fewest digits open
  is kept, until reasoning fills the whole grid. Since every step of that reasoning is sound, a puzzle it fills has
  **exactly one solution**; the tests check that again with an independent search. Made in a worker
  (`rekenpuzzel-worker.js`; on the page itself where a worker cannot start), with "De puzzel wordt gemaakt…" meanwhile.
- **Stats** (`tests/unit/rekenpuzzel.test.mjs`, agent LXC, every puzzle also counted by the independent search: one
  solution each, 0 failures):

  | level, shape | seeds | white squares | longest run | one-way sums | made in, mean (worst) |
  |---|---|---|---|---|---|
  | 6×6 | 200 | 24.2 | 4 | 30 % | 42 ms (612 ms) |
  | 8×8 | 40 | 47.6 | 6 | 28 % | 740 ms (2.8 s) |
  | 8×8 phone 9×7 / turned 7×9 | 20 + 20 | 46.5 / 46.0 | 6 | 28 % | 469 / 627 ms (2.1 s) |
  | 10×10 | 15 | 72.0 | 7 | 29 % | 834 ms (2.6 s) |
  | 10×10 phone 11×7 / turned 7×11 | 8 + 8 | 55.6 / 55.1 | 7 | 27 to 29 % | 441 / 515 ms (1.8 s) |

- **Play** (Sudoku's pad and pencil marks): tap a square, then a digit (the same digit again takes it out); a
  second tap on the chosen square switches between its row and its column; the pencil (N), Wissen, undo (Ctrl+Z),
  keys 1 to 9, arrows, Backspace, space. **Somhulp** (the helper; on by default at 6×6, off above it, kept per
  level): under the board the chosen run's sum, its length and the sets of digits that can make it while holding
  the digits already in it ("9 in 3: 1+2+6, 1+3+5, 2+3+4"; on a phone fewer sets and "+n" for longer runs).
  **Hint:** a wrong digit first, else the chosen empty square, else the square reasoning pins down first.
  **Fouten tonen** (on by default): a digit twice in a run turns both squares red (with a folded corner, so it reads
  without colour), a run past its sum or full with another sum turns its sum's half red, and the line says why.
- **Screen** (Fable pass): each sum owns its half of the square, so a highlight never meets the diagonal or the
  other sum; at 360x780 a square is 40 px at 10×10 (sums 12 px, digits 24 px, pencil marks 11 px) and 45 px at 6×6;
  the line under the board keeps one height whether it shows the helper or words. Colour `--z-sum` (`#5d4ac7`).
- **Tests:** `tests/unit/rekenpuzzel.test.mjs` (every level and shape as above: one solution by an independent
  depth-first search that shares no code with the generator, solved by reasoning, runs within the level, point
  symmetry, connected, one-way share; determinism; shapes per screen with 40 px at 360 wide; kept puzzles and
  tampered ones; timing; conflicts; hints alone solve a puzzle; the helper), `tests/e2e/rekenpuzzel.spec.mjs`
  (tile, clash, broken sum, error switch, helper and its row/column switch, pencil marks, undo, hints, solved to the
  end card by taps, keys and resume, the phone shape at 360x780 with 40 px squares, locked 10×10, flag off), and the
  layout, focus and English suites.
- **Not yet:** a grading beyond the level's rules (every puzzle is solved by the per-run reasoning; no harder
  techniques are asked for); 10×10 on a phone is 11 rows of 7 (77 squares of room instead of 100); a struck sum
  for colour-blind players is not drawn (the red half and the line in words carry it).

## Schaak (24 Dec 2026)

Mark, chat of 24 Dec 2026: "chess and backgammon are coming right?". The design card and mockup:
[plans/new-games-2026-12.md](plans/new-games-2026-12.md#1-schaak--en-chess--schaak). Behind the flag `schaak`
(`preview`: previews and localhost; not on cortibo.nl, not in the apps); tile in **Bordspellen**; page
`/klassiek/schaak/`; EN name *Chess*.

- **Rules** (`public/js/klassiek/schaak.js`): Bazibo's own (MIT, same maker, `web/games/schaak/rules.js`), the FIDE
  laws: castling, taking in passing, promotion with a choice of piece, check, mate, stalemate, and the draws applied
  at once (the same position a third time, fifty moves by each side without a capture or a pawn move, too little
  material to mate). Cortibo adds the move list's notation (`san`: English letters K Q R B N, Dutch K D T L P) and a
  kept game replayed from its moves (`replay`: a tampered or illegal list is refused and a new game starts).
- **The computer** (`schaak-ai.js`, in `schaak-worker.js` through Dammen's `think.js`): Bazibo's evaluation
  (material, piece-square tables, a lone king driven to the edge) plus the pair of bishops, doubled and passed
  pawns and rooks on open files; a search of our own: negamax alpha-beta with a principal-variation window, a
  transposition table on Zobrist keys (kept move by move, checked against keys from scratch in the tests), a null
  move, late quiet moves searched shallower first, a check looked at one ply further, killer and history ordering,
  and captures followed until quiet. A position that came before counts as a draw, so it neither walks into a
  repetition when better nor misses one when worse. Every search stops at a budget of positions or a time limit,
  whichever comes first; on the page (no worker) it has a smaller budget.

  | | Makkelijk (free) | Normaal | Sterk |
  |---|---|---|---|
  | Depth | 2 plies + captures | 4 plies + captures | deepening to the budget |
  | Budget, time | 30,000 positions, 0.7 s | 250,000, 1.5 s | 2,500,000, 3 s |
  | Noise | picks among moves up to 0.7 pawn worse than its best | 0.12 pawn (0.25 in the first 8 plies) | none (0.12 in the first 6 plies) |
  | Depth reached (laptop, Node) | 2 | 4 | 7 to 10 in a middle game |

  Matches with half the time (laptop): Normaal beat Makkelijk 10 of 10, Sterk beat Normaal 10 of 10, Sterk beat
  Bazibo's old top level (6 plies, no table) 6 of 6. A phone is two to four times slower, so Sterk reaches about
  6 to 8 plies there: a solid club player's game, not a master's (the card's optional Meester level, Lozza, is
  still not built). Makkelijk always takes a mate in one and never leaves its queen for nothing, but drops pawns
  and plays odd moves now and then.
- **Play:** tap a piece: its squares get a dot, a piece it may take a ring; tap where it goes. Castling is the king
  two squares aside. A pawn on the far row opens a card with four pieces (queen first; Escape or × lets go). The
  last move is tinted, a king in check glows. **Speel als** (Wit / Zwart) stands beside the levels (in the focus
  menu) and starts a new game with that side; the side is kept for the next games. Keys: arrows walk the board,
  Enter or space picks up and puts down, Escape lets go.
- **Tools:** undo (your last move and the computer's answer; also while it thinks), hint (what Normaal would play,
  without noise, from the worker: an arrow and the two squares tinted; counted in the end card), turn the board
  (kept with the game), resign (two taps, as in Dammen). The move list folds open under the tools on a phone, its
  summary shows the last move ("12… Pf6"); on a wide screen it stands open in the rail.
- **Screen** (Fable pass): Cortibo's own piece set (`schaak-pieces.js`): each piece one solid silhouette with one
  outline, no collars or stacked parts (an earlier draft read as "generic Staunton" to agy); pawn a ball on a cone,
  rook a straight tower with a slit, bishop a pointed drop with a slash, knight a geometric head with one ear,
  queen a cup with three points, king a thimble with a rounded plus. The board in two tones of `--z-chess`
  (`#8f2536`), not tournament green or wood. Coordinates in the game's ink on both tones (4:1 or more), the rank
  top left of the left column, the file bottom right of the foot row, `clamp(12px, 3.3cqw, 17px)`. At 360x780
  (Galaxy S23, focus on) a square is about 38 px. The two side lines: who, whose turn, the pieces each side took
  (17 px) and the lead in material (+2).
- **End:** "Gewonnen", "Verloren" or "Remise" with why (schaakmat, pat, te weinig stukken, drie keer dezelfde
  stand, 50 zetten, opgegeven), your moves, the time and the hints.
- **Kept:** the moves from the start, the side, the board turned, the hints and the time, per game; it goes on
  where it was left, offline too (`sw.js`).
- **Tests:** `tests/unit/schaak.test.mjs` (Bazibo's rules tests: perft of the start to depth 4, Kiwipete to 3 and
  the other standard positions; every special move and draw; 200 random games reach every ending; plus notation,
  replay, keys move by move against keys from scratch over 40 games, every level within its time and budget, mates
  in one and two, a free queen taken, Makkelijk varied but not careless, Normaal beats Makkelijk, Sterk mates with
  K+Q and K+R, repetition avoided when better, the hint, the worker, the flag, the page and the listing),
  `tests/e2e/schaak.spec.mjs` (moves at 360x780, 390x844 and 1280x800 with readable coordinates; tile; castling,
  en passant, promotion with Escape; mate and stalemate to the end card; undo and resume; hint and resign; play as
  black and the turned board; keys; locked levels and the flag off; English), and the layout, focus and English
  suites.
- **Store listing:** the listing check counts only tiles whose flag is `on`, so Schaak (preview) is not required in
  the listing and the test says so; when it goes live the listing and screenshots must name it.
- **Not yet:** a draw offer and a clock; dragging a piece (tap and tap only); the Meester level (Lozza); the name
  check in BOIP/EUIPO is not needed for "Schaak"/"Chess" (generic words).

## Backgammon (24 Dec 2026)

Mark, chat of 24 Dec 2026: "chess and backgammon are coming right?". The design card and mockup:
[plans/new-games-2026-12.md](plans/new-games-2026-12.md#3-backgammon--en-backgammon--backgammon). Behind the flag
`backgammon` (`on` since 25 Dec 2026, Mark's mail of 25 Dec 11:26 CET: "Live."; before that `preview`; the apps only with
their next store build); tile in **Bordspellen**; page
`/klassiek/backgammon/`; the same name in English. **The standard rules of backgammon, all of them**, in Cortibo's
own code: no other engine's source was read or ported (GNU Backgammon and other GPL code are excluded).

Mark, mail of 24 Dec 2026, after the first version: "Ik wil geen eigen regels. Net als dammen. Niet doen. Standaard
regels. En het bord begint in portrait in kandscao. Als je dan kantelt ga je naar landscpse, maar zie je portrait.
Best irritant." Our mail had said "own" for our own code, not our own rules; but the first version did leave parts of
the standard game out (the doubling cube, the backgammon). Since then the game has them (below), and the how-to card
says plainly: "Standaardregels, met de verdubbelingskubus." The board turns with the screen (Screen, below).

- **Rules** (`public/js/klassiek/backgammon.js`, pure): two sides of fifteen, each counting the points in its own
  direction (24 down to 1, then off; a position keeps per side an array of 26: the points, the bar at 25, off at 0).
  One checker per die, the dice in either order, a double four times; two or more checkers close a point, a single
  one is hit to the bar, and a side on the bar comes in first. Both dice if they can be played, else the larger when
  it can be (`turnRule`); bearing off once all fifteen are home, a higher die from the highest point only. A gammon
  (the loser bore off none) counts two, a backgammon (none off and a checker still on the bar or in the winner's
  home) three; times the cube (`result`, `gameValue`).
- **The doubling cube** (standard; `mayDouble`, `takeDouble`, `dropResult`, `crawfordAfter`): at 1 in the middle at
  the start of a game. At the start of its turn, before it throws, a side may double when the cube is in the middle
  or its own; the other side takes (the cube doubles and becomes its own: only it may double next) or drops (it loses
  the game at the cube's value before the double, no gammon counted). At most 64. The opening throw is no turn to
  double before. In **Tot 5 punten** the Crawford rule: the game right after a side first comes one point from the
  match is played without the cube, after it the cube is back. **Eén spel** is a single game for points: the cube,
  gammons and backgammons count in its score. No Jacoby rule, beavers or automatic doubles (house options, not the
  standard rules).
  - **You:** **Verdubbelen** (the cube icon, beside Gooi) before you throw, when you may; the line says so ("Gooi,
    of verdubbel."; short, so the line under the board never takes a third row). The computer answers after a
    moment: it takes ("Aangenomen. Gooi."; the cube on the bar goes to its edge, you throw) or drops (you win the
    game).
  - **The computer:** it weighs a double at the start of each of its turns (in its worker). When it doubles, the
    line says so ("Computer verdubbelt naar 2."), its cube is lit on the bar with the new value, and **Aannemen** ("verder om 2") and **Weigeren**
    ("verlies 1 punt") stand in place of the tools, the same height, so nothing moves and the board stays in view to
    decide on. The question is kept: a reload asks it again.
  - **The cube on the board** (Fable pass): a block in the game's plum with its value in light and a fine line
    inside its face, on the bar: in the middle while nobody owns it, at its owner's edge after a take (yours at your
    side, the computer's at its side). One block for both sides, as on a real board: where it stands says whose it
    is. Never read as a die: those are light or dark, with pips. A ring round it while you may double; the ring
    heavier and breathing slowly while the computer's double waits (still with reduced motion). Lying, the bar is a
    little wider than a tray (0.8 of a point against 0.68), so the cube stands inside it with air on both sides
    (33 px at 844x390, its number 18 px). The checkers on the bar keep clear of it.
  - **How the computer decides** (`backgammon-ai.js`, `cubeOffer`, `cubeTake`): the equity of the side on roll from
    the same evaluation (Sterk one roll ahead over the 21 rolls), cubeless with gammons, against thresholds per level
    (`CUBE`): it doubles from 0.45 (Normaal; Sterk 0.42, Makkelijk 0.5 with noise 0.14, so it errs now and then),
    redoubles a little later (owning the cube is worth something), takes down to -0.5 (Sterk -0.55). Too good: with
    gammon chances (the other side bore off none and has a checker on the bar or three far from home) from 0.92 it
    plays on for the gammon. In a match the score first: no double that cannot change the match (a win at this cube
    already wins it, or it is one point from the match itself); after the Crawford game the side behind doubles at
    once and the side at match point always takes; a drop that would lose the match is never made. Not a match
    equity table: a sensible player's rules, not a perfect one's.
  `legalPlays` gives one play per resulting position (for the computer); `nextSteps` the steps the player may tap
  next, so a turn played step by step can only end in a legal play.
- **The computer** (`backgammon-ai.js`, in `backgammon-worker.js` through Dammen's `think.js`): a hand-written
  evaluation in equity (-1 a loss, +1 a win, 2 a gammon). A race: effective pips (the pips, the waste of checkers deep
  in the home, at least the rolls the last checkers need), the roll worth four pips, a normal curve for the dice's
  spread, the gammon chances. Contact: the pip lead; every blot weighed by the rolls of 36 that hit it (direct, by
  both dice with an open point between, by doubles) and what a hit costs (its pips, the tempo, the other home board);
  made points by their worth (5, 4, 6 and bar point first) where the other side still has checkers to pass, the
  longest prime, anchors, stacks and builders, for both sides (ours minus theirs, so the evaluation reads the same
  from either side, which the look ahead needs); the home board against checkers on the bar. A side with a checker on
  the bar shoots only as the rules let it (it must come in first).

  | | Makkelijk (free) | Normaal | Sterk |
  |---|---|---|---|
  | Play | the evaluation with noise (0.09 equity) | the evaluation | one roll ahead: for its best plays (up to 16 within 0.4 of the best) the 21 rolls, each answered with the other side's best play |
  | Time (laptop, Node) | 0.1 ms a move | 0.1 ms | 20 to 40 ms (budget 1.5 s in the worker, 0.5 s on the page, counted from the start; a look not finished in time is not counted) |

  Matches on the same dice (`scripts/backgammon-match.mjs`: each pair of games played from both seats with one
  seeded random source, so luck cancels as far as it can; a gammon counts two):

  Cubeless, from before the cube came (the matches play without it):

  | Pairing (games) | Games won | Points |
  |---|---|---|
  | Sterk against Normaal (200) | 119 – 81 (59.5 %) | 146 – 92 |
  | Sterk against Makkelijk (200) | 149 – 51 (74.5 %) | 213 – 56 |
  | Normaal against Makkelijk (600) | 406 – 194 (67.7 %) | 537 – 211 |

  With the dice in it, a better player wins many games, not all: these are clear margins for backgammon.

  The hint is what Sterk would play (also for the rest of a turn already begun). Not a strong player: a one-roll-ahead
  evaluation misjudges priming battles and back games (the card said so); trained weights of our own would be a later
  step.
- **Dice:** the player taps **Gooi**; both sides' dice come from one random source made from the game's seed (the
  computer never throws its own). The opening: one die each until they differ, the higher plays both. The end card
  lists every throw of the match (**Worpen**: the opening, then per turn yours and the computer's) with the pips each
  side rolled and the doubles, so nobody has to take the dice on trust.
- **Play:** tap a checker, or anywhere on its point (a point's whole half of the board is its button): a ghost where
  it may land and the point lit, also both dice at once for one checker (the shortest way; between two ways the
  smaller dice, then the one that hits). A hit target has a red ring and a cross. The bar, or a single checker that
  can move, is picked for you. Undo takes back a step of this turn; **Klaar** ends the turn. The computer throws and
  plays by itself, step by step; its last play's points are outlined. Keys: arrows walk the points the way you play
  (Home the bar, End your tray), Enter or space picks up and puts down, Escape lets go.
- **Screen** (Fable pass): the board drawn in pixels for its box. On a phone held upright it stands upright (the
  board turned a quarter and mirrored, so your home stays at the bottom right and the trays under the homes): a point
  becomes a row of 40 px at 360x780 (Galaxy S23, focus on), a checker 30 px. **The screen decides the way** (since
  Mark's mail of 24 Dec): a screen on its side (a phone turned, a laptop) gets the board lying, the points along the
  top and the bottom and the bar down the middle; a screen held upright gets it standing. The same media query as the
  page's layout (`(orientation: landscape)`), not the stage's shape, so a board never stands inside a screen on its
  side. Turned in the middle of a game it is drawn again at once (the stage's size, the media query's change, the
  screen's orientation event, and a look again 150, 400 and 900 ms later for browsers that tell the turn before the
  page has its new size); the game, the turn's steps and a picked checker stay. On a phone on its side the lying
  board takes the stage's width up to twice its height. Points in two quiet tones of `--z-gammon` (`#783383`); checkers with a dished well, yours with a
  plum bead, the computer's with an open ring (they differ in shape, not only tone); our own dice, yours light on the
  right, the computer's dark on the left, a used die pressed and dim; the trays with grooves and their count (0 too).
  Under the board the computer's pips, the line, your pips.
- **Partij** (beside the levels, in the focus menu): **Eén spel** or **Tot 5 punten**; another choice starts a new
  match and is kept for the next ones. Between the games of a match a card with the score and **Volgend spel**.
- **Tools:** Gooi/Klaar, Verdubbelen, undo, hint (arrows; counted in the end card), resign (two taps; it ends the
  match). The cards between games and at the end say how the game was won (a gammon, a backgammon, a dropped double),
  the cube and what the game was worth; the card before the Crawford game says it comes.
- **Kept:** the match (score, game number, the throws so far, the cube, the Crawford state), the turn's start position, the roll and your steps of
  this turn (each checked again against the rules on reading), the time and the hints; it goes on where it was left,
  offline too (`sw.js`).
- **Tests:** `tests/unit/backgammon.test.mjs` (rules first: closed points, hits, the bar, a closed board, two on the
  bar, both dice in the order that works, the larger die, doubles, bearing off with the higher-die rule, a hit during
  the bear-off, gammons and backgammons; the cube: who may double, take, the owner, 64 at most, the game's value, a
  drop, the Crawford rule, a kept cube checked; the computer's cube: a big race lead doubled and dropped, a close one
  not doubled and taken, too good with gammon chances, Makkelijk's noise, the match rules (dead cube, post-Crawford,
  a drop that loses the match), Sterk's equity within its time, the cube job checked; 400 positions from random games checked against a plain reference that tries every order of
  the dice, and 150 played step by step; 300 random games; the dice's spread; then every level legal on 200
  positions and within its time, the evaluation, the openings, Makkelijk's variety, the hint, Normaal beats Makkelijk
  over 200 games on the same dice, Sterk never worse one roll ahead than Normaal's play, the worker, the flag, the
  page and the listing), `tests/e2e/backgammon.spec.mjs` (a turn at 360x780, 390x844, 1280x800 and 844x390 with
  40 px rows and 34 px checkers at most on a phone, and 780x360, each lying or standing as the screen; the phone
  turned in the middle of a turn, 390x844 to 844x390 and 360x780 to 780x360 and back, the board turning with it and
  the turn kept; your double dropped and taken, the computer's double taken and dropped, the Crawford game without
  the cube and after it with, a backgammon at cube 2 worth 6; tile; the opening; the bar; the larger die; undo; both dice at
  once and the reload; bearing off and the hint; a gammon to the end card with the throws; a match with the card
  between; resign; keys; locked levels and the flag off; English), and the layout, focus and English suites.
- **Review:** agy (Gemini), independent, read-only, on the rules, the engine and the page: no rule faults found; fixed
  from it: the structure counted for one side only, shots from a side on the bar, the time budget (now from the start,
  per roll), a page closed during the computer's steps replaying its roll, a rejected save leaking its score into the
  new game, a page closed during the opening throw throwing it again. English proofread by agy as well.
- **Go-live review (25 Dec 2026):** Opus, independent, read-only, on v2 (#99): no rule, cube, scoring or computer
  faults (30,000 random positions against a reference move generator, 69 cube-aware computer games). Fixed: a match
  kept before the cube (no Crawford state) at one point from the target is read as the Crawford game (it was read as
  an ordinary game, with the cube); the match score beside each side's pips while a match is played (`4/5`, ringed in
  the Crawford game; it was only on the cards between games); the score never shown past the target; the cube in
  the bar's name for a screen reader; the focus to the board after a cube button; a finished game opened again says
  in the line who won.
- **Store listing:** counts only tiles whose flag is `on`. Since the go-live of 25 Dec 2026 the Play and App Store texts
  for the next build (1.4.0) name Backgammon (eighteen games); it has no screenshot slot of its own.
- **Not yet:** dragging a checker (tap and tap); our own trained weights; a match equity table for the cube in
  matches; the name needs no check ("backgammon" is the game's generic name).

## Logigram (25 Dec 2026)

Mark, chat of 25 Dec 2026: logic question games for Cortibo, "het voorbeeld met dokter" (five houses, five people,
their jobs and pets; "De dokter woont direct links van het groene huis", "De bakker heeft geen kat"). The design
card was [Speurwerk](plans/new-games-2026-12.md#6-speurwerk--en-deduce--logic-riddles--speurwerk); the game is
called **Logigram** (EN *Logic Grid*). Behind the flag `logigram` (`on` since 28 Dec 2026, Mark's mail of 28 Dec
20:11 CET: "Daarna mogen beide live"; before that `preview`; the apps only with their next store build); tile in **Logica**; page `/klassiek/logigram/`; colour `--z-logic` (`#0f7868`, the
card's teal).

- **Rules:** a short scene and numbered clues. Every person has exactly one thing of each kind. Who has what? In
  the cross grid a ✗ says "no", a ✓ "yes"; the puzzle is solved when every ✓ is in place (the open squares are then
  crossed out by themselves).
- **Levels** (kinds × people): **3 × 4** (free: new puzzles as often as you like), **4 × 4**, **4 × 5** and
  **5 × 5** (full version: Bazibo's code or the store purchase, as every game). 5 × 5 is Mark's example: five
  houses, five people. Under KISS there is no puzzle of the day (as in every Klassiek game); a date still seeds
  its own puzzle (`?datum=`, the archive), a new puzzle its random seed.
- **Worlds** (`public/js/klassiek/logigram-themes.js`, our own words): *De straat* (house 1 to 5 from left to right,
  name, job, pet, colour of the house), *De wachtkamer* (the doctor's: the time from 9:00 by the half hour, name,
  complaint, what they read, what they drink), *De markt* (price €2 to €6, name, what they sell, where they come
  from, the awning) and *Het concert* (the choir's Christmas solos: the turn, name, song, voice, flower). Each world
  has one ordered kind; a puzzle has it in 60 % (3 × 4) to 100 % (5 × 5) of the cases, with the comparisons that
  go with it ("woont links van", "is direct na … aan de beurt", "vraagt precies één euro meer dan", "zingt direct
  vóór"). A kind gives, per language, its subject ("de dokter", "wie de krant leest"), its predicate and the
  negative ("heeft de kat", "heeft geen kat"), its "of"-form and its object; the better subject comes first (a name
  before a job, a job before a house number); Dutch puts a comma after a clause ("Wie thee drinkt, heeft …").
- **Clue kinds:** is, is not, either … or (within one kind), neither … nor ("Noch de bakker, noch de visser heeft de
  kat"), before/after, directly before/after, next to, not next to (which, as the words go, does not say the two are
  different people, so the solver does not assume it). The levels weigh them differently; a puzzle has at most two
  give-aways ("is") at 3 × 4 and three above, and its hint chain links kinds (A is B, B is not C) at least once (3 × 4)
  or twice. The scene names every kind ("Ieder heeft een eigen beroep, huisdier en huiskleur."). No item shares its
  name with a person (the flower *iris* became *dahlia*; a test checks every world).
- **Review round 1** (25 Dec): Opus 7 (fun 6.5, clarity 7, look 7.5), agy 7 (fun 6, clarity 6, look 8). Done after it:
  the name clash, the two new clue kinds, fewer give-aways at 3 × 4, the scene line, smoother Dutch objects ("de
  lezer van de krant", "de theedrinker"), English templates after agy's proofread (7/10: "the patient with a cough",
  "sings before", "neither of those sellers", sorted "or" pairs), icons of their own for Controleer (a lens) and
  Auto-kruisjes (a tick with crosses), a caption under the block map, the hint in a soft card, the marks a link step
  stands on outlined, "rij"/"kolom" as the screen shows it, and the code review's points (the block follows the chosen
  square, labels measured again once the font is in, focus kept, clue numbers for screen readers, one voice per tap,
  the page's real spare height instead of a guess, the clue box scrolled without moving the page).
- **Solver = hints** (`public/js/klassiek/logigram.js`): the steps a person takes, in the order a person tries
  them: a ✓ crosses its row and column; an "is"/"is not" read off; the last open square of a row or column; A is B
  and B is (not) C, so A is (not) C; an "of" clue; an order clue against what is known of the order; and the hard
  step, *sets*: A is one of B1, B2 (…), none of those is C, so A is not C. Each step is sound, so a puzzle they solve
  has exactly one solution.
- **Generator:** a random world, kinds, items and solution; random true clues added while they tell something new,
  until the rules solve the grid (3 × 4 without the hard step); then every clue the others can do without is
  dropped, the give-aways ("is") first. A level asks for the hard step in the hint chain at least 0/0/1/2 times
  (4 × 5, 5 × 5), else up to 60 tries for a harder one. 4 × 5 and 5 × 5 are made in a worker.
- **Stats** (agent LXC, 20 seeds a level; the tests make 1,000):

  | level | clues (min–max) | hint steps | hard steps | made in, mean (worst) |
  |---|---|---|---|---|
  | 3 × 4 | 6.0 (4–8) | 28 | 0 | 3 ms (8 ms) |
  | 4 × 4 | 9.2 (8–12) | 64 | 0.1 | 6 ms (18 ms) |
  | 4 × 5 | 11.8 (10–15) | 101 | 3.0 | 29 ms (88 ms) |
  | 5 × 5 | 17.2 (15–20) | 171 | 5.0 | 89 ms (277 ms) |

- **Play:** a tap goes empty → ✗ → ✓ → empty. **Auto-✗** (on by default, kept on the device): a ✓ crosses out the
  rest of its row and column in its block with a quieter ✗; taking the ✓ away takes those back (unless another ✓
  still asks for them). A clue tapped is struck through (kept with the progress). **Ongedaan** (Ctrl+Z).
  **Controleer** only says whether something is wrong, never where. **Hint:** a wrong mark first (a wrong ✓ before
  a wrong ✗; cleared and lit), else the next step of the chain from what is marked: its squares marked and lit, its
  sentence under the grid ("Aanwijzing 4: …, dus …"; "Anna is de dokter en de dokter heeft geen kat, dus Anna heeft
  geen kat"), its clue lit in the list. No timer pressure: the clock counts up, as everywhere.
- **Screen:** the classic staircase: kinds 1 … k-1 across, the people and then the kinds k-1 … 2 down, so every pair
  of kinds once; each block in its own frame, the names to the left and on top (turned), the kind's name beside
  its group; the chosen square's names light up. The page measures the room: the **whole grid** where a square
  stays at least 30 px (a finger) or 26 px (a mouse), else **one block at a time** with a small map of the blocks in
  the grid's corner (a tap or Page Up/Down switches; each block's map square fills as it is marked). So a phone
  held upright shows 3 × 4 whole (30 px) and the bigger ones block by block (41 to 63 px); 1280×800 shows even
  5 × 5 whole (26 px). The clues scroll in their own box: under the grid on a phone, in the rail on a wide screen,
  beside the grid on a phone on its side (with the hint's words above them).
- **The clues drawn up** (Mark, mail 25 Dec 19:43: "Je wil de tips naar boven kunnen halen zonder te scrollen"):
  upright (a phone, a tablet such as 768×1024) the clue box has a handle ("Aanwijzingen", the count, a chevron).
  A tap or a swipe up draws the clues up over the grid's lower part as far as they need, never higher than one
  row of squares under the column names; the grid's rows slide up under those names so the chosen square stays in
  sight, and play goes on while you read (strike a clue, mark a square, a hint lights its clue in the drawer);
  a vertical drag (or the wheel) on the grid brings the rows under the clues up without marking anything; solving
  lets the clues down for the end card.
  A tap, a swipe down or Escape lets them down (focus back on the handle when it was inside); the choice is kept
  on the device (`pref:logigram:clues`). The status line stands under the clues there, so a hint is never
  covered. The handle is a disclosure button (`aria-expanded`, `aria-controls`) in the clues' region, not a modal:
  the grid keeps working. Wide (1280×800, 1440×900) the clues take the rail's full height beside the grid (no
  higher than the grid's panel), in a smaller type step by step before their box scrolls: every clue of a 4 × 4
  shows at 1280×800, all 17 of a 5 × 5 at 1440×900. Reviews: agy 7, Opus 8 (findings fixed: the end card under
  the drawer, the hinted clue's scroll, a new block's names measured again, the top row all the way down, the
  drawer's height from its list, a 44 px handle, the dock's place set before the puzzle is made). A toolbar button was left out: a fifth tool does not fit
  360 px with its name, and the handle sits where the clues are.
  Raadsel's hints already stand in the line above its buttons; the answer a hint strikes out and the sentence it
  lights are now scrolled into the card's view.
- **Review rounds 2 to 4** (25 Dec): Opus 7.5, 8, **8** (fun 8, clarity 8, look 8); agy 7, 7, **8** (fun 7, clarity 9,
  look 8). Done in them: Dutch articles and word order, names first in neither-nor, at most two or three of those, no
  "not" beside an "or" on the same pair, nouns as group labels, the hint's label bold, names under the tool icons,
  and hint sentences that name their subject once ("Max krijgt geen lelie, geen anjer en ook geen dahlia"; "de alt heet
  niet Lotte, niet Max en ook niet Noor"). **Follow-up** (both reviewers): a step that marks two kinds still names its
  subject twice; an order step does not say which earlier marks it stands on ("Eva woont in 2 of 5"); one placement
  carried across the blocks takes several hint presses; more worlds.
- **Keys and screen readers:** arrows move (across a block's edge into the next block), Space/Enter cycles, X, V,
  Delete, Ctrl+Z, Page Up/Down; a square's name says both things and its mark ("Anna, Beroep dokter: nee,
  kruisje"), and every change is read out.
- **Tests:** `tests/unit/logigram.test.mjs` (1,000 puzzles over the four levels, each exactly one solution by an
  independent search over the permutations that shares no code with the solver, solved square for square by the
  hint chain from an empty grid; 3 × 4 never needs the hard step, at least 95 % of 4 × 5 and 5 × 5 do; every clue,
  label and step a sentence in both languages; determinism, timing, wrong marks), `tests/e2e/logigram.spec.mjs`
  (tile, the tap cycle, Auto-✗ and its switch, undo, check, hints, struck clues kept, solved to the end card,
  keys, the block view and its map on a phone, locked levels, flag off; the clues drawn up at 360×640, 390×844,
  414×896 and 768×1024: every clue readable while the page never scrolls and the chosen square in sight, Escape,
  kept, swipes; beside the grid at 1280×800 and 1440×900), and the layout, focus and English suites.

## Raadsel (25 Dec 2026)

Mark, chat of 25 Dec 2026, beyond the logic grid: riddles "like a sailor packing everything but water, and a kid who
says he'll die in 3 days; the user is asked what the sailor missed". Behind the flag `raadsel` (`on` since 28 Dec 2026,
Mark's mail of 28 Dec 20:11 CET: "Daarna mogen beide live"; the apps only with their next store build); tile in
**Logica**; page `/klassiek/raadsel/`; EN name *Riddle*; colour `--z-riddle` (`#a23e5c`).

- **What:** a story of three to six short sentences, one question, four answers (A to D). Afterwards the verdict
  ("Goed!" or "Net niet. Het goede antwoord is B."), the right answer in the puzzle's colour, a wrong choice struck
  through, the sentence that gives it away lit, and an explanation of one to three sentences.
- **Kinds** (17 or 18 each, since Mark's mail of 25 Dec 2026, 20:58: "De verhaalraadsels zijn geen raadsel, maar gewoon
  vragen. Ze moeten meer raadsel zijn"): every riddle turns on a twist, never on a fact you need to know.
  *Hoe kan dat?* (a situation that seems impossible: the last rider who wins a slow-cycling race, a snowman built
  in July in an indoor ski hall), *Lees goed* (one word changes everything: three balls in the net, but whose net?),
  *Wie was het?* (a friendly mystery in which someone knows what only the culprit can know), *Wat ben ik?* (a thing
  that describes itself in disguise, every line seeming to contradict the others). The first hint nudges by kind
  ("Wat neem je aan zonder dat het er staat?").
- **Levels:** Makkelijk (free), Normaal, Moeilijk (full version), 24 riddles each, 6 of each kind; the right answer
  evenly over A to D. A date gives the day's riddle (one a day round the level's list); a new riddle starts at its
  seed's place in the list and skips the riddles this device has seen (kept on the device, at most 300 ids) until the
  list is through; a riddle begun stays that riddle after a reload.
- **Content:** 70 riddles written for Cortibo (the first 72 of 25 Dec replaced the same night), in Dutch and in
  English (each language natural on its own, the same logic and answer), no puns that work in one language only, no
  retold classics, gentle (no death or injury; the worst is an eaten cake), wrong answers that fit all but one
  detail.
- **How the 70 were made** (25–26 Dec): four writers (one per kind) and later agy drafted; every riddle was scored
  1–10 for "a real riddle with an aha" by an Opus reviewer and by agy, and anything under 7 was rewritten or
  replaced over four rounds (means after round 1: Opus 6.75, agy 6.15). Recurring faults fixed: a last line that
  states the answer, wrong options that contradict a line outright, retold classics, three vase stories, Dutch-only
  knowledge (wadlopen, statiegeld). The two weakest that stayed under 7 were dropped; the scores are kept with the
  working files, not in the repo. A tally of right answers stays on the device ("12 van 15 raadsels goed").
- **Answering:** a tap picks an answer (ringed), "Kies B" (or a second tap, or Enter) gives it, so a slip of the thumb
  costs nothing.
- **Hints:** three, gentle: a nudge by kind ("Leg elke bewering naast wat vaststaat in het verhaal"), then one wrong
  answer struck out, then "lees zin 3 nog eens goed" (the sentence lit; it gives the most away, so it comes last).
- **Review round 1** (25 Dec): Opus 7 (fun 6.5, clarity 8, look 7.5), agy 6. Done after it: pick-then-choose, the
  three hints in that order, the key sentence quoted in the explanation, "Goed!" in green, the heading "Wie zit
  ernaast?" (it covers a lie and an honest slip), "hooguit één liegt" where "niemand" is an answer, riddles that
  told their own answer now let it be inferred (r029 the shortest day, r036 two house numbers with two flags, r049
  the last weekend of March, r057 the colleague's reply), r025, r032, r058 tightened, and two riddles too close to
  well-known trivia replaced by new ones (r052 the bike ride uphill, r072 the glass of sea water).
- **Review rounds 2 and 3** (25 Dec): Opus 7.5, 7.5 (fun 7, clarity 8, look 8); agy 6, **7** (fun 7, clarity 8, look 8).
  Done in them: "Kies B" in the bar beside a captioned Hint, the other answers folded away after answering, a soft
  shade where the card scrolls, wording in r014, r046, r049, r072, wrong answers in r052 and r072 the story does not
  rule out word for word. **Follow-up:** more riddles (72 run out); in a few riddles a sentence still rules out a
  wrong answer word for word (r021, r024, r060, r069 named); the level-3 science riddles are well-known ideas.
- **Keys and screen readers:** 1 to 4 or A to D pick, Enter gives; every answer's name says its letter and, afterwards, which is
  right and which was chosen.
- **Tests:** `tests/unit/raadsel.test.mjs` (72 riddles, the shares per kind and level, both languages whole with the
  same answer and sentence count, lengths for a phone, the answer spread, the daily rotation, skipping seen riddles,
  determinism), `tests/e2e/raadsel.spec.mjs` (tile, right and wrong answers, the explanation and key sentence, both
  hints, reload, the next riddle, keys, English, locked levels, flag off), and the layout, focus and English suites.

### Raadsel: riddles at every level, in five languages (28 Dec 2026)

Mark, mail of 28 Dec 2026, 20:11 CET: "I like the riddles now on hard. On easy still just a logical question.
Comprehensible reading. Maybe take the riddle like the yawn, but with less hint on hard. Naturally they have to be
different. Logical questions are fine, but more the direction of a riddle than a standard comprehension test,
please. Daarna mogen beide live."

- **Makkelijk and Normaal rewritten** (48 new riddles, r001–r048; Moeilijk r049–r072 is the set Mark liked, the
  yawn trimmed to four lines): real riddles in the yawn's and the sailor's direction, nearly all *Wat ben ik?* (a
  thing in disguise: the tickle you cannot give yourself, the seesaw that only rises when the other side sinks, the
  middle that becomes two when you cut it) and *Hoe kan dat?* (a strange scene with one hidden assumption: Sara in
  the middle of the frozen pond, Omar on the treadmill, the conductor with his back to the hall), a few *Lees goed*
  (a word that means more than it seems: strangers, neighbours, a first impression). Makkelijk: five clue lines in
  plain words, the last ones generous; Normaal: four, subtler; Moeilijk: three to six, as they were.
- **Fewer hints on Moeilijk** (`HINTS` in raadsel.js): Makkelijk and Normaal three (the nudge, a wrong answer out,
  the line lit), Moeilijk two (no line lit; it is still quoted after the answer).
- **Every riddle its own:** no answer twice in the 72 (the unit test), no trick reused across levels (the yawn,
  queue, mirror and the rest stay on Moeilijk only). Drafted with agy (60 candidates; the 48 kept were rewritten),
  then an independent Opus read for one fair answer per riddle, the key line, Dutch and English.
- **German, French and Spanish:** every riddle in all five languages (`raadsel-data.js` `de`, `fr`, `es`; first drafts
  by agy, then an Opus reviewer per language checked that each still works, with wordplay and idioms carried over:
  the hiccups' sound, the ants of a foot that went to sleep), the same answer and line count in every language;
  `GAME_LANGS.raadsel` is every language. The page's own words moved from `tx` pairs to `msg` keys (lang.js, lang-de,
  lang-fr, lang-es), the kinds and nudges carry all five; French uses *vous* as the rest of the French pages.
- **Tests:** the unit test checks the five languages, the kinds per level (what and how at least three quarters of
  Makkelijk and Normaal), more clue lines on Makkelijk than on Moeilijk, no answer or title twice, the hint counts;
  the e2e test the two hints on Moeilijk and a riddle played in German, French and Spanish; `talen.spec.mjs` reads
  Raadsel (open and answered) in all three for left-over Dutch or English and for overflow.

## Kijken: Schijn, Patroonraam and Draaiblok (29 Dec 2026)

Mark's mail of 29 Dec 2026: he likes puzzles of visual perception for Cortibo, and an optional "what area to
train". The proposal of the same day (research, law, open sources, defaults) asked first: design the first three
and put them on a preview (default yes). These are those three, each behind its own flag (`schijn`, `patroonraam`,
`draaiblok`; `preview`, `on` since 29 Dec 2026 on Mark's mail of 18:29 CET: "Please live asap and stores"), with a new home section **Kijken** (question 2, default yes) for Schijn and Draaiblok;
Patroonraam stands in Logica. The Oefenplan (question 3) comes after this slice.

Mark's answer of 29 Dec 2026 13:06 CET: "Jazeker. En waar het kan, beroepen op open standaarden en bewezen
methodiek. Progress bijhouden optioneel." So each game rests on a published paradigm and says so on the page in one
line with its citation (the method, never its items), and keeping progress is the player's choice.

What they share (`public/js/klassiek/kijken.js`):

- **No clock unless asked.** The timer is hidden; the clock button (`#clockBtn`, kept per game on the device) shows
  it. The end lines name no time without it.
- **Progress only when asked, and only on the device.** The switch "Voortgang" (`progressSwitch`, one for the three
  games) is off by default; on, the tally (right of all and the longest run, per level) and Schijn's last settings
  are kept in this device's storage; off forgets them at once. Nothing is ever sent.
- **Words about the puzzle and the player's own play only.** No IQ, no brain age, no "train je brein", no
  comparison with other players (proposal, "Claims"; the unit tests look for such words). Schijn's Schuif states
  how far the player's own setting was from equal; Patroonraam says how many rules a puzzle had.
- **Calm motion.** Reveals are single slow transitions; under reduced motion the end state at once. Flash scans
  (the cortibo-prod-flash tools, 390 px, light and dark) stay at 3 flashes a second or fewer.
- **Free and full as everywhere:** Makkelijk free and endless, Normaal and Moeilijk with the full version.
- **Concepts only:** our own generators and drawings; no item sets (ICAR, MaRs and similar are not licensed for
  this), no code from illusion libraries, and no other app's puzzles, art or names. No raster illustrations were
  needed: every figure is drawn in SVG by our own code.

The methods, named on each page after an answer (full citations in each game's note, "Methode en bronnen"):

- Schijn: the classic figures of perception research: Müller-Lyer (1889), Ponzo (1911), Ebbinghaus (Titchener,
  1901), the café wall (Gregory & Heard, 1979), simultaneous contrast; strength set as in Restle & Decker (1977) and
  Roberts, Harris & Yates (2005).
- Patroonraam: matrix reasoning with row rules (Raven, 1938; the rule kinds of Carpenter, Just & Shell, 1990:
  constant in a row, a step along it, three values distributed). Our own generator; no Raven, ICAR or MaRs items.
- Draaiblok: mental rotation (Shepard & Metzler, 1971), our own figures; the Ganis & Kievit (2015) stimuli are not
  used, so no credit is owed.

Each game's design, sources and the proof of "exactly one right answer":

- **Schijn** ([docs/plans/kijken-schijn.md](plans/kijken-schijn.md)): Müller-Lyer, Ponzo, Ebbinghaus, the café
  wall and simultaneous contrast, the geometry rebuilt from the papers. The true difference is exactly zero or at
  least the level's threshold, and the unit tests measure the drawn figure itself over thousands of seeds.
- **Patroonraam** ([docs/plans/kijken-patroonraam.md](plans/kijken-patroonraam.md)): row rules on shape, count,
  direction and colour; a separate reader of every listed rule reading must find one value per property and
  exactly one matching option.
- **Draaiblok** ([docs/plans/kijken-draaiblok.md](plans/kijken-draaiblok.md)): chiral chains of cubes (no turn
  maps a figure onto its mirror image, checked over the 24 cube turns), so "same" and "mirror" never coincide.

Reviews (independent Opus and agy reviewers, scale 1–10, each round on the code and the running pages; the
reviewers fuzzed the generators themselves):

| Game | Round 1 (Opus / agy) | Last round (Opus / agy) | Biggest fixes between |
|---|---|---|---|
| Schijn | 6.5 / 8 | 8 / 8 (round 2) | Schuif's untouched slider counted as a result; Müller-Lyer wording; contrast in L* points; café wall outline gave the answer away |
| Patroonraam | 7.5 / 7 | 8.5 / 8 (round 3) | readings the checker missed (\|a−b\|, direction sums, coupled properties); trivial multi-rule grids; verdict for screen readers |
| Draaiblok | 6.5 / 7 | 8.5 / 8 (round 4) | the stated angle of mirror items; answer bias by angle and axis; symmetric figures; faces of one shade |

The opt-in progress switch and the method lines came after Schijn's and Patroonraam's last review round (their
unit and e2e tests cover them).

## Onthouden and Reeksen: Lichtspoor and Reeksen (29 Dec 2026)

Mark's mail of 29 Dec 2026: "waar het kan, beroepen op open standaarden en bewezen methodiek. Progress bijhouden
optioneel. Laten we die Testora-achtige apps aanpakken." The second slice of the proposal, default yes, preview only:
**Lichtspoor** (`lichtspoor`, `preview`) and **Reeksen** (`reeksen`, `preview`), on the same terms as Kijken above
(`kijken.js`: no clock unless asked, the shared opt-in Voortgang switch, words about the puzzle only, Makkelijk free
and endless, our own generators, the method named after an answer).

- **Lichtspoor** ([docs/plans/kijken-lichtspoor.md](plans/kijken-lichtspoor.md)): tiles on our own irregular boards
  light up one a second; the player taps them back in the same order or backwards (a switch beside the levels, as
  Schijn's Kies/Schuif). Right: one tile more; a miss: one more try at that length; two misses in a row end the round.
  Boards of 9, 12 and 16 tiles from lengths 2, 3 and 4. The method: the Corsi block-tapping task (Corsi, 1972;
  Kessels et al., 2000), backwards after Kessels et al. (2008). The light is a fade of 0.18 s, one tile at a time, a
  dot as well as colour: one change a second on under 2 % of the screen.
- **A new home section Onthouden** for it (the brief's question 3). The proposal's areas are Kijken, Ruimte,
  Patronen and Onthouden, and the Oefenplan will let the player choose areas; in Kijken, Lichtspoor would make that
  section mean two things and would have to move again. "Wat is er anders" (puzzle 9) is the second game planned for
  Onthouden. With the flag off the section is empty and hidden (`layoutHome`), so cortibo.nl does not change.
- **Reeksen** ([docs/plans/kijken-reeksen.md](plans/kijken-reeksen.md)), in Logica beside Patroonraam: number series
  (a step; a factor, two steps in turn; two series interleaved, mixed steps in turn, a growing step) and figure
  series (an arrow in eight directions and 1–9 dots). Exactly one answer under every listed reading: the generator's
  own reader, and an independent checker in the unit test over thousands of seeds per level; the rule and the sum
  afterwards. The method: series completion after Simon & Kotovsky (1963) and Holzman, Pellegrino & Glaser (1983).
- **Shared:** `shell.js stopwatch` runs again after a tab switch only once the game started it, and waits while the
  focus menu is open (`rest()` holds it until the game starts it again); `kijken.js` keeps `tally:reeksen` and
  `span:lichtspoor` under the one Voortgang switch.

Reviews (independent Opus and agy reviewers, scale 1–10, on the code and the running pages; the reviewers fuzzed
the generators with checkers of their own):

| Game | Round 1 (Opus / agy) | Last round (Opus / agy) | Biggest fixes between |
|---|---|---|---|
| Lichtspoor | 7 / 7 | 8 / 8 (round 2) | keys then Enter took a tap back; the kept best hid behind the card; a double tap skipped the verdict; the clock on a tab switch before Start; trails per order; a second chance never the trail just shown |
| Reeksen | 7 / 8 | 8 / 9 (Opus round 3, agy round 2) | options a blind strategy beat (figures 100 % on Makkelijk; nearness, parity, divisor, the arrow's class, distance rank: all now within chance + 10, held by the unit test); primes, digit sums and period-3 readings; two-value cycles; the classic slip always offered; the hint for interleaved series; Makkelijk's variety (173 → 2,067 distinct number series) |
## Mahjong, first called Tegelberg (29 Dec 2026)

The traditional tile-matching patience in Klassiekers (flag `tegelberg`, `'preview'`), shown as **Mahjong** in
every language since Mark's mail of 29 Dec 2026 (the id, page path and saved keys stay `tegelberg`), with our own
layouts and tile drawings, up to the full pile of 144; the whole design is in [plans/klassiekers-tegelberg.md](plans/klassiekers-tegelberg.md). For the
look: the game's colour is cobalt (`--z-tile`), the tiles have their own small palette (`--z-tb-face`, `-shut`,
`-side`, and the suits' `-blue`, `-green`, `-red`, `-ink`) in light and dark, each pigment 3:1 or more on a free and
a held face. The board measures the stage at the layout's own shape (`--aspect`), each tile one unit `--u` wide.

## Groei: the player's own course (30 Dec 2026)

Issue #130, after Mark's mail of 29 Dec 2026 18:29 CET: "Next is linking it to brain growth/age, but what I REALLY like
is the reference." A brain age or an IQ-like number is not valid for these puzzles (not normed on a population; a few
rounds on a phone mostly measure practice; brain-training claims were sanctioned in FTC v. Lumos Labs, 2016), so Groei
shows only the player's own course over time. Flag `groei`, `'on'` since 30 Dec 2026 (Mark, mail 30 Dec 2026: "Groei live"; the store apps with 1.6.0).

- **Where.** Instellingen gets a card **Voortgang** (Uit/Aan, the same switch the games have, `kijken.js setProgress`;
  Uit forgets, as in the games; in both places it asks once more when Groei holds kept days, in the games with the
  browser's own question). Only while it is on, the card shows **Bekijk je groei**, to `/puzzels/groei/`.
  The page with Voortgang off says so and links back; with the flag off it sends the player home.
- **What is kept.** `groei.js`: one row per game, level and the device's own calendar day: `[answers, right, timed
  answers, their ms, longest trail]`, at most 400 days per game and level (a year's play is a few kB), one round counting
  three hours at most (the clocks already rest while the page is hidden). Only the games and levels Groei follows are
  read back, so nothing in storage can land anywhere else. Written only when the flag is on (`useGroei`, set by `shell.js startPage`) and Voortgang is on;
  its key is one of Voortgang's keys, so Voortgang off, "Wis mijn voortgang" and `clearProgress` forget it with the
  tallies. Nothing older is converted: the existing tallies have no dates, so Groei starts on the day it is switched on.
- **Which games, which measure.** The games with a right or wrong per round: Schijn (Kies), Draaiblok, Patroonraam,
  Reeksen, Raadsel: the share right per day. Mahjong and Logigram, always solved in the end: the share solved without
  help (Mahjong: no hint and no Schud, as its tally; Logigram: no hint). Lichtspoor: the longest trail per day, forwards
  and backwards as separate levels, and no time (the trail itself sets the pace). Sudoku, the word games and the board
  games keep no course: they have no right or wrong per round.
- **How fast.** Only rounds played with the clock on (the player's own switch; Raadsel and Logigram always show their
  clock). Schijn and Draaiblok time the whole series of six, so their time per answer is the series' time over its
  answers (reveals included, as on their end card); Mahjong and Logigram read "per puzzel". The clock counts as on when
  it is on at the end of the round, as the end card's "Tijd".
- **The view.** Per area in the home's order, per game a card in the game's own colour: the level switch (only levels
  played; the last played first), one or two sentences in words (the first and the last day, the text equivalent), a
  bar chart of the share right per play day (thin bars, rounded tops, the baseline and two quiet grid lines; a day with
  none right a mark on the baseline), a second chart for the time per answer (a 2 px line broken on days without the
  clock: two measures, two charts, never one chart with two scales), the same days as a table under "Als tabel", and the
  method line the game itself shows, with its source (Müller-Lyer ...; Shepard and Metzler, 1971; Carpenter, Just and
  Shell, 1990; Simon and Kotovsky, 1963; Corsi, 1972). The last 30 play days. The charts are hidden from screen readers;
  the words and the table say the same. A tap or hover shows a day in a small label.
- **Words.** No score, no total, no norm, no other players, no "better than"; the page says so once ("Geen score, geen
  norm en geen vergelijking met anderen: alleen jij, door de tijd. Beter worden in een puzzel zegt iets over die
  puzzel."). The unit test looks for such words in every line of the page in Dutch and English.
- **Wis mijn voortgang.** A button that asks once more ("Alles wissen? Dit kan niet terug.") and then forgets every
  tally, the longest trails, Schijn's settings and Groei's days; Voortgang stays on.
- Nothing is sent, no new request, no new host; the CSP is unchanged. The page and its files are precached for offline
  use (`sw.js`, cache `honeybomb-v33`). Five languages (`lang.js`, `lang-de|fr|es.js`).

Tests: `tests/unit/groei.test.mjs` (the rows, cleaning, pruning, the cap, the course, levels, the flag and the switch,
the method lines against the games' own, the words, the precache, no request) and `tests/e2e/groei.spec.mjs` (Instellingen
and its Uit question, the page off and on, a Reeksen answer with the clock on end to end, a reload that counts nothing
twice, a Draaiblok series' time, kept days at two levels, Lichtspoor's six levels and a day's label at 360 px, more than
30 days, Mahjong, the wipe, the flag off as on cortibo.nl, English, German, French and Spanish at 360 px).

Review (independent Opus, scale 1–10): round 1 7 (no HIGH; fixed: the day's label overflowing its box and staying on
touch, Lichtspoor's levels clipped at 360 px, type under 15 px, the words miscounting past 30 days, Uit erasing a year
without asking, the precache; and the 3 h cap, storage read only for known games, de/es wording, figures hidden whole);
round 2 8 (no HIGH; fixed: the games' own Voortgang switch now asks too before it erases kept days; fr Oui/Non).

## Inlegwerk (30 Dec 2026)

The packing puzzle in Klassiekers (flag `inlegwerk`, `'on'` since 31 Dec 2026); the whole design is in
[plans/klassiekers-inlegwerk.md](plans/klassiekers-inlegwerk.md). For the look: the game's colour is a deep sea green
(`--z-inlay`); twelve stone colours (`--z-iw-0` to `-11`), each 3:1 or more on an empty cell, the board's frame and the
panel, in light and dark. A piece has a darker edge and a cut facet per cell; one that lies fast has a pin per cell. Shape
tells the pieces apart, never colour alone. One measure, `--u` (a cell's width), from `tableLayout`.

## Focus: only the game while it is played (22 Dec 2026)

Mark, 22 Dec 2026 (mail, after playing on a Samsung S23 Ultra): "Ik denk dat voor alle games, met de game bezig
zijn moet enkel de game tonen. Niet moeilijkheidsgraad of whatever. Keyboard, evt timer. Tooltip. Rest kan met
een keer terug of na het spel. Een gebruiker die kiest voor een makkelijk spel hoeft dat niet hele tijd te zien.
Een hovering icoontje kan ook / menu." Behind the flag `focus` (`preview`: previews and localhost; not on
cortibo.nl, not in the apps) until Mark says live.

**The principle, for every game (also the ones still to come):** while a game is in progress the page shows
only what the player plays with:

1. the header: back, the game's name (on a phone up to 400 px its mark), the timer or the score, the "?" (the
   how-to card, the one tooltip-like help) and **one menu button** (three lines) in the header's right corner;
2. the board in its panel;
3. the game's own input and what it tells while playing: keys (Kruiswoord, Woordraden), digits (Sudoku), the
   tool row or rail (undo, hint, notes, peek), the word list (Woordzoeker), the clue bar, the scores
   (Verdubbel), the status line.

Everything else waits behind the menu button: the level or size switch (with a puzzle's language or board),
the line about the puzzle ("Thema: Sport", "Archief · ma 14 dec"), the bar under the game (Nieuwe puzzel,
Archief, Eigen foto) and Instellingen. When the game is over the end card offers them: under its main button
"Nieuwe puzzel" a second one, **"Niveau en meer"**, opens the menu (`endcard.js`, also on Verdubbel's, Kiezels'
and Schenken's own cards). While the card is open the page does not change, so nothing moves when a game ends
(as before); once the card is put away ("Bord bekijken"), or when a finished puzzle is opened again
(`#app[data-done]`), the switch, the line and the bar stand on the page again. The back button stays where it was.

- **Why a button in the header and not a floating one:** a button that hovers over the page would cover part
  of a board or a keyboard on a 360 px phone (Kruiswoord's keys and Sudoku's digits run to the bottom edge).
  The header's corner is the one place free on every page, every size and both orientations, and it is where
  the "?" already is; it is a raised round button like the others, so it reads as the page's menu.
- **The menu** (`shell.js`, `openMenu`): a `<dialog>` opened modal. On a phone held upright it is a sheet from
  the bottom (in reach of the thumb), elsewhere a card under its button. It borrows the page's own switch, line
  and bar while it is open (they are moved in and put back when it closes), so every game keeps its own ids,
  labels, locks and handlers and nothing is built twice. A choice closes it (a level goes to that level's
  puzzle, a locked one opens the unlock card), as do the close button, Escape, and a tap beside it. The focus
  goes to the chosen level when it opens and back to the menu button when it closes; every target is at least
  44 px; the button is named "Menu: niveau en nieuwe puzzel" and says `aria-expanded`. The clock and a falling
  game (Kiezels) wait while the menu is open, as for the how-to card.
- **A phone on its side** ([above](#a-phone-on-its-side-22-dec-2026)): the menu replaces the level chip in the
  header and "Meer" at the foot of the rail; a game without tools then has no rail at all. With the flag off the
  chip and "Meer" are as before.
- **Honeybomb** (its own page): during a round (ready, set, go) the puzzle's number, its level and EN/NL step
  aside; Afronden, the time and the points stay. Before and after the round everything is as before (the level
  is picked on the start card).
- **Tests:** `tests/e2e/focus.spec.mjs`, at 360x780 (a Galaxy S23, Mark's reference phone), 1280x800 and 780x360 for every game page: during play no
  level switch, line, bar, chip or "Meer" in view and the menu button last in the header (40 px or more); the menu
  opens with the switch, "Nieuwe puzzel" and Instellingen inside the window (every target 40 px or more), the
  chosen level focused; it closes with Escape (focus back on the button, every part back in its place) and with
  its close button; a tap beside it closes it; a level from it goes to that level, a locked one opens the unlock
  card; a game played to the end keeps its panel still, the card's "Niveau en meer" opens the menu, and put away
  the card leaves the switch and the bar on the page; Honeybomb hides its number, level and EN/NL during a round;
  with the flag off the page is as before. The layout suite (`layout.spec.mjs`) runs with the flag on and also
  checks the open menu (Kruiswoord's, the fullest) at every size; its chip and "Meer" tests run with it off.

## Woordzoeker: varied words, readable on a phone (22 Dec 2026)

Mark, 22 Dec 2026 (same mail): "Wordsearch werkt niet lekker. Meeste woorden is de hele rij horizontaal.
Medium en large onleesbaar op telefoon. Popup voor tablet? Of iets met layout. Een alternatief is niet tonen op
mobiel." Both are bug fixes (no flag).

**The words.** The generator took a theme's longest words first, so on Klein (10×10) the average word had 8
letters and a third of them ran across nine or ten of the ten cells; long words also rarely fit a diagonal, so
across and down were most of the grid. Now (`wordsearch.js`, `generateWordSearch`):

- **Never a whole line:** a word is always shorter than the row, column or diagonal it lies on.
- **A mix of lengths:** words are drawn by weight (a third to three quarters of the grid's short side the
  bulk, shorter ones a seasoning, longer ones rare and at most a quarter of the words), then placed longest
  first, on a line with two cells to spare where it can. The average word is now 5.9 letters on Klein (was 8.0).
- **Directions per level:** Klein reads the usual way only (across, down, and diagonally left to right, down
  or up); Middel adds backwards across and upwards; Groot all eight. Across, down and diagonal each get a third
  of the words (the least used kind goes first for every word); every kind at least twice in a grid; at most
  two words across in one row or down in one column. The how-to card says so.
- **Places:** a start cell is drawn evenly over every cell from which the word fits.
- **Tests** (`tests/unit/wordsearch.test.mjs`): every level in each of its shapes over 300 seeds: no word fills
  its line, under 7 % one letter short of it, at most a quarter long, every direction kind between 27 and 40 %,
  each at least twice per grid, no three words in one row, words start on every row and in every column; every
  theme with five seeds as before (each word exactly once, no word inside another).

**Readable on a phone.** At 412 px wide (Samsung S23 Ultra) a letter was 14 px on Middel (13×13) and 10 px on
Groot (16×16); at 390 px 11 and 8.5 px. Mark's follow-up (22 Dec, 15:46): "Test op een normale s23 of zo. Groter
is altijd beter. Het moet voor de gemiddelde gebruiker lekker werken." So the reference phone is an ordinary
Galaxy S23, **360×780**, then 390×844 and 412×915, and a size a phone cannot show big is not offered there.
Tried, by measuring and with screenshots:

| Option | Result |
|---|---|
| The word list in a sheet, the grid the full width | The grid is limited by the width on an upright phone, not the height: a sheet gives no letter any size. And the list is what you look at all the time. |
| Pinch and pan the grid | The drag that marks a word is the same finger; a zoomed grid hides half the words. Fragile on touch. |
| Ten letters across, taller (first version) | 30 px cells and 16 px letters at 360 px: readable, not comfortable; Groot's 16 rows did not fit 360×780 above 25 px. |
| **Nine letters across on a phone, taller; Groot not offered on a phone** | **Chosen.** Klein 10 rows × 9, Middel 13 rows × 9: a cell about 33 px and 18 px letters on the S23 (360 px), 39 px on the S23 Ultra, the word list in view without scrolling. Groot (16 rows) cannot be that big on a phone, so a phone offers Klein and Middel (Mark's own alternative for the big size); a tablet and a computer keep all three, square. |

- `wsLevels(screen)` and `wsShape(level, screen)` (`wordsearch.js`): a screen whose short side is under 600 px
  is a phone. Upright it gets the tall shape, on its side the same shape turned (9 rows, 10 or 13 across). Groot
  asked for on a phone (a link, the remembered size, the tile) plays the same puzzle number in Middel and the
  status line says so ("Groot past niet op een telefoon: deze puzzel in Middel.").
- A puzzle keeps the shape it was begun in (saved with its progress), so turning the phone or a reload never
  changes a half-played grid. The same `nr` gives a different grid in another shape; puzzles are only shared
  through the archive, where that is fine.
- With the focus layout the level switch and the bar are in the menu, so Middel's 13 rows and its word list fit
  360×780 without scrolling.
- **Tests:** the shape and the offered sizes per screen in `wordsearch.test.mjs`; `tests/e2e/focus.spec.mjs`
  measures Klein and Middel at 360×780, 390×844 and 412×915 (at least 32 px a cell, at least 17 px type, no
  scrolling, the word list in view), plays a word on the tall grid, checks that Groot is not in the switch and
  that a Groot link plays Middel, and that a tablet (768×1024) offers all three.

## Woordzoeker: the solution word, the classic ending (23 Dec 2026)

Mark, 22 Dec 2026, on Woordzoeker: "normaal zit er nog een paar woorden in, zodat de opgeloste puzzel vol zit,
of zelf een woord spelt. Is dat te moeilijk voor ons?" Not too hard: behind the flag **`woordzoeker-oplossing`**
(`preview`: previews and localhost; off on cortibo.nl and in the apps, where the grid keeps its filler letters).

- **No filler letters** on Klein and Middel, in every shape (10×10, 10×9, 9×10, 13×13, 13×9, 9×13). The words
  fill the grid until the cells no word uses are exactly as many as the letters of a solution; those cells, read
  left to right and top to bottom, spell it (`wordsearch.js`, `generateWithSolution`). The solution is one of
  the theme's own phrases ("smakelijk eten", "na regen komt zon", "de wereld rond") or one of its words that is
  not in the list. Klein 5-14 letters, Middel 6-22 (`WS_SIZES[level].solution`).
- **What it costs:** a full grid needs more words. Klein has about 17 words (13-25) instead of 9-10, Middel
  on a phone about 23 (16-30) instead of 12, Middel square about 29 (21-38) instead of 14. The words cross more
  (shared letters), are a bit shorter (5.3 letters on average), and up to half may be long (with fillers a
  quarter); every other rule stays: the level's directions, never a whole line, at most two words along a row
  or column, about a third each across, down and diagonal, no word inside another, each word exactly once.
- **Groot keeps its fillers:** a theme's ~40 words (about 230 letters) cannot fill 256 cells. It would need some
  25 more words per theme, or a long sentence as solution.
- **Content** (`data/woordzoeker/nl.txt`): lines `= <phrase>` per theme, 10 or more (now 16-26 per theme),
  5-22 letters, every word in OpenTaal (the build script), in CI the 4-10 letter words against
  `data/nl/dictionary.txt`. Each theme also got about ten short words (3-6 letters: pot, kom, mok...) that fill
  the last gaps; they appear in the filler grids too.
- **Play:** once every word is found the leftover cells light up (`.ws-cell.rest`), and under the grid the field
  "Oplossing" with the letter slots per word; "Controleer" (or Enter) checks it: only the letters count (no
  case, spaces or accents). Wrong: "Dat is het nog niet." "Laat zien" reveals it. The clock runs until then; the
  end card shows the solution ("Oplossing" or "Oplossing (getoond)"); after the end it stays written out under
  the grid. Kept with the progress (`sol`), so a reload with every word found asks again.
- **Safety net:** if no full grid is found the page falls back to the grid with fillers (never seen: 2,000 seeds
  per shape, 12,000 grids, all made, average 3-12 ms, worst 289 ms on the build machine).
- **Tests:** `tests/unit/wordsearch.test.mjs` (160 seeds per solution shape: the rest spells the solution, no
  filler, the theme's solution, every rule; 300 seeds per shape: direction kinds 25-42 %, long at most half, near
  the whole line under 7 %, mean length, solution lengths varied, speed; the content checks);
  `tests/e2e/woordzoeker-oplossing.spec.mjs` (Klein played to the end: the rest lights, a wrong answer refused,
  the right one ends it, kept after a reload; a reload before the answer; "Laat zien"; Klein and Middel at
  360×780 and 390×844 with focus on: 32 px cells, 17 px type, no scrolling with the longer word list, Middel
  played and solved on the phone; the flag off gives the filler grid; Groot keeps its fillers).
