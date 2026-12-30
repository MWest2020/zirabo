# Word data: sources and licences

Honeybomb hides only common words. The lists in `data/<lang>/targets.txt` are derived by
`generator/wordlists.mjs` from the sources below; the sources themselves are not in this
repository (they are downloaded at a pinned version and checksum into `~/.cache/honeybomb-words/`).
Every source permits commercial use. The French and Spanish lists are MPL 2.0 files (issue #114); the rest of the repository is not affected (MPL 2.0 section 3.3).

| List | Used for | Source | Licence | Commercial use |
|---|---|---|---|---|
| `data/en/targets.txt` | English words that may be hidden or count as bonus words | 12dicts 6.0.2 by Alan Beale (http://wordlist.aspell.net/12dicts/), lists `3of6game` and `2of4brif` (spelling), kept only when the word occurs at least 80 times (`generator.frequency.en.minCount`) in the English sentences of Tatoeba, at most half of them capitalised other than at the start of a sentence (names), minus `generator/blocklist/en.txt` | 12dicts `3of6game` and `2of4brif`: public domain ("I explicitly release them to the public domain, but request acknowledgment of their use", 12dicts ReadMe; thank you, Alan Beale). The AGID-derived 12dicts lists (`2of12inf`, `2+2+3*`) are deliberately not used: the frequency bands of `2+2+3frq` come from a commercial BYU/COCA database. Tatoeba: see below | yes |
| `data/nl/targets.txt` | Dutch words that may be hidden or count as bonus words | OpenTaal Nederlandse woordenlijst (https://github.com/OpenTaal/opentaal-wordlist), commit `b250510`, words of 4-10 letters a-z, kept only when they occur at least 8 times (`generator.frequency.nl.minCount`) in the Dutch sentences of Tatoeba, at most half of them capitalised other than at the start of a sentence (names), minus `generator/blocklist/nl.txt` | OpenTaal: Revised BSD License (chosen of BSD-3-Clause / CC BY 3.0); notice kept verbatim in [licenses/opentaal-LICENSE.txt](licenses/opentaal-LICENSE.txt). Tatoeba sentences (https://tatoeba.org, exports of 2026-12-05, https://creativecommons.org/licenses/by/2.0/fr/): CC BY 2.0 FR; only word counts are used, no sentence is copied or shipped | yes |
| `data/<lang>/groeiwoord-seen.txt` | Which words of `data/<lang>/dictionary.txt` (4-9 letters) Groeiwoord takes for recognised | `generator/groeiwoord-seen.mjs`: the words that occur at least once in that language's Tatoeba sentences (`data/nl/groeiwoord-allow.txt` is a hand-kept addition of our own) | as the dictionary of that language (MPL 2.0 for French and Spanish); Tatoeba CC BY 2.0 FR, only which words occur, no sentence is copied or shipped | yes |
| `data/en/dictionary.txt` | English words that count as bonus words when swiped (not hidden) | 12dicts 6.0.2 by Alan Beale, every list he released to the public domain: `2of12`, `3esl`, `6of12`, `2of4brif`, `3of6all`, `3of6game`, `5d+2a`, `2of5core`, `neol2016`; words 12dicts gives only as an abbreviation left out; minus the hard entries of `generator/blocklist/en.txt` | public domain (12dicts ReadMe). Not used: `2of12inf` and `2+2+3*` (AGID-derived, not public domain) | yes |
| `data/nl/dictionary.txt` | Dutch words that count as bonus words when swiped (not hidden) | OpenTaal Nederlandse woordenlijst, commit `b250510`, all words of 4-10 letters a-z with a vowel, minus the hard entries of `generator/blocklist/nl.txt` | Revised BSD License, as above | yes |
| `public/klassiek/groeiwoord/<lang>.json` | Groeiwoord's ladders and the words that count on each rung | built by `generator/groeiwoord.mjs` from `data/<lang>/targets.txt` (the rungs) and `data/<lang>/dictionary.txt` (what else counts), minus the blocklist and the game's own `OUT` list | as the lists above (OpenTaal BSD, 12dicts public domain, Tatoeba counts CC BY 2.0 FR) | yes |
| `data/de/targets.txt`, `data/de/dictionary.txt` | German words for the games of words (flag taal-defres, since 26 Dec 2026) | the wortliste of the Trennmuster project (https://repo.or.cz/wortliste.git, commit `09e5221`), reformed spelling only, folded into the German game alphabet (ä ö ü kept, ß as ss; `public/js/klassiek/letters.js`); targets: at least 25 occurrences (`generator.frequency.de.minCount`) in the German sentences of Tatoeba and not a name (German capitalises every noun, so a name is a capitalised word that rarely follows an article, a possessive, a number or an inflected word, or one English capitalises too; and the wortliste's Name/geogr./Abk. tags), minus (for targets) the LDNOOBW German list at build time and `generator/blocklist/de.txt` | MIT (notice verbatim in [licenses/wortliste-LICENSE.txt](licenses/wortliste-LICENSE.txt)); Tatoeba CC BY 2.0 FR (counts only) | yes |
| `data/fr/targets.txt`, `data/fr/dictionary.txt` | French words for the games of words (flag taal-defres) | Grammalecte "Lexique des formes fléchies du français" v7.7 (https://grammalecte.net), every form that is not a proper noun (`npr`), accents folded into a to z; targets: at least 25 occurrences in the French sentences of Tatoeba, mostly lower case; minus (for targets) the LDNOOBW French list at build time and `generator/blocklist/fr.txt` | **MPL 2.0** (Mark, mail 26 Dec 2026 00:59 CET, issue #114): the derived files are MPL 2.0 too ([fr/LICENSE](fr/LICENSE)), and so are `public/klassiek/groeiwoord/fr.json` and `public/klassiek/woordraden/fr-*.json`; every change to them stays published in this repository | yes |
| `data/es/targets.txt`, `data/es/dictionary.txt` | Spanish words for the games of words (flag taal-defres) | RLA-ES `es_ES` hunspell dictionary by Santiago Bosio and contributors (LibreOffice dictionaries, commit `79195b0`), expanded with its own affix rules (`generator/wordlists-more.mjs`), accents folded except ñ; targets: at least 20 occurrences in the Spanish sentences of Tatoeba, mostly lower case; minus (for targets) the LDNOOBW Spanish list at build time and `generator/blocklist/es.txt` | offered under GPL 3+, LGPL 3+ or MPL 1.1+; used under **MPL 2.0** (issue #114): the derived files are MPL 2.0 too ([es/LICENSE](es/LICENSE)), and so are `public/klassiek/groeiwoord/es.json` and `public/klassiek/woordraden/es-*.json` | yes |
| (build time only) | words never hidden or given as an answer in German, French and Spanish (they still count when typed: the list holds ordinary words too) | LDNOOBW "List of Dirty, Naughty, Obscene and Otherwise Bad Words" (https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words, commit `5faf2ba`), lists de, fr, es; only used to leave words out, nothing of it is shipped | CC BY 4.0 (Shutterstock) | yes |
| `generator/blocklist/*.txt` | words never hidden; severe entries never traceable | written for this project | same as the code | yes |

The site ships these notices at `/licenses.txt` (OpenTaal's BSD notice, conditions and disclaimer
verbatim, the 12dicts acknowledgement and the Tatoeba attribution), linked from /about, which
says: *English words from 12dicts by Alan Beale (public domain). Dutch words from OpenTaal (BSD
licence). Word frequencies from the sentences of Tatoeba (CC BY 2.0 FR).*

## Checksums of the pinned sources

| File | sha256 |
|---|---|
| `12dicts-6.0.2.zip` | `64ac1d35acb66b550c7ebc56e080b62e0bad8f5984d72059dc2e05ac48780e52` |
| `opentaal-wordlist-b250510.txt` | `12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be` |
| `eng_sentences-2026-12-05.tsv.bz2` (Tatoeba) | `06f0fe7ea94fb93fda0d5d75822890cfd0e7160ae5f535c6b8fea7e2c04db1fd` |
| `nld_sentences-2026-12-05.tsv.bz2` (Tatoeba) | `b8a96bf62b7d95b1a5967429c46c852d95aafe7c4575c4a317c9bb7ebe9ce2ab` |
| `wortliste` at commit `09e5221e88047e22a4cdf1aea7c59dcb13e28ed2` (git) | `e7fe901927f6b9b44c4342884feb339f0ff302041b7b85cf0fc0da4d9631bcd9` |
| `lexique-grammalecte-fr-v7.7.zip` | `bdccf2065e252010253171000a38de84581407896b6bc60aca7d4d69dab7e4d2` |
| `es_ES.dic` (LibreOffice dictionaries `79195b0`) | `6975dddec3d5d2c676069537bc67b4b5f786c65c5d4cf6703a82acf779ac9ec1` |
| `es_ES.aff` (LibreOffice dictionaries `79195b0`) | `e73a9bf8e1383f4986a5dc9e2fbed49371c0c61f511c626d15586bd433c1cad9` |
| `deu_sentences-2026-12-25.tsv.bz2` (Tatoeba) | `1c1941fab08cf7f26d737f25b96fe8ac08c9a6b1a036c08cd2235294807da5ea` |
| `fra_sentences-2026-12-25.tsv.bz2` (Tatoeba) | `a70b4311ea0fbc254d9ca5fb0f8e84f73905fe579f0c576185d88bb46774ba93` |
| `spa_sentences-2026-12-25.tsv.bz2` (Tatoeba) | `dc9cbf6c7d2f18564a530769f021b4c9801d29e83be2771aa8d55898375a6e21` |
| LDNOOBW `de`, `fr`, `es` (commit `5faf2ba`) | `ebe44d7772897390e27f7bec412fdcdf0efc294e4db157f8487c4cd8d4fabd55`, `79763a705e08256b393952852bb63aa903f4485e0ef02f70735f5e50efff213c`, `073334261cc2e7c08339faefd2f19f9623e8240a0ac18fe2a26c368b897496ce` |

Tatoeba keeps no old exports, so rebuilding the lists later uses a newer snapshot and may
shift a few words; `node generator/wordlists.mjs --accept-new-tatoeba` does that and prints the
new checksum. Puzzles already generated do not change unless they are regenerated.

## Legpuzzel pictures

The six pictures of Legpuzzel (`public/klassiek/legpuzzel/img/*.jpg`) are Cortibo's own: made for this
project on 18 Dec 2026 with Imagen through the Antigravity CLI, from prompts that ask for original work
(no stock photo, no existing artwork, no brand). Prompts, checksums and how they were made:
[legpuzzel/PROVENANCE.md](legpuzzel/PROVENANCE.md).
