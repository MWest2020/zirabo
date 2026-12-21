# Open questions

Each question has a default. Work continues on the default until Mark decides. The questions that
need Mark are also GitHub issues labelled `waiting-on-mark`.

Answered (by default: Mark did not reply to the mail of 4 Dec 21:45; #10 by his reply of 5 Dec 14:12; #15 and #16 are defaults that came with the levels and can still be changed):

| # | Question | Default in use |
|---|---|---|
| 1 | Which languages? | English and Dutch, a separate puzzle each. The browser language picks one; the EN/NL switch overrides. Share text and teaser are English. |
| 2 | Which word lists? | Only lists that allow commercial use: 12dicts (EN), OpenTaal + Tatoeba counts (NL). See `data/LICENSES.md`. |
| 3 | Hosting? | Cloudflare Pages plus one Pages Function (teaser page + OG image). |
| 4 | DNS: may I create `honeybomb.westerweel.work`? | Yes, only that record, and only at go-live. |
| 5 | Which domains may embed? | `westerweel.work`, `www.westerweel.work` and Honeybomb itself. |
| 6 | When live? | Private preview first (Cloudflare Access). Live only after Mark approves /about and says "live". |
| 10 | Timings: 5 s per word and 1 s false-start penalty (spec values)? | Mark played the preview (5 Dec 14:12): "different difficulties needed, and a bit more time on the shared one". Now three levels, each with its own daily puzzle: Easy 9 s / 0.5 s, Normal (default) 7 s / 1 s, Hard 5 s / 1.5 s. Played again (5 Dec 17:04): "maak de tijd 2x zo lang". Now Easy 18 s / 1 s, Normal 14 s / 2 s, Hard 10 s / 3 s (penalties doubled too). Details in `docs/design.md`; every number in `public/config.json`. |
| 15 | One streak per level, or one for all levels? | One per language: a day counts when any level was played. Each level is still one play per day. |
| 16 | One daily puzzle per level, or one shared grid with different times? | One per language per level, the same for everyone at that level, numbered by date like before. |

Still open:

| # | Question | Default |
|---|---|---|
| 7 | Is the /about text right (`docs/about-draft.md`, now with a short "Three levels" part)? Okay to say "Mark of Westerweel Works", without a surname? | The text stays a draft and the site stays private until Mark approves. |
| 8 | Launch date = puzzle #1? | The day Mark says "live". `daily.launchDate` is set to that day in the same deploy, for all three levels. The preview counts from 5 Dec 2026. |
| 9 | Should the teaser say the player's name ("Mark found 6/8…")? It would need a name field and puts user text on Mark's domain and share image. | No names: "A friend found 6 of 8 words…". |
| 11 | Bonus words (extra common words on the grid) score 5 points but do not reset the fuse. | As described. One config switch (`bonusWordsResetFuse`) changes it. |
| 12 | A hidden word may come back after 180 days. A whole year without repeats runs out of good crossings after about 300 puzzles. | 180 days. |
| 13 | Deploys: only the manual `scripts/deploy.sh` for now. The Cloudflare token in use was given as "valid 7 days" on 28 Nov. Auto-deploy from CI needs a long-lived token with Pages edit rights (as a GitHub secret). | Manual deploys. Mark is asked for a lasting token before go-live. |
| 14 | After go-live, should the Access gate stay on `*.honeybomb.pages.dev`, so previews stay private? | Yes. |
| 17 | Welke woorden zag je die niet telden? (Mark, 5 Dec 17:04: "zag wel woorden die niet gelden") | Elk echt woord telt nu als bonus: every word of the full OpenTaal / 12dicts lists that can be traced scores as a bonus word (offensive words excepted), a non-word says "Geen woord" without penalty, and names such as "sara" or "harry" are no longer hidden words (they still count when swiped). If he meant other words, they are added to the blocklist or the filter. |
| 18 | The name of the puzzle app: "Honeybomb" with a Klassiek section, or a name of its own? (#10) | Answered 15 Dec 2026: **Zirabo** ("honeybomb mag Zirabo gaan heten"), renamed **Cortibo** on 18 Dec 2026 ("Zirabo moet Cortibo gaan heten"; the Play app Mark made is Cortibo, `work.westerweel.zirabo`). Honeybomb stays the name of the honeycomb game; the home is "Cortibo · Puzzels" (`/puzzels/`); the repository is MWest2020/zirabo (public since 15 Dec 2026, Mark: "repo mag public"). |
| 19 | Does Klassiek (woordzoeker, sudoku) go live together with Honeybomb, and may it become a Play app? (#3, #10) | Play app: yes (Mark, 15 Dec 2026: "dan richting een app gaan, en kan ik die bij de store gaan aanmelden"); built (`docs/how-to/android.md`), internal testing only. On the website: public since 21 Dec 2026 (Mark, 20 Dec: "De Cortibo uit de store moet op cortibo.nl, net als bazibo. [...] Nu staat er enkel de honeypuzzle en niet het platform"): `platform.klassiekPublic: true` and `unlock.codePublic: true`, `/` goes to the home, Honeybomb at `/honeybomb/`. The app to production (and so Klassiek public in the app) only on Mark's word. |
| 20 | The €1 unlock: which route? On the web a code through Stripe like Bazibo, or only the Play purchase first? (#10) | Answered 15 Dec 2026 ("1 code voor alles"): Bazibo's €1 web code opens the puzzles too (product 1, unchanged; existing Bazibo codes work). Built behind `unlock.mode: "code"`, previews only until `unlock.codePublic`. A Play purchase for the puzzles stays per app, if there ever is a puzzle app. |
| 21 | When the puzzles go public: should a code count a puzzle device (one activation call to api.westerweel.work), and should the issuer's mail and claim page name the puzzles next to Bazibo? | Answered 16 Dec 2026 (issue #13): "Ja bouwen. Straks moet een aankoop overal onze apps kunnen vrijgeven [...] En we moeten een mechanisme hebben dat een code niet x keer gebruikt wordt, en daar moeten we duidelijk over zijn." One code for every app; per app its own count: 10 devices in the code's home app (where it was bought), 3 in each other app, so a Bazibo code works on 3 Cortibo devices; devices can be forgotten by the player; the issuer revokes a code at 50 activations. A Google Play buyer can see their own code in the app. Built behind the flags `code-tellen`, `code-ophalen`, `apparaten-vergeten` (`"preview"`: [design](design.md#the-codes-devices-16-dec-2026)); `"on"` after the Play Data safety form (store/forms.md step 11) and the issuer's deploy. The mail/claim text naming the puzzles is internetnl-cli's. |
| 22 | The Android app to production: when, and which privacy policy URL? Play needs a public privacy page for the listing. (#15) | Internal testing only until Mark says so. Privacy policy URL: `https://zirabo.westerweel.work/privacy/` (Cortibo's public site since 16 Dec 2026, its own Pages project `zirabo`: landing page and privacy only; the puzzles stay on the acceptance site behind Access, docs/how-to/public-site.md). Listing and answers in `store/listing-*.md` and `store/forms.md`; Mark sends it for review himself. |
| 23 | Free and paid now that people may play as often as they like: is "free = today's puzzle at every level + endless new puzzles at the easiest level; €1 = new puzzles at every level + the archive" right? | That split, built 16 Dec 2026 ([design](design.md#play-as-often-as-you-like-16-dec-2026)). One function changes it (`needsUnlock`). |
