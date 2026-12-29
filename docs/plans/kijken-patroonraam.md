# Patroonraam: a 3 × 3 grid of rules (design note, 29 Dec 2026)

Flag `patroonraam` (`preview`). Tile in **Logica**. Mark's mail of 29 Dec 2026 asked for visual puzzles of this
kind for Cortibo; the proposal (`~/.local/state/experiments/cortibo-testora/voorstel-nl.md`, question 1) put
Patroonraam in the first slice. Our own concept and generator: no item of ICAR, MaRs-IB, Raven or any other set
(their licences exclude us, and we would not want a fixed set anyway).

## What the player sees

- Nine squares, three rows of three; the last one is a question mark. Every row follows the same rules.
- Under the grid (beside it on a wide stage) the options, each with a letter. A tap picks one, **Kies** (or a
  second tap, or Enter) gives it; keys 1–6 and A–F pick.
- Two hints: which property changes ("kijk naar het aantal"), then one wrong option struck out.
- Afterwards: the verdict first in the status line (read out at once), then the tally; Goed! or the right letter, the answer drops softly into its square (no motion under reduced
  motion), the rules each in one sentence, and the puzzle's own difficulty as a fact: "Deze puzzel had 2 regels
  tegelijk". The grid keeps its size; the panel scrolls so the verdict is in view with the grid above it. Then
  **Volgende puzzel** in place, without a reload (the bar's "Nieuwe puzzel" waits in the menu meanwhile); a
  reload keeps the puzzle and the answer.
- No clock unless the player turns it on (the clock button, kept per device). A local tally per level
  ("Goed: 7 van 9 op dit niveau · langste reeks: 4"). Nothing about a brain, an IQ or other players.

## The rules

Four properties: **shape**, **count** (1–4, symmetric layouts), **direction** (quarter turns) and **colour**.
Each is the same everywhere, or under one rule along the rows:

| Rule | Meaning | Properties |
|---|---|---|
| `row` | the same within a row, another value per row | all four |
| `prog` | a step along the row: count +1 or −1, direction a quarter turn with or against the clock | count, direction |
| `dist` | three values, each once per row (a Latin square) | all four |

The level is the number of properties under a rule: **Makkelijk 1, Normaal 2, Moeilijk 3**. Makkelijk is free and
endless; Normaal and Moeilijk are in the full version.

A turning direction only comes with shapes that point (arrow, drop, half circle), so a quarter turn is
unmistakable; otherwise the shapes are circle, square, triangle, star and cross, never turned. On Makkelijk a
turning direction is shown with one figure per square.

Colours: Okabe-Ito yellow `#f0e442`, vermilion `#d55e00` and a dark blue `#1f4e9c`, each with an ink outline. They
differ in lightness (contrast 2.9 : 1 and 2.1 : 1 between neighbours, 6 : 1 between light and dark, tested), and
the middle one is striped as well (an SVG pattern), so a colour-blind player sees plain light, striped and plain
dark; screen readers hear the colour by name.

## Exactly one right answer (every listed reading)

The guarantee is about the readings listed here, not about every pattern a person could invent.

`patroonraam.js readings()` tries these readings of the eight visible squares, per property: the same
everywhere; the same within each row or each column; a step along each row or column (one step, or each line
its own; direction counts in quarter turns round the clock); three values each once per row or column; and for
the count also the third from the first two as a sum, a difference either way, a difference without sign
(|a − b|) or a product, every line adding up to the same total, or the line totals in a step of their own;
for the direction the third as the first two turned together (a sum or a difference of quarter turns). A reading that names an impossible count (0,
5) is dropped. Every reading that fits must name the same missing value, or the generator throws the grid away.
It also throws away a grid where one property gives another away over the eight visible squares ("the stars
are always yellow") but the rules name another value at the gap. With two or three rules, the rules are really
separate: at most one `row` (two would be one pattern, AAA BBB CC?), at most one `prog` (two would step
together), and two `dist` rules with different shifts (with the same shift they move as one permuted tile).

`tests/unit/patroonraam.test.mjs` has its own checker, written apart from the generator, with the same readings
and more (constant along the diagonals, a last line that repeats an earlier one, the first as the sum of the
other two, the same give-away between properties). It checks 2,500 puzzles per level, and that the rules are
separate: one predicted value per property, that value is the grid's
answer, exactly one option matches it. The space of one property's rules is finite (984 grids in all, over the
five shape, count, direction and colour spaces), and every grid in it is run through both checkers, which must
agree; 29 of the 184 count grids and 52 of the 296 direction grids are ambiguous and never used. A fixed-seed
snapshot of nine puzzles guards against silent changes.

Review round 2 (Opus, agy) added the direction sums, the stepping totals, the give-away between properties and
the separate rules. Review round 1 (agy) found the missing |a − b| reading: `z444` on Makkelijk had count rows 1 3 2 / 3 2 1 / 2 1 ?,
where "each once" says 3 and |a − b| says 1. Both checkers now know it, and the exhaustive test pins that grid.

## Fair options

Options that each differ from the answer in one property give the answer away: it is then the most common value
of every property (the well-known weakness of such sets). So the options are balanced designs instead:

- **Makkelijk, 4 options:** 2 × 2 over the ruled property and one fixed property. By design this is a choice
  between two once the player sees that the fixed property never changes: the easy level teaches one rule.
- **Normaal, 6 options:** 3 × 2 over the two ruled properties.
- **Moeilijk, 6 options:** six corners of the 2 × 2 × 2 cube over the three ruled properties (two opposite corners
  left out), so each property is right in three options and wrong in three.

The wrong values are the tempting ones (another row's value, the step repeated, the opposite direction). The test
checks that for no property is the answer's value the most common among the options. This deviates from the
brief's "4, 5, 6 options, each one attribute off": the balance is worth more than one fewer option, and at
Moeilijk one option differs in all three ruled properties.

## Accessibility

Every square and option has a label in words ("rij 2, vak 3: 2 driehoeken, blauw, wijst naar rechts"; the empty
one "leeg, het vraagteken"), keys for everything, a visible focus ring, options at least 44 px, an outline on
every figure, a struck option faded and crossed (not colour alone), no flashing; the one motion (the answer
dropping in, 0.45 s, once) waits for `prefers-reduced-motion: no-preference`.

## Methode en bronnen

Mark, mail 29 Dec 2026 13:06 CET: "waar het kan, beroepen op open standaarden en bewezen methodiek". Patroonraam
uses the method, never the items: no puzzle of any of these sources is copied, and nothing on the page claims to
test or measure anything. Once a puzzle is answered, one line under the rules names the method (`#method`):
"Matrixpuzzels met rijregels, zoals in het onderzoek naar redeneren (de regels volgens Carpenter,
Just en Shell, 1990). Eigen generator, geen bestaande opgaven."

- **The matrix format.** Raven, J. C. (1938). *Progressive Matrices: A Perceptual Test of Intelligence.* London:
  H. K. Lewis. The 3 × 3 grid with the last square missing and a choice of options. (The items are Pearson's and
  are not used; neither are ICAR or MaRs-IB, whose licences exclude us.)
- **The rules.** Carpenter, P. A., Just, M. A., & Shell, P. (1990). What one intelligence test measures: A
  theoretical account of the processing in the Raven Progressive Matrices Test. *Psychological Review, 97*(3),
  404–431. Their rule types are the ones used here: constant in a row, a quantitative step along the row
  (progression) and a distribution of three values.
- **Generating matrices from rules.** Matzen, L. E., Benz, Z. O., Dixon, K. R., Posey, J., Kroger, J. K., &
  Speed, A. E. (2010). Recreating Raven's: Software for systematically generating large numbers of Raven-like
  matrix problems with normed properties. *Behavior Research Methods, 42*(2), 525–541. The idea of building each
  puzzle from attributes and rules instead of drawing it by hand (our generator is our own code).
- **Balanced options.** Hu, S., Ma, Y., Liu, X., Wei, Y., & Bai, S. (2021). Stratified Rule-Aware Network for
  Abstract Visual Reasoning. *Proceedings of the AAAI Conference on Artificial Intelligence, 35*(2), 1567–1574.
  They showed that options made by changing one attribute of the answer give the answer away, and built the
  options as a tree over the attributes (I-RAVEN); our 2 × 2, 3 × 2 and cube designs follow that idea.
- **Colours.** Okabe, M., & Ito, K. (2008). *Color Universal Design (CUD): How to make figures and presentations
  that are friendly to colorblind people.* The yellow and vermilion of their palette.

## Progress (opt-in)

Mark, same mail: "Progress bijhouden optioneel." The tally per level (right of all, longest run) is kept only when
the player turns **Voortgang** on (beside the clock; off by default, this device only, `kijken.js
progressSwitch`). Off, the line after an answer is only the verdict and nothing is stored; turning it off forgets
the tally at once.
