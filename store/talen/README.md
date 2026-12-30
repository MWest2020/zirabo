# Store texts in German, French and Spanish (flag taal-defres, on since 26 Dec 2026)

Prepared on 25 Dec 2026 (Mark: "I think we need Cortibo to also work with German, French and Spanish"); read
through on 26 Dec 2026 by agy and an Opus reviewer per language before the languages went live (docs/design.md).
They describe the app with the flag `taal-defres` `on` (on the website since 26 Dec 2026, Mark: "Ja mag live"; the apps with
their next store build): eighteen games in German, French
and Spanish (since 26 Dec 2026 with Word Search, Crossword, Word Guess and Growing Words on their own word
lists, since 28 Dec 2026 Riddle with its own riddles). Honeybomb and Logic Grid wait for their puzzles and texts in
those languages (`public/js/klassiek/lang.js` GAME_LANGS), so these texts do not name them and count eighteen.

Since 1.6.0 (30 Dec 2026; Mark: the store texts in nl, en, de, fr and es) `scripts/play-listing.py` and `scripts/app-store.py` send
these texts to both stores, with the English screenshots and feature graphic until there are own ones; the release
notes go through `store/release/<x.y.z>.json`. `tests/unit/store-listing.test.mjs` checks the count, the sections and the stores' limits.

- `listing-de.md`, `listing-fr.md`, `listing-es.md`: Play listing (title, short and full description) and
  the App Store fields (name, subtitle, keywords, promotional text, purchase name and description).
- `release-notes.json`: the "what's new" line for the release that turns them on.
- Screenshots: not made yet (the same eight shots in each language).
