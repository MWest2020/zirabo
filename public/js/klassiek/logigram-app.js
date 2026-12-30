// Logigram page (flag 'logigram'): the classic cross grid of ✗ and ✓, the clues beside or under it.
// A tap goes empty → ✗ → ✓ → empty; a ✓ crosses out the rest of its row and column by itself (Auto-✗,
// a switch kept on this device). A clue can be struck through. Undo; a gentle check that only says
// whether something is wrong; a hint that gives the next logical step and the clue it comes from.
// A wide screen shows the whole grid; where the squares would get too small (a phone, the bigger
// puzzles) one block at a time, with a small map of the blocks in the grid's corner.
import {
  generateLogigram, LOGIGRAM_LEVELS, LOGIGRAM_LABELS, SHAPE, cellIndex, nextHint, isSolved, wrongMarks,
  clueText, stepText, wrongText, intro, catLabel, itemLabel, themeTitle, stateSize, cellAt,
  EMPTY, CROSS, TICK, AUTO, YES, solutionState,
} from './logigram.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, SHORT_LANDSCAPE } from './shell.js';
import { tx, lang } from './lang.js';
import { showEnd } from './endcard.js';
import { record } from './groei.js';

const GAME = 'logigram';
const MAX_UNDO = 400;
const WIDE = '(min-width: 960px) and (min-aspect-ratio: 5/4)';
// the smallest square worth showing the whole grid with: a finger needs more than a mouse
const MIN_FULL = () => (matchMedia('(pointer: fine)').matches ? 26 : 30);

const SVG = {
  [CROSS]: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  [AUTO]: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  [TICK]: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

const st = {
  ctx: null,
  p: null,
  sol: null,
  marks: null, // Int8Array: EMPTY, CROSS, TICK, AUTO per square (logigram.js state order)
  struck: new Set(), // clues struck through
  undo: [],
  hints: 0,
  checks: 0,
  auto: true,
  watch: null,
  done: false,
  view: 'full', // 'full' (every block) or 'block' (one block, with the map)
  block: 0, // the block shown in the block view (index in shownBlocks())
  sel: { h: 0, r: 0, g: 0, c: 0 }, // the chosen square: row group h, row r, column group g, column c
  flash: new Set(), // squares the last hint touched
  src: new Set(), // the marks a hint's step stands on (A is B, B is not C)
  hinted: -1, // the clue the last hint used
  sheet: false, // the clues drawn up over the grid (a phone upright, a tablet upright); kept on this device
  lift: 0, // px the grid's rows are moved up so the chosen square stays above the drawn-up clues
  swiped: 0, // when the handle was last swiped (its click then does nothing)
};

/** The puzzle in a worker (a big grid takes a moment); on the page itself where a worker cannot start. */
function makePuzzle(seed, level) {
  if (SHAPE[level].k * SHAPE[level].n <= 16) return Promise.resolve(generateLogigram(seed, level));
  return new Promise((resolve) => {
    let worker;
    const here = () => resolve(generateLogigram(seed, level));
    try {
      worker = new Worker(new URL('./logigram-worker.js', import.meta.url), { type: 'module' });
    } catch {
      here();
      return;
    }
    const timer = setTimeout(() => { worker.terminate(); here(); }, 20000);
    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      if (e.data?.ok) resolve(e.data.puzzle); else here();
    };
    worker.onerror = () => { clearTimeout(timer); worker.terminate(); here(); };
    worker.postMessage({ seed, level });
  });
}

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LOGIGRAM_LEVELS, defaultLevel: '4x4', flag: 'logigram' });
  if (!ctx) return;
  st.ctx = ctx;
  // where the clues stand, before the puzzle is made (the wide and side rules hang on it)
  $('app').dataset.dock = dockMode();
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LOGIGRAM_LABELS);
  renderMore(ctx);
  $('status').textContent = tx('De puzzel wordt gemaakt…', 'Making the puzzle…');
  st.p = await makePuzzle(ctx.pick.seed, ctx.level);
  st.sol = solutionState(st.p);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  st.marks = new Int8Array(stateSize(st.p));
  // a kept game only for the same puzzle (the generator may have changed since)
  if (saved && saved.id === st.p.id && typeof saved.marks === 'string' && saved.marks.length === st.marks.length) {
    for (let x = 0; x < st.marks.length; x++) {
      const v = Number(saved.marks[x]);
      st.marks[x] = v >= EMPTY && v <= AUTO ? v : EMPTY;
    }
    if (Array.isArray(saved.struck)) for (const q of saved.struck) if (Number.isInteger(q) && q >= 0 && q < st.p.clues.length) st.struck.add(q);
  }
  st.hints = Number.isInteger(saved?.hints) && saved.id === st.p.id ? saved.hints : 0;
  st.checks = Number.isInteger(saved?.checks) && saved.id === st.p.id ? saved.checks : 0;
  st.auto = loadPref('logigram:auto', true) !== false;
  st.watch = stopwatch(saved?.id === st.p.id ? Number(saved?.ms) || 0 : 0, (ms) => { $('timer').textContent = formatTime(ms); });
  $('app').dataset.k = String(st.p.k);
  $('app').dataset.n = String(st.p.n);
  buildClues();
  bindTools();
  bindSheet();
  bindKeys();
  layout();
  new ResizeObserver(() => layout()).observe(document.querySelector('main'));
  new ResizeObserver(() => fitClues()).observe($('dock'));
  // the labels measured again once the web font is in (it can be wider than the fallback)
  document.fonts?.ready.then(() => { st.room = null; layout(); });
  matchMedia(WIDE).addEventListener?.('change', () => layout());
  if (isSolved(st.p, st.marks, st.sol)) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    status(progressLine());
  }
  window.addEventListener('pagehide', persist);
}

// ---------- the grid's shape ----------
// Column groups: categories 1 .. k-1. Row groups: category 0, then k-1 down to 2. Row group h and
// column group g share a block when h + g <= k - 2: together every pair of categories once.

const colCat = (g) => g + 1;
const rowCat = (hh) => (hh === 0 ? 0 : st.p.k - hh);
const hasBlock = (hh, g) => hh + g <= st.p.k - 2;
/** Every block of the grid as [h, g], row by row (the map's order). */
function allBlocks() {
  const out = [];
  for (let hh = 0; hh < st.p.k - 1; hh++) for (let g = 0; g < st.p.k - 1; g++) if (hasBlock(hh, g)) out.push([hh, g]);
  return out;
}
const xOf = (hh, r, g, c) => cellIndex(st.p, rowCat(hh), r, colCat(g), c);
/** A square's place in the grid ([h, r, g, c]) from its state index. */
function placeOf(x) {
  const { c1, i, c2, j } = cellAt(st.p, x);
  for (const [hh, g] of allBlocks()) {
    if (rowCat(hh) === c1 && colCat(g) === c2) return { h: hh, r: i, g, c: j };
    if (rowCat(hh) === c2 && colCat(g) === c1) return { h: hh, r: j, g, c: i };
  }
  return null;
}
const blockOf = (sel) => allBlocks().findIndex(([hh, g]) => hh === sel.h && g === sel.g);

const L = () => lang();
const itemName = (c, i) => (c === 0 ? itemLabel(st.p, c, i, L()) : `${catLabel(st.p, c, L())} ${itemLabel(st.p, c, i, L())}`);

// ---------- drawing the grid ----------

/** Lays the grid out for the room there is: the whole grid, or one block at a time. */
function layout() {
  if (!st.p) return;
  const hadFocus = !!document.activeElement?.classList?.contains('lg-c');
  const main = document.querySelector('main');
  const panel = document.querySelector('.kl-panel');
  const pp = parseFloat(getComputedStyle(panel).paddingLeft) || 12;
  const wide = matchMedia(WIDE).matches;
  const side = matchMedia(SHORT_LANDSCAPE).matches;
  const W = Math.max(160, main.clientWidth - 2 * pp - 2);
  // on a phone held upright the grid shares the height with the clues
  // upright: the room the other rows leave, with two lines for a hint (a longer one scrolls in its card or takes from the clues) and a clue box of
  // at least 120 px kept free; at most 62 % of the height, so the clues keep a fair share
  const app = $('app');
  const clues = $('dock');
  const line = $('status');
  const hintRoom = Math.max(line.offsetHeight, parseFloat(getComputedStyle(line).fontSize) * 2.8 || 42);
  const others = app.scrollHeight - main.offsetHeight - clues.offsetHeight - line.offsetHeight + hintRoom;
  const H = wide || side ? Math.max(160, main.clientHeight - 2 * pp - 6)
    : Math.max(200, Math.min(app.clientHeight - others - 120, innerHeight * 0.62) - 2 * pp - 6);
  // the same room as last time (the board's own size change woke the observer): nothing to do
  const key = `${W}x${H}:${wide}:${side}:${lang()}`;
  if (key === st.room && $('board').childElementCount) return;
  st.room = key;
  const { k, n } = st.p;
  // the whole grid first: its labels' room measured, then the squares that fit
  build('full');
  const room = labelRoom();
  const full = Math.floor(Math.min((W - room.w) / ((k - 1) * n), (H - room.h) / ((k - 1) * n)) - 0.5);
  $('board').dataset.debug = `${W} ${H} ${room.w} ${room.h} ${full}`;
  if (full >= MIN_FULL()) {
    size(Math.min(full, 54));
    st.view = 'full';
  } else {
    st.view = 'block';
    // the block of the chosen square: keys and Tab act on what is on screen
    const bi = blockOf(st.sel);
    st.block = bi >= 0 ? bi : 0;
    if (bi < 0) { const [bh, bg] = allBlocks()[0]; st.sel = { h: bh, r: 0, g: bg, c: 0 }; }
    build('block');
    const r = labelRoom();
    size(Math.max(28, Math.floor(Math.min((W - r.w) / n, (H - r.h) / n, 64) - 0.5)));
  }
  $('app').dataset.view = st.view;
  render();
  fitClues();
  if (hadFocus) focusSel();
}

/** The room the labels take: the row labels' width and the column labels' height, with their groups. */
function labelRoom() {
  const board = $('board');
  let w = 0;
  let hh = 0;
  for (const el of board.querySelectorAll('.lg-rows')) w = Math.max(w, el.getBoundingClientRect().width);
  for (const el of board.querySelectorAll('.lg-cols')) hh = Math.max(hh, el.getBoundingClientRect().height);
  const gw = board.querySelector('.lg-rgroup')?.getBoundingClientRect().width ?? 0;
  const gh = board.querySelector('.lg-cgroup')?.getBoundingClientRect().height ?? 0;
  // every block's frame (2px a side)
  const frames = st.view === 'full' ? 4 * (st.p.k - 1) : 4;
  // the corner (the block map and its caption) may stand taller or wider than the labels
  const corner = board.querySelector('.lg-corner');
  const cw = corner ? corner.scrollWidth : 0;
  const ch = corner ? corner.scrollHeight : 0;
  return { w: Math.max(w + gw, cw) + frames + 4, h: Math.max(hh + gh, ch) + frames + 4 };
}

function size(cell) {
  const board = $('board');
  board.style.setProperty('--cell', `${cell}px`);
  board.style.setProperty('--n', String(st.p.n));
}

/** Builds the grid's elements: the whole grid ('full') or the shown block with the map ('block'). */
function build(view) {
  st.view = view;
  const { k, n } = st.p;
  const board = $('board');
  board.textContent = '';
  board.dataset.view = view;
  const rowsShown = view === 'full' ? [...Array(k - 1).keys()] : [allBlocks()[st.block][0]];
  const colsShown = view === 'full' ? [...Array(k - 1).keys()] : [allBlocks()[st.block][1]];
  board.style.setProperty('--groups', String(colsShown.length));
  board.style.setProperty('--rgroups', String(rowsShown.length));
  board.setAttribute('aria-label', tx(
    `Logigram, ${themeTitle(st.p, 'nl').toLowerCase()}. Pijltjes verplaatsen; spatie of Enter: leeg, kruisje, vinkje; X: kruisje, V: vinkje, Delete: leeg.${view === 'block' ? ' Page Up en Page Down: ander blok.' : ''}`,
    `Logic grid, ${themeTitle(st.p, 'en').toLowerCase()}. Arrows move; Space or Enter: empty, cross, tick; X: cross, V: tick, Delete: empty.${view === 'block' ? ' Page Up and Page Down: another block.' : ''}`));
  // the corner: in the block view the map of the blocks
  const corner = h('div', { class: 'lg-corner' });
  corner.style.gridArea = '1 / 1 / 3 / 3';
  if (view === 'block') {
    const [bh, bg] = allBlocks()[st.block];
    corner.append(buildMap(), h('span', { class: 'lg-mapcap', 'aria-hidden': 'true' }, `${catLabel(st.p, rowCat(bh), L())} × ${catLabel(st.p, colCat(bg), L())}`));
  }
  board.append(corner);
  colsShown.forEach((g, gi) => {
    const c = colCat(g);
    const head = h('div', { class: 'lg-cgroup' }, catLabel(st.p, c, L()));
    head.style.gridArea = `1 / ${gi + 3}`;
    const labels = h('div', { class: 'lg-cols', 'aria-hidden': 'true' },
      ...Array.from({ length: n }, (_, i) => h('span', { class: 'lg-cl', 'data-g': g, 'data-c': i }, h('span', {}, itemLabel(st.p, c, i, L())))));
    labels.style.gridArea = `2 / ${gi + 3}`;
    board.append(head, labels);
  });
  rowsShown.forEach((hh, hi) => {
    const c = rowCat(hh);
    const head = h('div', { class: 'lg-rgroup' }, h('span', {}, catLabel(st.p, c, L())));
    head.style.gridArea = `${hi + 3} / 1`;
    const labels = h('div', { class: 'lg-rows', 'aria-hidden': 'true' },
      ...Array.from({ length: n }, (_, i) => h('span', { class: 'lg-rl', 'data-h': hh, 'data-r': i }, itemLabel(st.p, c, i, L()))));
    labels.style.gridArea = `${hi + 3} / 2`;
    board.append(head, labels);
    colsShown.forEach((g, gi) => {
      if (!hasBlock(hh, g)) return;
      const block = h('div', { class: 'lg-block', 'data-h': hh, 'data-g': g });
      block.style.gridArea = `${hi + 3} / ${gi + 3}`;
      for (let r = 0; r < n; r++) {
        for (let cc = 0; cc < n; cc++) {
          const x = xOf(hh, r, g, cc);
          const b = h('button', { type: 'button', class: 'lg-c', 'data-x': x, 'data-h': hh, 'data-r': r, 'data-g': g, 'data-c': cc, tabindex: '-1' });
          b.addEventListener('click', () => {
            st.sel = { h: hh, r, g, c: cc };
            cycle(x);
          });
          block.append(b);
        }
      }
      board.append(block);
    });
  });
}

/** The map of the blocks (block view): one small square per block, in the grid's staircase. */
function buildMap() {
  const { k } = st.p;
  const map = h('div', { class: 'lg-map', role: 'group', 'aria-label': tx('Blokken', 'Blocks') });
  map.style.setProperty('--m', String(k - 1));
  allBlocks().forEach(([hh, g], bi) => {
    const name = `${catLabel(st.p, rowCat(hh), L())} × ${catLabel(st.p, colCat(g), L())}`;
    const b = h('button', { type: 'button', class: 'lg-mb', 'data-b': bi, 'aria-label': name, title: name });
    b.style.gridArea = `${hh + 1} / ${g + 1}`;
    b.addEventListener('click', () => showBlock(bi, true));
    map.append(b);
  });
  return map;
}

function showBlock(bi, focusMap = false) {
  if (st.view !== 'block' || bi === st.block) return;
  const hadFocus = !!document.activeElement?.classList?.contains('lg-c');
  st.block = bi;
  const [hh, g] = allBlocks()[bi];
  st.sel = { h: hh, r: Math.min(st.sel.r, st.p.n - 1), g, c: Math.min(st.sel.c, st.p.n - 1) };
  const cell = $('board').style.getPropertyValue('--cell');
  build('block');
  $('board').style.setProperty('--cell', cell);
  $('board').style.setProperty('--n', String(st.p.n));
  render();
  fitClues(); // another block, other column names: the drawn-up clues measured again
  if (focusMap) $('board').querySelector(`.lg-mb[data-b="${bi}"]`)?.focus();
  else if (hadFocus) focusSel();
}

function render() {
  if (!st.p) return;
  const board = $('board');
  const { n } = st.p;
  const nn = n * n;
  for (const b of board.querySelectorAll('.lg-c')) {
    const x = Number(b.dataset.x);
    const v = st.marks[x];
    if (b.dataset.v !== String(v)) {
      b.dataset.v = String(v);
      b.innerHTML = SVG[v] ?? '';
    }
    const hh = Number(b.dataset.h);
    const r = Number(b.dataset.r);
    const g = Number(b.dataset.g);
    const c = Number(b.dataset.c);
    const sel = st.sel.h === hh && st.sel.r === r && st.sel.g === g && st.sel.c === c;
    b.classList.toggle('sel', sel);
    b.classList.toggle('hinted', st.flash.has(x));
    b.classList.toggle('src', st.src.has(x));
    b.tabIndex = sel ? 0 : -1;
    const what = v === TICK ? tx('ja, vinkje', 'yes, tick') : v === EMPTY ? tx('leeg', 'empty') : tx('nee, kruisje', 'no, cross');
    b.setAttribute('aria-label', `${itemName(rowCat(hh), r)}, ${itemName(colCat(g), c)}: ${what}`);
    b.setAttribute('aria-disabled', String(st.done));
  }
  // the chosen square's row and column labels light up
  for (const el of board.querySelectorAll('.lg-rl')) el.classList.toggle('on', Number(el.dataset.h) === st.sel.h && Number(el.dataset.r) === st.sel.r);
  for (const el of board.querySelectorAll('.lg-cl')) el.classList.toggle('on', Number(el.dataset.g) === st.sel.g && Number(el.dataset.c) === st.sel.c);
  // the map: the shown block, and how far each block is
  for (const b of board.querySelectorAll('.lg-mb')) {
    const bi = Number(b.dataset.b);
    const [hh, g] = allBlocks()[bi];
    let set = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (st.marks[xOf(hh, r, g, c)] !== EMPTY) set++;
    b.style.setProperty('--fill', String(set / nn));
    b.setAttribute('aria-current', String(bi === st.block));
    b.setAttribute('aria-label', `${b.title}${bi === st.block ? tx(', getoond', ', shown') : ''}`);
  }
  for (const li of $('clueList').children) {
    const q = Number(li.dataset.q);
    li.firstChild.setAttribute('aria-pressed', String(st.struck.has(q)));
    li.classList.toggle('struck', st.struck.has(q));
    li.classList.toggle('hinted', q === st.hinted);
  }
  const total = st.p.clues.length;
  const left = total - st.struck.size;
  $('cluesCount').textContent = st.struck.size ? tx(`${left} van ${total} over`, `${left} of ${total} left`) : String(total);
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('hintBtn').disabled = st.done;
  $('checkBtn').disabled = st.done;
  $('autoBtn').setAttribute('aria-pressed', String(st.auto));
  if (document.activeElement?.classList?.contains('lg-c')) focusSel();
  liftSel();
}

function focusSel() {
  const { h: hh, r, g, c } = st.sel;
  $('board').querySelector(`.lg-c[data-h="${hh}"][data-r="${r}"][data-g="${g}"][data-c="${c}"]`)?.focus();
}

// ---------- the clues ----------

function buildClues() {
  $('cluesTitle').textContent = tx('Aanwijzingen', 'Clues');
  const { text, note } = intro(st.p, L());
  $('intro').textContent = note ? `${text} ${note}` : text;
  const list = $('clueList');
  list.textContent = '';
  st.p.clues.forEach((cl, q) => {
    const b = h('button', { type: 'button', class: 'lg-clue', 'aria-pressed': 'false' },
      h('span', { class: 'lg-qn', 'aria-hidden': 'true' }, `${q + 1}`), h('span', { class: 'sr-only' }, `${tx('Aanwijzing', 'Clue')} ${q + 1}: `),
      h('span', { class: 'lg-qt' }, clueText(st.p, cl, L())));
    b.addEventListener('click', () => {
      if (st.done) return;
      if (st.struck.has(q)) st.struck.delete(q); else st.struck.add(q);
      render();
      persist();
    });
    list.append(h('li', { 'data-q': q }, b));
  });
  fitClues();
}

// ---------- the clues drawn up (Mark, 25 Dec: "de tips naar boven halen zonder te scrollen") ----------
// Upright on a phone or a tablet the clues stand under the grid in what room is left. Their handle (a tap,
// or a swipe up) draws them up over the lower part of the grid as far as they need, never higher than
// one row under the grid's column names; the grid's rows move up under those names so the chosen square
// stays in sight above the clues, and you keep playing while you read. A tap, a swipe down or Escape
// lets them down. On a wide screen the clues stand beside the grid and take the whole height of the rail.

/** Where the clues stand: 'sheet' (under the grid, drawn up by the handle), 'wide' or 'side' (beside it). */
const dockMode = () => (matchMedia(WIDE).matches ? 'wide' : matchMedia(SHORT_LANDSCAPE).matches ? 'side' : 'sheet');

function bindSheet() {
  st.sheet = loadPref('logigram:clues', false) === true;
  const btn = $('cluesBtn');
  let y0 = null;
  btn.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return;
    y0 = e.clientY;
    // a swipe may end off the handle: its pointer stays with the handle
    try { btn.setPointerCapture(e.pointerId); } catch { /* an old browser: a tap still works */ }
  });
  btn.addEventListener('pointercancel', () => { y0 = null; });
  btn.addEventListener('pointerup', (e) => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
    y0 = null;
    if (Math.abs(dy) > 24) { st.swiped = performance.now(); setSheet(dy < 0); }
  });
  btn.addEventListener('click', () => {
    // the click a browser may send after a swipe: once, and only right after it
    if (st.swiped && performance.now() - st.swiped < 400) { st.swiped = 0; return; }
    setSheet(!st.sheet);
  });
  bindDrag();
}

/** Drawn up, a vertical drag on the grid moves its rows (the ones under the clues come up); no square is marked by it. */
function bindDrag() {
  const board = $('board');
  let drag = null;
  board.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0 || !$('app').hasAttribute('data-sheet')) return;
    drag = { y: e.clientY, lift: st.lift, moved: false, id: e.pointerId };
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 10) return;
    if (!drag.moved) { drag.moved = true; board.dataset.drag = ''; try { board.setPointerCapture(e.pointerId); } catch { /* fine */ } }
    setLift(Math.max(0, Math.min(maxLift(), drag.lift - dy)));
  });
  const end = () => {
    if (drag?.moved) { st.dragged = performance.now(); delete board.dataset.drag; }
    drag = null;
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', end);
  // the click at the end of a drag marks nothing
  board.addEventListener('click', (e) => {
    if (st.dragged && performance.now() - st.dragged < 400) { st.dragged = 0; e.stopPropagation(); e.preventDefault(); }
  }, true);
  board.addEventListener('wheel', (e) => {
    if (!$('app').hasAttribute('data-sheet') || !e.deltaY) return;
    e.preventDefault();
    setLift(Math.max(0, Math.min(maxLift(), st.lift + e.deltaY)));
  }, { passive: false });
}

/** The most the rows may move up: the grid's last row just above the drawn-up clues. */
function maxLift() {
  const board = $('board');
  let bottom = 0;
  for (const b of board.querySelectorAll('.lg-block')) bottom = Math.max(bottom, b.offsetTop + b.offsetHeight);
  return Math.max(0, board.getBoundingClientRect().top + bottom + 8 - st.sheetTop);
}

function setSheet(open) {
  if (open === st.sheet) return;
  st.sheet = open;
  savePref('logigram:clues', open);
  fitClues();
  // drawn up: the hinted clue in view, once the clues have slid up
  if (open && st.hinted >= 0) setTimeout(() => showClue(st.hinted), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
}

/** The clues' room for the layout: the rail's full height on a wide screen, the drawn-up height upright. */
function fitClues() {
  if (!st.p) return;
  const app = $('app');
  const mode = dockMode();
  app.dataset.dock = mode;
  const open = mode === 'sheet' && st.sheet;
  if (open) app.dataset.sheet = ''; else delete app.dataset.sheet;
  $('cluesBtn').setAttribute('aria-expanded', String(open));
  const clues = $('clues');
  if (mode === 'wide') fitWide();
  else { $('dock').style.removeProperty('--dock-max'); delete clues.dataset.fit; }
  if (!open) {
    clues.style.removeProperty('--sheet-h');
    setLift(0);
    return;
  }
  const dock = $('dock').getBoundingClientRect();
  const body = $('clueBody');
  const cs = getComputedStyle(clues);
  // the list's own height (not the box's, which may already be drawn up)
  const content = $('clueList').getBoundingClientRect().bottom - body.getBoundingClientRect().top + body.scrollTop + parseFloat(getComputedStyle(body).paddingBottom);
  const want = $('cluesBtn').offsetHeight + content + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2;
  // never higher than one row of squares under the column names
  const cell = parseFloat($('board').style.getPropertyValue('--cell')) || 40;
  const top = namesBottom() + cell + 12;
  const sheetH = Math.round(Math.max(dock.height, Math.min(want, dock.bottom - top)));
  clues.style.setProperty('--sheet-h', `${sheetH}px`);
  st.sheetTop = dock.bottom - sheetH;
  // measured anew: only a move between squares keeps the rows where they were
  st.lift = 0;
  liftSel();
}

/** The bottom of the column names (where the first row of squares starts), on screen. */
function namesBottom() {
  const board = $('board');
  const cols = board.querySelector('.lg-cols');
  return board.getBoundingClientRect().top + (cols ? cols.offsetTop + cols.offsetHeight : 0);
}

/** The grid's rows moved up just enough to keep the chosen square above the drawn-up clues. */
function liftSel() {
  if (!st.p || !$('app').hasAttribute('data-sheet')) return;
  const board = $('board');
  const sel = board.querySelector('.lg-c.sel');
  if (!sel) { setLift(0); return; }
  // offsetTop leaves the rows' own shift out: the square's place as if nothing moved
  let y = 0;
  for (let el = sel; el && el !== board; el = el.offsetParent) y += el.offsetTop;
  const selTop = board.getBoundingClientRect().top + y;
  const need = selTop + sel.offsetHeight + 8 - st.sheetTop;
  const most = selTop - namesBottom();
  const lift = Math.max(0, Math.min(most, Math.max(need, st.lift)));
  // the top row: all the way down (not a block's frame width short of it)
  setLift(lift <= 4 && need <= 0 ? 0 : lift);
}

function setLift(px) {
  st.lift = Math.round(px);
  $('board').style.setProperty('--lift', `${st.lift}px`);
  $('board').toggleAttribute('data-lifted', st.lift > 0);
}

/** Wide: the clues take what the rail leaves; a long list in a smaller type first, then it scrolls in its box. */
function fitWide() {
  const app = $('app');
  const dock = $('dock');
  const clues = $('clues');
  const body = $('clueBody');
  delete clues.dataset.fit;
  dock.style.removeProperty('--dock-max');
  const cs = getComputedStyle(app);
  let used = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  let rail = 0;
  for (const el of app.children) {
    if (el.tagName === 'MAIN' || el.tagName === 'DIALOG') continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.position === 'absolute' || s.position === 'fixed') continue;
    const hh = el.offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
    used += hh;
    if (!el.classList.contains('kl-top')) rail += hh;
  }
  // the rail no higher than the window leaves, nor than the grid's panel (it stands beside it)
  const panel = document.querySelector('.kl-panel').getBoundingClientRect().height;
  const room = Math.floor(dock.offsetHeight + Math.min(app.clientHeight - used, panel - rail) - 2);
  dock.style.setProperty('--dock-max', `${Math.max(48, room)}px`);
  for (const fit of ['1', '2', '3']) {
    if (body.scrollHeight <= body.clientHeight + 1) break;
    clues.dataset.fit = fit;
  }
}

// ---------- marking ----------

function snapshot() {
  st.undo.push({ marks: Int8Array.from(st.marks), sel: { ...st.sel } });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
}

/** The squares in x's row and column within its block (state indices). */
function lineMates(x) {
  const { n } = st.p;
  const nn = n * n;
  const base = Math.floor(x / nn) * nn;
  const i = Math.floor((x - base) / n);
  const j = (x - base) % n;
  const out = [];
  for (let t = 0; t < n; t++) {
    if (t !== j) out.push(base + i * n + t);
    if (t !== i) out.push(base + t * n + j);
  }
  return out;
}

/** Sets square x to v; a ✓ crosses out its row and column (Auto-✗), taking it away takes those back. */
function setMark(x, v) {
  const was = st.marks[x];
  st.marks[x] = v;
  if (was === TICK && v !== TICK) {
    // an auto ✗ stays only where another ✓ in its row or column still asks for it
    for (const y of lineMates(x)) {
      if (st.marks[y] === AUTO && !lineMates(y).some((z) => st.marks[z] === TICK)) st.marks[y] = EMPTY;
    }
  }
  if (v === TICK && st.auto) for (const y of lineMates(x)) if (st.marks[y] === EMPTY) st.marks[y] = AUTO;
}

const NEXT = { [EMPTY]: CROSS, [CROSS]: TICK, [AUTO]: TICK, [TICK]: EMPTY };

function cycle(x) {
  if (st.done) return;
  put(x, NEXT[st.marks[x]]);
}

function put(x, v) {
  if (st.done || st.marks[x] === v) { render(); return; }
  snapshot();
  clearFlash();
  setMark(x, v);
  say(x);
  changed(false, true);
}

function say(x) {
  const v = st.marks[x];
  const p = placeOf(x);
  if (!p) return;
  const what = v === TICK ? tx('ja', 'yes') : v === EMPTY ? tx('leeg', 'empty') : tx('nee', 'no');
  $('say').textContent = `${itemName(rowCat(p.h), p.r)}, ${itemName(colCat(p.g), p.c)}: ${what}`;
}

function clearFlash() {
  st.flash.clear();
  st.src.clear();
  st.hinted = -1;
}

function undo() {
  if (st.done || !st.undo.length) return;
  const prev = st.undo.pop();
  st.marks = prev.marks;
  st.sel = prev.sel;
  clearFlash();
  if (st.view === 'block') {
    const bi = blockOf(st.sel);
    if (bi >= 0 && bi !== st.block) { showBlock(bi); }
  }
  changed();
}

function hint() {
  if (st.done) return;
  const next = nextHint(st.p, st.marks);
  if (!next) return;
  snapshot();
  clearFlash();
  st.hints += 1;
  let first;
  let text;
  if (next.why === 'wrong') {
    setMark(next.x, EMPTY);
    st.flash.add(next.x);
    first = next.x;
    text = wrongText(L());
  } else {
    const { step } = next;
    for (const [x, v] of step.marks) {
      setMark(x, v === YES ? TICK : CROSS);
      st.flash.add(x);
    }
    first = step.marks[0][0];
    if (Number.isInteger(step.clue)) st.hinted = step.clue;
    if (step.kind === 'trans') {
      const [a, b, c] = step.via;
      st.src.add(cellIndex(st.p, a[0], a[1], b[0], b[1]));
      st.src.add(cellIndex(st.p, b[0], b[1], c[0], c[1]));
    }
    // a row of the stored block may be a column on screen (the lower blocks stand turned)
    if (step.kind === 'last') {
      const place = placeOf(first);
      if (place && rowCat(place.h) !== cellAt(st.p, first).c1) step.line = step.line === 'row' ? 'col' : 'row';
    }
    text = stepText(st.p, step, L());
  }
  const place = placeOf(first);
  if (place) {
    st.sel = place;
    if (st.view === 'block') {
      const bi = blockOf(place);
      if (bi !== st.block) showBlock(bi);
    }
  }
  changed(true);
  if (st.done) return;
  status(`${tx('Hint', 'Hint')}: ${text}`, true);
  if (st.hinted >= 0) showClue(st.hinted);
}

/** Scrolls the clue box (only the box, never the page) so clue q is in view. */
function showClue(q) {
  const box = $('clueBody');
  const li = $('clueList').querySelector(`li[data-q="${q}"]`);
  if (!li) return;
  const b = box.getBoundingClientRect();
  const r = li.getBoundingClientRect();
  if (r.top < b.top) box.scrollTop -= b.top - r.top + 6;
  else if (r.bottom > b.bottom) box.scrollTop += Math.min(r.bottom - b.bottom + 6, r.top - b.top - 6);
}

function check() {
  if (st.done) return;
  st.checks += 1;
  const wrong = wrongMarks(st.p, st.marks, st.sol).length;
  const any = st.marks.some((v) => v !== EMPTY);
  status(wrong ? tx('Er staat ergens iets dat niet klopt.', 'Something somewhere is not right.')
    : any ? tx('Alles wat je hebt ingevuld, klopt.', 'Everything you have filled in is right.')
      : tx('Er staat nog niets in het rooster.', 'The grid is still empty.'));
  persist();
}

function changed(keepLine = false, quiet = false) {
  render();
  persist();
  if (isSolved(st.p, st.marks, st.sol)) {
    finish(st.watch.stop(), true);
    return;
  }
  // after a plain mark the square itself was read out (#say): the count changes without a second voice
  if (!keepLine) status(progressLine(), false, quiet);
}

function progressLine() {
  const { k, n } = st.p;
  const need = ((k * (k - 1)) / 2) * n;
  const ticks = st.marks.reduce((s, v) => s + (v === TICK ? 1 : 0), 0);
  const left = need - ticks;
  if (left <= 0) return tx('Elk vinkje staat, maar er klopt nog iets niet.', 'Every tick is placed, but something is not right yet.');
  return tx(`Nog ${left} ${left === 1 ? 'vinkje' : 'vinkjes'} te gaan.`, `${left} ${left === 1 ? 'tick' : 'ticks'} to go.`);
}

function bindTools() {
  $('undoBtn').addEventListener('click', () => undo());
  $('hintBtn').addEventListener('click', () => hint());
  $('checkBtn').addEventListener('click', () => check());
  $('autoBtn').addEventListener('click', () => {
    st.auto = !st.auto;
    savePref('logigram:auto', st.auto);
    render();
    status(st.auto ? tx('Auto-kruisjes aan: een vinkje kruist de rest van zijn rij en kolom weg.', 'Auto-crosses on: a tick crosses out the rest of its row and column.')
      : tx('Auto-kruisjes uit: je zet elk kruisje zelf.', 'Auto-crosses off: you place every cross yourself.'));
  });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if (k === 'Escape' && st.sheet && dockMode() === 'sheet') {
      e.preventDefault();
      const inside = $('clues').contains(document.activeElement);
      setSheet(false);
      if (inside) $('cluesBtn').focus();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !st.p || st.done) return;
    const inBoard = e.target === document.body || e.target?.classList?.contains('lg-c');
    if (!inBoard) {
      if (e.target?.classList?.contains('lg-mb') && (k === 'PageUp' || k === 'PageDown')) e.preventDefault(); else return;
    }
    const x = xOf(st.sel.h, st.sel.r, st.sel.g, st.sel.c);
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (k in moves) {
      e.preventDefault();
      move(...moves[k]);
      return;
    }
    if (k === 'PageUp' || k === 'PageDown') {
      e.preventDefault();
      if (st.view === 'block') {
        const count = allBlocks().length;
        showBlock((st.block + (k === 'PageDown' ? 1 : count - 1)) % count);
        focusSel();
      }
      return;
    }
    if (k === 'x' || k === 'X') { e.preventDefault(); put(x, CROSS); return; }
    if (k === 'v' || k === 'V') { e.preventDefault(); put(x, TICK); return; }
    if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); put(x, EMPTY); }
  });
}

/** One square on: across a block's edge into the next block where the grid has one. */
function move(dr, dc) {
  const { n } = st.p;
  let { h: hh, r, g, c } = st.sel;
  r += dr;
  c += dc;
  if (r < 0 || r >= n) {
    const nh = hh + (r < 0 ? -1 : 1);
    if (st.view === 'full' && nh >= 0 && hasBlock(nh, g)) { hh = nh; r = r < 0 ? n - 1 : 0; } else r = Math.max(0, Math.min(n - 1, r));
  }
  if (c < 0 || c >= n) {
    const ng = g + (c < 0 ? -1 : 1);
    if (st.view === 'full' && ng >= 0 && hasBlock(hh, ng)) { g = ng; c = c < 0 ? n - 1 : 0; } else c = Math.max(0, Math.min(n - 1, c));
  }
  st.sel = { h: hh, r, g, c };
  render();
  focusSel();
}

// ---------- the end ----------

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  // solved: the clues let down for the end card and the grid (the kept choice stays for the next puzzle)
  if (fresh && st.sheet) { st.sheet = false; fitClues(); }
  // the rest of the grid crossed out: the solution reads at a glance
  for (let x = 0; x < st.marks.length; x++) if (st.marks[x] === EMPTY) st.marks[x] = AUTO;
  clearFlash();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  // Groei (only with Voortgang on): solved without a hint counts as alone; Logigram's clock is always on
  if (fresh) record(GAME, ctx.level, { n: 1, r: st.hints ? 0 : 1, timed: 1, ms });
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  const hints = st.hints ? ` (${st.hints} ${st.hints === 1 ? 'hint' : 'hints'})` : '';
  status(tx(`Opgelost in ${formatTime(ms)}${hints}.`, `Solved in ${formatTime(ms)}${hints}.`));
  render();
  bindLevels(ctx, LOGIGRAM_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0], [tx('Controles', 'Checks'), st.checks || 0]] });
}

function status(text, hinted = false, quiet = false) {
  const el = $('status');
  el.setAttribute('aria-live', quiet ? 'off' : 'polite');
  el.textContent = text;
  // a hint: its label ("Hint: Aanwijzing 4:") bold, the reasoning in plain type
  const m = hinted && text.match(/^(Hint: (?:(?:Aanwijzing|Clue) \d+: )?)([\s\S]*)$/);
  if (m) { el.textContent = ''; el.append(h('b', {}, m[1]), m[2]); }
  // a hint's words stand in a soft card, so they read as the hint and not as the score line
  if (hinted) el.dataset.hint = ''; else delete el.dataset.hint;
  if (dockMode() === 'wide') fitClues();
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p || !st.marks) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    id: st.p.id, marks: st.marks.join(''), struck: [...st.struck], hints: st.hints, checks: st.checks, ms: Math.round(st.watch.value()),
  });
}

boot();
