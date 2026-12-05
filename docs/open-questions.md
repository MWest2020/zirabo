# Open questions

Each question has a default. Work continues on the default until Mark decides. The questions that
need Mark are also GitHub issues labelled `waiting-on-mark`.

Answered by default (Mark did not reply to the mail of 4 Dec 21:45, so these defaults apply):

| # | Question | Default in use |
|---|---|---|
| 1 | Which languages? | English and Dutch, a separate puzzle each. The browser language picks one; the EN/NL switch overrides. Share text and teaser are English. |
| 2 | Which word lists? | Only lists that allow commercial use: 12dicts (EN), OpenTaal + Tatoeba counts (NL). See `data/LICENSES.md`. |
| 3 | Hosting? | Cloudflare Pages plus one Pages Function (teaser page + OG image). |
| 4 | DNS: may I create `honeybomb.westerweel.work`? | Yes, only that record, and only at go-live. |
| 5 | Which domains may embed? | `westerweel.work`, `www.westerweel.work` and Honeybomb itself. |
| 6 | When live? | Private preview first (Cloudflare Access). Live only after Mark approves /about and says "live". |

Still open:

| # | Question | Default |
|---|---|---|
| 7 | Is the /about text right (`docs/about-draft.md`)? Okay to say "Mark of Westerweel Works", without a surname? | The text stays a draft and the site stays private until Mark approves. |
| 8 | Launch date = puzzle #1? | The day Mark says "live". `daily.launchDate` is set to that day in the same deploy. The preview counts from 5 Dec 2026. |
| 9 | Should the teaser say the player's name ("Mark found 6/8…")? It would need a name field and puts user text on Mark's domain and share image. | No names: "A friend found 6 of 8 words…". |
| 10 | Timings: 5 s per word and 1 s false-start penalty (spec values). Big grids (37 tiles) can feel tight. | Keep the spec values until Mark has played; every value is in `public/config.json`. |
| 11 | Bonus words (extra common words on the grid) score 5 points but do not reset the fuse. | As described. One config switch (`bonusWordsResetFuse`) changes it. |
| 12 | A hidden word may come back after 180 days. A whole year without repeats runs out of good crossings after about 300 puzzles. | 180 days. |
| 13 | Deploys: only the manual `scripts/deploy.sh` for now. The Cloudflare token in use was given as "valid 7 days" on 28 Nov. Auto-deploy from CI needs a long-lived token with Pages edit rights (as a GitHub secret). | Manual deploys. Mark is asked for a lasting token before go-live. |
| 14 | After go-live, should the Access gate stay on `*.honeybomb.pages.dev`, so previews stay private? | Yes. |
