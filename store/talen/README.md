# Store texts in German, French and Spanish (flag taal-defres, on since 26 Dec 2026)

Prepared on 25 Dec 2026 (Mark: "I think we need Cortibo to also work with German, French and Spanish"); read
through on 26 Dec 2026 by agy and an Opus reviewer per language before the languages went live (docs/design.md).
They describe the app with the flag `taal-defres` `on` (on the website since 26 Dec 2026, Mark: "Ja mag live"; the apps with
their next store build): twenty-one games in German, French
and Spanish (eighteen until the three games of Kijken went live on 29 Dec 2026) (since 26 Dec 2026 with Word Search, Crossword, Word Guess and Growing Words on their own word
lists, since 28 Dec 2026 Riddle with its own riddles). Honeybomb and Logic Grid wait for their puzzles and texts in
those languages (`public/js/klassiek/lang.js` GAME_LANGS), so these texts do not name them and count twenty-one.

Nothing reads these files yet: no Play or App Store script uploads them, and they are not in
`store/release/*.json`. The languages are live on the website (Mark, 26 Dec 2026); these texts move into the
listing scripts (`scripts/play-listing.py`, `scripts/app-store.py`: LANGS/LOCALES, graphics, screenshots) with
a store release after 1.4.0 (1.4.0, 29 Dec 2026, kept the store listings in Dutch and English; the texts here were
updated for its twenty-one games in those languages) (`docs/how-to/android.md`, "Every release"; store submissions need Mark's word). `tests/unit/store-listing.test.mjs` checks the count, the game names and the stores' limits.

- `listing-de.md`, `listing-fr.md`, `listing-es.md`: Play listing (title, short and full description) and
  the App Store fields (name, subtitle, keywords, promotional text, purchase name and description).
- `release-notes.json`: the "what's new" line for the release that turns them on.
- Screenshots: not made yet; they follow with that release (the same eight shots in each language).
