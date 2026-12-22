// Woordzoeker page: generates the puzzle from the date (or an extra seed), lets the player drag
// from the first to the last letter of a word (or tap both ends), and keeps the time.
import { generateWordSearch, WS_SIZES, WS_SIZE_IDS, lineCells, matchSelection, cellsOf, themeForDate, wsShape, parseShape, wsLevels } from './wordsearch.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime } from './platform.js';
import { makeRng } from './rng.js';
import {
  $, h, loadJson, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl,
} from './shell.js';
import { tx, word } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'woordzoeker';
const LABELS = Object.fromEntries(WS_SIZE_IDS.map((id) => [id, WS_SIZES[id].label]));
const SVGNS = 'http://www.w3.org/2000/svg';

const st = {
  ctx: null,
  puzzle: null,
  found: new Set(), // words found
  anchor: null, // [r, c] where the drag or the first tap started
  cursor: [0, 0], // keyboard position
  drag: null, // { id, moved }
  sel: [],
  watch: null,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: WS_SIZE_IDS, defaultLevel: 'middel' });
  if (!ctx) return;
  st.ctx = ctx;
  // A phone offers the sizes that stay readable there (wordsearch.js wsLevels: no Groot; Mark, 22 Dec 2026:
  // "Groter is altijd beter. Het moet voor de gemiddelde gebruiker lekker werken"). Groot asked for on a phone
  // (a link, the remembered size): the same puzzle number in Middel.
  let note = '';
  const offered = wsLevels(screenSize());
  ctx.levels = offered;
  if (!offered.includes(ctx.level)) {
    const was = ctx.level;
    ctx.level = offered.at(-1);
    const p = ctx.pick;
    history.replaceState(history.state, '', puzzleUrl(GAME, ctx.level, p.kind === 'archive' ? { date: p.date } : p.kind === 'extra' ? { seed: p.seed } : {}) + location.hash);
    note = tx(`${LABELS[was]} past niet op een telefoon: deze puzzel in ${LABELS[ctx.level]}.`,
      `${word(LABELS[was])} does not fit a phone: this puzzle in ${word(LABELS[ctx.level])}.`);
  }
  let themes;
  try {
    ({ themes } = await loadJson('/klassiek/woordzoeker/thema-nl.json'));
  } catch {
    $('status').textContent = 'De woordenlijst kon niet laden. Herlaad de pagina.';
    return;
  }
  const theme = ctx.pick.kind === 'extra'
    ? makeRng(`woordzoeker-extra-theme:${ctx.pick.seed}`).pick(themes)
    : themeForDate(themes, ctx.pick.date);
  // The grid's shape follows the screen (wordsearch.js wsShape: nine letters across on a phone, so they stay
  // readable); a puzzle already begun keeps the shape it was begun in, also after turning the phone.
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const shape = shapeFor(ctx.level, saved);
  st.puzzle = generateWordSearch({ words: theme.words, rows: shape.rows, cols: shape.cols, count: shape.words, seed: ctx.pick.seed, theme: theme.id, dirs: shape.dirs });
  st.shape = shape.shape;
  $('app').dataset.shape = shape.rows > shape.cols ? 'tall' : shape.rows < shape.cols ? 'wide' : 'square';
  $('meta').textContent = '';
  const title = puzzleTitle(ctx.pick);
  $('meta').append(...(title ? [`${title} · `] : []), `${tx('Thema', 'Theme (Dutch words)')}: `, h('span', { lang: 'nl' }, theme.title));
  bindLevels(ctx, LABELS);
  renderMore(ctx);

  const words = new Set(st.puzzle.words.map((w) => w.word));
  if (saved && Array.isArray(saved.found)) for (const w of saved.found) if (words.has(w)) st.found.add(w);
  const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });

  drawGrid();
  drawWords();
  drawMarks();
  bindInput();
  if (st.found.size === words.size) {
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    status(note || tx(`${st.found.size} van ${words.size} woorden gevonden.`, `${st.found.size} of ${words.size} words found.`));
  }
  window.addEventListener('pagehide', persist);
}

/** The window's size; a window not laid out yet (a WebView not shown) decides nothing: square, every size. */
const screenSize = () => (window.innerWidth > 0 && window.innerHeight > 0 ? { width: window.innerWidth, height: window.innerHeight } : {});

/** The shape for this screen, or the one a begun puzzle was played in (kept with its progress). */
function shapeFor(level, saved) {
  const here = wsShape(level, screenSize());
  const kept = saved?.found?.length ? parseShape(saved.shape) : null;
  if (!kept || (kept.rows === here.rows && kept.cols === here.cols)) return here;
  const s = WS_SIZES[level];
  // only a shape this level really has (its square, or its phone shape either way round)
  const ok = [[s.size, s.size], s.phone && [s.phone.rows, s.phone.cols], s.phone && [s.phone.cols, s.phone.rows]]
    .some((x) => x && x[0] === kept.rows && x[1] === kept.cols);
  if (!ok) return here;
  const words = kept.rows === kept.cols ? s.words : s.phone.words;
  return { ...here, rows: kept.rows, cols: kept.cols, words, shape: `${kept.rows}x${kept.cols}` };
}

// ---------- drawing ----------

function drawGrid() {
  const { rows, cols, grid } = st.puzzle;
  const box = $('grid');
  box.textContent = '';
  for (const el of [box, $('board')]) {
    el.style.setProperty('--n', cols);
    el.style.setProperty('--rows', rows);
    el.style.setProperty('--cols', cols);
  }
  box.setAttribute('aria-label', tx(`Letterrooster van ${rows} rijen en ${cols} kolommen. Sleep van de eerste naar de laatste letter van een woord, of tik op beide. Met het toetsenbord: pijltjes, Enter op de eerste en op de laatste letter.`, `Letter grid, ${rows} rows by ${cols} columns. Drag from the first to the last letter of a word, or tap both. With the keyboard: arrows, Enter on the first and on the last letter.`));
  for (let r = 0; r < rows; r++) {
    const row = h('div', { class: 'ws-row', role: 'row' });
    for (let c = 0; c < cols; c++) {
      row.append(h('span', {
        class: 'ws-cell', role: 'gridcell', id: `ws-${r}-${c}`, 'data-r': r, 'data-c': c,
        'aria-label': tx(`${grid[r][c]}, rij ${r + 1}, kolom ${c + 1}`, `${grid[r][c]}, row ${r + 1}, column ${c + 1}`),
      }, grid[r][c]));
    }
    box.append(row);
  }
  box.setAttribute('aria-activedescendant', 'ws-0-0');
  const svg = $('marks');
  svg.setAttribute('viewBox', `0 0 ${cols} ${rows}`);
}

function drawWords() {
  const list = $('words');
  list.textContent = '';
  for (const p of st.puzzle.words) {
    const found = st.found.has(p.word);
    // the words are Dutch: read with a Dutch voice on an English page
    list.append(h('li', { class: found ? 'found' : '', 'data-word': p.word }, h('span', { lang: 'nl' }, p.word.toLowerCase()),
      found ? h('span', { class: 'sr-only' }, tx(' (gevonden)', ' (found)')) : null));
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
  for (const el of $('grid').querySelectorAll('.anchor, .cursor')) {
    el.classList.remove('anchor', 'cursor');
    el.removeAttribute('aria-selected');
  }
  if (st.anchor && !st.drag) {
    const a = cellEl(st.anchor);
    a?.classList.add('anchor');
    a?.setAttribute('aria-selected', 'true');
  }
  cellEl(st.cursor)?.classList.add('cursor');
  $('grid').setAttribute('aria-activedescendant', `ws-${st.cursor[0]}-${st.cursor[1]}`);
}

const cellEl = ([r, c]) => document.getElementById(`ws-${r}-${c}`);

// ---------- input: drag from first to last letter, or tap both ends ----------

function cellAt(x, y) {
  const rect = $('grid').getBoundingClientRect();
  const { rows, cols } = st.puzzle;
  const c = Math.floor(((x - rect.left) / rect.width) * cols);
  const r = Math.floor(((y - rect.top) / rect.height) * rows);
  if (r < 0 || r >= rows || c < 0 || c >= cols) return null;
  return [r, c];
}

function bindInput() {
  const grid = $('board');
  grid.addEventListener('pointerdown', (e) => {
    if (st.watch.stopped) return;
    // Only the primary button or finger, and not while another pointer drags.
    if ((e.button !== undefined && e.button > 0) || e.isPrimary === false || st.drag) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    e.preventDefault();
    try { grid.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    st.cursor = cell;
    if (st.anchor && !st.drag) {
      // Second tap: the selection runs from the anchor to here.
      st.drag = { id: e.pointerId, moved: true, tap: true };
      st.sel = lineCells(st.anchor, cell, st.puzzle);
    } else {
      st.anchor = cell;
      st.drag = { id: e.pointerId, moved: false };
      st.sel = [cell];
    }
    drawMarks();
  });
  grid.addEventListener('pointermove', (e) => {
    if (!st.drag || st.drag.id !== e.pointerId || !st.anchor) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const sel = lineCells(st.anchor, cell, st.puzzle);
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
    if (e.key === 'Escape' && (st.anchor || st.drag)) { st.anchor = null; st.drag = null; st.sel = []; drawMarks(); }
  });
  // Keyboard: arrows move, Enter or Space on the first letter and again on the last one.
  $('grid').addEventListener('keydown', (e) => {
    if (st.watch.stopped || st.drag || e.ctrlKey || e.metaKey || e.altKey) return;
    const { rows, cols } = st.puzzle;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Home: [0, -cols], End: [0, cols] };
    if (e.key in moves) {
      e.preventDefault();
      const [dr, dc] = moves[e.key];
      st.cursor = [Math.min(rows - 1, Math.max(0, st.cursor[0] + dr)), Math.min(cols - 1, Math.max(0, st.cursor[1] + dc))];
      st.sel = st.anchor ? lineCells(st.anchor, st.cursor, st.puzzle) : [];
      drawMarks();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!st.anchor) {
        st.anchor = st.cursor;
        st.sel = [];
        status(tx(`Begin bij ${st.puzzle.grid[st.cursor[0]][st.cursor[1]]}. Ga naar de laatste letter en druk weer op Enter.`, `Starting at ${st.puzzle.grid[st.cursor[0]][st.cursor[1]]}. Go to the last letter and press Enter again.`));
      } else {
        const sel = lineCells(st.anchor, st.cursor, st.puzzle);
        st.anchor = null;
        st.sel = [];
        if (sel.length > 1) tryWord(sel);
      }
      drawMarks();
    }
  });
}

function tryWord(sel) {
  const hit = matchSelection(st.puzzle, sel);
  if (!hit) { status(tx('Geen woord uit de lijst.', 'Not a word from the list.')); return; }
  if (st.found.has(hit.word)) { status(tx(`${hit.word.toLowerCase()} had je al.`, `You already have ${hit.word.toLowerCase()}.`)); return; }
  st.found.add(hit.word);
  drawWords();
  persist();
  const total = st.puzzle.words.length;
  if (st.found.size === total) finish(st.watch.stop(), true);
  else status(tx(`${hit.word.toLowerCase()}: ${st.found.size} van ${total} gevonden.`, `${hit.word.toLowerCase()}: ${st.found.size} of ${total} found.`));
}

function finish(ms, fresh) {
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  status(tx(`Alle ${st.puzzle.words.length} woorden gevonden in ${formatTime(ms)}.`, `All ${st.puzzle.words.length} words found in ${formatTime(ms)}.`));
  bindLevels(ctx, LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: tx('Alles gevonden', 'All found'), lines: [[tx('Woorden', 'Words'), st.puzzle.words.length], [tx('Tijd', 'Time'), formatTime(ms)]] });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.puzzle) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { found: [...st.found], ms: Math.round(st.watch.value()), shape: st.shape });
}

boot();
