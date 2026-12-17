# Translation review, December 2026 (English)

Mark, mail of 17 Dec 2026: "Ik check dat niet, hè? ... Laat anders een tweede agent ernaar kijken. Zelfde voor
alle talen." Zirabo's English was written by Claude; a second, different model read it.

## What was checked, by whom

- **Reviewer:** Gemini (via the Antigravity CLI `agy`, Mark's Ultra login), as a native British-English editor, Dutch
  as the source. Every finding was then checked by Claude before anything changed; nothing was taken over blindly.
- **The UI** (flag `taal-en`, #37): the Dutch → English map in `public/js/klassiek/lang.js`, every
  `tx('nl', 'en')` sentence in `public/js/klassiek/*.js`, the how-to cards (`howto.js`) and Honeybomb's own strings
  (`public/js/i18n.js`).
- **The content:** Kruiswoord's English clues (`data/kruiswoord/en.txt`) and the English answer list shared by
  Honeybomb and Woordraden (`data/en/targets.txt`, 6028 words).

## What changed (59 English strings; no Dutch touched)

- **Dutch-English (Dunglish)**: "mail" for e-mail → "email" (5); "belongs to the full version" → "comes with the
  full version" (6, as Honeybomb already says); "is/are forgotten" → "has/have been forgotten" (5); "That didn't work
  now" → "That isn't working right now"; "this device then opens" → "this device will unlock"; "opens by itself" →
  "unlocks by itself"; "Pay at Stripe" → "via Stripe"; "you go to Stripe" → "this takes you to Stripe"; "To
  Honeybomb" → "Go to Honeybomb"; "meanwhile" → "in the meantime"; "on the most devices allowed" → "on the maximum
  number of devices allowed" (2); "can't keep the code" → "can't save the code"; "didn't count" → "wasn't counted"
  (2); "A word of 5 letters" → "A 5-letter word"; "Too bad" → "Bad luck"; "Start at X" → "Starting at X".
- **Grammar**: "No move left" → "No moves left" (2); "no pour left" → "no pours left"; "tube 1 to 10" → "tubes 1 to
  10"; "One layer red ..." → "One layer of red ..."; "and then again" → "and then try again"; "€2 once opens endless
  new puzzles" → "Paying €2 once unlocks unlimited new puzzles"; "endless" → "unlimited" (one more); "−5s on your
  first fuse" → "off your first fuse"; "You played today's Honeybomb" → "You've played".
- **Clarity**: "N switches notes" → "toggles"; "space switches empty, cross and star" → "cycles through"; "switches
  across and down" → "switches between"; "Everything there is right" → "Everything filled in so far is right";
  "Check helps" → "Try Check"; "(struck)" → "(struck through)"; "pour ... onto an empty tube" → "into an empty tube";
  "A full row goes; ... count more" → "clears ... score more" (and the how-to card); "two equal tiles" → "matching"
  (2); "to go on" → "to continue"; "For sale soon" → "Available to buy soon"; "opening can't be remembered" →
  "unlocking"; "They run every way, also diagonally" → "in any direction, even diagonally"; "All tiles slide along"
  → "together"; "The clock runs on" → "The clock keeps running"; "A row gone" → "Row cleared".

## Not taken over (Claude disagreed or it is a decision, not an error)

- **"Elke dag" left out of six English page descriptions** ("A crossword with our own clues ..."). The reviewer calls
  it a missing meaning; it is consistent across all six and the English home line says "as often as you like", so it
  looks deliberate. Left as is; see the questions below.
- **Kruiswoord clues** (17 flagged as "ambiguous": MOON "Shines in the night sky" could be STAR, PADDLE "Oar for a
  canoe", ZEBRA "Striped horse of Africa"): normal easy-crossword clues, the crossing letters settle them. Unchanged.
- **"The clock runs" on the Honeybomb card**: "The clock is running" breaks the 45-character limit of a card line
  (`tests/unit/kiss.test.mjs`); the short form is fine English.
- "try an up-to-date Chrome, Firefox or Safari": idiomatic as it is.

## Open doubts (for Mark)

1. **The English answer list** (`data/en/targets.txt`) has American spellings next to British ones (color/colour,
   center/centre, gray/grey, realize/realise, favorite/favourite, theater/theatre, ~55 in all), four non-words
   (gonna, gotta, wanna, anyways) and a few words a family puzzle may not want (prostitute, stabbed, strangled).
   Changing the list changes which words the generators pick, so future daily puzzles change; not done here.
   Default: leave the list; take out only the four non-words and the three words the next time the list is rebuilt.
2. **"Daily"** in the English page descriptions: on purpose? Default: leave as is.
