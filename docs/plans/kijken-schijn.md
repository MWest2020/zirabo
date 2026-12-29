# Schijn: classic visual illusions (design note, 29 Dec 2026)

Flag `schijn` (`preview`). Mark's mail of 29 Dec 2026 and the proposal of the same day (question 1, default
yes): visual-perception puzzles of our own for Cortibo. Section Kijken on the home.

## What the player does

- **Kies** (default): one figure, one question ("Welke lijn is langer?", "Welke middelste cirkel is groter?",
  "Welk grijs vlakje is lichter?", "Lopen de grijze voegen evenwijdig?"), two or three answers. Then the
  surroundings fade (0.7 s), the two parts move together for a direct comparison (0.8 s), dashed measuring
  lines appear, and one sentence says the truth ("De onderste lijn was 8% langer.") with the figure's classic
  name and what it does.
- **Schuif**: the player sets one part with a slider (or the −/+ buttons, or the arrow keys) until it *looks*
  equal, then taps Klaar. The page states how far that setting was from equal, as a fact about the player's own
  eyes ("Jij maakte de onderste lijn 11% korter toen ze gelijk leken: zo sterk werkte de illusie bij jou"),
  with the previous setting of the same figure on this device ("Vorige keer: 9%"). Never a score against
  anyone.
- A puzzle is a series of six figures (in Kies every family at least once; in Schuif the four that can be set),
  "3/6" above the figure, and an end card: "5 van 6 goed" and the count at this level on this device (Kies), or
  the average setting per figure (Schuif). The next figure comes in the page; a reload keeps the place and the
  answers.
- Makkelijk is free and endless; Normaal and Moeilijk come with the full version (the shell's usual rule).
- No clock unless the player turns it on (the clock button, kept per game on the device).

## The figures (our own geometry, rebuilt from the papers; no code from elsewhere)

All drawn in one 320 × 220 SVG, lines and circles in the page's ink on a calm paper, the café wall and the
contrast figure in fixed greys. Nothing flickers, nothing loops, no motion illusions.

| Family | Source | Our geometry |
|---|---|---|
| Müller-Lyer | Müller-Lyer (1889); Restle & Decker (1977): the effect grows with fin length (up to about a third of the shaft) and as the fin angle gets smaller | shafts of 136–150 units; fins of 40 units (0.27 of the shaft) at 32° in the classic figure; in Schuif at Normaal/Moeilijk shorter fins at wider angles (a subtler figure) |
| Ponzo | Ponzo (1911) | two rails from 256 units apart at the foot leaning in by 92 units over 202; bars of 86–98 units near the top and near the foot |
| Ebbinghaus | Ebbinghaus; Titchener; Roberts, Harris & Yates (2005): inducer size and the gap to the target both set the strength | target radius 15–17; five large inducers at 1.6× the target's radius, gap 6; eight small ones at 0.38×, gap 4 |
| Café wall | Gregory & Heard (1979): dark and light tiles in shifted rows, a thin mortar of a grey between the two | 6–7 rows of 36-unit tiles, each row shifted by a third of a tile back and forth (the wedges), mortar 2.4 units of #8a8a8a |
| Simultaneous contrast | Chevreul (1839); Heinemann (1955) | two 62-unit patches on a dark (L* 8) and a light (L* 94) half; greys set in CIE L* and drawn as sRGB greys |

## One right answer, by construction

The true difference of a Kies item is exactly zero (about a third of the items; half of the café walls) or at
least the level's threshold: Makkelijk 12–20%, Normaal 6–10%, Moeilijk 3–5% (sizes relative to the smaller
part; greys in L* points; a café wall's rows grow by 2.2× that across the wall). The context pushes *against*
the truth in 40% / 50% / 75% of the unequal items, so the eye cannot just follow the illusion. The unit tests
measure the drawn figure itself (line lengths, radii, the drawn greys, the mortar lines' slopes) over 1,500
seeds per family and level and check that it gives the generator's answer and nothing else.

In Schuif the slider's equal point lies somewhere in the middle third of the track, different each time, and
the slider starts 10–25% away from it, so the thumb's position never gives the answer away.

## Not doing

- No IQ, no brain age, no "train je brein", no comparison with other players: only the figure, the truth and the
  player's own settings, kept on the device (`schijn:schuif`, the last five per figure; the tally in kijken.js).
- No colour in the figures (greys only), no flicker or motion illusions.
- Pyllusion's code was not read or ported (its licence is contradictory); the maths is from the papers above.

## Accessibility

Every answer and the slider by keyboard (1–3, the arrow keys, Enter); the figure has a spoken description that
never gives the answer away; targets at least 44 px; the reveal is one transition per element, none under
reduced motion; the café wall's and contrast figure's large light changes happen once, over 0.7 s.
