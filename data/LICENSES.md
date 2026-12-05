# Word data: sources and licences

Honeybomb hides only common words. The lists in `data/<lang>/targets.txt` are derived by
`generator/wordlists.mjs` from the sources below; the sources themselves are not in this
repository (they are downloaded at a pinned version and checksum into `~/.cache/honeybomb-words/`).
Every source permits commercial use.

| List | Used for | Source | Licence | Commercial use |
|---|---|---|---|---|
| `data/en/targets.txt` | English words that may be hidden or count as bonus words | 12dicts 6.0.2 by Alan Beale (http://wordlist.aspell.net/12dicts/): `2+2+3frq` frequency bands 1-12 (see `generator.frequency.en.maxBand` in `public/config.json`), intersected with `2of12inf` (American) and `2of4brif` (British) for spelling, minus `generator/blocklist/en.txt` | `2of4brif`: public domain (the author asks to be acknowledged: thank you, Alan Beale). `2of12inf` and `2+2+3frq`: AGID terms, "permission to use, copy, modify, distribute and sell ... for any purpose ... without fee" with the notice kept: [licenses/agid-copyright.md](licenses/agid-copyright.md) | yes |
| `data/nl/targets.txt` | Dutch words that may be hidden or count as bonus words | OpenTaal Nederlandse woordenlijst (https://github.com/OpenTaal/opentaal-wordlist), commit `b250510`, words of 4-10 letters a-z, kept only when they occur at least 8 times (`generator.frequency.nl.minCount`) in the Dutch sentences of Tatoeba, minus `generator/blocklist/nl.txt` | OpenTaal: Revised BSD License (chosen of BSD-3-Clause / CC BY 3.0); notice kept verbatim in [licenses/opentaal-LICENSE.txt](licenses/opentaal-LICENSE.txt). Tatoeba sentences (https://tatoeba.org, export of 2026-12-05): CC BY 2.0 FR; only word counts are used, no sentence is copied or shipped | yes |
| `generator/blocklist/*.txt` | words never hidden; severe entries never traceable | written for this project | same as the code | yes |

Attribution as it appears on the /about page: *Word lists: OpenTaal (BSD), 12dicts by Alan Beale
(public domain / AGID), word frequencies from Tatoeba (CC BY 2.0 FR).*

## Checksums of the pinned sources

| File | sha256 |
|---|---|
| `12dicts-6.0.2.zip` | `64ac1d35acb66b550c7ebc56e080b62e0bad8f5984d72059dc2e05ac48780e52` |
| `opentaal-wordlist-b250510.txt` | `12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be` |
| `nld_sentences-2026-12-05.tsv.bz2` (Tatoeba) | `b8a96bf62b7d95b1a5967429c46c852d95aafe7c4575c4a317c9bb7ebe9ce2ab` |

Tatoeba keeps no old exports, so rebuilding the Dutch list later uses a newer snapshot and may
shift a few words; `node generator/wordlists.mjs --accept-new-tatoeba` does that and prints the
new checksum. Puzzles already generated do not change unless they are regenerated.
