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
- Two hints: for numbers the steps between the terms appear under the row ("Stappen: +3 −1 +3 −1 +3") and are said
  in the status line; for two interleaved series the places 1, 3, 5 … are marked instead (a thicker frame and a bar,
  not colour alone: "kijk naar elk tweede getal"), as the steps between neighbours would mix the two series; for
  figures the attribute that changes is named ("kijk naar de pijl", or both when both change); then one wrong option
  struck out.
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
two before; differences that grow by a factor; a cycle of two or three, shown twice; three series interleaved (each
one value or a step); each term the one three or four places back plus the same amount; consecutive primes, also
shifted by a constant (7 11 13 17 19 23 is a step of +4 and +2 in turn, but also the primes: the next prime is 29, so
the series is thrown away); and each term the one before plus or minus its digit sum, or plus its digit product
(15 21 24 30 33 39 is +6 and +3 in turn, but also "plus the digit sum": 51). For the arrow the same that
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

No option may be found without the rule. A blind player sees the options, and perhaps the last term; so the wrong
options are drawn at random from a set the shown terms fix, and the answer is just one member of it.

- **Numbers:** the options stand in order, from small to large. They lie on a grid through the answer whose spacing
  comes from the series (the amount a typical slip misses by: the last step carried on; else 1, 2, 3, 5 or 10), never
  wider than the last step itself, and even where every number of the series is even (or odd). The answer's rank is
  drawn first, evenly, among the ranks the grid allows (a grid on which every rank is possible is tried first); the
  wrong numbers are then drawn at random from up to k + 2 grid points on each side. A number of the row is never a
  wrong option, unless the answer itself repeats a term of the row: then exactly one wrong option is a term of the
  row as well. A series of only two numbers taking turns (1, 2, 1, 2 …) is thrown away.
- **Figures:** an attribute that stays the same is the same in every option. One that changes takes, besides the
  answer's value, values drawn at random from those it can take, never the last figure's (the answer never has it
  either: a series whose answer repeats the last figure's arrow or dots is thrown away); the dots within three of
  the last count. With one changing attribute its values make all the options; with two, a balanced design (2 × 2,
  or 3 × 2 for six), so the most common value never gives the answer away. The order is shuffled.

`tests/unit/reeksen.test.mjs` plays blind strategies over the 9,000 series and holds each to chance + 10 points:
for numbers the middle one, the smallest, the largest, the one with the closest neighbour, the one with most ±1
neighbours, the row's parity, a number in the row, a number not in the row; for figures "what changes differs from
the last figure, what stays stays", and the most common values.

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

## Reviews

Independent Opus and agy reviews, scale 1–10 (fun, clarity, correctness, accessibility):

| Round | Opus | agy |
|---|---|---|
| 1 | 7 (6, 8, 8, 8) | 8 (8, 8, 7, 8) |

Round 1 found, and this round fixed:

- **Options beatable blind (both, high).** Figures: "what changes must differ from the last figure, what stays must
  stay" won every Makkelijk series, 84 % on Normaal and 46 % on Moeilijk (chance 25 %, 25 %, 17 %), because the
  first tempting wrong value was the answer itself (filtered out), so the next was the last figure's own value.
  Numbers: padding of ±1 and ±2 made runs of consecutive numbers; "most ±1 neighbours" won 51 % on Makkelijk, "the
  closest neighbour" 34–35 %, the row's parity 36 % on all-even Makkelijk rows; one tempting value was pushed twice
  and ×2 options reached 1,152. Now the designs above; the blind strategies measured over 9,000 series (old → new):
  figures "changes or stays" 100 → 25, 84 → 25, 46 → 17 %; "most ±1 neighbours" 51 → 24 % (Makkelijk); "closest
  neighbour" 34 → 26, 35 → 23, 21 → 16 %; the row's parity 36 → 25 % (Makkelijk); every option at most 999.
- **Trivial cycles (agy, high):** Moeilijk ×2 then −k with the start equal to k gave 1, 2, 1, 2 …: rejected (and
  tested).
- **Other readings (both):** the consecutive primes and the digit steps above; on the arrow a pattern of three (Opus:
  moeilijk envnmz9v, 5 1 3 2 1 3 7, the answer was 4 but the pattern says 1): three interleaved series and "three or
  four places back" were added to the generator and the checker. Writing those found one more in the checker:
  1 6 10 12 19 24 28 repeats the steps +5 +4 +2 +7 (four back), now rejected.
- **An answer from the row (Opus):** when the answer repeats a term of the row it was the only option from the row;
  now one wrong option comes from the row too.
- **Hints (both):** two interleaved series get their places marked instead of the useless neighbour steps; the steps
  are said in the status line; with two changing attributes the hint names both.
- **Accessibility (agy):** the row is a plain list again (no `role="img"` on its items; the drawing hidden, the words
  as text); "0 van 0 goed" no longer appears when Voortgang is turned on after an answer.
- **Layout (Opus):** number rows of seven or eight wrap 4 + 3 or 4 + 4 where a box would be narrower than 44 px.
- **Small (agy):** the fact for three rules at once ("De pijl volgde twee regels door elkaar, de stippen nog een
  derde."); the method line at 15 px.

Not held to chance, and why: "the option nearest the last term" (numbers 51 / 37 / 25 %, before 34 / 31 / 21 %; figures 43 / 43 / 28 %)
is not blind: it assumes the series moves in small steps, which is half the rule. Where the step is one (a dot more,
an eighth turn, +1) the answer is necessarily the nearest value but one other.
