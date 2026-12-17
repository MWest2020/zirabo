// Sterren page: the puzzle of the day per board size (or a new puzzle), behind the flag `sterren`.
// A tap cycles a square: empty, cross, star. Clashing stars turn red with a ring; with Hulpkruisjes
// on, the squares a star rules out show a small dot (drawn only, never saved as crosses).
import {
  generateSterren, STERREN_LEVELS, STERREN_LABELS, conflicts, isSolved, ruledOut, nextHint, regionColours,
} from './sterren.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'sterren';
const MAX_UNDO = 500;
const EMPTY = 0;
const CROSS = 1;
const STAR = 2;

const st = {
  ctx: null,
  p: null, // { n, regions, solution }
  marks: [],
  sel: 0,
  undo: [],
  hints: 0,
  auto: true,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: STERREN_LEVELS, defaultLevel: '8', flag: 'sterren' });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, STERREN_LABELS);
  renderMore(ctx);
  status('Even een puzzel maken…');
  // a 10×10 board can take a moment on a phone: let the page paint first
  await new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));
  st.p = generateSterren(ctx.pick.seed, ctx.level);
  const { n } = st.p;
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  st.marks = new Array(n * n).fill(EMPTY);
  if (saved && Array.isArray(saved.marks) && saved.marks.length === n * n) {
    saved.marks.forEach((m, i) => { if (m === CROSS || m === STAR) st.marks[i] = m; });
  }
  st.hints = Number.isInteger(saved?.hints) ? saved.hints : 0;
  st.auto = loadPref('sterren:auto', true) !== false;
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildGrid();
  bindTools();
  bindKeys();
  render();
  if (isSolved(st.p, stars())) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    const left = n - stars().length;
    status(left === n ? tx(`${n} sterren te plaatsen.`, `${n} stars to place.`) : progressLine());
  }
  window.addEventListener('pagehide', persist);
}

const stars = () => {
  const { n } = st.p;
  const out = [];
  st.marks.forEach((m, i) => { if (m === STAR) out.push([Math.floor(i / n), i % n]); });
  return out;
};

// ---------- building ----------

function buildGrid() {
  const { n, regions } = st.p;
  const hue = regionColours(n, regions);
  const grid = $('grid');
  grid.textContent = '';
  grid.dataset.n = String(n);
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    const g = regions[r][c];
    // thick lines where the colour changes (the regions read without colour too): drawn once, on
    // the top or left side of the square below or right of the change
    const top = r > 0 && regions[r - 1][c] !== g;
    const left = c > 0 && regions[r][c - 1] !== g;
    // where two thick lines of other squares meet at this square's top-left corner, the corner itself
    // is inked too (else a small notch shows at the step of a region)
    const corner = !top && !left && r > 0 && c > 0
      && (regions[r - 1][c - 1] !== regions[r - 1][c] || regions[r - 1][c - 1] !== regions[r][c - 1]);
    const edge = [top ? 'et' : '', left ? 'el' : '', corner ? 'ec' : ''].filter(Boolean).join(' ');
    const cell = h('button', { type: 'button', class: `st-cell rg${hue[g]} ${edge}`.trim(), 'data-i': i, 'data-r': r, 'data-c': c, tabindex: '-1' });
    cell.addEventListener('click', () => { st.sel = i; cycle(i); });
    grid.append(cell);
  }
}

function bindTools() {
  $('autoBtn').addEventListener('click', () => { st.auto = !st.auto; savePref('sterren:auto', st.auto); render(); });
  $('hintBtn').addEventListener('click', () => hint());
  $('undoBtn').addEventListener('click', () => undo());
  $('clearBtn').addEventListener('click', () => clearAll());
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    // a finished board keeps its keys to the page (scrolling to Nieuwe puzzel)
    if (e.ctrlKey || e.metaKey || e.altKey || !st.p || st.done) return;
    // the board's keys while a square has the focus, or nothing has (a click on a square in Safari
    // does not focus it, and after a click elsewhere on the page the keys should still play); after a
    // tool button (Hint, Ongedaan, ...) all but space and Enter, which stay that button's own
    const t = e.target;
    const onBoard = t?.classList?.contains('st-cell') || t === document.body || t === document.documentElement;
    if (!onBoard && !(t?.closest?.('#tools') && k !== ' ' && k !== 'Enter')) return;
    const { n } = st.p;
    const r = Math.floor(st.sel / n);
    const c = st.sel % n;
    const moves = { ArrowUp: [r > 0, -n], ArrowDown: [r < n - 1, n], ArrowLeft: [c > 0, -1], ArrowRight: [c < n - 1, 1] };
    if (k in moves) {
      e.preventDefault();
      if (moves[k][0]) st.sel += moves[k][1];
      render();
      $('grid').children[st.sel]?.focus();
      return;
    }
    if (k === ' ' || k === 'Enter') { e.preventDefault(); cycle(st.sel); return; }
    if (k === 'x' || k === 'X') { e.preventDefault(); setMark(st.sel, st.marks[st.sel] === CROSS ? EMPTY : CROSS); return; }
    if (k === 's' || k === 'S' || k === '*') { e.preventDefault(); setMark(st.sel, st.marks[st.sel] === STAR ? EMPTY : STAR); return; }
    if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); setMark(st.sel, EMPTY); }
  });
}

// ---------- editing ----------

function snapshot() {
  st.undo.push({ marks: st.marks.slice(), sel: st.sel });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
}

const cycle = (i) => setMark(i, (st.marks[i] + 1) % 3);

function setMark(i, to) {
  if (st.done || st.marks[i] === to) return;
  snapshot();
  st.marks[i] = to;
  st.sel = i;
  changed();
}

function hint() {
  if (st.done) return;
  const next = nextHint(st.p, st.marks);
  if (!next) return;
  snapshot();
  st.marks[next.i] = next.to;
  st.sel = next.i;
  st.hints += 1;
  changed();
  if (st.done) return; // the hint placed the last star: the result line stays
  const { n } = st.p;
  const where = tx(`rij ${Math.floor(next.i / n) + 1}, kolom ${(next.i % n) + 1}`, `row ${Math.floor(next.i / n) + 1}, column ${(next.i % n) + 1}`);
  status(next.why === 'wrong-star' ? tx(`Hint: op ${where} hoort geen ster.`, `Hint: no star belongs at ${where}.`)
    : next.why === 'wrong-cross' ? tx(`Hint: op ${where} hoort geen kruisje.`, `Hint: no cross belongs at ${where}.`)
      : tx(`Hint: op ${where} staat een ster.`, `Hint: a star goes at ${where}.`));
}

function undo() {
  if (st.done || !st.undo.length) return;
  const prev = st.undo.pop();
  st.marks = prev.marks;
  st.sel = prev.sel;
  changed();
}

function clearAll() {
  if (st.done || !st.marks.some(Boolean)) return;
  snapshot();
  st.marks.fill(EMPTY);
  changed();
  status('Het bord is leeg. Ongedaan zet alles terug.');
}

function changed() {
  render();
  persist();
  if (isSolved(st.p, stars())) {
    finish(st.watch.stop(), true);
    return;
  }
  status(progressLine());
}

function progressLine() {
  const s = stars();
  const left = st.p.n - s.length;
  if (conflicts(st.p, s).size) return 'Twee sterren zitten elkaar in de weg (rood).';
  if (left < 0) return tx(`${-left} ${left === -1 ? 'ster' : 'sterren'} te veel.`, `${-left} ${left === -1 ? 'star' : 'stars'} too many.`);
  return tx(`Nog ${left} ${left === 1 ? 'ster' : 'sterren'}.`, `${left} ${left === 1 ? 'star' : 'stars'} to go.`);
}

// ---------- drawing ----------

function render() {
  const { n } = st.p;
  const s = stars();
  const clash = conflicts(st.p, s);
  const cells = $('grid').children;
  for (let i = 0; i < n * n; i++) {
    const cell = cells[i];
    const r = Math.floor(i / n);
    const c = i % n;
    const m = st.marks[i];
    const auto = st.auto && !st.done && m === EMPTY && ruledOut(st.p, s, r, c);
    cell.textContent = m === STAR ? '★' : m === CROSS ? '×' : auto ? '·' : '';
    cell.classList.toggle('star', m === STAR);
    cell.classList.toggle('cross', m === CROSS);
    cell.classList.toggle('auto', auto);
    cell.classList.toggle('sel', i === st.sel);
    const bad = m === STAR && clash.has(`${r},${c}`);
    cell.classList.toggle('conflict', bad);
    const what = m === STAR ? tx('ster', 'star') : m === CROSS ? tx('kruisje', 'cross') : auto ? tx('leeg, kan geen ster', 'empty, no star possible') : tx('leeg', 'empty');
    cell.setAttribute('aria-label', tx(`rij ${r + 1}, kolom ${c + 1}, kleur ${st.p.regions[r][c] + 1}: ${what}${bad ? ', botst' : ''}`,
      `row ${r + 1}, column ${c + 1}, colour ${st.p.regions[r][c] + 1}: ${what}${bad ? ', clashes' : ''}`));
    cell.tabIndex = i === st.sel ? 0 : -1;
  }
  $('autoBtn').setAttribute('aria-pressed', String(st.auto));
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('hintBtn').disabled = st.done;
  $('clearBtn').disabled = st.done || !st.marks.some(Boolean);
}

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
  bindLevels(ctx, STERREN_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0]] });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { marks: st.marks, hints: st.hints, ms: Math.round(st.watch.value()) });
}

boot();
