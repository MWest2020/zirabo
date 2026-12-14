// Woordzoeker page: generates the puzzle from the date (or an extra seed), lets the player drag
// from the first to the last letter of a word (or tap both ends), and keeps the time.
import { generateWordSearch, WS_SIZES, WS_SIZE_IDS, lineCells, matchSelection, cellsOf, themeForDate } from './wordsearch.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime } from './platform.js';
import { makeRng } from './rng.js';
import {
  $, h, loadJson, startPage, bindLevels, renderMore, puzzleTitle, stopwatch,
} from './shell.js';

const GAME = 'woordzoeker';
const LABELS = Object.fromEntries(WS_SIZE_IDS.map((id) => [id, WS_SIZES[id].label]));
const SVGNS = 'http://www.w3.org/2000/svg';

const st = {
  ctx: null,
  puzzle: null,
  found: new Set(), // words found
  anchor: null, // [r, c] where the drag or the first tap started
  drag: null, // { id, moved }
  sel: [],
  watch: null,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: WS_SIZE_IDS, defaultLevel: 'middel' });
  if (!ctx) return;
  st.ctx = ctx;
  let themes;
  try {
    ({ themes } = await loadJson('/klassiek/woordzoeker/thema-nl.json'));
  } catch {
    $('status').textContent = 'De woordenlijst kon niet laden. Herlaad de pagina.';
    return;
  }
  const size = WS_SIZES[ctx.level];
  const theme = ctx.pick.kind === 'extra'
    ? makeRng(`woordzoeker-extra-theme:${ctx.pick.seed}`).pick(themes)
    : themeForDate(themes, ctx.pick.date);
  st.puzzle = generateWordSearch({ words: theme.words, size: size.size, count: size.words, seed: ctx.pick.seed, theme: theme.id });
  $('meta').textContent = `${puzzleTitle(ctx.pick)} · Thema: ${theme.title}`;
  bindLevels(ctx, LABELS);
  renderMore(ctx);

  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const words = new Set(st.puzzle.words.map((w) => w.word));
  if (saved && Array.isArray(saved.found)) for (const w of saved.found) if (words.has(w)) st.found.add(w);
  const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });

  drawGrid();
  drawWords();
  drawMarks();
  bindInput();
  if (st.found.size === words.size) {
    finish(done?.ms ?? Number(saved?.ms) ?? 0, false);
  } else {
    st.watch.start();
    status(`${st.found.size} van ${words.size} woorden gevonden.`);
  }
  window.addEventListener('pagehide', persist);
}

// ---------- drawing ----------

function drawGrid() {
  const { size, grid } = st.puzzle;
  const box = $('grid');
  box.textContent = '';
  box.style.setProperty('--n', size);
  box.setAttribute('aria-label', `Letterrooster van ${size} bij ${size}. Sleep van de eerste naar de laatste letter van een woord, of tik op beide.`);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      box.append(h('span', { class: 'ws-cell', 'data-r': r, 'data-c': c }, grid[r][c]));
    }
  }
  const svg = $('marks');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
}

function drawWords() {
  const list = $('words');
  list.textContent = '';
  for (const p of st.puzzle.words) {
    list.append(h('li', { class: st.found.has(p.word) ? 'found' : '', 'data-word': p.word }, p.word.toLowerCase()));
  }
}

function line(cells, cls) {
  const [a, b] = [cells[0], cells[cells.length - 1]];
  const l = document.createElementNS(SVGNS, 'line');
  l.setAttribute('x1', a[1] + 0.5); l.setAttribute('y1', a[0] + 0.5);
  l.setAttribute('x2', b[1] + 0.5); l.setAttribute('y2', b[0] + 0.5);
  l.setAttribute('class', cls);
  return l;
}

function drawMarks() {
  const svg = $('marks');
  svg.textContent = '';
  for (const p of st.puzzle.words) {
    if (st.found.has(p.word)) svg.append(line(cellsOf(p), 'ws-found'));
  }
  if (st.sel.length) svg.append(line(st.sel, 'ws-sel'));
  for (const el of $('grid').children) el.classList.remove('anchor');
  if (st.anchor && !st.drag) cellEl(st.anchor)?.classList.add('anchor');
}

const cellEl = ([r, c]) => $('grid').children[r * st.puzzle.size + c];

// ---------- input: drag from first to last letter, or tap both ends ----------

function cellAt(x, y) {
  const rect = $('grid').getBoundingClientRect();
  const n = st.puzzle.size;
  const c = Math.floor(((x - rect.left) / rect.width) * n);
  const r = Math.floor(((y - rect.top) / rect.height) * n);
  if (r < 0 || r >= n || c < 0 || c >= n) return null;
  return [r, c];
}

function bindInput() {
  const grid = $('board');
  grid.addEventListener('pointerdown', (e) => {
    if (st.watch.stopped) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    e.preventDefault();
    grid.setPointerCapture?.(e.pointerId);
    if (st.anchor && !st.drag) {
      // Second tap: the selection runs from the anchor to here.
      st.drag = { id: e.pointerId, moved: true, tap: true };
      st.sel = lineCells(st.anchor, cell, st.puzzle.size);
    } else {
      st.anchor = cell;
      st.drag = { id: e.pointerId, moved: false };
      st.sel = [cell];
    }
    drawMarks();
  });
  grid.addEventListener('pointermove', (e) => {
    if (!st.drag || st.drag.id !== e.pointerId) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const sel = lineCells(st.anchor, cell, st.puzzle.size);
    if (sel.length > 1) st.drag.moved = true;
    st.sel = sel;
    drawMarks();
  });
  const end = (e) => {
    if (!st.drag || st.drag.id !== e.pointerId) return;
    const { moved } = st.drag;
    st.drag = null;
    if (!moved) {
      // A tap on one letter: keep it as the anchor for a second tap.
      st.sel = [];
      drawMarks();
      return;
    }
    const sel = st.sel;
    st.sel = [];
    st.anchor = null;
    tryWord(sel);
    drawMarks();
  };
  grid.addEventListener('pointerup', end);
  grid.addEventListener('pointercancel', (e) => {
    if (!st.drag || st.drag.id !== e.pointerId) return;
    st.drag = null; st.sel = []; st.anchor = null; drawMarks();
  });
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && st.anchor) { st.anchor = null; st.sel = []; drawMarks(); }
  });
}

function tryWord(sel) {
  const hit = matchSelection(st.puzzle, sel);
  if (!hit) { status('Geen woord uit de lijst.'); return; }
  if (st.found.has(hit.word)) { status(`${hit.word.toLowerCase()} had je al.`); return; }
  st.found.add(hit.word);
  drawWords();
  persist();
  const total = st.puzzle.words.length;
  if (st.found.size === total) finish(st.watch.stop(), true);
  else status(`${hit.word.toLowerCase()}: ${st.found.size} van ${total} gevonden.`);
}

function finish(ms, fresh) {
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  persist();
  $('app').dataset.done = 'true';
  status(`Alle ${st.puzzle.words.length} woorden gevonden in ${formatTime(ms)}.`);
  bindLevels(ctx, LABELS);
  renderMore(ctx);
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.puzzle) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { found: [...st.found], ms: Math.round(st.watch.value()) });
}

boot();
