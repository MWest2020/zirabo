// Trapjes page (flag 'trapjes'): an n×n grid, 1 to n once in every row and column, the signs between
// squares hold (the point of a sign points at the smaller digit). Pencil marks, undo, hints, and an
// option to show what breaks the rules (on by default). Sudoku's page, pad and pencil marks.
import {
  generateTrapjes, TRAPJES_LEVELS, TRAPJES_LABELS, conflicts, isSolved, nextHint, LT, NONE,
} from './trapjes.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'trapjes';
const MAX_UNDO = 500;
const SVGNS = 'http://www.w3.org/2000/svg';

const st = {
  ctx: null,
  p: null, // { n, solution, givens, h, v }
  values: [], // n*n digits, 0 empty
  notes: [], // n*n bit masks (bit d-1 = pencil mark d)
  sel: 0,
  noteMode: false,
  showErrors: true,
  undo: [],
  hints: 0,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: TRAPJES_LEVELS, defaultLevel: '5', flag: 'trapjes' });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, TRAPJES_LABELS);
  renderMore(ctx);
  st.p = generateTrapjes(ctx.pick.seed, ctx.level);
  const { n } = st.p;
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  st.values = st.p.givens.slice();
  st.notes = new Array(n * n).fill(0);
  if (saved && Array.isArray(saved.values) && saved.values.length === n * n) {
    saved.values.forEach((d, i) => { if (!st.p.givens[i] && Number.isInteger(d) && d >= 0 && d <= n) st.values[i] = d; });
    if (Array.isArray(saved.notes) && saved.notes.length === n * n) {
      saved.notes.forEach((m, i) => { if (Number.isInteger(m)) st.notes[i] = m & ((1 << n) - 1); });
    }
  }
  st.hints = Number.isInteger(saved?.hints) ? saved.hints : 0;
  st.showErrors = loadPref('trapjes:fouten', true) !== false;
  st.sel = Math.max(0, st.p.givens.findIndex((d) => !d));
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildGrid();
  buildPad();
  bindKeys();
  render();
  if (isSolved(st.p, st.values)) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    status(progressLine());
  }
  window.addEventListener('pagehide', persist);
}

// ---------- building ----------

/** One chevron, drawn as "<" (the point at the smaller side); the CSS turns it for the other three. */
function chevron() {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 12 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVGNS, 'path');
  path.setAttribute('d', 'M9.5 3L2.5 10l7 7');
  svg.append(path);
  return svg;
}

function buildGrid() {
  const { n } = st.p;
  const grid = $('grid');
  grid.textContent = '';
  grid.dataset.n = String(n);
  grid.setAttribute('aria-label', tx(`Trapjes, ${n} bij ${n}. Pijltjes verplaatsen, cijfers vullen in, N wisselt het potlood.`,
    `Steps, ${n} by ${n}. Arrows move, digits fill in, N toggles the pencil.`));
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const given = !!st.p.givens[i];
    const cell = h('button', {
      type: 'button', class: `tr-c${given ? ' given' : ''}`, 'data-i': i, 'data-r': r, 'data-c': c, tabindex: '-1',
    });
    // the CSP allows no style attributes; the CSSOM places the square
    cell.style.gridArea = `${2 * r + 1} / ${2 * c + 1}`;
    cell.addEventListener('click', () => { st.sel = i; render(); });
    grid.append(cell);
    if (c < n - 1 && st.p.h[r * (n - 1) + c] !== NONE) {
      const k = r * (n - 1) + c;
      const lt = st.p.h[k] === LT;
      const s = h('span', {
        class: `tr-s ${lt ? 'lt' : 'gt'}`, 'data-h': k, role: 'img',
        'aria-label': lt ? tx('kleiner dan', 'less than') : tx('groter dan', 'greater than'),
      });
      s.style.gridArea = `${2 * r + 1} / ${2 * c + 2}`;
      s.append(chevron());
      grid.append(s);
    }
    if (r < n - 1 && st.p.v[r * n + c] !== NONE) {
      const k = r * n + c;
      const lt = st.p.v[k] === LT;
      const s = h('span', {
        class: `tr-s v ${lt ? 'up' : 'dn'}`, 'data-v': k, role: 'img',
        'aria-label': lt ? tx('boven kleiner dan onder', 'top less than bottom') : tx('boven groter dan onder', 'top greater than bottom'),
      });
      s.style.gridArea = `${2 * r + 2} / ${2 * c + 1}`;
      s.append(chevron());
      grid.append(s);
    }
  }
}

function buildPad() {
  const { n } = st.p;
  const pad = $('pad');
  pad.textContent = '';
  pad.dataset.n = String(n);
  for (let d = 1; d <= n; d++) {
    pad.append(h('button', { type: 'button', class: 'sd-num', 'data-d': d, onclick: () => input(d) }, String(d)));
  }
  $('noteBtn').addEventListener('click', () => { st.noteMode = !st.noteMode; render(); });
  $('eraseBtn').addEventListener('click', () => erase());
  $('undoBtn').addEventListener('click', () => undo());
  $('hintBtn').addEventListener('click', () => hint());
  $('errBtn').addEventListener('click', () => {
    st.showErrors = !st.showErrors;
    savePref('trapjes:fouten', st.showErrors);
    render();
    if (!st.done) status(progressLine());
  });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !st.p || st.done) return;
    const { n } = st.p;
    const r = Math.floor(st.sel / n);
    const c = st.sel % n;
    const moves = { ArrowUp: [r > 0, -n], ArrowDown: [r < n - 1, n], ArrowLeft: [c > 0, -1], ArrowRight: [c < n - 1, 1] };
    if (k in moves) {
      e.preventDefault();
      if (moves[k][0]) st.sel += moves[k][1];
      render();
      $('grid').querySelector(`.tr-c[data-i="${st.sel}"]`)?.focus();
      return;
    }
    if (/^[1-9]$/.test(k) && Number(k) <= n) { e.preventDefault(); input(Number(k)); return; }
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
  if (st.p.givens[st.sel]) { status(tx('Dit cijfer staat vast. Kies een leeg vakje.', 'This digit is fixed. Pick an empty square.')); return false; }
  return true;
}

function input(d) {
  if (!editable()) return;
  const { n } = st.p;
  const i = st.sel;
  snapshot();
  if (st.noteMode) {
    if (st.values[i]) { st.undo.pop(); return; }
    st.notes[i] ^= 1 << (d - 1);
  } else if (st.values[i] === d) {
    st.values[i] = 0; // the same digit again takes it out (undo brings it back)
  } else {
    st.values[i] = d;
    // a placed digit clears that pencil mark from its row and column
    const r = Math.floor(i / n);
    const c = i % n;
    for (let k = 0; k < n; k++) {
      st.notes[r * n + k] &= ~(1 << (d - 1));
      st.notes[k * n + c] &= ~(1 << (d - 1));
    }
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

function hint() {
  if (st.done) return;
  const next = nextHint(st.p, st.values, st.sel);
  if (!next) return;
  const { n } = st.p;
  snapshot();
  const was = st.values[next.i];
  st.values[next.i] = next.to;
  if (next.to) st.notes[next.i] = 0;
  st.sel = next.i;
  st.hints += 1;
  changed();
  if (st.done) return; // the hint filled the last square: the result line stays
  const where = tx(`rij ${Math.floor(next.i / n) + 1}, kolom ${(next.i % n) + 1}`, `row ${Math.floor(next.i / n) + 1}, column ${(next.i % n) + 1}`);
  status(next.why === 'wrong' ? tx(`Hint: op ${where} hoort geen ${was}.`, `Hint: ${was} does not belong in ${where}.`)
    : tx(`Hint: op ${where} staat een ${next.to}.`, `Hint: ${next.to} goes in ${where}.`));
}

function changed() {
  render();
  persist();
  if (isSolved(st.p, st.values)) {
    finish(st.watch.stop(), true);
    return;
  }
  status(progressLine());
}

/** The line under the board: what breaks a rule (when shown), else how many squares are left. */
function progressLine() {
  const { n } = st.p;
  const left = st.values.filter((d) => !d).length;
  if (st.showErrors) {
    const bad = conflicts(st.p, st.values);
    const hk = [...bad.h][0];
    const vk = [...bad.v][0];
    if (hk !== undefined) {
      const r = Math.floor(hk / (n - 1));
      const c = hk % (n - 1);
      return signLine(st.values[r * n + c], st.values[r * n + c + 1], st.p.h[hk] === LT);
    }
    if (vk !== undefined) return signLine(st.values[vk], st.values[vk + n], st.p.v[vk] === LT);
    if (bad.cells.size) return tx('Een cijfer staat twee keer in een rij of kolom (rood).', 'A digit appears twice in a row or column (red).');
  }
  if (!left) return tx('Alles is ingevuld, maar er zit nog een fout in.', 'Everything is filled in, but something is still wrong.');
  return tx(`Nog ${left} ${left === 1 ? 'vakje' : 'vakjes'}.`, `${left} ${left === 1 ? 'square' : 'squares'} to go.`);
}

const signLine = (a, b, lt) => (lt ? tx(`${a} is niet kleiner dan ${b}.`, `${a} is not less than ${b}.`)
  : tx(`${a} is niet groter dan ${b}.`, `${a} is not greater than ${b}.`));

// ---------- drawing ----------

function render() {
  const { n } = st.p;
  const bad = st.showErrors && !st.done ? conflicts(st.p, st.values) : { cells: new Set(), h: new Set(), v: new Set() };
  for (const cell of $('grid').querySelectorAll('.tr-c')) {
    const i = Number(cell.dataset.i);
    const d = st.values[i];
    cell.textContent = '';
    if (d) {
      cell.textContent = String(d);
    } else if (st.notes[i]) {
      const marks = h('span', { class: 'sd-notes', 'aria-hidden': 'true' });
      for (let k = 1; k <= n; k++) marks.append(h('span', {}, st.notes[i] & (1 << (k - 1)) ? String(k) : ''));
      cell.append(marks);
    }
    const clash = bad.cells.has(i);
    cell.classList.toggle('sel', i === st.sel);
    cell.classList.toggle('conflict', clash);
    const where = tx(`rij ${Math.floor(i / n) + 1}, kolom ${(i % n) + 1}`, `row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`);
    const what = d ? String(d) : st.notes[i] ? `${tx('potlood', 'pencil')} ${noteList(st.notes[i])}` : tx('leeg', 'empty');
    cell.setAttribute('aria-label', `${where}: ${what}${st.p.givens[i] ? tx(', gegeven', ', given') : ''}${clash ? tx(', klopt niet', ', breaks a rule') : ''}`);
    cell.tabIndex = i === st.sel ? 0 : -1;
  }
  for (const s of $('grid').querySelectorAll('.tr-s')) {
    s.classList.toggle('conflict', s.dataset.h !== undefined ? bad.h.has(Number(s.dataset.h)) : bad.v.has(Number(s.dataset.v)));
  }
  $('noteBtn').setAttribute('aria-pressed', String(st.noteMode));
  $('errBtn').setAttribute('aria-pressed', String(st.showErrors));
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('hintBtn').disabled = st.done;
  $('eraseBtn').disabled = st.done;
  $('app').dataset.notes = String(st.noteMode);
  for (const b of $('pad').children) {
    const d = Number(b.dataset.d);
    b.classList.toggle('used', st.values.filter((v) => v === d).length >= n);
    b.disabled = st.done;
  }
  if (document.activeElement?.classList?.contains('tr-c')) $('grid').querySelector(`.tr-c[data-i="${st.sel}"]`)?.focus();
}

const noteList = (m) => Array.from({ length: 9 }, (_, k) => k + 1).filter((d) => m & (1 << (d - 1))).join(' ');

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  const hints = st.hints ? ` (${st.hints} ${st.hints === 1 ? 'hint' : 'hints'})` : '';
  status(tx(`Opgelost in ${formatTime(ms)}${hints}.`, `Solved in ${formatTime(ms)}${hints}.`));
  render();
  bindLevels(ctx, TRAPJES_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0]] });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { values: st.values, notes: st.notes, hints: st.hints, ms: Math.round(st.watch.value()) });
}

boot();
