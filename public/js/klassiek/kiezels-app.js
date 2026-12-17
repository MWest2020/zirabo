// Kiezels page: small groups of pebbles fall into a narrow tray; a full row clears, a full row in one
// colour counts three times, and after a clear every loose pebble rolls down on its own. Behind the
// flag `kiezels`. Endless (no puzzle of the day, no archive): the easiest pace is free, the others
// belong to the full version. Rules in kiezels.js; why it is our own game: docs/design.md#kiezels-17-dec-2026.
import {
  W, H, KZ_LEVELS, KZ_LABELS, KZ_SPEED, newGame, nextPiece, move, rotate, fits, fullRows, settle, snapshot, restore,
} from './kiezels.js';
import { loadProgress, saveProgress, loadPref, savePref, isNativeApp } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, puzzleFinished, puzzleUrl } from './shell.js';
import { randomSeed } from './rng.js';
import { tx } from './lang.js';

const GAME = 'kiezels';
const FADE_MS = 240;
const MARKS = ['', 'stip', 'ring', 'streep', 'kruis'];
const MARKS_EN = ['', 'dot', 'ring', 'bar', 'cross'];

const st = {
  ctx: null,
  g: null,
  speed: 1000,
  timer: 0,
  running: false,
  paused: false, // paused by the player (P, the pause button)
  busy: false, // a row is fading
  ended: false,
};

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
const howOpen = () => document.getElementById('howDialog')?.open === true;
const bestKey = () => `kiezels:best:${st.ctx.level}`;

async function boot() {
  const ctx = await startPage({ game: GAME, levels: KZ_LEVELS, defaultLevel: 'rustig', flag: 'kiezels', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  st.speed = KZ_SPEED[ctx.level];
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, KZ_LABELS);
  more();
  st.g = restore(loadProgress(GAME, ctx.level, ctx.pick.id), ctx.pick.seed) ?? newGame(ctx.pick.seed);
  buildTray();
  bindTools();
  bindKeys();
  bindTouch();
  bindPause();
  testHook();
  render();
  if (st.g.over) { end(); return; }
  status(st.g.i ? `${tx('Verder waar je was.', 'Picking up where you left off.')} ${rowsLine()}` : 'Laat de kiezels vallen.');
  window.addEventListener('pagehide', persist);
  run();
}

/** "Meer puzzels": its new-puzzle button starts a new game here. */
function more() {
  renderMore(st.ctx);
  const b = $('newPuzzle');
  if (b) b.textContent = b.textContent.replace('Nieuwe puzzel', 'Nieuw spel');
}

// ---------- the clock: one row per tick, at a fixed pace ----------

function run() {
  if (st.running || st.ended || st.paused || st.busy || document.hidden || howOpen() || document.querySelector('dialog[open]')) return;
  st.running = true;
  schedule();
}

function stop() {
  st.running = false;
  clearTimeout(st.timer);
}

function schedule() {
  clearTimeout(st.timer);
  st.timer = setTimeout(() => {
    if (!st.running) return;
    fall();
    if (st.running) schedule();
  }, st.speed);
}

function bindPause() {
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); persist(); } else run(); });
  // the how-to card (howto.js) and the unlock dialog hold the game
  document.addEventListener('zb:how', (e) => { if (e.detail === 'open') stop(); else run(); });
  const dlg = $('unlockDialog');
  new MutationObserver(() => { if (dlg.open) stop(); else run(); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
}

function togglePause() {
  if (st.ended) return;
  st.paused = !st.paused;
  if (st.paused) { stop(); status('Pauze. Tik op het bakje of druk op P om verder te gaan.'); }
  else { status(rowsLine()); run(); }
  $('pauseBtn')?.setAttribute('aria-pressed', String(st.paused));
}

// ---------- moves ----------

const live = () => !st.ended && !st.busy && !st.paused && !!st.g?.piece && !howOpen() && !document.querySelector('dialog[open]');

function act(fn) {
  if (!live()) return;
  if (fn()) render();
}

/** One row down; a group that cannot fall any further lands. */
function fall() {
  if (!live()) return;
  const p = st.g.piece;
  if (fits(st.g.board, p.cells, p.r + 1, p.c)) { p.r += 1; render(); return; }
  land();
}

function dropNow() {
  if (!live()) return;
  const p = st.g.piece;
  while (fits(st.g.board, p.cells, p.r + 1, p.c)) p.r += 1;
  land();
  // a fresh full row of time for the next group
  if (st.running) schedule();
}

/** The group rests. Full rows fade out calmly first (not with reduced motion), then the rules settle it. */
function land() {
  const { g } = st;
  const before = g.board.slice();
  for (const [dr, dc] of g.piece.cells) before[(g.piece.r + dr) * W + (g.piece.c + dc)] = g.piece.colour;
  const full = fullRows(before);
  if (full.length && !reduced()) {
    st.busy = true;
    stop();
    draw(before, null, new Set(full.map((f) => f.row)));
    setTimeout(() => { st.busy = false; settled(); run(); }, FADE_MS);
    return;
  }
  settled();
}

function settled() {
  const r = settle(st.g);
  render();
  persist();
  if (r.over) { end(); return; }
  if (r.rows) {
    const mono = r.steps.reduce((n, s) => n + s.mono, 0);
    const chain = r.steps.length > 1 ? tx(` Een kettingreactie van ${r.steps.length}!`, ` A chain of ${r.steps.length}!`) : '';
    status(tx(`${r.rows === 1 ? 'Een rij' : `${r.rows} rijen`} weg${mono ? ', in één kleur' : ''}: +${r.points}.${chain}`,
      `${r.rows === 1 ? 'A row' : `${r.rows} rows`} gone${mono ? ', in one colour' : ''}: +${r.points}.${chain}`));
  } else status(rowsLine());
}

const rowsLine = () => tx(`Rijen: ${st.g.rows}.`, `Rows: ${st.g.rows}.`);

// ---------- drawing ----------

function buildTray() {
  const tray = $('tray');
  tray.textContent = '';
  for (let i = 0; i < W * H; i++) tray.append(h('span', { class: 'kz-cell' }));
  const next = $('next');
  next.textContent = '';
  for (let i = 0; i < 9; i++) next.append(h('span', { class: 'kz-cell' }));
}

function render() {
  const { g } = st;
  draw(g.board, g.over ? null : g.piece, null);
  // the next group, in a 3×3 box
  const n = nextPiece(g);
  // centred in the box
  const rs = n.cells.map(([r]) => r);
  const cs = n.cells.map(([, c]) => c);
  const minR = Math.min(...rs) - Math.floor((3 - (Math.max(...rs) - Math.min(...rs) + 1)) / 2);
  const minC = Math.min(...cs) - Math.floor((3 - (Math.max(...cs) - Math.min(...cs) + 1)) / 2);
  const on = new Set(n.cells.map(([r, c]) => (r - minR) * 3 + (c - minC)));
  [...$('next').children].forEach((cell, i) => { cell.className = on.has(i) ? `kz-cell p${n.colour}` : 'kz-cell'; });
  $('next').setAttribute('aria-label', tx(`Hierna: ${n.cells.length === 1 ? 'één kiezel' : `${n.cells.length} kiezels`}, ${MARKS[n.colour]}`,
    `Next: ${n.cells.length === 1 ? 'one pebble' : `${n.cells.length} pebbles`}, ${MARKS_EN[n.colour]}`));
  $('score').textContent = String(g.score);
}

function draw(board, piece, fading) {
  const live = new Map();
  if (piece) for (const [dr, dc] of piece.cells) live.set((piece.r + dr) * W + (piece.c + dc), piece.colour);
  const cells = $('tray').children;
  for (let i = 0; i < W * H; i++) {
    const v = live.get(i) ?? board[i];
    let cls = v ? `kz-cell p${v}` : 'kz-cell';
    if (live.has(i)) cls += ' live';
    if (fading?.has(Math.floor(i / W))) cls += ' gone';
    if (cells[i].className !== cls) cells[i].className = cls;
  }
}

function end() {
  st.ended = true;
  stop();
  const { g, ctx } = st;
  const best = Number(loadPref(bestKey(), 0)) || 0;
  const record = g.score > best;
  if (record) savePref(bestKey(), g.score);
  saveProgress(GAME, ctx.level, ctx.pick.id, null);
  puzzleFinished(ctx);
  $('app').dataset.done = 'true';
  $('endScore').textContent = tx(`${g.score} ${g.score === 1 ? 'punt' : 'punten'} · ${g.rows} ${g.rows === 1 ? 'rij' : 'rijen'}`,
    `${g.score} ${g.score === 1 ? 'point' : 'points'} · ${g.rows} ${g.rows === 1 ? 'row' : 'rows'}`);
  $('endBest').textContent = record ? (best ? 'Je beste tot nu toe.' : 'Je eerste score op dit tempo.') : tx(`Je beste: ${best} punten.`, `Your best: ${best} points.`);
  $('end').hidden = false;
  $('tools').hidden = true;
  // one way on: the card's own button (not a second one below it)
  const again = $('newPuzzle');
  if (again) again.hidden = true;
  status('');
  if (!document.querySelector('dialog[open]')) $('againBtn').focus({ preventScroll: true });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx, g } = st;
  if (!ctx || !g || st.ended || g.over) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, snapshot(g));
}

// ---------- controls ----------

function bindTools() {
  $('leftBtn').addEventListener('click', () => act(() => move(st.g, -1)));
  $('rightBtn').addEventListener('click', () => act(() => move(st.g, 1)));
  $('turnBtn').addEventListener('click', () => act(() => rotate(st.g)));
  $('dropBtn').addEventListener('click', () => dropNow());
  $('pauseBtn').addEventListener('click', () => togglePause());
  $('againBtn').addEventListener('click', () => {
    location.replace(puzzleUrl(GAME, st.ctx.level, { seed: randomSeed() }));
  });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    // Space and Enter on a button press that button
    if ((k === ' ' || k === 'Enter') && e.target?.closest?.('button, a')) return;
    if (k === 'p' || k === 'P') { e.preventDefault(); togglePause(); return; }
    if (!live()) return;
    if (k === 'ArrowLeft') { e.preventDefault(); act(() => move(st.g, -1)); }
    else if (k === 'ArrowRight') { e.preventDefault(); act(() => move(st.g, 1)); }
    else if (k === 'ArrowUp' || k === 'x' || k === 'X') { e.preventDefault(); act(() => rotate(st.g)); }
    else if (k === 'ArrowDown') { e.preventDefault(); fall(); if (st.running) schedule(); }
    else if (k === ' ') { e.preventDefault(); dropNow(); }
  });
}

/**
 * On the tray itself: a tap turns the group, a sideways drag moves it column by column, a quick swipe
 * down lets it fall. When paused, a tap goes on.
 */
function bindTouch() {
  const tray = $('tray');
  let t = null;
  tray.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // a gesture belongs to the group that was falling when it started
    t = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, at: performance.now(), moved: 0, i: st.g?.i };
    tray.setPointerCapture?.(e.pointerId);
  });
  tray.addEventListener('pointermove', (e) => {
    if (!t || e.pointerId !== t.id || !live() || t.i !== st.g.i) return;
    const cw = tray.clientWidth / W;
    if (!(cw > 0)) return;
    while (e.clientX - t.last >= cw) { t.last += cw; t.moved++; act(() => move(st.g, 1)); }
    while (t.last - e.clientX >= cw) { t.last -= cw; t.moved++; act(() => move(st.g, -1)); }
  });
  const up = (e) => {
    if (!t || e.pointerId !== t.id) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    const dt = Math.max(1, performance.now() - t.at);
    const moved = t.moved;
    const same = t.i === st.g?.i;
    t = null;
    if (e.type === 'pointercancel') return;
    if (st.paused) { if (Math.hypot(dx, dy) < 12) togglePause(); return; }
    if (!same) return;
    if (!moved && dy > 48 && Math.abs(dx) < dy && dy / dt > 0.35) { dropNow(); return; }
    if (!moved && Math.hypot(dx, dy) < 12) act(() => rotate(st.g));
  };
  tray.addEventListener('pointerup', up);
  tray.addEventListener('pointercancel', up);
  tray.addEventListener('lostpointercapture', () => { t = null; });
}

/** Localhost with a port only (the e2e tests, never a preview, the public site or the app): set a board. */
function testHook() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname) || !location.port || isNativeApp()) return;
  window.__kzTest = {
    state: () => ({ ...snapshot(st.g), colour: st.g.piece.colour, shape: st.g.piece.shape, running: st.running, over: st.g.over, ended: st.ended }),
    setBoard(rows) {
      // rows: strings of W characters, top first, '.' empty or 1..4; aligned to the bottom
      st.g.board.fill(0);
      rows.forEach((row, k) => { [...row].forEach((ch, c) => { st.g.board[(H - rows.length + k) * W + c] = ch === '.' ? 0 : Number(ch); }); });
      render();
    },
    setPiece(cells, colour, r, c) {
      Object.assign(st.g.piece, { cells, colour, r, c, shape: 'test' });
      render();
    },
  };
}

boot();
