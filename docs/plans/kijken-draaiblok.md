# Draaiblok: same figure, or its mirror image? (design note, 29 Dec 2026)

Flag `draaiblok` (`preview`), the section Kijken. Mark, mail of 29 Dec 2026: visual puzzles of our own for
Cortibo; the proposal's first slice (Schijn, Patroonraam, Draaiblok). Code: `public/js/klassiek/draaiblok.js`
(pure maths), `draaiblok-app.js`, `public/klassiek/draaiblok/`, `public/css/draaiblok.css`; tests
`tests/unit/draaiblok.test.mjs`, `tests/e2e/draaiblok.spec.mjs`.

## The puzzle

Two figures of blocks side by side (one above the other on an upright phone): left the example, right a
figure turned in space. Is it the same figure, only turned, or its mirror image? Two big answers, **Zelfde** and
**Gespiegeld** (keys 1/Z/S and 2/G/M). Then the verdict in the panel ("Goed! Het was dezelfde figuur, 65°
gedraaid.") and a calm reveal: the right figure turns in 1.2 s onto the example (same), or to its mirror image
across a dashed line (mirror), so the difference can be seen. Afterwards the player may turn the figure by hand
(drag; the arrow keys turn it 15° when it has the focus) and put it back with **Terugzetten**. Under reduced
motion the reveal jumps to its end. A series is six figures (progress dots 1–6 with ✓ and ✗, not colour
alone); the end card says how many were right and at which turns ("Goed bij 45°, 80° en 120°; gemist bij
150°"), nothing else. "Nieuwe puzzel" makes a new series. No clock unless the player turns it on (`kijken.js`);
the tally per level stays on the device.

| Level | Figure | Turn |
|---|---|---|
| Makkelijk (free, endless) | 4 arms, 8–9 cubes | about the upright axis, 40–140° |
| Normaal | 4 arms, 9–10 cubes | about one main axis (upright, across the picture, along the line of sight), 60–180° |
| Moeilijk | 5 arms, 10 cubes | about any axis in space, 60–180° |

At least two of each answer per series, so neither is a safe bet. No three-candidate variant at Moeilijk: two
figures stay readable on a 360 px phone, three would not.

## The figures: ours, and always exactly one right answer

The method is the classic mental-rotation task (Shepard & Metzler 1971): a chain of cubes in straight arms with
right-angle bends. We generate our own figures from the seed; no published stimulus set is used (not the Ganis &
Kievit 2015 shapes either), so there is nothing to credit. Every figure is:

- a self-avoiding chain (each cube one step from the one before; only neighbours along the chain touch, so no
  loops or clumps), arms of 1–4 steps, the two ends at least 2;
- truly 3D: arms along all three axes;
- **chiral**: its canonical form (the least of its 24 cube rotations, moved to the origin) differs from its mirror
  image's. A rotation that maps one set of lattice cubes with arms along all three axes onto another must map the
  axes onto the axes, so the 24 are all the rotations there are: no turn at all makes a figure its mirror image.

The right figure is the example (same) or its mirror image (x → −x), shown turned by a proper rotation. So it is
the same figure or the mirror image, never both: one right answer, checked in the unit test from the cube sets
themselves (not from the stored key), for 1,800 items, and by brute force over the 24 rotations for 1,800 figures.
About 60 different figures on Makkelijk, 140 on Normaal and 250 on Moeilijk, each in two hands and 24 positions.

## Drawing

An orthographic three-quarter view (turned 32°, tilted 24°: not exactly isometric, so no edges coincide), the
faces turned towards the viewer whose neighbour cell is empty, far cubes first (for equal cubes on one grid seen
orthographically the depth of their centres is a correct painter's order). Three tones of the game's colour from
a light at the upper left, every edge drawn (the shape never rests on colour alone): light theme surface / 38% /
72% of the accent with the accent ink as edges; dark theme the accent ink / 80% / 50% with the background as
edges. A view is used only if it reads clearly: no arm's picture shorter than half its length (pointing at the
viewer) and every cube showing at least 0.2 square units (a raster of the faces). The figure turns about its own
middle in a box big enough for every orientation, so nothing jumps during the reveal or a drag.

## Accessibility

Each figure has a label ("Het voorbeeld: een figuur van 8 blokjes."); the verdict is read out (aria-live in the
panel); keys answer; the figure takes the focus after the answer and turns with the arrow keys; focus rings;
buttons 52 px and more; AA contrast; reduced motion obeyed; nothing flashes (the reveal is one slow turn, no
blink, no change of brightness over the page).

## Not claimed

Nothing about the brain, intelligence or age. The words are about the puzzle and the player's own play only.
