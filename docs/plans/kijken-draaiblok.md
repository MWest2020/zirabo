# Draaiblok: same figure, or its mirror image? (design note, 29 Dec 2026)

Flag `draaiblok` (`preview`), the section Kijken. Mark, mail of 29 Dec 2026: visual puzzles of our own for
Cortibo; the proposal's first slice (Schijn, Patroonraam, Draaiblok). Code: `public/js/klassiek/draaiblok.js`
(pure maths), `draaiblok-app.js`, `public/klassiek/draaiblok/`, `public/css/draaiblok.css`; tests
`tests/unit/draaiblok.test.mjs`, `tests/e2e/draaiblok.spec.mjs`.

## The puzzle

Two figures of blocks side by side (one above the other on an upright phone): left the example, right a
figure turned in space. Is it the same figure, only turned, or its mirror image? Two big answers, **Zelfde** and
**Gespiegeld** (keys 1/Z/S and 2/G/M). Then the verdict in the panel ("Goed! Het was dezelfde figuur, 65°
gedraaid.") and a calm reveal: the right figure turns back in 1.2 s, by exactly the stated angle about the stated
axis, onto the example (same) or to the example's mirror image with left and right swapped and a dashed upright
line between them (mirror; with the figures one above the other no line, since a level line would suggest a
top-bottom mirror). A visible line then says the figure can be turned by hand: drag it (at most 120° a second,
however often the screen reports a move, so even a fast swipe turns it calmly), or Tab to the figure and turn it 15° per arrow key (held: three steps a
second at most). **Terugzetten** is enabled once it has been turned. The end card's "Figuren bekijken" steps
aside to show the last figures (the turning line comes back under the panel); **Uitslag** or N brings the card
back without counting the series twice. Under reduced
motion the reveal jumps to its end. The series counts as played at the sixth answer (the clock stops, the home's tile starts a new one), so a reload
before Uitslag counts nothing twice and never leads back into it. A series is six figures (progress dots 1–6 with ✓ and ✗, not colour
alone); the end card says how many were right and at which turns ("Goed bij 45°, 80° en 120°; gemist bij
150°"), nothing else. "Nieuwe puzzel" makes a new series. No clock unless the player turns it on (`kijken.js`);
a tally per level only when the player turns Voortgang on (off by default; this device only), shown under the end
card.

| Level | Figure | Turn |
|---|---|---|
| Makkelijk (free, endless) | 4 arms, 8–9 cubes | about the upright axis, 40–140° |
| Normaal | 4 arms, 9–10 cubes | about one main axis (upright, across the picture, along the line of sight), 60–180° |
| Moeilijk | 5 arms, 10 cubes | about any axis in space, 60–180° |

Every turn starts from where the reveal ends (start = turn · end pose), so on Makkelijk a mirror image is also
turned about the upright axis only, and the degrees in the verdict are the turn the player sees. No shortcuts: the
start is at least 40° from the end pose, and a mirror image starts at least 40° from a plain flip of the example's
picture, top-bottom or front-back (the same outline). The answer and the turn are drawn first and independently
(see below); the flip check depends on the turn alone and the tone check on the poses alone, so they hold for both
answers; readability is checked for the chosen answer's figure only, while searching its figure and lying, which
never redraws the answer or the axis. Per axis and per 20° of turn the share of mirror images stays near half, on
every level (unit test; before round 2, Normaal's line-of-sight turns of 140° and more were almost always "same"). At least two of each answer per series, so neither is a safe bet, and no figure (nor its mirror image)
twice in one series. No three-candidate variant at Moeilijk: two
figures stay readable on a 360 px phone, three would not.

## The figures: ours, and always exactly one right answer

The method is the classic mental-rotation task (Shepard & Metzler 1971): a chain of cubes in straight arms with
right-angle bends. We generate our own figures from the seed; no published stimulus set is used (not the Ganis &
Kievit 2015 shapes either), so there is nothing to credit. Every figure is:

- a self-avoiding chain (each cube one step from the one before; only neighbours along the chain touch, so no
  loops or clumps), arms of 1–4 steps, the two ends at least 2;
- truly 3D: arms along all three axes;
- **without a turn of its own**: only the identity of the 24 rotations maps it onto itself (about 4% of chiral
  chains have a 2-fold symmetry; they are not used), so no pose has a look-alike nearer by, every distance between
  poses is the real one, and the reveal's shortest turn is the stated angle;
- **chiral**: its canonical form (the least of its 24 cube rotations, moved to the origin) differs from its mirror
  image's. A rotation that maps one set of lattice cubes with arms along all three axes onto another must map the
  axes onto the axes, so the 24 are all the rotations there are: no turn at all makes a figure its mirror image.

The right figure is the example (same) or its mirror image (x → −x), shown turned by a proper rotation. So it is
the same figure or the mirror image, never both: one right answer, checked in the unit test from the cube sets
themselves (not from the stored key), for 1,800 items, and by brute force over the 24 rotations for 1,800 figures.
There are 62 different figures on Makkelijk, 136 on Normaal and 226 on Moeilijk (31, 68 and 113 shapes, each in
both hands; counted by enumerating every chain the rules allow), each in any position.

## The turn, drawn before the figure

Each item draws its answer and its turn axis first, each on its own, then an angle (and its direction); a figure
and the way the example lies are searched afterwards, for that answer, until both figures read clearly. Only the
angle is drawn again, and only for a reason that depends on the turn alone (a mirror image would start near a plain
top-bottom flip, `flipDistance`) or, rarely, when no figure reads clearly at that angle. So the answer cannot be
read from the angle or the axis (unit test: per axis and per 20° the share of mirror images stays near half), on
Makkelijk the turns cover 40–140° (about a fifth below 60° and a fifth above 120°), and on Normaal each main axis
takes about a third of the turns. On Makkelijk the example stands upright, turned to any heading; on Normaal and
Moeilijk it may lie any way at all (a rotation drawn evenly from all of them).

## Drawing

An orthographic three-quarter view (turned 32°, tilted 24°: not exactly isometric, so no edges coincide), the
faces turned towards the viewer whose neighbour cell is empty, far cubes first (for equal cubes on one grid seen
orthographically the depth of their centres is a correct painter's order). Each face's tone is a smooth mix, by how
much it faces the item's light, between a light and a dark tone of the game's colour (smooth, so a turning face
never jumps from one tone to another): light theme from the surface to 55% of the accent, edges in the accent ink;
dark theme from 68% to 28% of the accent, edges in the ink. The light is chosen per item from 44 directions above
and in front, as the one that keeps a cube's visible sides furthest apart in tone in every pose shown (the example,
both possible starts, the mirror end); an item is used only when they stay at least 25 of 100 points apart, so the
depth never flips like a Necker cube (unit test). Every edge is at least 3:1 against every face tone
and against the stage behind the figure, in both themes (unit test), and every edge is drawn, so the shape never
rests on colour alone. A view is used only if it reads clearly: no arm's picture shorter than half its length (pointing at the
viewer) and every cube showing at least 0.2 square units (a raster of the faces). The figure turns about its own
middle in a box big enough for every orientation, so nothing jumps during the reveal or a drag.

## Accessibility

A screen reader cannot judge the shape: each figure is labelled only with what it is and its number of blocks
("Het voorbeeld: een figuur van 8 blokjes."), so the puzzle itself needs sight. What it can do: the verdict is read
out (aria-live in the panel), the keys answer (1/Z/S, 2/G/M), focus moves to Volgende after an answer, the right
figure can be reached with Tab and turned with the arrow keys, N goes on; focus rings; buttons 52 px and more;
edges 3:1; reduced motion obeyed. Flashes measured on a 390 px phone (cortibo-prod-flash tools): the reveal at
most 2 a second, a fast drag at most 3 (WCAG 2.3.1 allows 3).

## Not claimed

Nothing about the brain, intelligence or age. The words are about the puzzle and the player's own play only.

## Methode en bronnen

On the page, under the end of a series: "Mentale rotatie, zoals in het onderzoek van Shepard en Metzler (1971).
Eigen figuren." The method is referenced; no published figure or item is copied (the figures come from our own
generator, see above).

- Shepard, R. N., & Metzler, J. (1971). Mental rotation of three-dimensional objects. *Science*, 171(3972),
  701–703. https://doi.org/10.1126/science.171.3972.701 (the task: two drawings of cube figures, the same figure
  turned or its mirror image).
- Vandenberg, S. G., & Kuse, A. R. (1978). Mental rotations, a group test of three-dimensional spatial
  visualization. *Perceptual and Motor Skills*, 47(2), 599–604. https://doi.org/10.2466/pms.1978.47.2.599 (the
  figures in the same manner, as a pencil-and-paper task).
- Ganis, G., & Kievit, R. (2015). A new set of three-dimensional shapes for investigating mental rotation
  processes: validation data and stimulus set. *Journal of Open Psychology Data*, 3(1), e3.
  https://doi.org/10.5334/jopd.ai (an open stimulus set, CC BY 4.0; read for the method only, not used).

Nothing on the page claims more than the puzzle: no test, no measurement of the player, no IQ, nothing about the
brain. Progress is kept only when the player turns it on (Voortgang, off by default, this device only; turning it
off forgets it at once).
