# Word data: sources and licences

Honeybomb hides only common words. The lists in `data/<lang>/targets.txt` are derived by
`generator/wordlists.mjs` from the sources below; the sources themselves are not in this
repository (they are downloaded at a pinned version and checksum into `~/.cache/honeybomb-words/`).
Every source permits commercial use.

| List | Used for | Source | Licence | Commercial use |
|---|---|---|---|---|
| `data/en/targets.txt` | English words that may be hidden or count as bonus words | 12dicts 6.0.2 by Alan Beale (http://wordlist.aspell.net/12dicts/), lists `3of6game` and `2of4brif` (spelling), kept only when the word occurs at least 80 times (`generator.frequency.en.minCount`) in the English sentences of Tatoeba, at most half of them capitalised other than at the start of a sentence (names), minus `generator/blocklist/en.txt` | 12dicts `3of6game` and `2of4brif`: public domain ("I explicitly release them to the public domain, but request acknowledgment of their use", 12dicts ReadMe; thank you, Alan Beale). The AGID-derived 12dicts lists (`2of12inf`, `2+2+3*`) are deliberately not used: the frequency bands of `2+2+3frq` come from a commercial BYU/COCA database. Tatoeba: see below | yes |
| `data/nl/targets.txt` | Dutch words that may be hidden or count as bonus words | OpenTaal Nederlandse woordenlijst (https://github.com/OpenTaal/opentaal-wordlist), commit `b250510`, words of 4-10 letters a-z, kept only when they occur at least 8 times (`generator.frequency.nl.minCount`) in the Dutch sentences of Tatoeba, at most half of them capitalised other than at the start of a sentence (names), minus `generator/blocklist/nl.txt` | OpenTaal: Revised BSD License (chosen of BSD-3-Clause / CC BY 3.0); notice kept verbatim in [licenses/opentaal-LICENSE.txt](licenses/opentaal-LICENSE.txt). Tatoeba sentences (https://tatoeba.org, exports of 2026-12-05, https://creativecommons.org/licenses/by/2.0/fr/): CC BY 2.0 FR; only word counts are used, no sentence is copied or shipped | yes |
| `data/en/dictionary.txt` | English words that count as bonus words when swiped (not hidden) | 12dicts 6.0.2 by Alan Beale, every list he released to the public domain: `2of12`, `3esl`, `6of12`, `2of4brif`, `3of6all`, `3of6game`, `5d+2a`, `2of5core`, `neol2016`; words 12dicts gives only as an abbreviation left out; minus the hard entries of `generator/blocklist/en.txt` | public domain (12dicts ReadMe). Not used: `2of12inf` and `2+2+3*` (AGID-derived, not public domain) | yes |
| `data/nl/dictionary.txt` | Dutch words that count as bonus words when swiped (not hidden) | OpenTaal Nederlandse woordenlijst, commit `b250510`, all words of 4-10 letters a-z with a vowel, minus the hard entries of `generator/blocklist/nl.txt` | Revised BSD License, as above | yes |
| `public/klassiek/groeiwoord/<lang>.json` | Groeiwoord's ladders and the words that count on each rung | built by `generator/groeiwoord.mjs` from `data/<lang>/targets.txt` (the rungs) and `data/<lang>/dictionary.txt` (what else counts), minus the blocklist and the game's own `OUT` list | as the lists above (OpenTaal BSD, 12dicts public domain, Tatoeba counts CC BY 2.0 FR) | yes |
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

Tatoeba keeps no old exports, so rebuilding the lists later uses a newer snapshot and may
shift a few words; `node generator/wordlists.mjs --accept-new-tatoeba` does that and prints the
new checksum. Puzzles already generated do not change unless they are regenerated.

## Legpuzzel pictures

The six pictures of Legpuzzel (`public/klassiek/legpuzzel/img/*.jpg`) are Cortibo's own: made for this
project on 18 Dec 2026 with Imagen through the Antigravity CLI, from prompts that ask for original work
(no stock photo, no existing artwork, no brand). Prompts, checksums and how they were made:
[legpuzzel/PROVENANCE.md](legpuzzel/PROVENANCE.md).
