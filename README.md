# Cortibo

Puzzles by Westerweel Works: **Honeybomb**, the honeycomb word game, and **Klassiek**
(woordzoeker, sudoku, the kruiswoordraadsel next), calm and without ads: free are Honeybomb's
honeycomb of the day at every level and endless new puzzles at each game's easiest level; every level
and the archive come with the one-time €1 full version. On the web and as the Android app Cortibo (`work.westerweel.zirabo`). Public site:
https://cortibo.nl (since 18 Dec 2026 the platform's production, privacy policy
[/privacy/](https://cortibo.nl/privacy/); since 21 Dec 2026 the whole platform, as in the apps: the address
goes to the home `/puzzels/`, Honeybomb is at `/honeybomb/`); the first public site https://zirabo.westerweel.work (landing page and privacy) stays; the policy also in [PRIVACY.md](PRIVACY.md). This repository was `MWest2020/honeybomb` until
15 Dec 2026.

## The name: Cortibo (since 18 Dec 2026)

The platform was called Zirabo until 18 Dec 2026 (Mark: "Zirabo moet Cortibo gaan heten"). Everything a
player or a store sees says Cortibo. These keep the old name on purpose, because they are ids that
cannot change or that something else depends on:

- the package and bundle ID `work.westerweel.zirabo` (Google Play and Apple tie the app to it), the
  Apple bundle ID's registered name "Zirabo" and the provisioning profile "Zirabo App Store", the ASC
  SKU `zirabo-ios`, the Java package `work.westerweel.zirabo` and `ZiraboViewController.swift`;
- the app's name at the code issuer, `zirabo` (`devices.js` `APP`, `HOMES`; one code for every app, the
  device limits at api.westerweel.work count per app id), named in the privacy policy as the old name;
- storage keys (`zirabo:v1:device`, `honeybomb:v1:…`), `window.ziraboTheme`, CSS files and classes
  (`zirabo.css`, `z-…`), `img/zirabo.svg`, the font files `zirabo-*.woff2`;
- the repository `MWest2020/zirabo`, the Pages projects `honeybomb` and `zirabo`, the public site's
  address `https://zirabo.westerweel.work` (the public site; Cortibo itself is on https://cortibo.nl), the
  OpenBao path `kv/zirabo/play-upload`, `~/.config/zirabo/`, the secrets and variables `ZIRABO_*`, the
  CI artifact `zirabo-aab`, the overview's project key `zirabo` in `docs/reference/roadmap.yml`;
- history: Mark's quotes, PR titles and evidence, `docs/plans/`, the translation review.

The icon lost its Z (a stopgap until the styling pass; docs/design.md, "Icon").

## Honeybomb

A daily honeycomb word game. *Sniff out the words before it blows.*

Every day there is one puzzle per level (Easy, Normal, Hard), the same for everyone who picks
that level. A handful of words hide in a hex grid, crossing each other and sharing tiles. After "Ready… Set… Go!" you swipe (or type) the words as
fast as you can. Each word relights the fuse; when the fuse burns out, the bomb goes off. A round
takes a minute or two. Under the flag `kiss` (on since 18 Dec 2026) the clock stays open instead: no fuse,
the time counts up, a fast word scores more, and the round ends when every word is found or the
player taps Afronden ([design](docs/design.md#honeybomb-open-clock-17-dec-2026)).

- Game: `/honeybomb/` (since 21 Dec 2026; `/` is Cortibo's home, and an old `/?lang=…`, `?d=…` or `?nieuw=…` link still opens Honeybomb) · About: `/about` · Shared result: `/r/<n>?s=…` · Embeddable: `/embed/`
- Cortibo, the puzzle platform (public on https://cortibo.nl since 21 Dec 2026): home `/puzzels/`, section Klassiek with `/klassiek/woordzoeker/`
  and `/klassiek/sudoku/`. See [Cortibo](#cortibo-the-puzzle-platform-klassiek) below.
- English and Dutch, each with its own puzzles; the browser language decides, the EN/NL switch overrides.
- Three levels, picked on the start screen (default Normal, remembered on the device):

  | | Easy / Makkelijk | Normal / Normaal | Hard / Moeilijk |
  |---|---|---|---|
  | Grid | 19 tiles | 19 or 37 tiles | 37 tiles |
  | Words | 4-5, 4-7 letters | 5-7, 4-9 letters | 6-8, 5-10 letters |
  | Fuse per word | 18 s | 14 s | 10 s |
  | False-start penalty | 1 s | 2 s | 3 s |

  One streak per language: a day counts when any level was played.
- Hidden words are common words; every other real word you can trace on the grid counts as a
  bonus word (offensive words never do). A path that is no word just says "Not a word".
- Plain HTML/CSS/JS, no framework, no build step for the site. One Cloudflare Pages Function draws the
  share image and the teaser page. No analytics, no external scripts, no cookies; the two fonts are
  served from the site itself.

## Layout

| Path | What |
|---|---|
| `public/config.json` | **The one config file**: shared timings (`previewReadyMs`, `previewSetMs`, …), the levels under `difficulties` (grid, words per puzzle, word length, `perWordTimerMs`, `falseStartPenaltyMs` per level), daily settings, generator settings. The game reads it at runtime: change a timing and redeploy, no code change. |
| `public/` | The static site: `index.html` (the address itself: on to `/puzzels/`, `js/root.js`), `honeybomb/` (the game), `embed/`, `about/`, `js/`, `css/`, `img/`, `puzzles/<lang>-<level>.json` |
| `public/js/difficulty.js` | Level ids, their names in EN/NL, and the helpers shared by game, generator and functions |
| `public/_headers`, `public/_routes.json` | Security headers (CSP, `frame-ancestors`) and which paths run Functions |
| `functions/r/[n].js` | Teaser page for shared results, with Open Graph tags in the HTML |
| `functions/og/[file].js` | The share image (1200×627 PNG) for a result |
| `generator/` | Word lists, puzzle generator and validator ([generator/README.md](generator/README.md)) |
| `data/` | Derived word lists (`targets.txt` common words, `dictionary.txt` every real word that counts) and their licences ([data/LICENSES.md](data/LICENSES.md)) |
| `reports/validation-report.md` | Latest validator report (no words in it) |
| `public/puzzels/`, `public/klassiek/` | The puzzle home (one big tile per puzzle: a tap plays a new puzzle, the badge today's; under the flag `kiss` no badge, a tap just plays; Instellingen behind the gear in `puzzels/instellingen/`) and the Klassiek games (Dutch); code in `public/js/klassiek/`, styles in `public/css/klassiek.css` with Cortibo's colours in `public/css/zirabo.css` (Honeybomb's own in `public/css/tokens.css`); look and choices: [docs/design.md](docs/design.md#cortibos-own-face-15-dec-2026) |
| `public/fonts/`, `public/css/fonts.css` | Cortibo's fonts, Newsreader and Public Sans (SIL OFL 1.1, licences beside them and in `/licenses.txt`), cut by `scripts/subset-fonts.sh` |
| `public/js/theme.js` | Light/dark as chosen under Instellingen, applied on every page before it paints |
| `data/kruiswoord/nl.txt`, `en.txt` | Our own crossword words and clues; `node generator/kruiswoord.mjs` checks them and writes `public/klassiek/kruiswoord/woorden-<lang>.json` |
| `data/woordzoeker/nl.txt`, `en.txt` | Our own woordzoeker word lists by theme (English: under the flag `en-neutraal`), with `= ` lines: the theme's solutions for the classic ending (flag `woordzoeker-oplossing`, [docs/design.md](docs/design.md#woordzoeker-the-solution-word-the-classic-ending-23-dec-2026)); `node generator/woordzoeker.mjs` checks them against OpenTaal and writes `public/klassiek/woordzoeker/thema-nl.json` |
| `public/sw.js` | Offline support for the puzzle pages (network first, cache as fallback) |
| `android/`, `capacitor.config.json` | The Android app (Capacitor); `scripts/build-app.mjs` writes its pages to `app/www/` (generated) |
| `design/app/`, `store/` | The app icon's drawings (the three variants in `design/app/variants/`, contact sheet: `node scripts/icon-sheet.mjs`); the Play icon, feature graphics, screenshots, listing texts (nl, en) and the Console form answers (`store/forms.md`) |
| `public/privacy/`, `PRIVACY.md` | Cortibo's privacy policy (the page, and the same text on GitHub) |
| `site/`, `scripts/build-site.mjs`, `scripts/deploy-site.sh` | Cortibo's public site on https://zirabo.westerweel.work: the landing page plus `/privacy/`, an allowlist without any puzzle or script ([docs/how-to/public-site.md](docs/how-to/public-site.md)) |
| `docs/design.md` | Design note: algorithm, bonus words, OG option, word lists and licences |
| `docs/about-draft.md` | The /about text, for Mark's review |
| `docs/open-questions.md` | Open questions with their defaults |
| `docs/reference/status-2026-12.md` | What is open (21 Dec 2026): games live / asked, missing puzzles, stores, gaps |

## Run it locally

```sh
npm ci
npm run dev            # wrangler pages dev public --port 8788 (applies _headers and Functions)
open http://localhost:8788/
```

Tests:

```sh
node generator/validate.mjs   # every puzzle of every language; writes reports/validation-report.md
npm test                      # unit tests (node:test)
npx playwright install chromium firefox webkit
npx playwright test           # smoke tests, one browser at a time
```

On a host without root, WebKit's system libraries can be missing; CI installs them with
`--with-deps`. Locally, cap memory: `systemd-run --user --scope -p MemoryMax=3000M npx playwright test`.

## Deploy

Two Cloudflare Pages projects (direct upload), details and rollback in
[docs/how-to/public-site.md](docs/how-to/public-site.md):

- **`zirabo`, public:** https://zirabo.westerweel.work, the landing page and the privacy policy only
  (`scripts/deploy-site.sh`). No puzzle goes there.
- **`honeybomb`, the platform:** production (branch `main`) is public on **https://cortibo.nl** and
  `www.cortibo.nl` (custom domains); `honeybomb.pages.dev` and the branch previews stay behind Access.

```sh
scripts/deploy.sh            # production branch (main): https://cortibo.nl (and honeybomb.pages.dev)
scripts/deploy.sh preview    # preview of the current branch: https://<branch>.honeybomb.pages.dev
```

A branch preview is the **test build**: every level, the archive and every game open, with a
"Testversie" badge; never on `honeybomb.pages.dev`, the public domain or in the app
([docs/how-to/test-build.md](docs/how-to/test-build.md)).

The script reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (or
`~/.config/cloudflare/worldofnines.env`). Before it uploads, it runs the validator and the unit tests.

**The previews (private):** `honeybomb.pages.dev` and `*.honeybomb.pages.dev` sit behind a
Cloudflare Access application ("honeybomb preview (private)"). It lets in only Mark's own
addresses, with an emailed one-time code. Anonymous requests get a 302 to `raspy-wood-e123.cloudflareaccess.com`.

**Going live on https://honeybomb.westerweel.work** (never done: the platform went public on https://cortibo.nl instead, 18 and 21 Dec 2026; kept for reference):

1. In the Pages project, add the custom domain `honeybomb.westerweel.work`. Cloudflare creates the
   `CNAME honeybomb → honeybomb.pages.dev` record in the westerweel.work zone (same account) and issues
   the certificate. No other DNS record changes. (The Pages project keeps its name `honeybomb`: a
   Pages project cannot be renamed. `zirabo.westerweel.work` is not this project's: it is the public
   site's, project `zirabo`.)
2. Leave the Access application on `*.pages.dev` as it is, so previews stay private. The custom
   domain is not covered by it and is public.
3. Set `daily.launchDate` in `public/config.json` to the launch day (puzzle #1), deploy, and check
   `https://honeybomb.westerweel.work/`, `/r/1?s=5-6-31-ggygyx&d=normal` (the preview tools of LinkedIn and
   WhatsApp) and the embed on westerweel.work.

## Cortibo: the puzzle platform (Klassiek)

A home (`/puzzels/`, "Cortibo · Puzzels") in sections: **Woorden** (Honeybomb, woordzoeker, Kruiswoord, Woordraden),
**Logica** (sudoku, Sterren), **Klassiekers** (Schenken: pour coloured layers until every tube holds one colour; Verdubbel, the sliding number game, id `tweeling`; Kiezels), later **Bordspellen**. Every new game is behind its own flag in
`platform.flags` (`preview`: previews and app test builds only; `on`: everywhere, the app too) and has no tile until it is built. Since 18 Dec 2026 (the first Play production version, issue #46) the nine platform flags are `on`, since 21 Dec 2026 also `legpuzzel`, `schuifpuzzel`, `legpuzzel-foto` and `honeybomb-woorden` (Mark, 19 Dec: "mooi werk, mag maandag live"); only the three code flags below stay `preview`
([design](docs/design.md#the-home-in-sections-and-new-games-behind-flags-16-dec-2026)). Free (since KISS, flag `kiss`): in every game new puzzles at the easiest
level as often as you like, and Honeybomb's honeycomb of the day at every level; puzzles are made on the
device, so it works offline. Every level and the archive (30 days) belong to the full version (€1 once;
[design](docs/design.md#kiss-17-dec-2026)). Design and rules: [docs/design.md](docs/design.md#puzzle-platform-klassiek-14-dec-2026).

- **Kiezels** (section **Klassiekers**, flag `kiezels`, `/klassiek/kiezels/`): Cortibo's calm falling
  game. Groups of four pebbles, the seven classic shapes from a seeded bag of seven, fall into a tray of
  11 by 18; they turn (with small shifts against a wall), a full row clears and the rows above move
  down, more rows at once count more. Round pebbles in our own colours and marks, no landing shadow.
  Three fixed paces (Rustig is free, endless); no puzzle of the day, no archive. Rules
  `public/js/klassiek/kiezels.js`, page `kiezels-app.js`; what keeps it our own:
  [docs/design.md](docs/design.md#kiezels-17-dec-2026).

- **Legpuzzel** (section **Klassiekers**, flag `legpuzzel` = `"on"` since 21 Dec 2026, `/klassiek/legpuzzel/`): a
  jigsaw of six of our own pictures (`public/klassiek/legpuzzel/img/`, provenance in
  `data/legpuzzel/PROVENANCE.md`) in 16, 32 or 64 pieces cut by our own generator. Drag a piece to its
  place (it snaps in when close), or tap a piece and then its place, or use the keys; a look at the whole
  picture, only the edge pieces, a faint picture on the board. 16 pieces free, 32 and 64 in the full
  version. Rules `public/js/klassiek/legpuzzel.js`, page
  `legpuzzel-app.js`: [docs/design.md](docs/design.md#legpuzzel-18-dec-2026). A small screen never offers
  sizes whose pieces get too small. With the flag `legpuzzel-foto` (`"on"` since 21 Dec 2026; the iOS app asks for the camera with `NSCameraUsageDescription`) **Eigen foto**: take a photo or pick
  one from the gallery and do it as a jigsaw; the photo stays on the device (`public/js/klassiek/foto.js`).

- **Schuifpuzzel** (section **Klassiekers**, flag `schuifpuzzel` = `"on"` since 21 Dec 2026,
  `/klassiek/schuifpuzzel/`): the sliding tile puzzle in 3×3, 4×4 or 5×5 with one empty place, always a
  solvable deal (the parity rule). The tiles show one of Legpuzzel's six pictures, cut to a square, or
  numbers. Tap, drag or the arrow keys; a move counter, undo, a look at the whole picture. 3×3 free, 4×4
  and 5×5 in the full version. Rules
  `public/js/klassiek/schuifpuzzel.js`, page `schuifpuzzel-app.js`:
  [docs/design.md](docs/design.md#schuifpuzzel-18-dec-2026).

- **Dammen** (section **Bordspellen**, flag `dammen` = `"preview"` since 22 Dec 2026: previews and localhost only,
  `/klassiek/dammen/`): draughts against the computer on 8×8 (Mark: "dammen 8 x 8. niet 10x10"), with the
  international rules on that board, i.e. Brazilian draughts (flying kings, take the most). Makkelijk is free; Normaal and Sterk in the full version. The rules and
  the computer come from Bazibo (MIT, same maker; `/licenses.txt`), the computer thinks in a worker with a
  budget. Rules `public/js/klassiek/dammen.js`, page `dammen-app.js`:
  [docs/design.md](docs/design.md#dammen-22-dec-2026).

- **Trapjes** (EN *Steps*, section **Logica**, flag `trapjes` = `"preview"` since 23 Dec 2026: previews and
  localhost only, `/klassiek/trapjes/`): the futoshiki kind. Fill the grid with 1 to n, once per row and column;
  the chevron between two squares points at the smaller digit. 4×4 free, 5×5, 6×6 and 7×7 in the full version
  (a Bazibo code or the store purchase, as every game). Our own generator with exactly one solution, solved by
  reasoning alone; pencil marks, undo, hints, "Fouten tonen". Rules and generator
  `public/js/klassiek/trapjes.js`, page `trapjes-app.js`: [docs/design.md](docs/design.md#trapjes-23-dec-2026).

- **Groeiwoord** (EN *Growing Words*, section **Woorden**, flag `groeiwoord` = `"preview"` since 23 Dec 2026:
  previews and localhost only, `/klassiek/groeiwoord/`): a word ladder that grows one letter a rung; every
  rung uses all letters of the word above plus one new one, and any real word with those letters counts. Dutch
  and English ladders (the puzzle's own language switch). 4 tot 7 free, 4 tot 8 and 5 tot 9 in the full
  version. Ladders built by `node generator/groeiwoord.mjs` into `public/klassiek/groeiwoord/<lang>.json`;
  rules `public/js/klassiek/groeiwoord.js`, page `groeiwoord-app.js`:
  [docs/design.md](docs/design.md#groeiwoord-23-dec-2026).

- **Kluis** (EN *Vault*, section **Logica**, flag `kluis` = `"preview"` since 24 Dec 2026: previews and localhost
  only, `/klassiek/kluis/`): the codebreaker. Crack a hidden code of symbols (each a colour and a shape) in ten
  rows; after each row a filled dot for every symbol in its right place, an open ring for every right symbol in
  another place. 4 of 6 free, 5 of 7 and 6 of 8 in the full version, each with every symbol once (1×) or with
  repeats (2×). Hint: a whole row that fits every answer so far. Rules `public/js/klassiek/kluis.js`, page
  `kluis-app.js`: [docs/design.md](docs/design.md#kluis-24-dec-2026).
- **Rekenpuzzel** (EN *Sum Grid*, section **Logica**, flag `rekenpuzzel` = `"preview"` since 24 Dec 2026:
  previews and localhost only, `/klassiek/rekenpuzzel/`): the kakuro kind. Fill the white squares with 1 to 9;
  every run across or down adds up to its sum, no digit twice in a run. 6×6 free, 8×8 and 10×10 in the full
  version; a phone held upright gets at most seven squares across (40 px at 360 wide), the bigger levels taller
  instead. Our own generator: exactly one solution, solved by reasoning alone, made in a worker. Pencil marks,
  undo, hints, the sum helper, "Fouten tonen". Rules and generator `public/js/klassiek/rekenpuzzel.js`, page
  `rekenpuzzel-app.js`: [docs/design.md](docs/design.md#rekenpuzzel-24-dec-2026).

- **Logigram** (EN *Logic Grid*, section **Logica**, flag `logigram` = `"preview"` since 25 Dec 2026: previews and
  localhost only, `/klassiek/logigram/`; planned as Speurwerk): the logic grid puzzle. A short scene and numbered
  clues; who has what? Mark the cross grid with ✗ and ✓ (a tap: ✗, again: ✓, again: empty; a ✓ crosses out its row
  and column by itself, "Auto-✗"). 3 × 4 free, 4 × 4, 4 × 5 and 5 × 5 in the full version. Our own generator, worlds
  and clue wording in NL and EN (`logigram-themes.js`): exactly one solution, solved by the hint chain alone; the
  hint gives the next logical step and the clue it comes from; "Controleer" only says whether something is wrong.
  The whole grid where the squares stay big enough, else one block at a time with a map of the blocks. Generator,
  solver and words `public/js/klassiek/logigram.js`, page `logigram-app.js`:
  [docs/design.md](docs/design.md#logigram-25-dec-2026).

- **Raadsel** (EN *Riddle*, section **Logica**, flag `raadsel` = `"preview"` since 25 Dec 2026: previews and localhost
  only, `/klassiek/raadsel/`): short story riddles of our own. A story of three to six sentences, one question, four
  answers; then the verdict, the sentence that gives it away and a short explanation. Four kinds: what is missing,
  what does not add up, who is lying, how can that be. 72 riddles at launch (24 per level, NL and EN), Makkelijk free,
  Normaal and Moeilijk in the full version; a new riddle skips the ones seen until a level's list is through. Two
  gentle hints (the sentence to read again, one wrong answer out). Riddles `public/js/klassiek/raadsel-data.js`, pick
  `raadsel.js`, page `raadsel-app.js`: [docs/design.md](docs/design.md#raadsel-25-dec-2026).

- **Kijken** (EN *Seeing*; Mark, mail 29 Dec 2026: visual-perception puzzles of our own; flags `schijn`,
  `patroonraam`, `draaiblok` = `"on"` since 29 Dec 2026 evening, Mark's mail 18:29 CET: "Please live asap and stores"; the apps from 1.4.0). Calm and untimed unless
  the player turns the clock on (`kijken.js`), a tally kept on the device only, no IQ, no brain age, no comparison
  with other players. Makkelijk free and endless, Normaal and Moeilijk in the full version.
  [docs/design.md](docs/design.md#kijken-schijn-patroonraam-and-draaiblok-29-dec-2026).
  - **Schijn** (EN *Illusion*, section **Kijken**, `/klassiek/schijn/`): classic static illusions (Müller-Lyer,
    Ponzo, Ebbinghaus, the café wall, simultaneous contrast) from our own generators, the maths rebuilt from the
    papers. *Kies*: which is longer, bigger, lighter, are they parallel; then the surroundings fade and the parts
    meet. *Schuif*: set one part until it looks equal and see how far off that was, a fact about your own eyes.
    Generator `public/js/klassiek/schijn.js`, page `schijn-app.js`, note
    [docs/plans/kijken-schijn.md](docs/plans/kijken-schijn.md).
  - **Patroonraam** (EN *Patterns*, section **Logica**, `/klassiek/patroonraam/`): a 3 × 3 grid of shapes whose
    shape, count, direction and colour follow row rules; which square fills the gap? 1, 2 or 3 rules per level,
    4 or 6 options in a balanced design, the rules in a sentence each afterwards. Exactly one answer, checked by an
    independent reader of every plausible rule. Generator `public/js/klassiek/patroonraam.js`, page
    `patroonraam-app.js`, note [docs/plans/kijken-patroonraam.md](docs/plans/kijken-patroonraam.md).
  - **Draaiblok** (EN *Turnblock*, section **Kijken**, `/klassiek/draaiblok/`): two figures of cubes; is the right
    one the same figure turned, or its mirror image? Our own chiral figures (never equal to their mirror under any
    turn), a calm turn back afterwards, then drag the figure yourself. Generator `public/js/klassiek/draaiblok.js`,
    page `draaiblok-app.js`, note [docs/plans/kijken-draaiblok.md](docs/plans/kijken-draaiblok.md).

- **Onthouden and Reeksen** (the second slice; Mark, mail 29 Dec 2026: "Laten we die Testora-achtige apps
  aanpakken"; flags `lichtspoor`, `reeksen` = `"on"` since 30 Dec 2026, Mark, mail 29 Dec: "Geweldig dit. Live."; the apps with 1.5.0), on the same terms as Kijken (untimed
  unless asked, progress opt-in and on the device only, the method named after an answer, no claims about a brain).
  [docs/design.md](docs/design.md#onthouden-and-reeksen-lichtspoor-and-reeksen-29-dec-2026).
  - **Lichtspoor** (EN *Light Trail*, a new section **Onthouden**, `/klassiek/lichtspoor/`): tiles light up calmly
    one by one (one a second, a soft fade, a dot as well as colour); tap them back in the same order or backwards.
    Right: one tile more; a miss: one more try; two in a row end the round. 9, 12 or 16 tiles on our own irregular
    boards (the Corsi block-tapping paradigm). Generator `public/js/klassiek/lichtspoor.js`, page
    `lichtspoor-app.js`, note [docs/plans/kijken-lichtspoor.md](docs/plans/kijken-lichtspoor.md).
  - **Reeksen** (EN *Sequences*, section **Logica**, `/klassiek/reeksen/`): number and figure series (an arrow and
    dots) from a rule generator (a step, a factor, two steps in turn, two series interleaved, a growing step);
    what comes next? The rule and the sum afterwards. Exactly one answer, checked by an independent reader of every
    listed reading over thousands of seeds. Generator `public/js/klassiek/reeksen.js`, page `reeksen-app.js`, note
    [docs/plans/kijken-reeksen.md](docs/plans/kijken-reeksen.md).
- **Mahjong** (the same name in every language; internal id, flag and page `tegelberg`, its first name; section
  **Klassiekers**, flag `tegelberg` = `"on"` since 30 Dec 2026 (Mark, mail 29 Dec: "Mag beide live"; the apps with 1.5.0),
  `/klassiek/tegelberg/`; Mark, chat 17, 21 and 29 Dec 2026: "mahjong voor cortibo?", and mail 29 Dec 2026: "Noem
  mahjong gewoon Mahjong aub ... moet meer tiles zijn?"): the traditional tile-matching patience with our own
  layouts and tiles. Take two equal free tiles (nothing on them, the left or right side open) until the pile is
  gone. Makkelijk 72 tiles, Normaal 104 to 120, Moeilijk the full pile of 144 (36 faces, four of each), all at most
  eight tiles across and down, so a 390 px phone shows them about 40 px wide. Every deal solvable by construction
  (built backwards from pairs taken away); Makkelijk deals each face once, so it can never get stuck; Normaal and
  Moeilijk four of a face, as in the traditional set. Hint (searched in a worker), unlimited undo, and Schud, which deals the tiles left
  again solvably (taking pairs back first when two are left on top of each other). Untimed unless asked; a tally
  only with Voortgang. Rules `public/js/klassiek/tegelberg.js`, tiles `tegelberg-faces.js`, page `tegelberg-app.js`,
  note [docs/plans/klassiekers-tegelberg.md](docs/plans/klassiekers-tegelberg.md).

- **Groei** (EN *Growth*; issue #130, flag `groei` = `"on"` since 30 Dec 2026, Mark, mail 30 Dec: "Groei live"; the apps with 1.6.0,
  `/puzzels/groei/`; Mark, mail 29 Dec 2026: "what I REALLY like is the reference"): an opt-in view of the player's own
  course per game over their play days, per area as on the home (Kijken: Schijn, Draaiblok; Logica: Patroonraam,
  Reeksen, Raadsel, Logigram; Onthouden: Lichtspoor; Klassiekers: Mahjong): how many right (Mahjong and Logigram: done
  without help; Lichtspoor: the longest trail), how fast only where the clock was on, at which level; each game with
  the method line its own page shows. Reached from Instellingen › Voortgang (a new card under the flag: Uit/Aan, the
  same switch as in the games) and only while Voortgang is on. Compact per-day rows on the device only
  (`public/js/klassiek/groei.js`, key `pref:groei:dagen`), forgotten with Voortgang off or "Wis mijn voortgang"; no brain
  age, no IQ-like number, no norm, no other players. Page `groei-app.js`, styles `groei.css`:
  [docs/design.md](docs/design.md#groei-the-players-own-course-30-dec-2026).
- **Inlegwerk** (EN *Inlay*, section **Klassiekers**, flag `inlegwerk` = `"on"` since 31 Dec 2026, Mark, mail 31 Dec: "Inleg live";
  the apps with 1.7.0; `/klassiek/inlegwerk/`; Mark, mail 30 Dec 2026): a packing puzzle on a board of hexagons. Two or three
  pieces lie there already; lay in the rest until the board is full. Our own set of twelve pieces, each its own mirror
  image, so a piece is only ever turned. Drag, tap or keys; hint and undo. One dial: the board (24, 37 or 44 cells)
  and the pieces to place (4, 7 or 8). Every puzzle has exactly one solution, checked by the solver when it is made.
  Rules `public/js/klassiek/inlegwerk.js`, page `inlegwerk-app.js`, note
  [docs/plans/klassiekers-inlegwerk.md](docs/plans/klassiekers-inlegwerk.md).

- **Schaak** (EN *Chess*, section **Bordspellen**, flag `schaak` = `"preview"` since 24 Dec 2026: previews and
  localhost only, `/klassiek/schaak/`): chess against the computer with the full rules (castling, en passant,
  promotion with a choice, mate, stalemate and the automatic draws), playing white or black. Makkelijk free,
  Normaal and Sterk in the full version; the computer in a worker with a budget of positions and time. Undo, a hint
  (an arrow), turn the board, resign, the move list. Rules from Bazibo (MIT, same maker), search our own:
  `public/js/klassiek/schaak.js`, `schaak-ai.js`, page `schaak-app.js`:
  [docs/design.md](docs/design.md#schaak-24-dec-2026).

- **Backgammon** (section **Bordspellen**, flag `backgammon` = `"preview"` since 24 Dec 2026: previews and localhost
  only, `/klassiek/backgammon/`): backgammon against the computer with the full rules (bar, closed points, both dice
  or the larger, bearing off; a gammon counts two; no doubling cube), one game or a match to five. Makkelijk free,
  Normaal and Sterk (one roll ahead) in the full version, in a worker with a time budget. Both sides' dice from one
  random source, every throw listed in the end card. Undo within the turn, a hint (arrows), resign. Rules and
  computer player our own: `public/js/klassiek/backgammon.js`, `backgammon-ai.js`, page `backgammon-app.js`:
  [docs/design.md](docs/design.md#backgammon-24-dec-2026).

- **Public since 21 Dec 2026** (Mark, 20 Dec: "De Cortibo uit de store moet op cortibo.nl, net als
  bazibo"). `platform.klassiekPublic: true` in `public/config.json`: https://cortibo.nl is the
  platform, as in the apps. `false` would keep the Klassiek pages and Honeybomb's "Meer puzzels" link
  off the public domain again (previews and localhost always show them).
- **One code for everything** (Mark, 15 Dec 2026). `platform.unlock.mode: "code"`: Bazibo's €1
  web code (`BZB1.…`, signed by the issuer in internetnl-cli) opens the full version here too,
  checked offline with the same public key (`public/js/klassiek/unlock-code.js`). Every code a
  Bazibo buyer already has works. Entry: "Ik heb al een code" on `/puzzels/` or "Kopen of code
  invullen" on a locked part (no adult question since 21 Dec 2026: Cortibo is for grown-ups); or the link
  `/puzzels/#unlock=<code>` (no question; the address is cleaned at once). Buying goes through
  Bazibo's Stripe Payment Link (`unlock.payUrl`); no payment runs on this site. On the public
  domain since 21 Dec 2026 (`unlock.codePublic: true`): the web's way to the full version, as Google Play
  and the App Store are the apps'; with `false` it acts as `"off"` there.
  Details: [docs/design.md](docs/design.md#one-code-for-everything-15-dec-2026). The old
  `"stub"` mode (a button that opens everything without paying) still exists for previews.
- **The code's devices** (Mark, 16 Dec 2026, issue #13): a code counts its devices per app (10 in
  the app where it was bought, 3 in each other app), the player can forget devices, and a Google Play
  buyer can see their own code in the app. Three calls to the issuer, each behind a flag in
  `platform.flags` (`code-tellen`, `apparaten-vergeten`, `code-ophalen`), all `"preview"`: previews and
  app test builds only. Details: [docs/design.md](docs/design.md#the-codes-devices-16-dec-2026).
- **Preview:** `scripts/deploy.sh preview` on the branch, then
  `https://<branch>.honeybomb.pages.dev/puzzels/` (behind Cloudflare Access, like every preview); everything is open there
  (the test build, [docs/how-to/test-build.md](docs/how-to/test-build.md)).

## English for the US and the UK (flag `en-neutraal`, 2 Jan 2027)

Cortibo's English is prepared for the US (first) and the UK (analysis: westerweelworks-marketing
`cortibo/vs-vk.md`, sections 3 and 7). Under the flag `en-neutraal`, `"on"` since 2 Jan 2027 (Mark, mail 2 Jan 2027: "Engels live dus"; the apps
with the next store build):

- **Woordzoeker** on an English page plays its own sixteen English themes (`data/woordzoeker/en.txt`, built by
  `node generator/woordzoeker.mjs` into `thema-en.json`) instead of the Dutch ones. Every word reads the same in
  both countries. Progress goes under its own key (`woordzoeker-en`): what an English player played before were
  Dutch themes, which stay under the Dutch key and keep their ticks there; no English puzzle starts as done.
- **Kruiswoord** in English takes the neutral list (`data/kruiswoord/en.txt`, 507 words: the old clues with a
  UK-only word or spelling rewritten, torch, harbour and autumn dropped, the rest new). Without the flag, and for
  days before `daily.enNeutralFrom`, it plays the list of 1 Jan 2027, frozen in `woorden-en-v1.json`.
- **Honeybomb, Woordraden, Groeiwoord**: `data/en/regional.txt` lists the words that are not neutral (both forms
  of a US/UK spelling pair, and words one country does not use: lorry, petrol; trash, elevator). They stay in
  `targets.txt` and `dictionary.txt`, so both spellings count as a guess or a bonus word and past puzzles still
  validate, but none is a new hidden word, answer or rung: Honeybomb's days from `daily.enNeutralFrom` that hid one
  are replaced (`public/puzzles/en-<level>-neutral.json`, `node generator/generate.mjs --neutral`; the validator
  checks each backlog with its replacements, "(US/UK)" in the report), Woordraden takes `answersNeutral` and
  Groeiwoord `levelsNeutral` for new puzzles and those days. A day before `daily.enNeutralFrom` never changes.
- **Going live** (Mark's "live"): if it is on or after `daily.enNeutralFrom`, first move that date to the day after
  and run `node generator/generate.mjs --neutral`, `node generator/validate.mjs`; then the flag to `"on"`.
- **Store:** an `en-GB` Google Play listing (`store/listing-en-gb.md`, British spelling in the texts only), sent by
  `scripts/play-listing.py` with the next listing commit. The full version's price per country:
  `scripts/play-price.py` reads it (Play converted €1,00 into USD 1.09; GBP 0.99 is already right) and, with
  `--commit`, sets USD 0.99 and GBP 0.99 (a product price sends nothing to review). The App Store is already at
  USD 0.99 and GBP 0.99 (Apple's equalisation of the EUR 0.99 base).

## Android app

The puzzle platform as the Android app **Cortibo**, `work.westerweel.zirabo` (Capacitor, like Bazibo): the same
pages from inside the app, offline, starting on `/puzzels/`; the full version as the Google Play
in-app product `full_unlock` with restore, and a code the player already has. `npm run app:sync`
builds the app's copy of the site (`app/www/`) and the native project; the workflow `android` builds
the signed AAB and tries the app on an emulator; `scripts/play-internal.py` uploads to the internal
testing track only; `scripts/play-listing.py` writes the store listing and graphics. Everything, including
the upload key: [docs/how-to/android.md](docs/how-to/android.md). Listing texts, graphics and Mark's
steps in Play Console with the form answers: [store/forms.md](store/forms.md).

## iOS app

The same app for iPhone and iPad, bundle ID `work.westerweel.zirabo` (Capacitor iOS, like Bazibo): the
App Store in-app purchase `full_unlock` with restore, a code only in Instellingen, no data collected.
`npm run ios:sync` builds the Xcode project (`ios/`); the workflow `ios` builds it for the simulator on
pull requests and, started by hand from main, signs it and uploads it to TestFlight;
`scripts/app-store.py` fills the App Store page from [store/app-store.md](store/app-store.md). Submit for
Review is Mark's click. Everything: [docs/how-to/ios.md](docs/how-to/ios.md).

## Embed on westerweel.work

```html
<iframe src="https://honeybomb.westerweel.work/embed/" width="100%" height="700" style="border:0" title="Honeybomb" loading="lazy"></iframe>
```

- Works from 320 to 800 px wide. At `height="700"` the whole game (fuse, word slots, grid) fits
  at every width; after the round the result card sits below the grid and the frame scrolls to it
  by itself (inside the frame only, the page around it does not move). To show the result
  without scrolling, use about 900 px for phone widths and 1050 px for 800 px wide.
- Framing is allowed only from `https://westerweel.work`, `https://www.westerweel.work` and
  Honeybomb itself (`frame-ancestors` in `public/_headers`); other sites get a refused frame.
- If the browser blocks storage inside the frame (Safari), the game still plays, without a streak,
  and says so in a small note.

## How the share link and the OG image work

After a round, "Share result" uses the Web Share API on phones and copies to the clipboard
elsewhere:

```
💣 Honeybomb #123 · Normal · 6/8 · 3.8s avg
🟩🟩🟨🟩🟩🟩⬛⬛
https://honeybomb.westerweel.work/r/123?s=6-8-38-ggygggxx&d=normal
```

- `s` = found-total-average in tenths of a second-one letter per word (`g` fast < 3 s, `y`
  slower, `x` missed). No word or letter of the puzzle is in the text, the link or the image; the
  validator also keeps words out of the puzzles that occur in the fixed share text ("honey",
  "bomb", "beat", the level names, …). `d` is the level; the Play button opens that level.
  Dutch results say "Honeybomb NL" and the Dutch level name, and add `&l=nl` so the Play button
  opens the Dutch game.
- `/r/123?s=…` is rendered by a Pages Function with the `og:` and `twitter:` tags in the HTML
  (LinkedIn, WhatsApp and Slack do not run JavaScript). The page shows the result, "Can you beat
  it?", a big "Play today's Honeybomb" button and a line about Westerweel Works.
- `og:image` points to `/og/123.png?s=…&d=…`. The function stamps the number, the level badge,
  the score line and the coloured squares onto a base picture rendered at build time
  (`node scripts/build-og-assets.mjs`) and caches the result per URL. Details in
  [docs/design.md](docs/design.md).
- Nothing is stored on the server; the link carries the whole result.

## Puzzles

400 puzzles per language and level are committed (`public/puzzles/<lang>-<level>.json`, six
files). The puzzle of the day is `days since daily.launchDate + 1` in Europe/Amsterdam time, the
same number for every level. To extend the backlogs later: `node generator/generate.mjs` (keeps
existing puzzles), then `node generator/validate.mjs`.

## Word lists

English: 12dicts by Alan Beale (public domain). Dutch: OpenTaal (Revised BSD). Word frequencies
for both from Tatoeba's sentences (CC BY 2.0 FR). All allow commercial use; see
[data/LICENSES.md](data/LICENSES.md). The site carries the notices at `/licenses.txt`.
Hidden words come from the common part (frequent in Tatoeba, not names); the whole lists decide
which other swiped words count (`data/<lang>/dictionary.txt`, see [docs/design.md](docs/design.md#words-that-count-5-dec-2026)).
