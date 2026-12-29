# Reeksen: what comes next? (design note, 29 Dec 2026)

Flag `reeksen` (`preview`). Tile in **Logica**. Mark's mail of 29 Dec 2026 ("Laten we die Testora-achtige apps
aanpakken"; the second slice, default yes, preview only); the proposal
(`~/.local/state/experiments/cortibo-testora/voorstel-nl.md`, puzzle 7) put Reeksen under Patronen, which stands in
Logica on the home. Our own concept and generator: no item of any test (ICAR's letter and number series are not
licensed for this, and we would not want a fixed set anyway).

## What the player sees

- A row of numbers, or of figures (an arrow and a few dots), and a box with a question mark. Makkelijk shows 5
  terms, Normaal 6, Moeilijk 7. About six series in ten are numbers, four in ten figures.
- Under the row the options, each with a letter: 4 on Makkelijk and Normaal, 6 on Moeilijk. A tap picks one,
  **Kies** (or a second tap, or Enter) gives it; keys 1–6 and A–F pick.
- Two hints: for numbers the steps between the terms appear under the row ("Stappen: +3 −1 +3 −1 +3"), for figures
  the attribute that changes is named ("kijk naar de pijl"); then one wrong option struck out.
- Afterwards: the verdict first in the status line (read out at once), the answer drops softly into the question
  mark (no motion under reduced motion), the rule in a sentence or two ("Om en om +3 en −1."), for numbers the sum
  that gives the answer ("48 × 2 = 96", for interleaved series "Twee plekken terug stond 13: 13 + 4 = 17"), and the
  series' own structure as a fact ("Deze reeks had twee regels door elkaar."). Then **Volgende reeks** in place,
  without a reload; a reload keeps the series and the answer.
- No clock unless the player turns it on; a tally per level only when **Voortgang** is on (this device only,
  `kijken.js`). Nothing about a brain, an IQ or other players.

## The rules

Numbers (whole numbers from 0 to 999 in the series and the answer):

| Level | Rules |
|---|---|
| Makkelijk | a step: +1 … +9, or −1 … −6 (never below 0) |
| Normaal | a factor (×2, ×3, divided by 2 from an exact power of two), two steps in turn (+a then −b, or two different plus steps), a big step (±11 … ±29) |
| Moeilijk | two series interleaved (places 1, 3, 5 … and 2, 4, 6 …, each a step or ×2, never the same rule twice), mixed steps in turn (×2 then +k, ×2 then −k, +k then ×2, ×3 then −k), a growing step (+d, +d+e, +d+2e, …) |

Figures: an arrow in eight directions (an eighth turn apart) and 1–9 dots (one row of up to five, a second row
under it). Each attribute stays the same or follows a rule of its own:

| Level | Rules |
|---|---|
| Makkelijk | one attribute steps (the arrow turns 1, 2 or 3 eighths either way, or one dot more or less), the other stays |
| Normaal | both step; or the arrow turns two different turns in turn; or the dots go two steps in turn (+2 −1 and so on) |
| Moeilijk | the arrow in two interleaved series (each a turn, or one standing still) with the dots stepping or still; or the arrow turning in turn while the dots step |

A turn of half a circle is never used (it would be a cycle of two), and two turns in turn never cancel out.

## Exactly one right answer (every listed reading)

The guarantee is about the readings listed here, not about every pattern a person could invent.

`reeksen.js readings()` tries these readings of the shown terms: the same value; a step; a factor (exact, also a
broken one); two ops in turn, each class of steps an add or a factor of its own (so also ×2 then +1), each class
seen twice; two interleaved series, each the same value, a step, a factor or (four terms or more) a polynomial;
any polynomial whose differences settle with a term to spare (a growing step, and so on); each term the sum of the
two before; differences that grow by a factor; a cycle of two or three, shown twice. For the arrow the same that
make sense modulo eight (a turn, turns in turn, interleaved turns, a turn that grows, cycles). A reading must be
confirmed: at least one term more than it needs to be fixed. A count no figure can show (0 dots, 10) and a number
that is no whole number are dropped. Every reading that fits must name the same next term, or the series is thrown
away; then exactly one option is that term, and for figures no attribute gives the other away over the shown
figures ("every arrow up has three dots") with another value at the question mark.

`tests/unit/reeksen.test.mjs` has its own checker, written apart from the generator (it does not import
`readings()`), with the same readings and more: every polynomial degree up to n − 2 (not only the lowest), a
factor of any sign, each term p times the one before plus q, ops in turn with a period of three, interleaved series
each a polynomial or a factor, each term the sum plus a constant, the product or the difference of the two before,
factors that grow by a step, and cycles up to four. It runs 3,000 series per level (9,000 in all) and demands one
prediction, equal to the answer, with exactly one option matching it and no wrong option predicted. While it was
written it found one reading the generator missed: Moeilijk `7 8 11 16 23 32 43`, a growing step (answer 56), is
also two interleaved series, `8 16 32` doubling (64) and `7 11 23 43`, whose differences grow by 8. The
generator's interleaved reading now allows a polynomial too, and that series is thrown away. A fixed-seed snapshot
of nine series guards against silent changes.

## Fair options

- **Numbers:** the options stand in order, from small to large. Their order is the answer's rank, and the rank is
  drawn first, evenly, so "the middle one" or "the biggest one" is no strategy (the test checks every rank turns up
  within 30 % of its share). The wrong numbers are the tempting ones first: the last step repeated (the arithmetic
  continuation of a factor or a growing step), the other step of two in turn, the next term of the other series, the
  answer off by one; then the nearest plain numbers. A number already in the row is never a wrong option.
- **Figures:** a balanced design, as in Patroonraam: 2 × 2 (arrow × dots) for four options, 3 × 2 for six, in a
  shuffled order, so the answer's value of an attribute is never the most common among the options. The wrong values
  are the tempting ones (the last turn repeated, no turn at all, the opposite way, the last count).

## Accessibility

Every box and option has a label in words ("plek 3: pijl naar rechts, 2 stippen"; the empty one "plek 6: het
vraagteken"), keys for everything, a visible focus ring, options at least 44 px (52 px high), an ink outline on
every arrow and ink dots (nothing rests on colour: the game's colour only fills the arrow), a struck option faded and
crossed, no flashing; the one motion (the answer dropping in, 0.45 s, once) waits for
`prefers-reduced-motion: no-preference`. On a narrow phone a row of figures wraps into two rows so each stays at
least 52 px.

## Methode en bronnen

Mark, mail 29 Dec 2026 13:06 CET: "waar het kan, beroepen op open standaarden en bewezen methodiek". Reeksen uses
the method, never the items: no series of any of these sources is copied, and nothing on the page claims to test or
measure anything. Once a series is answered, one line under the rule names the method (`#method`): "Reeksen
aanvullen, zoals in het onderzoek naar regels in reeksen (Simon en Kotovsky, 1963; Holzman, Pellegrino en Glaser,
1983). Eigen generator, geen bestaande opgaven."

- **The format.** Thurstone, L. L. (1938). *Primary Mental Abilities.* Psychometric Monographs, 1. Chicago:
  University of Chicago Press. Series completion as a task of inductive reasoning.
- **Series from rules.** Simon, H. A., & Kotovsky, K. (1963). Human acquisition of concepts for sequential patterns.
  *Psychological Review, 70*(6), 534–546. https://doi.org/10.1037/h0043901. A series is produced by a rule (its
  "concept"), and completing it means finding that rule; our generator builds every series from such a rule and the
  page states it afterwards. Kotovsky, K., & Simon, H. A. (1973). Empirical tests of a theory of human acquisition of
  concepts for sequential patterns. *Cognitive Psychology, 4*(3), 399–424.
- **Number series: relations and periods.** Holzman, T. G., Pellegrino, J. W., & Glaser, R. (1983). Cognitive
  variables in series completion. *Journal of Educational Psychology, 75*(4), 603–618.
  https://doi.org/10.1037/0022-0663.75.4.603. Number series built from relations (the same, a step, a factor) and a
  period (one rule, two in turn, two series interleaved); the levels here follow that idea: more relations and a
  longer period make a harder series.

## Progress (opt-in)

The tally per level (right of all, most right in a row) is kept only when the player turns **Voortgang** on (one
switch for the Kijken games, off by default, this device only, `kijken.js progressSwitch`); turning it off forgets
it at once. Its line says "het vaakst op rij goed" rather than "langste reeks", so the word *reeks* means one thing
on this page.
