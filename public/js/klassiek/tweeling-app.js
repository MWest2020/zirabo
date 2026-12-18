// Verdubbel page (id 'tweeling'): slide the tiles, two equal tiles become one (tweeling.js), behind the flag
// `tweeling`. An endless game, no puzzle of the day and no archive: free on 4×4 as often as you like,
// 5×5 and 6×6 with the full version. Swipe on the board or use the arrow keys (or WASD); undo takes
// back one move (the new tile too, never a different one); the best score per size stays on the
// device. When no move is left, a calm card says so, with the score, the best and "Nieuw spel".
import { TW_LEVELS, TW_LABELS, newGame, move, canMove, tone, validState, biggest } from './tweeling.js';
import { loadProgress, saveProgress, loadPref, savePref, rememberExtra } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, puzzleFinished } from './shell.js';
import { tx } from './lang.js';
import { decorateEnd } from './endcard.js';

const GAME = 'tweeling';
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down',
};
const SWIPE_PX = 24;
const DIR_WORD = { left: 'links', right: 'rechts', up: 'omhoog', down: 'omlaag' };
const DIR_EN = { left: 'left', right: 'right', up: 'up', down: 'down' };

const st = { ctx: null, s: null, prev: null, best: 0, over: false };

/** The e2e tests (localhost with a port only, never the app, which is https://localhost): a fixed board for one game (`nr`). */
function testBoard(n, seed) {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname) && location.port;
  const t = local ? window.__zbTweelingBoard : null;
  return t && t.nr === seed ? validState({ n, rng: 12345, score: 0, moves: 0, ...t }, n) : null;
}

async function boot() {
  const ctx = await startPage({ game: GAME, levels: TW_LEVELS, defaultLevel: '4', flag: 'tweeling', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, TW_LABELS);
  renderMore(ctx);
  const n = Number(ctx.level);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const restored = validState(saved?.s, n);
  st.s = restored ?? testBoard(n, ctx.pick.seed) ?? newGame(ctx.pick.seed, ctx.level);
  // an undo step only belongs to the game it was saved with
  st.prev = restored ? validState(saved?.prev, n) : null;
  st.best = Math.max(Number(loadPref(`tweeling:best:${n}`, 0)) || 0, st.s.score);
  buildBoard();
  bindInput();
  render();
  if (!canMove(st.s.cells, n)) finish(false);
  else status('');
  window.addEventListener('pagehide', persist);
}

// ---------- building and input ----------

function buildBoard() {
  const { n } = st.s;
  const grid = $('grid');
  grid.textContent = '';
  grid.dataset.n = String(n);
  for (let i = 0; i < n * n; i++) grid.append(h('div', { class: 'tw-cell', 'data-i': i, role: 'img' }));
}

function bindInput() {
  $('undoBtn').addEventListener('click', undo);
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = KEYS[e.key];
    // after the end the arrows scroll again (to the card and the bar below)
    if (!dir || st.over) return;
    e.preventDefault(); // the arrows never scroll the page while playing
    play(dir);
  });
  // a swipe anywhere on the board: the longer way of the finger decides, at least SWIPE_PX
  const board = $('grid');
  let from = null;
  board.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    from = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  const end = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    from = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    play(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  };
  // the finger or the mouse may be let go outside the board
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', (e) => { if (from && e.pointerId === from.id) from = null; });
}

// ---------- playing ----------

function play(dir) {
  if (st.over) return;
  const next = move(st.s, dir);
  if (!next) { status(tx(`Naar ${DIR_WORD[dir]} schuift niets.`, `Nothing slides ${DIR_EN[dir]}.`)); return; }
  st.prev = st.s;
  st.s = next;
  if (st.s.score >= st.best && st.s.score > 0) {
    st.best = st.s.score;
    savePref(`tweeling:best:${st.s.n}`, st.best);
  }
  render(next);
  persist();
  if (!canMove(st.s.cells, st.s.n)) { finish(true); return; }
  status('');
}

function undo() {
  if (!st.prev) return;
  st.s = st.prev;
  st.prev = null; // one step back; the next move makes it possible again
  if (st.over) {
    st.over = false;
    $('app').removeAttribute('data-done');
    $('endCard').hidden = true;
    // the game goes on: the tile continues it again
    if (st.ctx.pick.kind === 'extra') rememberExtra(GAME, st.ctx.level, st.ctx.pick.seed);
  }
  render();
  persist();
  status('Eén zet terug.');
}

function finish(fresh) {
  st.over = true;
  puzzleFinished(st.ctx);
  $('app').dataset.done = 'true';
  $('endScore').textContent = String(st.s.score);
  $('endBest').textContent = String(st.best);
  $('endBig').textContent = String(biggest(st.s.cells));
  decorateEnd($('endCard'), 'over');
  $('endCard').hidden = false;
  if (!$('endNew').dataset.bound) {
    $('endNew').dataset.bound = '1';
    $('endNew').addEventListener('click', () => $('newPuzzle')?.click());
  }
  status(fresh ? 'Geen zet meer.' : '');
  render();
  if (fresh) $('endNew').focus({ preventScroll: true });
}

// ---------- drawing ----------

function render(changed = null) {
  const { n, cells, score } = st.s;
  const nodes = $('grid').children;
  for (let i = 0; i < n * n; i++) {
    const v = cells[i];
    const cell = nodes[i];
    cell.textContent = v ? String(v) : '';
    cell.className = `tw-cell${v ? ` tw-t tw${tone(v)}` : ''}${v >= 4096 ? ' tw-top' : ''}${v >= 1000 ? ' tw-long' : ''}${v >= 10000 ? ' tw-longer' : ''}`;
    if (changed && changed.last === i) cell.classList.add('tw-new');
    if (changed && changed.merged.includes(i)) cell.classList.add('tw-join');
    cell.setAttribute('aria-label', tx(`rij ${Math.floor(i / n) + 1}, kolom ${(i % n) + 1}: ${v || 'leeg'}`, `row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}: ${v || 'empty'}`));
  }
  $('score').textContent = String(score);
  $('best').textContent = String(st.best);
  $('undoBtn').disabled = !st.prev;
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.s) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { s: st.s, prev: st.prev });
}

boot();
