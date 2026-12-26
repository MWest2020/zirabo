# Store texts in German, French and Spanish (drafts for the flag taal-defres)

Prepared on 25 Dec 2026 (Mark: "I think we need Cortibo to also work with German, French and Spanish").
They describe the app as it will be once the flag `taal-defres` is `on`: seventeen games in German, French
and Spanish (since 26 Dec 2026 with Word Search, Crossword, Word Guess and Growing Words on their own word
lists). Honeybomb (and Logic Grid and Riddle while they are in preview) waits for its puzzles and texts in
those languages (`public/js/klassiek/lang.js` GAME_LANGS), so these texts do not name it and count seventeen.

Nothing reads these files yet: no Play or App Store script uploads them, and they are not in
`store/release/*.json`. When Mark says the languages may go live, they move into the listing scripts with
the release that turns the flag on (`docs/how-to/android.md`, "Every release"; store submissions need
Mark's word). `tests/unit/store-listing.test.mjs` checks the count, the game names and the stores' limits.

- `listing-de.md`, `listing-fr.md`, `listing-es.md`: Play listing (title, short and full description) and
  the App Store fields (name, subtitle, keywords, promotional text, purchase name and description).
- `release-notes.json`: the "what's new" line for the release that turns them on.
- Screenshots: not made yet; they follow with that release (the same eight shots in each language).
