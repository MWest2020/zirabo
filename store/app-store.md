# App Store: Cortibo for iPhone and iPad

The iOS app's page in App Store Connect (docs/how-to/ios.md). `scripts/app-store.py` sets everything
here through the App Store Connect API; the description comes from the Play listing
([listing-nl.md](listing-nl.md), [listing-en.md](listing-en.md), section "Full description"), which names
no store. German, French and Spanish (since 1.6.0): [talen/](talen/), each file with its own "App Store" section. Since 24 Dec 2026 everything here describes the NEXT iOS version (since 31 Dec 2026 the 1.7.0 content:
the twenty-six games of 1.6.0 and Inlegwerk; 1.6.0 went to review on 30 Dec with the texts of commit 54e9d71); 1.5.0 (build 158.2, for sale since 30 Dec 2026) keeps what it was approved with, and Apple allows no change to it except its promotional text (`scripts/app-store.py --version <next>`).
Never anything about Google Play, Android or a price outside the App Store here (guideline
2.3.10). Limits: name and subtitle 30, keywords 100 (comma-separated), promotional text 170.

Bundle ID `work.westerweel.zirabo` (registered 18 Dec 2026, id `9TLG7ZLRJK`, In-App Purchase on),
primary language Dutch, SKU `zirabo-ios`.

## nl-NL

- Name: Cortibo: puzzels & spellen
- Subtitle: Rustige puzzels zonder reclame
- Keywords: puzzel,mahjong,schaak,sudoku,woordzoeker,kruiswoord,dammen,legpuzzel,illusie,backgammon,kakuro
- Promotional text: Zevenentwintig rustige puzzels en spellen in één app. Nieuw: Groei, je eigen voortgang zonder score. Zonder reclame en zonder account.
- Purchase name: Volledige versie
- Purchase description: Elk niveau en het archief, in elk spel

## en-US

- Name: Cortibo: puzzles & games
- Subtitle: Calm puzzles without ads
- Keywords: mahjong,chess,sudoku,kakuro,word search,crossword,draughts,checkers,jigsaw,illusion,backgammon
- Promotional text: Twenty-seven calm puzzles and games in one app. New: Growth, your own progress with no score. No ads, no account.
- Purchase name: Full version
- Purchase description: Every level and the archive, in every game

## Everything else

- URLs (every language): support `https://cortibo.nl/`, marketing
  `https://cortibo.nl/puzzels/` (every game; since 1.6.0), privacy policy `https://cortibo.nl/privacy/` (the same
  page as on Google Play, store/forms.md step 6).
- Category: Games, subcategories Puzzle and Word.
- Copyright: 2026 Westerweel Works
- Price: free. Availability: every territory, new ones too.
- Content rights: uses third-party content, with the rights (word lists and fonts under their licences,
  `public/licenses.txt`), as Bazibo.
- Age rating: none of every content question, no gambling, no contests, no loot boxes, no unrestricted
  web access, no user-generated content, no chat, no advertising, no parental controls, no age
  assurance; not made for kids (Kids category off). Apple gives 4+.
- Release: automatically after approval.
- In-app purchase: Non-Consumable, product ID `full_unlock` (the same as on Google Play), reference name
  "Volledige versie", € 0,99 (Apple's price point nearest € 1 in the Netherlands; Apple equalises the
  other countries), Family Sharing on, every territory, the review screenshot
  `store/app-store/iap-review.png` (the offer in the iPhone app).
- App Privacy (Mark, in App Store Connect; there is no API): "No, we do not collect data from this
  app". True while the code's flags (`code-tellen`, `code-ophalen`, `apparaten-vergeten`) are off in
  store builds: progress and the purchase stay on the device, StoreKit runs the payment, the app has
  no analytics, ads or crash reporting (`ios/App/App/PrivacyInfo.xcprivacy`, tests/unit/ios.test.mjs).

## Review notes

No account and no login: every part of the app works without one.

Cortibo is a set of puzzles and games (Honeybomb, Word Search, Crossword, Word Guess, Growing Words, Sudoku, Stars, Steps, Sum Grid, Vault, Logic Grid, Riddle, Patterns, Sequences, Illusion, Turnblock, Light Trail, Pour, Double Up, Pebbles, Jigsaw, Sliding puzzle, Mahjong, Inlay; plus Draughts, Chess and Backgammon against the computer). The computer players run on the device. Jigsaw and Sliding puzzle can use the player's own photo, taken with the camera or picked from the library; it stays on the device and is never uploaded (hence the camera usage description). Free: a new puzzle in every game at the easiest level, as often as you like, and the honeycomb of the day at every level. The full version is one Non-Consumable in-app purchase, "full_unlock" (Full version / Volledige versie): every level in every game and the archive.

Where to buy: Settings (the gear on the home screen) > "Open everything for €0.99", or tap a locked level or the archive in any game. "Restore purchase" sits next to the buy button, in Settings and in every offer.

A code: Settings also has "Have a code? Enter it here". It takes a code for the same full version that a player bought earlier on our website or in our other app Bazibo (guideline 3.1.3(b), multiplatform services). The code is checked on the device, offline. The app never shows a price, a link or any other way to buy outside the App Store; the same full version is always for sale as this in-app purchase.

Growth (Settings > Progress, off by default): the player's own results per game over time, kept on the device only; no score and no comparison with other players.

The app follows the device language (Dutch, English, German, French or Spanish); Settings > Language switches it. Nothing is sent from the app to our servers: progress stays on the device.
