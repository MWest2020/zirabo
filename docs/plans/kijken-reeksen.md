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
- Two hints, the same on every level. Numbers: first "kijk naar de stappen ertussen" (no numbers: on an easy row the
  steps would be the answer); the second shows the steps under the row ("Stappen: +3 −1 +3 −1 +3"), says them in the
  status line and strikes out one wrong option. Two interleaved series: first the places 1, 3, 5 … are marked (a
  thicker neutral frame and a bar, not colour alone: "kijk naar elk tweede getal"), as the steps between neighbours
  would mix the two series; then a wrong option struck out. Figures: first the attribute that changes is named
  ("kijk naar de pijl", or both when both change), then a wrong option struck out.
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
| Makkelijk | a step of 3 to 12, 15, 20 or 25, up or down, from anywhere up to 99 (going down never below 8; see "Fair options" for why not ±1 and ±2) |
| Normaal | a factor (×2, ×3, divided by 2 from an exact power of two), two steps in turn (+a then −b, or two different plus steps), a big step (±11 … ±29) |
| Moeilijk | two series interleaved (places 1, 3, 5 … and 2, 4, 6 …, each a step or ×2, never the same rule twice), mixed steps in turn (×2 then +k, ×2 then −k, +k then ×2, ×3 then −k), a growing step (+d, +d+e, +d+2e, …) |

Figures: an arrow in eight directions (an eighth turn apart) and 1–9 dots (one row of up to five, a second row
under it). Each attribute stays the same or follows a rule of its own:

| Level | Rules |
|---|---|
| Makkelijk | the arrow turns an eighth or three eighths either way; the dots stay (any count from 1 to 9) |
| Normaal | both step (the arrow a quarter or, more often, three eighths, the dots one); or the arrow turns two different turns in turn; or the dots go two steps of two or three in turn (+3 −2 and so on) |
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

No option may be found without the rule. A blind player sees the options, and perhaps the row; the ways such a
player could pick ("tells") are scored in the generator, and the wrong options are drawn so that under each tell the
answer comes first only by chance.

- **The slip is always offered.** The classic mistake, the last step taken once more (for ×2 the last difference
  added again, for two steps in turn the wrong one of the two), is always one of the wrong options when it is wrong
  and lies between 0 and 999 outside the row; for figures the arrow's last turn once more and the dots' last change
  once more, and for the dots also the step overshot.
- **Numbers:** the options stand in order. The answer's rank is drawn evenly among the ranks the forced options leave.
  The other wrong numbers come from a window round the last term and the answer; on the last term's side of the
  answer they lie between the two first (then just behind the last term), so a wrong number is nearer the last term
  than the answer exactly as often as the rank says, and the answer's place by nearness is as even as its rank.
  Where the row's numbers share a divisor, an option is a multiple of it exactly when the answer is; where they share
  a parity, every option has the answer's (the slip may break either; those tells then point at a wrong option). A
  series is thrown away when no such number lies strictly between the last term and the answer (a step of ±1, a step
  of ±2 on a row of one parity, a step equal to the row's divisor: the answer would always be the nearest). Among 64
  draws the one is kept where the close-neighbour and ±1-neighbour tells come nearest the drawn rank.
- **Figures:** an attribute that stays the same is the same in every option. One that changes takes, besides the
  answer's value, values it can take, never the last figure's (the answer never has it either). Where the row's
  arrows keep to the axes only, or the diagonals only (their turns share a divisor of 8), a wrong arrow is in that
  class exactly when the answer is, like the divisor rule for numbers; Makkelijk therefore has no quarter turns (four
  arrows could not all keep to the class without the last one). With one changing attribute every set of wrong values
  is tried (at most 20) and the one kept spreads the chances of the tells evenly: the answer at each distance rank from
  the last figure (nearest, second, third ..., a tie shared), a value not yet in the row, a value already in it. With
  two, a balanced design (2 × 2, or 3 × 2 for six), chosen among 96 draws to balance the nearness and "not yet in the
  row" tells. The order is shuffled.

`tests/unit/reeksen.test.mjs` plays the tells over the 9,000 series and holds each to chance + 10 points: for numbers
the middle one, the smallest, the largest, the closest neighbour, most ±1 neighbours, the row's parity, the row's
divisor, a number in the row, a number not in the row, the one nearest the last term, the nearest the way the row
goes; for figures "what changes differs from the last figure, what stays stays", the most common values, the one
nearest the last figure, the option at each distance rank, a value not yet in the row, a value already in the row,
the arrow in the row's class. It
also checks that each level makes at least 1,000 different series in 3,000 (Makkelijk at least 200 different figure
series), and that the slip is
offered whenever it is wrong, and the divisor and parity rule.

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
| 2 | 8 (7, 8, 9, 8) | 9 (8, 9, 8, 9) |
| 3 | 8 (7, 8, 9, 8) | |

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

Round 2 found (Opus: the slip, nearness, unseen values, the hint, the marking colour; agy: nearness, the row's
divisor), and this round fixed:

- **The slip was hardly offered** (×2 series 0 %, Normaal alternating 15 %, growing step 17 %): now always, when it is
  wrong and valid (measured: every ×2, halving and growing series; alternating and interleaved ones except where
  the slip is a term of the row or out of range).
- **Nearness** ("the option nearest the last term" 43 / 34 / 23 % excluding steps of 1, 52.5 % on Normaal alternating
  rows; agy traced it to the parity doubling widening the grid, to skipping row numbers that jumped past the row's
  start, and to rank 0 putting every wrong number beyond the answer): the structure above, and series with no room
  between the last term and the answer are thrown away. **The row's divisor** (agy: 36 % Makkelijk, 77 % when the
  divisor is above 2, 38 % Normaal): the divisor rule above. **Values not yet in the row** (figures 48 / 50 / 35 %,
  65 % on Makkelijk dots): new values first among the wrong ones, and no Makkelijk dot rows (one dot more each time
  leaves the answer the nearest and the only new count, whatever the other options are).
- **Hint 1 gave the answer away** on Makkelijk ("+7, +7, +7"): the steps come with the second hint now.
- **The interleaved marking** used the game's red next to the red ring of a wrong answer: now a neutral frame.

The tells after round 2 (3,000 series per level, chance 25 / 25 / 17 %), numbers: nearest the last term 25 / 13 / 4,
nearest the way the row goes 25 / 12 / 3, the row's divisor 26 / 28 / 17, closest neighbour 27 / 19 / 17, middle
25 / 32 / 19, ±1 neighbours 20 / 23 / 14; figures: nearest the last figure 29 / 27 / 21, not yet in the row 25 / 28 /
26, already in the row 25 / 21 / 10, changes or stays 25 / 25 / 17.

Left over, measured and reported, not held: on Normaal and Moeilijk the answer is less often the nearest (13 %, 4 %)
because the always-offered slip lies between the last term and the answer for factors and growing steps; the
second-nearest number then wins 32 / 20 % (under chance + 10). On Normaal figures (2 × 2 with the dots stepping by
one) the second distance level wins 41 %: a wrong count is never nearer than a step of one, so the option with the
answer's arrow and a wrong count is never nearer than the answer, and the answer is seldom the farthest of the four.

Round 3 (Opus) found, and this round fixed:

- **The arrow's class** (medium): on rows whose turns share a divisor (quarter turns: arrows only on the axes, or only
  on the diagonals) the answer stayed in that class and the wrong arrows did not; "the arrow in the row's class" won
  42 % on Makkelijk (about 75 % on quarter-turn rows) and about 40 % on Normaal rows where both step. Now the class
  rule above; Makkelijk turns an eighth or three eighths; Normaal rows where both step turn three eighths two times
  in three (a quarter keeps the arrows in a class of four, which leaves too few wrong arrows to keep any of them
  nearer the last one than the answer). The tell is in the unit test.
- **Variety on the free level** (medium): Makkelijk had 173 different number series in 12,000 draws and 48 figure
  series, a repeat within about 17 plays. Now steps of 3–12, 15, 20 and 25 from starts up to 99, and the figures'
  constant dots any count from 1 to 9 (a row of dots changing by one stays out: see round 2). Measured below; the unit
  test asks for at least 1,000 different series in 3,000 on every level.

Measured after round 3 (3,000 series per level unless noted): "the arrow in the row's class" 25 / 25 / 16.7 % (chance);
different series 1,431 / 1,393 / 1,853 of 3,000 (Makkelijk figures 285 of about 1,200, numbers 2,067 of 12,000 in
the reviewer's own count, was 173). Then (the parent's own check): on Makkelijk figures the answer's arrow was the third distance level from the last
arrow 51 % of the time, a tell of its own. Now, with one changing attribute, every set of wrong values is tried (at
most 20) and the one kept spreads the chances of the tells evenly (the sum of their squares least): the answer at each
distance rank (nearest, second, third ..., a tie shared), a value not yet in the row, a value already in it. "At
distance rank k" for every k is in the unit test for figures on every level. Measured (chance 25 / 25 / 16.7 %):
distance rank 1, 2, 3, 4: Makkelijk 24, 0, 26, 0; Normaal 32, 29, 1, 0; Moeilijk 23, 21, 14, 4 (5 and 6: 0); a value
not yet in the row 33 / 31 / 27; the arrow's class 25 / 25 / 16.7.

Not changed (low, optional): "leave out the slip figure, then the most values not yet in the row" wins about a third
on Moeilijk figures where the arrow turns in turn and the dots step (chance 16.7 %); the always-offered slip and the
"not yet in the row" balance pull against each other there.
