// Woordzoeker page: generates the puzzle from the date (or an extra seed), lets the player drag
// from the first to the last letter of a word (or tap both ends), and keeps the time.
// With the flag 'woordzoeker-oplossing' (Mark, 22 Dec 2026: the classic ending) Klein and Middel have no filler
// letters: once every word is found, the letters left over, read left to right and top to bottom, spell the
// solution, which the player types in (or asks to see); the end card shows it. Groot keeps its fillers.
import {
  generateWordSearch, generateWithSolution, WS_SIZES, WS_SIZE_IDS, lineCells, matchSelection, cellsOf, themeForDate,
  wsShape, parseShape, wsLevels, solutionMatches, solutionLetters, themesLang, progressKey,
} from './wordsearch.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, flagOn } from './platform.js';
import { makeRng } from './rng.js';
import {
  $, h, loadJson, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl,
} from './shell.js';
import { msg, tx, word, lang } from './lang.js';
import { showEnd } from './endcard.js';
import { neutralOn } from './neutral.js';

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
  sol: '', // the solution: '' (none yet), 'solved' (typed in) or 'shown' (asked to see)
  show: null, // the theme's spellings by word (de, fr, es)
};

/** The flag for the classic ending (a solution word in the letters left over). */
const SOLUTION_FLAG = 'woordzoeker-oplossing';


/** The themes' language, set when the page starts (themesLang). */
let themesOf = 'nl';
const wsLang = () => themesOf;
const progressGame = () => progressKey(wsLang());
async function boot() {
  const ctx = await startPage({ game: GAME, levels: WS_SIZE_IDS, defaultLevel: 'middel' });
  if (!ctx) return;
  st.ctx = ctx;
  themesOf = themesLang(lang(), neutralOn(ctx.cfg, ctx.host));
  // the level ticks and the archive's ticks read the same key as this page writes
  ctx.progressGame = progressGame();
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
    note = msg('{was} past niet op een telefoon: deze puzzel in {level}.', { was: word(LABELS[was]), level: word(LABELS[ctx.level]) });
  }
  let themes;
  try {
    ({ themes } = await loadJson(`/klassiek/woordzoeker/thema-${wsLang()}.json`));
  } catch {
    $('status').textContent = 'De woordenlijst kon niet laden. Herlaad de pagina.';
    return;
  }
  let theme = ctx.pick.kind === 'extra'
    ? makeRng(`woordzoeker-extra-theme:${ctx.pick.seed}`).pick(themes)
    : themeForDate(themes, ctx.pick.date);
  // The grid's shape follows the screen (wordsearch.js wsShape: nine letters across on a phone, so they stay
  // readable); a puzzle already begun keeps the shape it was begun in, also after turning the phone.
  const saved = loadProgress(progressGame(), ctx.level, ctx.pick.id);
  const shape = shapeFor(ctx.level, saved);
  // a theme that cannot fill this shape (the tests check every theme, shape and many seeds) never leaves the
  // page without a puzzle: the next theme takes over
  for (let k = 0, at = themes.indexOf(theme); ; k++) {
    try { st.puzzle = makePuzzle(ctx, theme, shape); break; } catch (e) {
      if (k + 1 >= themes.length) throw e;
      theme = themes[(at + k + 1) % themes.length];
    }
  }
  st.shape = shape.shape;
  st.show = theme.show ?? null; // German, French, Spanish: each word as written (generator/woordzoeker.mjs SPELLED)
  $('app').dataset.shape = shape.rows > shape.cols ? 'tall' : shape.rows < shape.cols ? 'wide' : 'square';
  $('meta').textContent = '';
  const title = puzzleTitle(ctx.pick);
  // an English page with its own English themes (flag en-neutraal) says Theme; with the Dutch ones, "Theme (Dutch words)"
  const themeWord = wsLang() === 'en' ? tx('Thema', 'Theme') : msg('Thema');
  $('meta').append(...(title ? [`${title} · `] : []), `${themeWord}: `, h('span', { lang: wsLang() }, theme.title));
  bindLevels(ctx, LABELS);
  renderMore(ctx);

  const words = new Set(st.puzzle.words.map((w) => w.word));
  if (saved && Array.isArray(saved.found)) for (const w of saved.found) if (words.has(w)) st.found.add(w);
  if (st.puzzle.solution && st.found.size === words.size && (saved?.sol === 'solved' || saved?.sol === 'shown')) st.sol = saved.sol;
  const done = ctx.pick.kind === 'extra' ? null : doneEntry(progressGame(), ctx.level, ctx.pick.id);
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });

  drawGrid();
  drawWords();
  drawMarks();
  bindInput();
  bindSolution();
  if (st.found.size === words.size && st.puzzle.solution && !st.sol) {
    // every word found earlier, the solution not yet: the clock goes on
    st.watch.start();
    askSolution();
  } else if (st.found.size === words.size) {
    finish(done?.ms ?? (Number(saved?.ms) || 0), false);
  } else {
    st.watch.start();
    status(note || msg('{size} van {size2} woorden gevonden.', { size: st.found.size, size2: words.size }));
  }
  window.addEventListener('pagehide', persist);
}

/**
 * The puzzle: with the flag 'woordzoeker-oplossing', a level that has a solution range and a theme with
 * solutions, the full grid whose leftover letters spell the solution; else (or if no such grid is found, which
 * the tests never saw happen) the grid with filler letters, as before.
 */
function makePuzzle(ctx, theme, shape) {
  const base = { words: theme.words, rows: shape.rows, cols: shape.cols, seed: ctx.pick.seed, theme: theme.id, dirs: shape.dirs, lang: wsLang() };
  if (shape.solution && theme.solutions?.length && flagOn(ctx.cfg, SOLUTION_FLAG, ctx.host)) {
    try {
      return generateWithSolution({ ...base, solutions: theme.solutions, min: shape.words, range: shape.solution });
    } catch { /* the grid with fillers below */ }
  }
  return generateWordSearch({ ...base, count: shape.words });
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
  box.setAttribute('aria-label', msg('Letterrooster van {rows} rijen en {cols} kolommen. Sleep van de eerste naar de laatste letter van een woord, of tik op beide. Met het toetsenbord: pijltjes, Enter op de eerste en op de laatste letter.', { rows, cols }));
  for (let r = 0; r < rows; r++) {
    const row = h('div', { class: 'ws-row', role: 'row' });
    for (let c = 0; c < cols; c++) {
      row.append(h('span', {
        class: 'ws-cell', role: 'gridcell', id: `ws-${r}-${c}`, 'data-r': r, 'data-c': c,
        'aria-label': msg('{v}, rij {v2}, kolom {v3}', { v: grid[r][c], v2: r + 1, v3: c + 1 }),
      }, grid[r][c]));
    }
    box.append(row);
  }
  box.setAttribute('aria-activedescendant', 'ws-0-0');
  const svg = $('marks');
  svg.setAttribute('viewBox', `0 0 ${cols} ${rows}`);
}

/** A word or the solution as the list shows it: German, French and Spanish in their own spelling (the theme's
 * `show`: Löffel, Straße, élève, calabacín), Dutch in lower case. */
const shown = (w) => st.show?.[w] ?? w.toLowerCase();

function drawWords() {
  const list = $('words');
  list.textContent = '';
  for (const p of st.puzzle.words) {
    const found = st.found.has(p.word);
    // the words are Dutch: read with a Dutch voice on an English page
    list.append(h('li', { class: found ? 'found' : '', 'data-word': p.word }, h('span', { lang: wsLang() }, shown(p.word)),
      found ? h('span', { class: 'sr-only' }, msg(' (gevonden)')) : null));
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
        status(msg('Begin bij {v}. Ga naar de laatste letter en druk weer op Enter.', { v: st.puzzle.grid[st.cursor[0]][st.cursor[1]] }));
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
  if (!hit) { status(msg('Geen woord uit de lijst.')); return; }
  if (st.found.has(hit.word)) { status(msg('{v} had je al.', { v: shown(hit.word) })); return; }
  st.found.add(hit.word);
  drawWords();
  persist();
  const total = st.puzzle.words.length;
  if (st.found.size === total && st.puzzle.solution && !st.sol) askSolution();
  else if (st.found.size === total) finish(st.watch.stop(), true);
  else status(msg('{v}: {size} van {total} gevonden.', { v: shown(hit.word), size: st.found.size, total }));
}

function finish(ms, fresh) {
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(progressGame(), ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  status(st.puzzle.solution
    ? msg('Opgelost in {time}. De oplossing: {v}.', { time: formatTime(ms), v: shown(st.puzzle.solution) })
    : msg('Alle {n} woorden gevonden in {time}.', { n: st.puzzle.words.length, time: formatTime(ms) }));
  bindLevels(ctx, LABELS);
  renderMore(ctx);
  const sol = st.puzzle.solution;
  if (sol) showSolution();
  const lines = [[msg('Woorden'), st.puzzle.words.length], [msg('Tijd'), formatTime(ms)]];
  if (sol) lines.push([st.sol === 'shown' ? msg('Oplossing (getoond)') : msg('Oplossing'), st.show?.[sol] ?? sol]);
  if (fresh) showEnd({ title: msg('Alles gevonden'), lines });
}

// ---------- the solution: the letters no word uses (flag 'woordzoeker-oplossing') ----------

/** The letter slots of the solution, one group per word ("_ _ _ _"), so a long phrase wraps between words. */
const pattern = (solution) => solution.split(' ').map((w) => h('span', { class: 'ws-sol-word' }, [...w].map(() => '_').join(' ')));

/** Every word found: the leftover letters light up and the solution can be typed in. */
function askSolution() {
  const box = $('solution');
  if (!box) return;
  $('app').dataset.rest = 'true';
  markRest();
  box.hidden = false;
  $('solutionPattern').replaceChildren(...pattern(st.puzzle.solution));
  $('solutionInput').maxLength = st.puzzle.solution.length + 8;
  $('solutionInput').setAttribute('aria-label', msg('Oplossing, {n} letters, {w} {w|woord|woorden}', {
    n: solutionLetters(st.puzzle.solution, wsLang()).length, w: st.puzzle.solution.split(' ').length,
  }));
  status(msg('Alle woorden gevonden. De letters die over zijn vormen de oplossing.'));
  persist();
}

/** The leftover cells, lit (in reading order they spell the solution). */
function markRest() {
  for (const [r, c] of st.puzzle.rest ?? []) cellEl([r, c])?.classList.add('rest');
}

/** After the end: the solution written out under the grid. */
function showSolution() {
  const box = $('solution');
  if (!box) return;
  $('app').dataset.rest = 'true';
  markRest();
  box.hidden = false;
  box.dataset.done = st.sol || 'solved';
  $('solutionPattern').textContent = st.puzzle.solution;
  $('solutionPattern').removeAttribute('aria-hidden');
}

function bindSolution() {
  const box = $('solution');
  if (!box) return;
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    if (box.dataset.done) return;
    const typed = $('solutionInput').value;
    if (!solutionLetters(typed, wsLang())) return;
    if (!solutionMatches(typed, st.puzzle.solution, wsLang())) {
      status(msg('Dat is het nog niet. Lees de lichte letters van links naar rechts, rij voor rij.'));
      $('solutionInput').select();
      return;
    }
    st.sol = 'solved';
    finish(st.watch.stop(), true);
  });
  $('solutionShow').addEventListener('click', () => {
    if (box.dataset.done) return;
    st.sol = 'shown';
    finish(st.watch.stop(), true);
  });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.puzzle) return;
  saveProgress(progressGame(), ctx.level, ctx.pick.id, { found: [...st.found], ms: Math.round(st.watch.value()), shape: st.shape, ...(st.puzzle.solution ? { sol: st.sol } : {}) });
}

boot();
