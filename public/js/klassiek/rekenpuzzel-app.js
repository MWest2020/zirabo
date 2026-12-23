// Rekenpuzzel page (flag 'rekenpuzzel'): the kakuro kind. Fill the white squares with 1 to 9; every run
// across or down adds up to the sum before it, no digit twice in a run. Pencil marks, undo, hints, the sum
// helper (the sets of digits that can make the chosen run's sum) and an option to show what breaks the
// rules. Sudoku's pad and pencil marks. The grid's shape follows the screen (rekenpuzzel.js shapeFor), and
// the puzzle is made in a worker, then kept with the progress so a reload needs no generator.
import {
  generateRekenpuzzel, fromKept, toKept, shapeFor, REKEN_LEVELS, REKEN_LABELS, conflicts, isSolved, nextHint, helper,
} from './rekenpuzzel.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'rekenpuzzel';
const MAX_UNDO = 500;

const st = {
  ctx: null,
  p: null,
  values: [], // a digit per square (0: empty or a sum square)
  notes: [], // bit masks per square (bit d-1 = pencil mark d)
  sel: -1,
  dir: 'a', // the run of the chosen square the helper and the tint follow: 'a' across, 'd' down
  noteMode: false,
  showErrors: true,
  showHelp: true,
  notice: '', // a line that waits until the next change (a hint, a refusal)
  undo: [],
  hints: 0,
  watch: null,
  done: false,
};

/** The puzzle in a worker (a big grid takes a moment); on the page itself where a worker cannot start. */
function makePuzzle(seed, level, shape) {
  return new Promise((resolve) => {
    let worker;
    const here = () => resolve(generateRekenpuzzel(seed, level, shape));
    try {
      worker = new Worker(new URL('./rekenpuzzel-worker.js', import.meta.url), { type: 'module' });
    } catch {
      here();
      return;
    }
    const timer = setTimeout(() => { worker.terminate(); here(); }, 30000);
    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      if (e.data?.ok) resolve(e.data.puzzle); else here();
    };
    worker.onerror = () => { clearTimeout(timer); worker.terminate(); here(); };
    worker.postMessage({ seed, level, shape });
  });
}

async function boot() {
  const ctx = await startPage({ game: GAME, levels: REKEN_LEVELS, defaultLevel: '8', flag: 'rekenpuzzel' });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, REKEN_LABELS);
  renderMore(ctx);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  // a puzzle begun keeps its grid (also after turning the phone); a new one gets the shape of this screen
  let p = fromKept(saved?.puzzle, ctx.level);
  if (!p) {
    $('status').textContent = tx('De puzzel wordt gemaakt…', 'Building the puzzle…');
    $('app').dataset.making = 'true';
    p = await makePuzzle(ctx.pick.seed, ctx.level, shapeFor(ctx.level, { width: innerWidth, height: innerHeight }));
    delete $('app').dataset.making;
  }
  st.p = p;
  const n = p.w * p.h;
  st.values = new Array(n).fill(0);
  st.notes = new Array(n).fill(0);
  const fresh = !saved?.puzzle || !fromKept(saved.puzzle, ctx.level);
  if (!fresh && Array.isArray(saved.values) && saved.values.length === n) {
    saved.values.forEach((d, i) => { if (p.white[i] && Number.isInteger(d) && d >= 0 && d <= 9) st.values[i] = d; });
    if (Array.isArray(saved.notes) && saved.notes.length === n) {
      saved.notes.forEach((m, i) => { if (p.white[i] && Number.isInteger(m)) st.notes[i] = m & 0x1ff; });
    }
  }
  st.hints = !fresh && Number.isInteger(saved?.hints) ? saved.hints : 0;
  st.showErrors = loadPref('rekenpuzzel:fouten', true) !== false;
  st.showHelp = loadPref(`rekenpuzzel:hulp:${ctx.level}`, ctx.level === '6') === true;
  st.sel = p.white.findIndex((w, i) => w && !st.values[i]);
  if (st.sel < 0) st.sel = p.white.indexOf(true);
  st.watch = stopwatch(fresh ? 0 : Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildGrid();
  buildPad();
  bindKeys();
  persist();
  if (isSolved(p, st.values)) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    render();
    st.watch.start();
  }
  window.addEventListener('pagehide', persist);
}

// ---------- building ----------

const where = (i) => {
  const r = Math.floor(i / st.p.w);
  const c = i % st.p.w;
  return tx(`rij ${r}, kolom ${c}`, `row ${r}, column ${c}`);
};

function buildGrid() {
  const { p } = st;
  const grid = $('grid');
  grid.textContent = '';
  grid.style.setProperty('--w', String(p.w));
  grid.style.setProperty('--h', String(p.h));
  grid.dataset.shape = `${p.rows}x${p.cols}`;
  grid.setAttribute('aria-label', tx(`Rekenpuzzel, ${p.cols} breed en ${p.rows} hoog. Pijltjes verplaatsen, cijfers vullen in, N wisselt het potlood, spatie wisselt tussen rij en kolom.`,
    `Sum Grid, ${p.cols} wide and ${p.rows} high. Arrows move, digits fill in, N toggles the pencil, space switches between row and column.`));
  for (let i = 0; i < p.w * p.h; i++) {
    if (p.white[i]) {
      const cell = h('button', { type: 'button', class: 'rk-c', 'data-i': i, tabindex: '-1' });
      cell.addEventListener('click', () => choose(i));
      grid.append(cell);
      continue;
    }
    const k = p.clues[i];
    const sq = h('div', { class: `rk-k${k.a || k.d ? ' cut' : ''}`, 'data-i': i });
    if (k.d) sq.append(h('span', { class: 'd', 'data-run': p.runD[i + p.w], 'aria-label': tx(`omlaag ${k.d}`, `down ${k.d}`) }, String(k.d)));
    if (k.a) sq.append(h('span', { class: 'a', 'data-run': p.runA[i + 1], 'aria-label': tx(`opzij ${k.a}`, `across ${k.a}`) }, String(k.a)));
    grid.append(sq);
  }
}

function buildPad() {
  const pad = $('pad');
  pad.textContent = '';
  for (let d = 1; d <= 9; d++) pad.append(h('button', { type: 'button', class: 'sd-num', 'data-d': d, onclick: () => input(d) }, String(d)));
  $('noteBtn').addEventListener('click', () => { st.noteMode = !st.noteMode; render(); });
  $('eraseBtn').addEventListener('click', () => erase());
  $('undoBtn').addEventListener('click', () => undo());
  $('hintBtn').addEventListener('click', () => hint());
  $('errBtn').addEventListener('click', () => {
    st.showErrors = !st.showErrors;
    savePref('rekenpuzzel:fouten', st.showErrors);
    st.notice = '';
    render();
  });
  $('helpBtn').addEventListener('click', () => {
    st.showHelp = !st.showHelp;
    savePref(`rekenpuzzel:hulp:${st.ctx.level}`, st.showHelp);
    st.notice = '';
    render();
  });
}

/** The next white square from `i` in a direction (skipping sum squares), or -1. */
function step(i, dr, dc) {
  const { p } = st;
  let r = Math.floor(i / p.w);
  let c = i % p.w;
  for (;;) {
    r += dr;
    c += dc;
    if (r < 1 || c < 1 || r >= p.h || c >= p.w) return -1;
    if (p.white[r * p.w + c]) return r * p.w + c;
  }
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !st.p || st.done) return;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (k in moves) {
      e.preventDefault();
      const next = step(st.sel, ...moves[k]);
      if (next >= 0) {
        st.sel = next;
        st.dir = moves[k][0] ? 'd' : 'a';
      }
      render();
      $('grid').querySelector(`.rk-c[data-i="${st.sel}"]`)?.focus();
      return;
    }
    if (/^[1-9]$/.test(k)) { e.preventDefault(); input(Number(k)); return; }
    if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); erase(); return; }
    if (k === 'n' || k === 'N') { st.noteMode = !st.noteMode; render(); return; }
    if (k === ' ' && e.target?.classList?.contains('rk-c')) { e.preventDefault(); st.dir = st.dir === 'a' ? 'd' : 'a'; render(); }
  });
}

// ---------- editing ----------

/** A tap on a square: choose it; on the chosen one, the helper switches between its row and its column. */
function choose(i) {
  if (i === st.sel) st.dir = st.dir === 'a' ? 'd' : 'a';
  st.sel = i;
  st.notice = '';
  render();
}

function snapshot() {
  st.undo.push({ values: st.values.slice(), notes: st.notes.slice(), sel: st.sel });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
}

function input(d) {
  if (st.done || st.sel < 0) return;
  const { p } = st;
  const i = st.sel;
  snapshot();
  if (st.noteMode) {
    if (st.values[i]) { st.undo.pop(); return; }
    st.notes[i] ^= 1 << (d - 1);
  } else if (st.values[i] === d) {
    st.values[i] = 0; // the same digit again takes it out (undo brings it back)
  } else {
    st.values[i] = d;
    // a placed digit clears that pencil mark from its two runs
    for (const r of [p.runA[i], p.runD[i]]) for (const c of p.runs[r].cells) st.notes[c] &= ~(1 << (d - 1));
  }
  changed();
}

function erase() {
  if (st.done || st.sel < 0) return;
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
  snapshot();
  const was = st.values[next.i];
  st.values[next.i] = next.to;
  if (next.to) st.notes[next.i] = 0;
  st.sel = next.i;
  st.hints += 1;
  changed();
  if (st.done) return;
  st.notice = next.why === 'wrong' ? tx(`Hint: op ${where(next.i)} hoort geen ${was}.`, `Hint: ${was} does not belong in ${where(next.i)}.`)
    : tx(`Hint: op ${where(next.i)} staat een ${next.to}.`, `Hint: ${next.to} goes in ${where(next.i)}.`);
  render();
}

function changed() {
  st.notice = '';
  persist();
  if (isSolved(st.p, st.values)) {
    finish(st.watch.stop(), true);
    return;
  }
  render();
}

// ---------- the line under the board ----------

/** What breaks a rule, in words (only with "Fouten tonen" on), or ''. */
function conflictLine(bad) {
  const { p } = st;
  if (bad.cells.size) return tx('Een cijfer staat twee keer in een rij of kolom (rood).', 'A digit is repeated in a row or column (red).');
  const r = [...bad.runs][0];
  if (r === undefined) return '';
  const run = p.runs[r];
  const total = run.cells.reduce((s, c) => s + st.values[c], 0);
  const full = run.cells.every((c) => st.values[c]);
  const row = run.dir === 'a';
  if (!full) return row ? tx(`Een rij is al ${total}, meer dan ${run.sum}.`, `A row already adds up to ${total}, more than ${run.sum}.`)
    : tx(`Een kolom is al ${total}, meer dan ${run.sum}.`, `A column already adds up to ${total}, more than ${run.sum}.`);
  return row ? tx(`Een rij telt op tot ${total}, niet ${run.sum}.`, `A row adds up to ${total}, not ${run.sum}.`)
    : tx(`Een kolom telt op tot ${total}, niet ${run.sum}.`, `A column adds up to ${total}, not ${run.sum}.`);
}

/** The helper: the chosen run's sum, its length and the sets of digits that can make it. */
function fillHelper(run) {
  const box = $('helper');
  box.textContent = '';
  const { sum, len, sets } = helper(st.p, run, st.values);
  const dirWord = st.p.runs[run].dir === 'a' ? tx('opzij', 'across') : tx('omlaag', 'down');
  box.append(h('span', { class: 'rk-sum' }, String(sum)), h('span', { class: 'rk-in' }, tx(`in ${len}`, `in ${len}`)));
  // as many sets as one line of a phone holds: three of up to three digits, two of four, one longer
  const shown = sets.slice(0, len <= 3 ? 3 : len === 4 ? 2 : 1);
  for (const s of shown) box.append(h('span', { class: 'rk-combo' }, s.join('+')));
  if (sets.length > shown.length) box.append(h('span', { class: 'rk-more' }, `+${sets.length - shown.length}`));
  if (!sets.length) box.append(h('span', { class: 'rk-none' }, tx('kan niet met deze cijfers', 'impossible with these digits')));
  box.setAttribute('aria-label', tx(`${dirWord}: ${sum} in ${len} vakjes: ${sets.map((s) => s.join(' + ')).join(', of ') || 'kan niet met deze cijfers'}`,
    `${dirWord}: ${sum} in ${len} squares: ${sets.map((s) => s.join(' + ')).join(', or ') || 'impossible with these digits'}`));
}

// ---------- drawing ----------

function render() {
  const { p } = st;
  const bad = st.showErrors && !st.done ? conflicts(p, st.values) : { cells: new Set(), runs: new Set() };
  const run = st.sel >= 0 ? (st.dir === 'a' ? p.runA[st.sel] : p.runD[st.sel]) : -1;
  const inRun = new Set(run >= 0 ? p.runs[run].cells : []);
  for (const cell of $('grid').querySelectorAll('.rk-c')) {
    const i = Number(cell.dataset.i);
    const d = st.values[i];
    cell.textContent = '';
    if (d) {
      cell.textContent = String(d);
    } else if (st.notes[i]) {
      const marks = h('span', { class: 'sd-notes', 'aria-hidden': 'true' });
      for (let k = 1; k <= 9; k++) marks.append(h('span', {}, st.notes[i] & (1 << (k - 1)) ? String(k) : ''));
      cell.append(marks);
    }
    const clash = bad.cells.has(i);
    cell.classList.toggle('sel', i === st.sel);
    cell.classList.toggle('run', !st.done && inRun.has(i) && i !== st.sel);
    cell.classList.toggle('conflict', clash);
    const what = d ? String(d) : st.notes[i] ? `${tx('potlood', 'pencil')} ${noteList(st.notes[i])}` : tx('leeg', 'empty');
    cell.setAttribute('aria-label', `${where(i)}: ${what}${clash ? tx(', klopt niet', ', breaks a rule') : ''}`);
    cell.tabIndex = i === st.sel ? 0 : -1;
  }
  for (const s of $('grid').querySelectorAll('.rk-k span[data-run]')) {
    const r = Number(s.dataset.run);
    s.classList.toggle('on', !st.done && r === run);
    s.classList.toggle('bad', bad.runs.has(r));
  }
  $('noteBtn').setAttribute('aria-pressed', String(st.noteMode));
  $('errBtn').setAttribute('aria-pressed', String(st.showErrors));
  $('helpBtn').setAttribute('aria-pressed', String(st.showHelp));
  $('undoBtn').disabled = st.done || !st.undo.length;
  for (const id of ['hintBtn', 'eraseBtn', 'noteBtn', 'helpBtn', 'errBtn']) $(id).disabled = !!st.done;
  $('app').dataset.notes = String(st.noteMode);
  for (const b of $('pad').children) b.disabled = !!st.done;
  if (document.activeElement?.classList?.contains('rk-c')) $('grid').querySelector(`.rk-c[data-i="${st.sel}"]`)?.focus();
  if (st.done) return;
  // the line: a hint or a refusal first, then what breaks a rule, then the helper, else how many are left
  const problem = st.showErrors ? conflictLine(bad) : '';
  const help = st.showHelp && run >= 0 && !st.notice && !problem;
  $('helper').hidden = !help;
  if (help) fillHelper(run);
  const left = p.white.filter((w, i) => w && !st.values[i]).length;
  const text = st.notice || problem || (help ? '' : left ? tx(`Nog ${left} ${left === 1 ? 'vakje' : 'vakjes'}.`, `${left} ${left === 1 ? 'square' : 'squares'} to go.`)
    : tx('Alles is ingevuld, maar er zit nog een fout in.', 'All filled in, but something is still wrong.'));
  status(text);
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
  render();
  $('helper').hidden = true;
  const hints = st.hints ? ` (${st.hints} ${st.hints === 1 ? 'hint' : 'hints'})` : '';
  status(tx(`Opgelost in ${formatTime(ms)}${hints}.`, `Solved in ${formatTime(ms)}${hints}.`));
  bindLevels(ctx, REKEN_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0]] });
}

function status(text) { if ($('status').textContent !== text) $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    puzzle: toKept(st.p), values: st.values, notes: st.notes, hints: st.hints, ms: Math.round(st.watch.value()),
  });
}

boot();
