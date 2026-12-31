# Inlegwerk: a packing puzzle of hexagons

Mark, mail 30 Dec 2026, with a photo of a physical puzzle: two pieces lie there, work all the others in until it is
complete; hexagons are fine, the principle is the same. Flag `inlegwerk`, `'on'` since 31 Dec 2026 (Mark, mail
31 Dec: "Inleg live"; the apps with 1.7.0).

**A concept, not a copy.** Packing pieces of joined cells into a board is an old, general idea. The board, the piece set, the
colours, the name and every puzzle are our own; the product in the photo is not named or imitated anywhere.

## Name

Inlegwerk (inlaid wood or stone): en *Inlay*, de *Intarsie*, fr *Marqueterie*, es *Taracea*.

## The set

One rule: every group of two to four hexagons that is its own mirror image (one of two, three of three, four of four), and
four such groups of five: twelve pieces, 47 cells. Because each piece equals its mirror image, turning is enough; there
is no flip button to explain. The unit test checks the rule.

## One dial

| Level | Board (rows) | Cells | Pieces to place | Lie there |
|---|---|---|---|---|
| Makkelijk (free, endless) | 4-5-6-5-4 | 24 | 4 | 2 or 3 |
| Normaal (full version) | 4-5-6-7-6-5-4 | 37 | 7 | 2 or 3 |
| Moeilijk (full version) | 5-6-7-8-7-6-5 | 44 | 8 | 3 |

## Making a puzzle

Seeded, on the device: pick pieces that add up to the board, fill the board with a random search, take all but a few off
again, and keep that start only when the solver finds exactly one way to finish it. A few milliseconds on a laptop (28 ms
at worst over 400 Moeilijk seeds), so no worker. With nine to place on 44 cells only about 1 in 100 starts had one
solution and making one took up to half a second; with eight it is quick.

One solution also makes the hint honest: a laid piece that is not in the solution is pointed out first; otherwise the
hint shows where one piece goes (the picked one, else the biggest).

## Playing

- **Drag** a piece; a shade shows where it lands and it snaps within three quarters of a cell. Under a finger the piece
  hangs above it, in sight (and comes down to it at the table's foot, so the bottom row stays in reach). R turns it on the way.
- **Tap** (no dragging needed): tap picks, tap again or the button turns, a tap on a cell lays it there. A laid piece
  tapped goes back to the tray.
- **Keys**: arrows choose a piece, Enter picks, arrows move it over the board, R (Shift+R back) turns, Enter lays, Escape
  puts it back, Delete takes a laid piece off, Ctrl+Z undoes. A screen reader hears the piece, the place and whether it fits.
- No clock unless asked; the tally and Groei only with Voortgang. A reload keeps the game.
