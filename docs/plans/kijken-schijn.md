# Schijn: classic visual illusions (design note, 29 Dec 2026)

Flag `schijn` (`preview`). Mark's mail of 29 Dec 2026 and the proposal of the same day (question 1, default
yes): visual-perception puzzles of our own for Cortibo. Section Kijken on the home.

## What the player does

- **Kies** (default): one figure, one question ("Welke lijn is langer?", "Welke middelste cirkel is groter?",
  "Welk grijs vlakje is lichter?", "Lopen de grijze voegen evenwijdig?"), two or three answers. Then the
  surroundings fade (0.7 s), the two parts move together for a direct comparison (0.8 s), dashed measuring
  lines appear, and one sentence says the truth ("De onderste lijn was 8% langer.") with the figure's classic
  name and what it does. Sizes are stated in per cent (a circle: across), greys in points on the scale from
  black (0) to white (100), the café wall's tilt in degrees.
- **Schuif**: the player sets one part with a slider (or the −/+ buttons, or the arrow keys) until it *looks*
  equal, then taps Klaar. The page states how far that setting was from equal, as a fact about the player's own
  eyes, in two short sentences: what they set ("Jij zette de onderste lijn 11% korter."), then which way that
  was: with the illusion's push ("Zo sterk werkte de illusie bij jou.") or against it ("Dat is de andere kant
  op dan de illusie duwt."). Then the previous setting of the same figure at the same level on this device
  ("Vorige keer: 9%"). Klaar only works once the slider has moved (a tap before that says "Schuif eerst…"):
  the start is the page's, not the player's. The slider starts an even number of stops (10–20%) from equal, so
  the −/+ buttons (2 stops) can reach exactly equal; the figure's crop is the same wherever equal lies.
  Never a score against anyone.
- A puzzle is a series of six figures (in Kies every family at least once; in Schuif the four that can be set),
  "3/6" above the figure, and an end card: "5 van 6 goed" and the count at this level on this device (Kies), or
  per figure the average setting, + with the illusion and − against it ("+11%", Schuif). The next figure comes in the page; a reload keeps the place and the
  answers.
- Makkelijk is free and endless; Normaal and Moeilijk come with the full version (the shell's usual rule).
- No clock unless the player turns it on (the clock button, kept per game on the device).

## The figures (our own geometry, rebuilt from the papers; no code from elsewhere)

All drawn in one 320 × 220 SVG, lines and circles in the page's ink on a calm paper, the café wall and the
contrast figure in fixed greys. Nothing flickers, nothing loops, no motion illusions.

| Family | Source | Our geometry |
|---|---|---|
| Müller-Lyer | Müller-Lyer (1889); Restle & Decker (1977): the effect grows with fin length (up to about a third of the shaft) and as the fin angle gets smaller | shafts of 136–150 units; fins of 40 units (0.27 of the shaft) at 32° in the classic figure; in Schuif at Normaal/Moeilijk shorter fins at wider angles (a subtler figure) |
| Ponzo | Ponzo (1911) | two rails from 256 units apart at the foot leaning in by 92 units over 202; bars of 80–90 units near the top and near the foot, at least 4 units clear of the rails |
| Ebbinghaus | Ebbinghaus; Titchener; Roberts, Harris & Yates (2005): inducer size and the gap to the target both set the strength | target radius 15–17; five large inducers at 1.6× the target's radius, gap 6; eight small ones at 0.38×, gap 4; the ring never so tight that inducers touch, at any slider stop |
| Café wall | Gregory & Heard (1979): dark and light tiles in shifted rows, a thin mortar of a grey between the two | 6–7 rows of 36-unit tiles, each row shifted by a third of a tile back and forth (the wedges), mortar 2.4 units of #8a8a8a; a 'nee' wall tilts its inner mortar lines (the steepest by the stated angle), its top and bottom edges stay level so the outline gives nothing away |
| Simultaneous contrast | Chevreul (1839); Heinemann (1955) | two 62-unit patches on a dark (L* 8) and a light (L* 94) half; greys set in CIE L* and drawn as sRGB greys; after the reveal the patches meet on a shared L* 30 (at least 15 points darker than any patch) inside a light frame |

## One right answer, by construction

The true difference of a Kies item is exactly zero (about a third of the items; half of the café walls) or at
least the level's threshold: Makkelijk 12–20%, Normaal 6–10%, Moeilijk 3–5% (sizes relative to the smaller
part, measured on the drawn figure; greys in L* points; Ebbinghaus on Moeilijk 4–6%, as 3% of a small circle is
about one pixel); a 'nee' café wall's steepest line tilts 2.5–4°, 1.4–2.2° or 0.8–1.2°. The context pushes *against*
the truth in 40% / 50% / 75% of the unequal items, so the eye cannot just follow the illusion. The unit tests
measure the drawn figure itself (line lengths, radii, the drawn greys, the mortar lines' slopes) over 1,500
seeds per family and level and check that it gives the generator's answer and nothing else (the café wall's
angle from the drawn mortar lines).

In Schuif the slider's equal point lies somewhere in the middle third of the track, different each time, and
the slider starts 10–25% away from it, so the thumb's position never gives the answer away.

## Not doing

- No IQ, no brain age, no "train je brein", no comparison with other players: only the figure, the truth and the
  player's own settings, kept on the device (`schijn:schuif`, the last five per figure; the tally in kijken.js).
- No colour in the figures (greys only), no flicker or motion illusions.
- No other app's or library's figures or code: the maths is from the papers above, the drawings are our own.

## Accessibility

Every answer and the slider by keyboard (1–3, the arrow keys, Enter); the figure has a spoken description that
never gives the answer away; targets at least 44 px; the reveal is one transition per element, none under
reduced motion; the café wall's and contrast figure's large light changes happen once, over 0.7 s.

## Methode en bronnen

On the page, once a figure is answered (`#method`, class `kl-method`): "Klassieke figuren uit het onderzoek naar
waarneming: Müller-Lyer (1889), Ponzo (1911), Ebbinghaus (Titchener, 1901), de cafémuur (Gregory en Heard, 1979)
en gelijktijdig contrast. Eigen tekeningen." The page names the method; it copies no figure, item or set from
anywhere, and it claims nothing beyond the figure (no test, no measurement of a person).

- Müller-Lyer, F. C. (1889). Optische Urteilstäuschungen. *Archiv für Physiologie, Supplement-Band*, 263–270.
- Restle, F., & Decker, J. (1977). Size of the Mueller-Lyer illusion as a function of its dimensions: Theory and
  data. *Perception & Psychophysics*, 21(6), 489–503. (Fin length and angle.)
- Ponzo, M. (1911). Intorno ad alcune illusioni nel campo delle sensazioni tattili, sull'illusione di Aristotele
  e fenomeni analoghi. *Archiv für die gesamte Psychologie*, 16, 307–345.
- Titchener, E. B. (1901). *Experimental Psychology: A Manual of Laboratory Practice*, Vol. 1. New York:
  Macmillan. (The circles known as the Ebbinghaus or Titchener illusion.)
- Roberts, B., Harris, M. G., & Yates, T. A. (2005). The roles of inducer size and distance in the Ebbinghaus
  illusion (Titchener circles). *Perception*, 34(7), 847–856.
- Gregory, R. L., & Heard, P. (1979). Border locking and the Café Wall illusion. *Perception*, 8(4), 365–380.
- Chevreul, M. E. (1839). *De la loi du contraste simultané des couleurs*. Paris: Pitois-Levrault.
- Heinemann, E. G. (1955). Simultaneous brightness induction as a function of inducing- and test-field
  luminances. *Journal of Experimental Psychology*, 50(2), 89–96.

Open standards used: the greys are set in CIE 1976 L* (CIE 15:2004, *Colorimetry*) and drawn as sRGB
(IEC 61966-2-1:1999); flashing is kept under WCAG 2.2 success criterion 2.3.1 (three flashes per second).

## Progress (Mark, mail 29 Dec 13:06: "Progress bijhouden optioneel")

Off by default. With the switch "Voortgang" (kijken.js `progressSwitch`) on, this device keeps the count per level
(shown under the truth and on the end card) and the last five Schuif settings per figure and level ("Vorige
keer"). Off: the page only states facts about the current figure and series, and turning it off forgets what was
kept.
