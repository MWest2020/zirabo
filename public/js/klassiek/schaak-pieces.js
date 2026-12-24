// Schaak's pieces: Cortibo's own set, drawn from plain shapes (no other set copied). Each piece is ONE silhouette:
// a ball, a block, a drop, a thimble or a cup grown together with the same rounded foot, all in a single path, so
// the outline (drawn under the fill, CSS paint-order) runs around the whole piece and never through it. One inner
// mark at most: the tower's slit, the drop's slash, the horse's eye, the queen's jewel, the king's band. They read
// at 38 px squares on a 360 px phone and as 17 px minis. `.pb` is the body (its colour from the CSS), `.pd` an
// inner mark in the other tone, `.pe` a filled mark. A gap in a silhouette (the tower's notches) is at least 11
// wide: the outline takes 3.5 from each side. viewBox 0 0 100 100.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } from './schaak.js';

export const SHAPES = Object.freeze({
  [PAWN]: '<path class="pb" d="M35 37a15 15 0 1 1 30 0a15 15 0 1 1-30 0zM41 54h18l9 25H32zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/>',
  [ROOK]: '<path class="pb" d="M28 79V24h7.5v11H46V24h8v11h10.5V24H72v55zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/><path class="pd" d="M50 52v12"/>',
  [KNIGHT]: '<path class="pb" d="M33 79c0-11 4-19 12-25l-12 3c-6 1-10-4-8-9l2-6c1-3 2-4 4-6l17-14 1-13 11 10c13 4 20 22 16 60zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/><circle class="pd pe" cx="46" cy="34" r="4.2"/>',
  [BISHOP]: '<path class="pb" d="M38 79c-5-8-9-16-9-26 0-14 9-27 21-41 12 14 21 27 21 41 0 10-4 18-9 26zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/><path class="pd" d="M44 52l12-12"/>',
  [QUEEN]: '<path class="pb" d="M23 31a6 6 0 1 1 12 0a6 6 0 1 1-12 0zM43.5 20a6.5 6.5 0 1 1 13 0a6.5 6.5 0 1 1-13 0zM65 31a6 6 0 1 1 12 0a6 6 0 1 1-12 0zM28 34l12 16 10-27 10 27 12-16-6 45H34zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/><circle class="pd pe" cx="50" cy="63" r="4.5"/>',
  [KING]: '<path class="pb" d="M48.5 6h3a3 3 0 0 1 3 3v23a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3v-23a3 3 0 0 1 3-3zM39 14h22a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-22a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3zM50 33c18 0 26 9 24 21l-6 25H32l-6-25c-2-12 6-21 24-21zM33.5 77h33a6.5 6.5 0 0 1 6.5 6.5a6.5 6.5 0 0 1-6.5 6.5h-33a6.5 6.5 0 0 1-6.5-6.5a6.5 6.5 0 0 1 6.5-6.5z"/><path class="pd" d="M39 60h22"/>',
});

/** A piece as an SVG (kind 1..6, color 1 white or 2 black). */
export function pieceSvg(kind, color, cls = 'sk-pc') {
  return `<svg class="${cls} ${color === 1 ? 'sk-white' : 'sk-black'}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${SHAPES[kind]}</svg>`;
}
