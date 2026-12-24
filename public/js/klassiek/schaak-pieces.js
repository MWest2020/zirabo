// Schaak's pieces: Cortibo's own set, drawn from plain shapes (no other set copied). Solid silhouettes with one
// outline and few inner marks, so they read at 40 px squares on a 360 px phone. Every piece stands on the same
// rounded foot; `.pb` is a piece's body (its colour from the CSS: --sk-top, outline --sk-line), `.pd` an inner
// mark in the other tone (--sk-mark). viewBox 0 0 100 100.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } from './schaak.js';

const FOOT = '<rect class="pb" x="22" y="78" width="56" height="13" rx="6.5"/>';

export const SHAPES = Object.freeze({
  [PAWN]: '<circle class="pb" cx="50" cy="32" r="13.5"/><path class="pb" d="M39 50c3-3 19-3 22 0l8 28H31z"/>' + FOOT,
  [ROOK]: '<path class="pb" d="M27 20h10v8h6.5v-8h13v8H63v-8h10v19l-7 6v33H34V45l-7-6z"/><path class="pd" d="M37 47h26"/>' + FOOT,
  [KNIGHT]: '<path class="pb" d="M31 78c0-13 5-21 13-27-6 0-12 3-16 6-5-3-6-10-2-16l14-15 2-12 8 8c17 2 27 16 25 56z"/><circle class="pd pe" cx="47" cy="31" r="3.6"/><path class="pd" d="M58 26c8 6 12 16 12 30"/>' + FOOT,
  [BISHOP]: '<circle class="pb" cx="50" cy="15" r="6"/><path class="pb" d="M50 21c14 9 19 25 11 37l5 20H34l5-20c-8-12-3-28 11-37z"/><path class="pd" d="M45 45l12-12"/>' + FOOT,
  [QUEEN]: '<circle class="pb" cx="24" cy="27" r="6"/><circle class="pb" cx="50" cy="16" r="6"/><circle class="pb" cx="76" cy="27" r="6"/><path class="pb" d="M25 34l13 20 12-30 12 30 13-20-9 44H34z"/><path class="pd" d="M37 64h26"/>' + FOOT,
  [KING]: '<path class="pb" d="M45.5 6h9v8h8v9h-8v9h-9v-9h-8v-9h8z"/><path class="pb" d="M50 34c22-6 34 12 16 44H34C16 46 28 28 50 34z"/><path class="pd" d="M37 64h26"/>' + FOOT,
});

/** A piece as an SVG (kind 1..6, color 1 white or 2 black). */
export function pieceSvg(kind, color, cls = 'sk-pc') {
  return `<svg class="${cls} ${color === 1 ? 'sk-white' : 'sk-black'}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${SHAPES[kind]}</svg>`;
}
