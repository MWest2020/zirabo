// Lichtspoor (flag 'lichtspoor'; Mark, mail 29 Dec 2026, the second slice): a board of calm tiles, a few of them
// light up one by one, and the player taps them again in the same order (Vooruit) or from the last to the first
// (Achterstevoren). The paradigm is the Corsi block-tapping task (Corsi, 1972; standardised by Kessels et al.,
// 2000), backwards after Kessels et al. (2008). The pace (one tile a second) and two tries at a length are the common
// way the task is given, not checked in the full text of Kessels et al. (docs/plans/kijken-lichtspoor.md). Our own
// boards and sequences, no norms and no score for anything but the round itself.
//
// The length grows by one after every right answer; a miss gets a second try at the same length; a second miss
// in a row ends the round (as does the longest length right). The level is the board: Makkelijk 9 tiles from 2,
// Normaal 12 from 3, Moeilijk 16 from 4. Pure functions, no DOM (lichtspoor-app.js draws).
import { makeRng } from './rng.js';

export const LICHT_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const LICHT_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
export const MODES = ['vooruit', 'achteruit'];

/**
 * The board per level: `tiles` on a grid of cols x rows cells (each tile in its own cell, nudged off the grid
 * so the board is irregular, as Corsi's was), the first length and the longest.
 */
export const BOARDS = {
  makkelijk: { tiles: 9, cols: 4, rows: 4, start: 2, max: 9 },
  normaal: { tiles: 12, cols: 4, rows: 4, start: 3, max: 10 },
  moeilijk: { tiles: 16, cols: 5, rows: 5, start: 4, max: 12 },
};

/** A tile's side as a share of its cell, and the most it is nudged off the cell's middle (as a share of the cell). */
export const TILE = 0.72;
export const NUDGE = 0.08;

/**
 * The pace of the show, in ms: a pause before the first tile, then each tile lit for `on` and dark for `off`
 * (one tile a second, the common pace of the task). The light comes and goes in a soft fade (lichtspoor.css), so a
 * tile changes at most once a second each way: far under three flashes a second.
 */
export const PACE = { lead: 800, on: 700, off: 300 };

/**
 * The board of a round: { tiles: [{ x, y, size, cell }], cols, rows } with x, y the tile's middle and size its
 * side, all as shares of the (square) board, listed in reading order (row by row, left to right): tile i is
 * "vakje i + 1". Every row and every column of the grid holds at least one tile, so the board is spread out.
 */
export function makeBoard(seed, level) {
  const b = BOARDS[level] ?? BOARDS.makkelijk;
  const rng = makeRng(`lichtspoor-board:${level}:${seed}`);
  const cells = [];
  for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) cells.push([r, c]);
  for (let attempt = 0; attempt < 500; attempt++) {
    const pick = rng.shuffle(cells).slice(0, b.tiles);
    const rows = new Set(pick.map(([r]) => r));
    const cols = new Set(pick.map(([, c]) => c));
    if (rows.size < b.rows || cols.size < b.cols) continue;
    pick.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const w = 1 / b.cols;
    const hgt = 1 / b.rows;
    const side = TILE * Math.min(w, hgt);
    const nudge = () => ((rng.int(2001) - 1000) / 1000) * NUDGE; // -NUDGE ... NUDGE, in 32-bit steps
    const tiles = pick.map(([r, c]) => ({
      cell: [r, c],
      x: (c + 0.5 + nudge()) * w,
      y: (r + 0.5 + nudge()) * hgt,
      size: side,
    }));
    return { tiles, cols: b.cols, rows: b.rows };
  }
  throw new Error('lichtspoor: no board');
}

/**
 * The tiles of try `trial` (0, 1, ...) of a round in `mode`, `length` long: different tiles, never the same one
 * twice, never simply in reading order or its reverse (a path the eye reads off at once), and never the trail of
 * the try before when it had the same length (a second chance is a new trail, not the one just shown in numbers).
 * Each order has trails of its own, so Achterstevoren after Vooruit on the same board shows none seen before.
 */
export function makeSequence(seed, level, trial, length, mode = 'vooruit', before = null) {
  const b = BOARDS[level] ?? BOARDS.makkelijk;
  const n = Math.min(length, b.tiles);
  const rng = makeRng(`lichtspoor-seq:${level}:${mode}:${seed}:${trial}:${n}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const seq = rng.shuffle([...Array(b.tiles).keys()]).slice(0, n);
    if (n >= 3 && (isRun(seq, 1) || isRun(seq, -1))) continue;
    if (before && before.length === n && before.every((t, i) => seq[i] === t)) continue;
    // two tiles: not the pair just shown either way round
    if (before && n <= 2 && before.length === n && before.every((t) => seq.includes(t))) continue;
    return seq;
  }
  throw new Error('lichtspoor: no sequence');
}

/** True when every step of `seq` goes one tile on in reading order (dir 1) or one back (dir -1). */
function isRun(seq, dir) {
  for (let i = 1; i < seq.length; i++) if (seq[i] - seq[i - 1] !== dir) return false;
  return true;
}

/** The order the player taps: as shown (vooruit), or from the last to the first (achteruit). */
export const expected = (seq, mode) => (mode === 'achteruit' ? [...seq].reverse() : [...seq]);

/** Whether `taps` repeat the sequence in the mode's order. */
export function isRight(seq, mode, taps) {
  const want = expected(seq, mode);
  return taps.length === want.length && want.every((t, i) => taps[i] === t);
}

/** A new round's state: the first length, no miss yet, nothing right yet. */
export const startState = (level) => ({ len: (BOARDS[level] ?? BOARDS.makkelijk).start, miss: 0, best: 0, trials: [], over: false });

/**
 * The state after one answer at `state.len`: right, the length grows by one (the round is over once the longest
 * length is right); wrong, the same length once more, and a second miss in a row ends the round. `best` is the
 * longest length repeated right in this round.
 */
export function advance(state, right, level) {
  const b = BOARDS[level] ?? BOARDS.makkelijk;
  const trials = [...state.trials, { len: state.len, right }];
  if (right) {
    const best = Math.max(state.best, state.len);
    if (state.len >= b.max) return { len: state.len, miss: 0, best, trials, over: true };
    return { len: state.len + 1, miss: 0, best, trials, over: false };
  }
  if (state.miss >= 1) return { len: state.len, miss: 2, best: state.best, trials, over: true };
  return { len: state.len, miss: 1, best: state.best, trials, over: false };
}

/**
 * The trail of try `i` of a round in `mode`, after the answers before it (true/false per try): its length from
 * those answers, and never the same as the try before at the same length.
 */
export function trailAt(seed, level, mode, answers, i) {
  let before = null;
  let state = startState(level);
  for (let k = 0; k <= i; k++) {
    const seq = makeSequence(seed, level, k, state.len, mode, before);
    if (k === i) return seq;
    before = seq;
    state = advance(state, answers[k] === true, level);
  }
  return null;
}

/** Replays the saved answers (true/false per try) from a new round's state: the state they lead to. */
export function replay(level, answers) {
  let s = startState(level);
  for (const a of answers) {
    if (s.over) break;
    s = advance(s, a === true, level);
  }
  return s;
}
