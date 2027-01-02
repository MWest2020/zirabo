// Kruiswoord page: today's crossword per level (or a new one), in Dutch or English (our own clues),
// behind the flag `kruiswoord`. Tap a square (again: the other direction), type with the keyboard on
// the page or a real one. Controleer marks wrong letters (red with a stripe), Hint fills one letter.
import { generateCrossword, KW_LEVELS, KW_LABELS, KW_LANGS, cellsOfEntry, nextSquare, prevSquare } from './crossword.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, loadJson, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg, tx, lang, MORE } from './lang.js';
import { KEYBOARDS, keyLetter, isGameWord } from './letters.js';
import { showEnd } from './endcard.js';
import { useNeutral } from './neutral.js';

const GAME = 'kruiswoord';
const DIR = { across: 'horizontaal', down: 'verticaal' };
const DIR_EN = { across: 'across', down: 'down' };
const dirWord = (d) => tx(DIR[d], DIR_EN[d]);

const st = {
  ctx: null,
  lang: 'nl',
  p: null, // { rows, cols, grid, entries }
  letters: [], // rows*cols, '' empty
  revealed: new Set(),
  wrong: new Set(),
  sel: -1,
  dir: 'across',
  hints: 0,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: KW_LEVELS, defaultLevel: 'normaal', flag: 'kruiswoord' });
  if (!ctx) return;
  st.ctx = ctx;
  // German, French and Spanish (flag taal-defres): the page's own language, no switch; Dutch and English
  // pages keep their NL/EN choice (the platform's language until the player picks one here)
  const own = MORE.includes(lang());
  const want = own ? lang() : loadPref('kruiswoord:taal', lang());
  st.lang = KW_LANGS.includes(want) ? want : 'nl';
  if (own && $('langs')) $('langs').hidden = true;
  let words;
  try {
    // English (flag en-neutraal): the list that reads the same in the US and the UK for new puzzles and days from
    // daily.enNeutralFrom; else the list of 1 Jan 2027, so a day played before keeps its crossword
    const file = st.lang === 'en' && !useNeutral(ctx, 'en') ? 'en-v1' : st.lang;
    ({ words } = await loadJson(`/klassiek/kruiswoord/woorden-${file}.json`));
  } catch {
    status('De woordenlijst kon niet laden. Herlaad de pagina.');
    return;
  }
  st.p = generateCrossword(words, ctx.pick.seed, ctx.level, st.lang);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, KW_LABELS);
  renderMore(ctx);
  bindLangs();

  const { rows, cols } = st.p;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id);
  const saved = all?.[st.lang];
  st.letters = new Array(rows * cols).fill('');
  if (saved && Array.isArray(saved.letters) && saved.letters.length === rows * cols) {
    saved.letters.forEach((ch, i) => { if (typeof ch === 'string' && [...ch].length === 1 && ch === ch.toUpperCase() && isGameWord(ch.toLowerCase(), st.lang) && isLetter(i)) st.letters[i] = ch; });
    if (Array.isArray(saved.revealed)) for (const i of saved.revealed) if (Number.isInteger(i) && isLetter(i)) st.revealed.add(i);
  }
  st.hints = Number.isInteger(saved?.hints) ? saved.hints : 0;
  const first = st.p.entries[0];
  st.sel = first.row * cols + first.col;
  st.dir = first.dir;
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildGrid();
  buildKeys();
  buildClues();
  bindTools();
  bindKeys();
  render();
  if (solved()) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    // this language's own time first (each language is played on its own)
    finish(Number(saved?.ms) || done?.ms || 0, false);
  } else {
    st.watch.start();
    // KISS: how to play is on the card; nothing to say yet
    status(st.ctx.kiss ? '' : msg('{n} woorden. Tik een vakje en typ.', { n: st.p.entries.length }));
  }
  window.addEventListener('pagehide', persist);
}

const isLetter = (i) => !!st.p.grid[Math.floor(i / st.p.cols)]?.[i % st.p.cols];
const answer = (i) => st.p.grid[Math.floor(i / st.p.cols)][i % st.p.cols];
const solved = () => st.letters.every((ch, i) => !isLetter(i) || ch === answer(i));
const idx = ([r, c]) => r * st.p.cols + c;

/** The entry through square `i` in `dir`, or null. */
function entryAt(i, dir) {
  const r = Math.floor(i / st.p.cols);
  const c = i % st.p.cols;
  return st.p.entries.find((e) => e.dir === dir && (dir === 'across'
    ? e.row === r && c >= e.col && c < e.col + e.word.length
    : e.col === c && r >= e.row && r < e.row + e.word.length)) ?? null;
}

const current = () => entryAt(st.sel, st.dir) ?? entryAt(st.sel, st.dir === 'across' ? 'down' : 'across');

// ---------- building ----------

function buildGrid() {
  const { rows, cols, grid } = st.p;
  const box = $('grid');
  box.textContent = '';
  box.dataset.cols = String(cols);
  // the grid sizes itself to the stage from its columns and rows (klassiek.css .kw-grid)
  box.style.setProperty('--cols', String(cols));
  box.style.setProperty('--rows', String(rows));
  const nums = new Map(st.p.entries.map((e) => [e.row * cols + e.col, e.num]));
  for (let i = 0; i < rows * cols; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    if (!grid[r][c]) { box.append(h('span', { class: 'kw-block', 'aria-hidden': 'true' })); continue; }
    const cell = h('button', { type: 'button', class: 'kw-cell', 'data-i': i, 'data-r': r, 'data-c': c, tabindex: '-1' },
      nums.has(i) ? h('span', { class: 'kw-num', 'aria-hidden': 'true' }, String(nums.get(i))) : null,
      h('span', { class: 'kw-ch' }));
    cell.addEventListener('click', () => pick(i));
    box.append(cell);
  }
}

function buildKeys() {
  const keys = $('keys');
  keys.textContent = '';
  (KEYBOARDS[st.lang] ?? KEYBOARDS.nl).forEach((row, k) => {
    const line = h('div', { class: 'kw-row' });
    for (const ch of row) line.append(h('button', { type: 'button', class: 'kw-key', 'data-key': ch, onclick: () => type(ch) }, ch));
    if (k === 2) line.append(h('button', { type: 'button', class: 'kw-key kw-wide', 'data-key': 'back', 'aria-label': 'Wissen', onclick: () => back() }, '⌫'));
    keys.append(line);
  });
}

function buildClues() {
  let box = $('clues');
  box.textContent = '';
  if (st.ctx.kiss) {
    // KISS: the bar above shows the clue being played; the whole list waits behind one tap
    const all = h('details', { class: 'kw-all' }, h('summary', {}, 'Alle omschrijvingen'));
    const parts = h('div', { class: 'kw-clues' });
    all.append(parts);
    box.append(all);
    box.classList.add('kw-folded');
    box = parts;
  }
  for (const dir of ['across', 'down']) {
    const list = h('ol', { class: 'kw-list' });
    for (const e of st.p.entries.filter((x) => x.dir === dir)) {
      const li = h('li', { 'data-num': e.num, 'data-dir': dir },
        h('button', { type: 'button', class: 'kw-li', onclick: () => { st.dir = dir; st.sel = e.row * st.p.cols + e.col; firstOpen(); render(); $('grid').scrollIntoView({ block: 'nearest' }); } },
          h('b', {}, String(e.num)), ' ', e.clue, h('span', { class: 'kw-len' }, ` (${e.word.length})`)));
      list.append(li);
    }
    box.append(h('div', { class: 'kw-part' }, h('h2', {}, dir === 'across' ? 'Horizontaal' : 'Verticaal'), list));
  }
}

function bindLangs() {
  for (const b of $('langs').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === st.lang));
    b.addEventListener('click', () => {
      if (b.dataset.lang === st.lang) return;
      persist();
      savePref('kruiswoord:taal', b.dataset.lang);
      location.reload();
    });
  }
}

function bindTools() {
  $('checkBtn').addEventListener('click', () => check());
  $('hintBtn').addEventListener('click', () => hint());
  $('prevClue').addEventListener('click', () => step(-1));
  $('nextClue').addEventListener('click', () => step(1));
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || !st.p || st.done) return;
    const k = e.key;
    // letters and Backspace from anywhere on the page (nothing else here takes typing)
    const ch = keyLetter(k, st.lang); // a letter of the puzzle's language (ä in German, ñ in Spanish)
    if (ch) {
      e.preventDefault();
      // German ß types S, S: only where both land in this word, the square typed in and the open one right
      // after it (never over a hint letter or a crossing word's letter, never on into the next word)
      if (ch.length > 1) {
        const cells = st.sel < 0 ? [] : cellsOfEntry(current()).map(idx);
        const next = cells[cells.indexOf(st.sel) + 1];
        if (st.done || st.revealed.has(st.sel) || next === undefined || st.letters[next] || st.revealed.has(next)) return;
      }
      for (const c of ch) type(c);
      return;
    }
    if (k === 'Backspace') { e.preventDefault(); back(); return; }
    // the arrows and space on a square, or with nothing in focus (a click on a square in Safari does
    // not focus it); the arrows also right after a tap on the page's keys, the clue bar, a clue or a tool
    const t = e.target;
    const onBoard = t?.classList?.contains('kw-cell') || t === document.body || t === document.documentElement;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (k in moves && (onBoard || t?.closest?.('#keys, #clueBar, #tools, .kw-li'))) { e.preventDefault(); move(...moves[k]); return; }
    if (k === ' ' && onBoard) { e.preventDefault(); toggleDir(); }
  });
}

// ---------- playing ----------

function pick(i) {
  if (i === st.sel) toggleDir();
  else {
    st.sel = i;
    if (!entryAt(i, st.dir)) st.dir = st.dir === 'across' ? 'down' : 'across';
  }
  render();
  focusSel();
}

function toggleDir() {
  const other = st.dir === 'across' ? 'down' : 'across';
  if (entryAt(st.sel, other)) st.dir = other;
  render();
}

function move(dr, dc) {
  const { rows, cols } = st.p;
  let r = Math.floor(st.sel / cols) + dr;
  let c = (st.sel % cols) + dc;
  while (r >= 0 && c >= 0 && r < rows && c < cols) {
    if (isLetter(r * cols + c)) {
      st.sel = r * cols + c;
      const want = dr ? 'down' : 'across';
      if (entryAt(st.sel, want)) st.dir = want;
      else if (!entryAt(st.sel, st.dir)) st.dir = st.dir === 'across' ? 'down' : 'across';
      render();
      focusSel();
      return;
    }
    r += dr; c += dc;
  }
}

/** Next (+1) or previous (-1) clue, in list order. */
function step(d) {
  const list = st.p.entries;
  const at = list.indexOf(current());
  const e = list[(at + d + list.length) % list.length];
  st.dir = e.dir;
  st.sel = e.row * st.p.cols + e.col;
  firstOpen();
  render();
}

/** Moves the selection to the first empty square of the current word, if any. */
function firstOpen() {
  const e = current();
  const open = cellsOfEntry(e).map(idx).find((i) => !st.letters[i]);
  if (open !== undefined) st.sel = open;
}

// typing walks on by itself: the next empty square of the word, then the next word with an empty
// square (Mark, 17 Dec 2026: no extra key needed); a hint letter is never typed over
function type(ch) {
  if (st.done || st.sel < 0) return;
  const e = current();
  const cells = cellsOfEntry(e).map(idx);
  // a hint letter stays: type into the next empty square of the word after it, else the next one
  // that is not a hint letter
  if (st.revealed.has(st.sel)) {
    const rest = cells.slice(cells.indexOf(st.sel) + 1);
    const free = rest.find((i) => !st.letters[i]) ?? rest.find((i) => !st.revealed.has(i));
    if (free === undefined) return;
    st.sel = free;
  }
  st.letters[st.sel] = ch;
  st.wrong.delete(st.sel);
  const next = nextSquare(st.p, e, st.sel, (i) => !!st.letters[i], (i) => st.revealed.has(i));
  st.sel = next.i;
  st.dir = next.entry.dir;
  changed();
}

function back() {
  if (st.done || st.sel < 0) return;
  if (st.letters[st.sel] && !st.revealed.has(st.sel)) {
    st.letters[st.sel] = '';
    st.wrong.delete(st.sel);
  } else {
    // an empty square (or a hint letter): one square back in the word, past hint letters, and clear it
    const prev = prevSquare(cellsOfEntry(current()).map(idx), st.sel, (i) => st.revealed.has(i));
    if (prev !== null) {
      st.sel = prev;
      st.letters[prev] = '';
      st.wrong.delete(prev);
    }
  }
  changed();
}

function check() {
  if (st.done) return;
  st.wrong.clear();
  st.letters.forEach((ch, i) => { if (ch && ch !== answer(i)) st.wrong.add(i); });
  render();
  status(st.wrong.size ? msg('{size} {size|letter klopt|letters kloppen} niet (rood doorgestreept).', { size: st.wrong.size }) : 'Alles wat er staat, klopt.');
}

function hint() {
  if (st.done) return;
  const e = current();
  const cells = cellsOfEntry(e).map(idx);
  const i = [st.sel, ...cells].find((x) => st.letters[x] !== answer(x));
  if (i === undefined) { status('Dit woord klopt al.'); return; }
  st.letters[i] = answer(i);
  st.revealed.add(i);
  st.wrong.delete(i);
  st.hints += 1;
  // on to the first empty square of the word; a full word walks on like typing (never stay on the
  // hint letter, where the next letter could not go)
  const open = cells.find((x) => !st.letters[x]);
  if (open !== undefined) st.sel = open;
  else {
    const next = nextSquare(st.p, e, i, (x) => !!st.letters[x], (x) => st.revealed.has(x));
    st.sel = next.i;
    st.dir = next.entry.dir;
  }
  changed();
}

function changed() {
  render();
  persist();
  if (solved()) { finish(st.watch.stop(), true); return; }
  // the status line is read aloud: only when there is news, never on every letter
  const left = st.letters.filter((ch, i) => isLetter(i) && !ch).length;
  if (!left) status('Alles is ingevuld, maar er zit nog een fout in. Controleer helpt.');
}

// ---------- drawing ----------

function render() {
  const e = current();
  const word = new Set(e ? cellsOfEntry(e).map(idx) : []);
  for (const cell of $('grid').querySelectorAll('.kw-cell')) {
    const i = Number(cell.dataset.i);
    cell.querySelector('.kw-ch').textContent = st.letters[i];
    cell.classList.toggle('sel', i === st.sel);
    cell.classList.toggle('word', word.has(i) && i !== st.sel);
    cell.classList.toggle('wrong', st.wrong.has(i));
    cell.classList.toggle('given', st.revealed.has(i));
    const across = entryAt(i, 'across');
    const down = entryAt(i, 'down');
    const where = [across && `${across.num} ${dirWord('across')}`, down && `${down.num} ${dirWord('down')}`].filter(Boolean).join(', ');
    cell.setAttribute('aria-label', `${where}: ${st.letters[i] || msg('leeg')}${st.wrong.has(i) ? msg(', klopt niet') : ''}${st.revealed.has(i) ? ', hint' : ''}`);
    cell.tabIndex = i === st.sel ? 0 : -1;
  }
  if (e) {
    // the clue in the puzzle's language, the frame in the page's; the length never alone on a line
    $('clue').textContent = '';
    $('clue').append(`${e.num} ${dirWord(e.dir)}: `, h('span', { lang: st.lang }, e.clue), `\u00a0(${e.word.length})`);
  }
  for (const li of $('clues').querySelectorAll('li')) {
    const x = st.p.entries.find((y) => y.dir === li.dataset.dir && y.num === Number(li.dataset.num));
    const full = cellsOfEntry(x).every((p) => st.letters[idx(p)]);
    li.classList.toggle('on', x === e);
    li.classList.toggle('full', full);
  }
  $('app').dataset.lang = st.lang;
  // English clues are read as English
  for (const list of $('clues').querySelectorAll('.kw-list')) list.lang = st.lang;
  // the focus follows the selected square when it was on the grid
  if (document.activeElement?.classList?.contains('kw-cell') && Number(document.activeElement.dataset.i) !== st.sel) focusSel();
  $('checkBtn').disabled = st.done;
  $('hintBtn').disabled = st.done;
}

function focusSel() {
  $('grid').querySelector(`.kw-cell[data-i="${st.sel}"]`)?.focus();
}

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  st.wrong.clear();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  const hints = st.hints ? ` (${st.hints} ${st.hints === 1 ? 'hint' : 'hints'})` : '';
  status(msg('Opgelost in {time}{hints}.', { time: formatTime(ms), hints }));
  render();
  bindLevels(ctx, KW_LABELS);
  renderMore(ctx);
  if (fresh) showEnd({ title: msg('Opgelost'), lines: [[msg('Tijd'), formatTime(ms)], ['Hints', st.hints || 0]] });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id) ?? {};
  all[st.lang] = { letters: st.letters, revealed: [...st.revealed], hints: st.hints, ms: Math.round(st.watch.value()) };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
