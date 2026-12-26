# Word lists for German, French and Spanish (phase 2 of the flag taal-defres)

Researched 25 Dec 2026; decided by Mark on 26 Dec 2026 00:59 CET ("Ja, akkoord": MPL-2.0 for French and
Spanish, issue #114; the letters, issue #115) and built the same night: `generator/wordlists-more.mjs`,
`public/js/klassiek/letters.js`, `data/de|fr|es/`. Sizes of the first build: German 8 490 targets and
147 376 dictionary words, French 8 270 and 225 174, Spanish 7 932 and 320 702. Woordraden, Groeiwoord,
Kruiswoord (our own clues, first drafts by agy) and Woordzoeker (16 themes each) play in all three;
Honeybomb (its daily puzzles, its own page and share texts) is the next step. The games of words (Honeybomb, Woordzoeker, Kruiswoord, Woordraden, Groeiwoord) stay
hidden in German, French and Spanish (`public/js/klassiek/lang.js` GAME_LANGS) until their lists are in.
The practice stays the one of [data/LICENSES.md](../../data/LICENSES.md): a spelling list for what is a word,
Tatoeba's sentences only to count how common a word is, a blocklist for offensive words, sources downloaded
at a pinned address and checked by sha256, only the derived lists committed.

## Proposal per language

| | Spelling and bonus words | Commonness | Offensive words | Licence status |
|---|---|---|---|---|
| German | the `wortliste` of the Trennmuster project (git `https://repo.or.cz/wortliste.git`, commit `09e5221e88047e22a4cdf1aea7c59dcb13e28ed2`, file `wortliste` sha256 `e7fe901927f6b9b44c4342884feb339f0ff302041b7b85cf0fc0da4d9631bcd9`, `LICENSE.data` sha256 `f545c5ff406ae0c3013eae9916f47d44ebeccb40f8e44b631db78b769953abb4`) | Tatoeba `deu` sentences (CC BY 2.0 FR, counts only) | LDNOOBW list `de` (CC BY 4.0), plus our own `generator/blocklist/de.txt` | clean: MIT and CC BY |
| French | Grammalecte "Lexique des formes fléchies" v7.7 (`https://grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip`, sha256 `bdccf2065e252010253171000a38de84581407896b6bc60aca7d4d69dab7e4d2`); proper nouns tagged, so a name filter for free | Tatoeba `fra` | LDNOOBW `fr`, plus our own list | MPL-2.0: Mark's decision |
| Spanish | RLA-ES `es_ES` hunspell dictionary, LibreOffice dictionaries commit `79195b017e6d70151337856c59e7d13d311d6630` (`es/es_ES.dic` sha256 `6975dddec3d5d2c676069537bc67b4b5f786c65c5d4cf6703a82acf779ac9ec1`, `es/es_ES.aff` sha256 `e73a9bf8e1383f4986a5dc9e2fbed49371c0c61f511c626d15586bd433c1cad9`), used under MPL (its licence offers GPL 3+, LGPL 3+ or MPL 1.1+) | Tatoeba `spa` | LDNOOBW `es`, plus our own list | MPL-2.0: Mark's decision |

Attribution to ship in `/licenses.txt` and /about once a list is in:
- "German words from the wortliste of the Trennmuster project (Hennig, Lemberg, Milde et al., MIT licence)."
- "French words from the Grammalecte lexicon by Olivier R. and Dicollecte contributors (MPL 2.0)."
- "Spanish words from the RLA-ES dictionary by Santiago Bosio and contributors (used under MPL 2.0)."
- the LDNOOBW lists only if words from them are copied into a committed blocklist (CC BY 4.0, Shutterstock).

What MPL-2.0 means here: only the derived French and Spanish list files become MPL files (a notice in
`data/fr/` and `data/es/`, kept under MPL, source available; the public repository is that). The app and the
rest of the code are a Larger Work and keep their own terms; selling the app is allowed. Without MPL, Tatoeba
alone (about 16 000 to 19 000 forms of 4 to 10 letters at 8 or more occurrences) is enough for target words but
gives few bonus words.

## Rough sizes (Tatoeba exports of 25 Dec 2026, words of 4 to 10 letters)

| | at least 8 | at least 20 | at least 80 | in the spelling list (at least 8) |
|---|---|---|---|---|
| German | 17 787 | 10 176 | 4 099 | 97.4% |
| French | 18 729 | 10 517 | 3 976 | 94.7% |
| Spanish | 16 245 | 8 557 | 2 963 | 93.5 to 94% |

## What the code needs before a list helps

1. Letters beyond a to z (every game and `generator/lib.mjs` accept `^[a-z]+$` only). Proposal, as the
   crosswords and Scrabble of each language do: German Ä, Ö and Ü as letters of their own and ß as SS; French
   every accent folded (É is E, Œ is OE); Spanish accents folded, Ñ a letter of its own. A folded key keeps
   its most common written form for display.
2. A German name filter: German writes every noun with a capital, so "mostly lower case" cannot tell a name.
   Tested: a capitalised word is a name when fewer than 15% of its capitalised uses follow an article, a
   possessive, a number, "zu" or an inflected adjective, or when English writes it capitalised and the German
   share is under 30%; then the wortliste's own Name/geogr. tags and the hand blocklist.
3. Per game: Honeybomb's daily puzzles and the validator per language, Woordraden's 4/5/6-letter lists,
   Groeiwoord's ladders, Woordzoeker's themes; Kruiswoord also needs its own clues per language.

Both decisions were taken (issues #114 and #115, closed with Mark's words). The words a calm game should not
show as an answer (an agy read of every built word, 26 Dec 2026) went into `generator/blocklist/<lang>.txt`.
