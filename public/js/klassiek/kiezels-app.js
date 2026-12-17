// Kiezels page: groups of four pebbles (seven shapes) fall into a tray of 11 by 18; a full row clears
// and the rows above move down, more rows at once count more. Behind the flag `kiezels`. Endless (no puzzle of the day, no archive): the easiest pace is free, the others
// belong to the full version. Rules in kiezels.js; why it is our own game: docs/design.md#kiezels-17-dec-2026.
import {
  W, H, KZ_LEVELS, KZ_LABELS, KZ_SPEED, SHAPES, cellsOf, newGame, nextPiece, move, rotate, fits, fullRows, settle, snapshot, restore,
} from './kiezels.js';
import { loadProgress, saveProgress, loadPref, savePref, isNativeApp } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, puzzleFinished, puzzleUrl } from './shell.js';
import { randomSeed } from './rng.js';
import { tx } from './lang.js';
import { decorateEnd } from './endcard.js';

const GAME = 'kiezels';
const FADE_MS = 240;
const MARKS = ['', 'stip', 'ring', 'streep', 'kruis', 'driehoek', 'twee stippen', 'ruit'];
const MARKS_EN = ['', 'dot', 'ring', 'bar', 'cross', 'triangle', 'two dots', 'diamond'];
/** The preview box: 4 columns by 2 rows holds every group in its first turn. */
const NEXT_W = 4;
const NEXT_H = 2;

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

/** One row down by the player's hand; the clock starts a fresh row of time. */
function softDrop() {
  fall();
  if (st.running) schedule();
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
    draw(before, null, new Set(full));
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
    status(tx(`${r.rows === 1 ? 'Een rij weg' : `${r.rows} rijen tegelijk weg`}: +${r.points}.`,
      `${r.rows === 1 ? 'Row cleared' : `${r.rows} rows at once`}: +${r.points}.`));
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
  for (let i = 0; i < NEXT_W * NEXT_H; i++) next.append(h('span', { class: 'kz-cell' }));
}

function render() {
  const { g } = st;
  draw(g.board, g.over ? null : g.piece, null);
  // the next group in its first turn, centred in the 4×2 box
  const n = nextPiece(g);
  const rs = n.cells.map(([r]) => r);
  const cs = n.cells.map(([, c]) => c);
  const minR = Math.min(...rs) - Math.floor((NEXT_H - (Math.max(...rs) - Math.min(...rs) + 1)) / 2);
  const minC = Math.min(...cs) - Math.floor((NEXT_W - (Math.max(...cs) - Math.min(...cs) + 1)) / 2);
  const on = new Set(n.cells.map(([r, c]) => (r - minR) * NEXT_W + (c - minC)));
  [...$('next').children].forEach((cell, i) => { cell.className = on.has(i) ? `kz-cell p${n.colour}` : 'kz-cell'; });
  // a group one cell narrower or lower than the box would sit off centre: half a cell over (klassiek.css)
  $('next').dataset.dx = (NEXT_W - (Math.max(...cs) - Math.min(...cs) + 1)) % 2 ? '1' : '0';
  $('next').dataset.dy = (NEXT_H - (Math.max(...rs) - Math.min(...rs) + 1)) % 2 ? '1' : '0';
  $('next').setAttribute('aria-label', tx(`Hierna: vier kiezels, ${MARKS[n.colour]}`, `Next: four pebbles, ${MARKS_EN[n.colour]}`));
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
  $('endScore').textContent = String(g.score);
  $('endRows').textContent = String(g.rows);
  $('endBest').textContent = String(Math.max(best, g.score));
  $('endNote').textContent = record ? (best ? tx('Je beste tot nu toe.', 'Your best so far.') : tx('Je eerste score op dit tempo.', 'Your first score at this pace.')) : '';
  decorateEnd($('end'), 'over');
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
    else if (k === 'ArrowUp' || k === 'x' || k === 'X') { e.preventDefault(); act(() => rotate(st.g, 1)); }
    else if (k === 'z' || k === 'Z') { e.preventDefault(); act(() => rotate(st.g, -1)); }
    else if (k === 'ArrowDown') { e.preventDefault(); softDrop(); }
    else if (k === ' ') { e.preventDefault(); dropNow(); }
  });
}

/**
 * On the tray itself: a tap turns the group, a sideways drag moves it column by column, a slow drag
 * down moves it down row by row (and never ends in a drop), a quick swipe down lets it fall. When paused, a tap goes on.
 */
function bindTouch() {
  const tray = $('tray');
  let t = null;
  tray.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    // a gesture belongs to the group that was falling when it started
    t = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, lastY: e.clientY, at: performance.now(), moved: 0, down: 0, i: st.g?.i };
    tray.setPointerCapture?.(e.pointerId);
  });
  tray.addEventListener('pointermove', (e) => {
    if (!t || e.pointerId !== t.id || !live() || t.i !== st.g.i) return;
    const cw = tray.clientWidth / W;
    if (!(cw > 0)) return;
    while (e.clientX - t.last >= cw) { t.last += cw; t.moved++; act(() => move(st.g, 1)); }
    while (t.last - e.clientX >= cw) { t.last -= cw; t.moved++; act(() => move(st.g, -1)); }
    // a slow drag straight down: row by row (a quick swipe drops it all the way on release)
    const ch = tray.clientHeight / H;
    const slow = (e.clientY - t.y) / Math.max(1, performance.now() - t.at) <= 0.35;
    if (!t.moved && slow && ch > 0) {
      while (e.clientY - t.lastY >= ch * 1.5 && live() && t.i === st.g.i) {
        t.lastY += ch;
        t.down++;
        softDrop();
      }
    }
  });
  const up = (e) => {
    if (!t || e.pointerId !== t.id) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    const dt = Math.max(1, performance.now() - t.at);
    const moved = t.moved;
    const down = t.down;
    const same = t.i === st.g?.i;
    t = null;
    if (e.type === 'pointercancel') return;
    if (st.paused) { if (Math.hypot(dx, dy) < 12) togglePause(); return; }
    if (!same) return;
    if (!moved && !down && dy > 48 && Math.abs(dx) < dy && dy / dt > 0.35) { dropNow(); return; }
    if (!moved && !down && Math.hypot(dx, dy) < 12) act(() => rotate(st.g, 1));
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
      // rows: strings of W characters, top first, '.' empty or 1..7; aligned to the bottom
      st.g.board.fill(0);
      rows.forEach((row, k) => { [...row].forEach((ch, c) => { st.g.board[(H - rows.length + k) * W + c] = ch === '.' ? 0 : Number(ch); }); });
      render();
    },
    setPiece(shape, rot, r, c) {
      Object.assign(st.g.piece, { shape, rot, cells: cellsOf(shape, rot), colour: SHAPES[shape].colour, r, c });
      render();
    },
  };
}

boot();
