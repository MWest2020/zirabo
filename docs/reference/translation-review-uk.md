# Translation review, Ukrainian (January 2027)

Mark, chat of 2 Jan 2027: "kun je cortibo en bazibo oekraiens als taal toevoegen?" Cortibo's Ukrainian is behind
the flag `taal-uk` (`'preview'`: previews and localhost only, never cortibo.nl or the apps). Nobody who speaks
Ukrainian natively has read it yet. It should be read by one before the flag goes to `'on'`.

## How it was made

1. **First draft:** Gemini via the Antigravity CLI (`agy -p`, headless, no skip-permissions), translating from the
   English (the German for the 63 data words with no English line). The brief: real Ukrainian, not Russian (no ы,
   э, ё, ъ; the apostrophe ʼ U+02BC), informal "ти", placeholders kept, no {n|one|other} (Ukrainian has three
   forms), counts as labels ("Слів: {n}"), names and levels in slots the grammar never has to agree with.
2. **Review (Claude):** every short string (748 up to 28 characters in English) read with its English, every long
   one read in Ukrainian, plus scripted checks: placeholders, outer spaces, Russian letters, straight apostrophes,
   a noun after a number slot, and a list of common Russian words. 29 changes (below).
3. **Second pass (agy)** on the edited version, as a native proofreader with the English beside it, asked for only
   the rows that need a change and why: 63 findings. 46 taken over as they were, 14 taken with Claude's own wording,
   2 not taken.
4. **How-to cards** (27 games, 3 lines each, and the card's own words): drafted by agy, 8 lines changed by Claude
   to match the table's terms.

Result: `public/js/klassiek/lang-uk.js`, 1189 strings (every key of `EN` and the game data's words), the cards.

## What was checked

- Every key of EN present, nothing empty, the same placeholders, the same outer spaces, no line that turns into
  another Dutch key (`tests/unit/lang.test.mjs`, the same tests as German, French and Spanish).
- No ы, э, ё or ъ anywhere, no straight apostrophe between letters, none of a list of Russian words, and no
  two-form plural (`tests/unit/lang-uk.test.mjs`).
- Every page Ukrainian plays, read in Chromium: no text left that is the same as the Dutch or the English; nothing
  spills out of its button or the page at 360 px and at 1280 px (`tests/e2e/talen.spec.mjs`).

## What changed

**Review (Claude):**
- Plurals where the number is drawn apart from its word (Mahjong's and Inlegwerk's counters, Patroonraam's
  "points up"): a label is impossible there, so the three forms `{n|плитка|плитки|плиток}`; `lang.js fill()` now
  takes a third form (1 / 2-4 / 5+, by Intl.PluralRules, with a fallback of its own). Every other count is a label.
- "піпси" (not a Ukrainian word) → "очки" for the pip count.
- Gammon and backgammon → "марс" and "кокс", the terms Ukrainian нарди players use (draft: "Ґемон", "Бекґемон").
- Buttons in the infinitive everywhere ("Перемішати", "Очистити мій прогрес", "Вимкнути й очистити").
- One spelling for Ebbinghaus ("Еббінгауза"), the names in the citations in Cyrillic, one name for the sliding
  puzzle ("зсувний пазл"), Ukrainian quotation marks «…», a wrong case ("за Карпентером").
- Draughts' "schijven" as "шашки: {n}" (a label, like the rest).

**Second pass (agy), taken over:** Russian-flavoured turns ("по порядку" → "за порядком", "не приймається" →
"не приймають", "не враховувався" → "не було враховано", "заковика" → "каверза"); commas before "ніж"; "На жаль,"
with a comma; "три восьмі оберту"; lower case for game names inside a sentence; the same term throughout a game
("послідовність" in Reeksen, "слід" in Lichtspoor, "поле" for the grey patches of Schijn, "партія" and "збити" in
Backgammon, "питання" for crossword clues); a pronoun that pointed at the wrong noun (twice); "його" for "зразок".

**Second pass, in Claude's words instead:** agy wanted the three plural forms for Patroonraam's shapes and a few
counters; those became genitive-plural labels ("кіл: {n}", "крапок: {n}"), as the brief asks, since a label holds
for every number. "Плитка {tile} і ще {others}: {dir}." instead of a three-form "інша/інші/інших" that left the
sentence without a verb.

**Not taken:** "Пунктів: {p}" for Schijn's score: the score of a round is "бали", as in every other game.

## Outside the table

- Chess moves in Ukrainian piece letters (Кр, Ф, Т, С, К; files stay Latin, as in Ukrainian chess books),
  `schaak.js PIECE_LETTERS.uk`. Backgammon's move text "бар" and "вихід" (`backgammon.js PLAY_WORDS.uk`).
- Fonts: Public Sans and Newsreader have no Cyrillic. The same two family names now take their Cyrillic from Inter
  and Source Serif 4 (SIL OFL 1.1, from google/fonts, cut by `scripts/subset-fonts.sh`), with `unicode-range`: a
  page without Cyrillic never loads them.
- Hidden in Ukrainian, with no checked Ukrainian word lists or texts: Honeybomb, Woordzoeker, Kruiswoord,
  Woordraden, Groeiwoord, Logigram and Raadsel (`lang.js GAME_LANGS`). Their lines are translated anyway, but
  nobody sees them.
- Not done: the store texts in Ukrainian (a follow-up, with the flag going live).

## Open doubts for a native speaker

1. Game names we made up: "Сходинки" (Trapjes), "Сейф" (Kluis), "Сітка сум" (Rekenpuzzel), "Крутиблок"
   (Draaiblok), "Інкрустація" (Inlegwerk), "Світловий слід" (Lichtspoor), "Візерунки" (Patroonraam), "Ілюзія"
   (Schijn), "Подвоєння" (Verdubbel), "Камінці" (Kiezels), "Переливання" (Schenken). Natural, or better names?
2. Backgammon terms: "марс" and "кокс" for gammon and backgammon, "очки" for the pip count, "вихід" for borne off
   in a move ("6/вихід"), "кубик подвоєння", "фішка" for a checker.
3. The section name "Зір" for Kijken (visual puzzles): "Сприйняття" or "Погляд" may read better.
4. Plural forms: do the labels ("Залишилося спроб: {n}", "кіл: {n}") read naturally, or too much like a form?
5. Buttons in the infinitive ("Перевірити", "Спробувати") and instructions in the imperative ("Натисни ...").
   Is that the right split for an app?
6. The research citations in Cyrillic ("Саймон і Котовскі", "Гольцман, Пеллегріно і Глейзер"): keep them in
   Latin letters instead?
