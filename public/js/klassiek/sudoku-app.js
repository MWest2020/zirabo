// Sudoku page: the puzzle of the day per level (or an extra seed), with pencil marks, undo and
// clashes shown in red. The solution is checked against the generator's unique solution.
import {
  generateSudoku, SUDOKU_LEVELS, SUDOKU_LABELS, conflicts, isSolved, PEERS, rowOf, colOf, boxOf,
} from './sudoku.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'sudoku';
const MAX_UNDO = 500;

const st = {
  ctx: null,
  gen: null, // { puzzle, solution }
  values: [], // 81 numbers, 0 empty
  notes: [], // 81 bit masks (bit d-1 = pencil mark d)
  sel: 0,
  noteMode: false,
  undo: [],
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: SUDOKU_LEVELS, defaultLevel: 'normaal' });
  if (!ctx) return;
  st.ctx = ctx;
  st.gen = generateSudoku(ctx.pick.seed, ctx.level);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, SUDOKU_LABELS);
  renderMore(ctx);

  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  st.values = st.gen.puzzle.slice();
  st.notes = new Array(81).fill(0);
  if (saved && Array.isArray(saved.values) && saved.values.length === 81) {
    saved.values.forEach((d, i) => { if (!st.gen.puzzle[i] && Number.isInteger(d) && d >= 0 && d <= 9) st.values[i] = d; });
    if (Array.isArray(saved.notes) && saved.notes.length === 81) {
      saved.notes.forEach((m, i) => { if (Number.isInteger(m)) st.notes[i] = m & 0x1ff; });
    }
  }
  st.sel = st.gen.puzzle.findIndex((d) => !d);
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildGrid();
  buildPad();
  bindKeys();
  render();
  if (isSolved(st.values, st.gen.puzzle)) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    // KISS: how to play is on the card; the line only counts
    status(ctx.kiss ? tx(`Nog ${st.values.filter((v) => !v).length} vakjes.`, `${st.values.filter((v) => !v).length} squares to go.`)
      : tx(`${st.gen.givens} cijfers gegeven. Tik een vakje en kies een cijfer.`, `${st.gen.givens} digits given. Tap a square and pick a digit.`));
  }
  window.addEventListener('pagehide', persist);
}

// ---------- building ----------

function buildGrid() {
  const grid = $('grid');
  grid.textContent = '';
  for (let i = 0; i < 81; i++) {
    const given = !!st.gen.puzzle[i];
    const cell = h('button', {
      type: 'button',
      class: `sd-cell${given ? ' given' : ''}`,
      'data-i': i,
      'data-r': rowOf(i),
      'data-c': colOf(i),
      tabindex: '-1',
    });
    cell.addEventListener('click', () => { st.sel = i; render(); });
    grid.append(cell);
  }
}

function buildPad() {
  const pad = $('pad');
  pad.textContent = '';
  for (let d = 1; d <= 9; d++) {
    pad.append(h('button', { type: 'button', class: 'sd-num', 'data-d': d, onclick: () => input(d) }, String(d)));
  }
  $('noteBtn').addEventListener('click', () => { st.noteMode = !st.noteMode; render(); });
  $('eraseBtn').addEventListener('click', () => erase());
  $('undoBtn').addEventListener('click', () => undo());
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
    if (k in moves) {
      e.preventDefault();
      const r = rowOf(st.sel); const c = colOf(st.sel);
      if (k === 'ArrowUp' && r > 0) st.sel -= 9;
      if (k === 'ArrowDown' && r < 8) st.sel += 9;
      if (k === 'ArrowLeft' && c > 0) st.sel -= 1;
      if (k === 'ArrowRight' && c < 8) st.sel += 1;
      render();
      return;
    }
    if (/^[1-9]$/.test(k)) { e.preventDefault(); input(Number(k)); return; }
    if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); erase(); return; }
    if (k === 'n' || k === 'N') { st.noteMode = !st.noteMode; render(); }
  });
}

// ---------- editing ----------

function snapshot() {
  st.undo.push({ values: st.values.slice(), notes: st.notes.slice(), sel: st.sel });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
}

function editable() {
  if (st.done || st.sel < 0) return false;
  // a given square: say so instead of doing nothing (the pad and the keys seemed dead)
  if (st.gen.puzzle[st.sel]) { status(tx('Dit cijfer staat vast. Kies een leeg vakje.', 'This digit is fixed. Pick an empty square.')); return false; }
  return true;
}

function input(d) {
  if (!editable()) return;
  const i = st.sel;
  snapshot();
  if (st.noteMode) {
    if (st.values[i]) { st.undo.pop(); return; }
    st.notes[i] ^= 1 << (d - 1);
  } else if (st.values[i] === d) {
    // the same digit again takes it out, as a pencil mark does (undo brings it back)
    st.values[i] = 0;
  } else {
    st.values[i] = d;
    // A placed digit clears that pencil mark from the cell's row, column and box.
    for (const j of PEERS[i]) st.notes[j] &= ~(1 << (d - 1));
  }
  changed();
}

function erase() {
  if (!editable()) return;
  const i = st.sel;
  if (!st.values[i] && !st.notes[i]) return;
  snapshot();
  if (st.values[i]) st.values[i] = 0; else st.notes[i] = 0;
  changed();
}

function undo() {
  if (st.done || !st.undo.length) return;
  const prev = st.undo.pop();
  st.values = prev.values;
  st.notes = prev.notes;
  st.sel = prev.sel;
  changed();
}

function changed() {
  render();
  persist();
  if (st.values.every(Boolean)) {
    if (isSolved(st.values, st.gen.puzzle) && st.values.every((d, i) => d === st.gen.solution[i])) {
      finish(st.watch.stop(), true);
    } else {
      status('Alles is ingevuld, maar er zit nog een fout in.');
    }
  } else {
    const left = st.values.filter((d) => !d).length;
    status(tx(`Nog ${left} ${left === 1 ? 'vakje' : 'vakjes'}.`, `${left} ${left === 1 ? 'square' : 'squares'} to go.`));
  }
}

// ---------- drawing ----------

function render() {
  const clash = conflicts(st.values);
  const selVal = st.values[st.sel] || 0;
  const cells = $('grid').children;
  for (let i = 0; i < 81; i++) {
    const cell = cells[i];
    const d = st.values[i];
    cell.textContent = '';
    if (d) {
      cell.textContent = String(d);
    } else if (st.notes[i]) {
      const marks = h('span', { class: 'sd-notes', 'aria-hidden': 'true' });
      for (let n = 1; n <= 9; n++) marks.append(h('span', {}, st.notes[i] & (1 << (n - 1)) ? String(n) : ''));
      cell.append(marks);
    }
    const peer = st.sel >= 0 && i !== st.sel && (rowOf(i) === rowOf(st.sel) || colOf(i) === colOf(st.sel) || boxOf(i) === boxOf(st.sel));
    cell.classList.toggle('sel', i === st.sel);
    cell.classList.toggle('peer', peer);
    cell.classList.toggle('same', !!selVal && d === selVal && i !== st.sel);
    cell.classList.toggle('conflict', clash.has(i));
    const where = tx(`rij ${rowOf(i) + 1}, kolom ${colOf(i) + 1}`, `row ${rowOf(i) + 1}, column ${colOf(i) + 1}`);
    const what = d ? String(d) : st.notes[i] ? `${tx('notities', 'notes')} ${noteList(st.notes[i])}` : tx('leeg', 'empty');
    cell.setAttribute('aria-label', `${where}: ${what}${st.gen.puzzle[i] ? tx(', gegeven', ', given') : ''}${clash.has(i) ? tx(', botst', ', clashes') : ''}`);
    cell.tabIndex = i === st.sel ? 0 : -1;
  }
  $('noteBtn').setAttribute('aria-pressed', String(st.noteMode));
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('app').dataset.notes = String(st.noteMode);
  // Digits that are on the board nine times are done.
  for (const b of $('pad').children) {
    const d = Number(b.dataset.d);
    b.classList.toggle('used', st.values.filter((v) => v === d).length >= 9);
  }
  if (document.activeElement?.classList?.contains('sd-cell')) cells[st.sel]?.focus();
}

const noteList = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => m & (1 << (n - 1))).join(' ');

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  status(tx(`Opgelost in ${formatTime(ms)}.`, `Solved in ${formatTime(ms)}.`));
  render();
  bindLevels(ctx, SUDOKU_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Tijd', 'Time'), formatTime(ms)]] });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.gen) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { values: st.values, notes: st.notes, ms: Math.round(st.watch.value()) });
}

boot();
