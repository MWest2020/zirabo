// Inlegwerk page (flag 'inlegwerk', 'preview'): a packing puzzle on a board of hexagons (rules, generator and hint in
// inlegwerk.js). Two or three pieces lie there already; lay the others in until the board is full. Drag a piece to
// its place: a shade shows where it lands and it snaps in. Tap a piece to pick it, tap it again (or Draaien, or R) to
// turn it, tap a cell to lay it there. A laid piece is dragged on, or tapped to go back to the tray. Keys: the arrows
// choose a piece, Enter picks it up, the arrows then move it over the board, R turns it, Enter lays it, Escape puts
// it back; Delete takes a laid piece off. Hint: where one piece goes, or which laid piece is wrong. Every puzzle has one solution.
// No clock unless the player turns it on (kijken.js); the tally stays on this device, only while Voortgang is on.
// Makkelijk is free and endless; Normaal and Moeilijk are in the full version. A reload keeps the game.
import {
  PIECES, TURNS, IW_LEVELS, IW_LABELS, FRAME, generate, turned, nextTurn, cellsOf, centre, outline, hexagon, boxOf,
  layOn, taken, free, hint as findHint, same, tableLayout,
} from './inlegwerk.js';
import { loadProgress, saveProgress, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, stopwatch, puzzleFinished } from './shell.js';
import { msg } from './lang.js';
import { showEnd } from './endcard.js';
import { clockSwitch, progressSwitch, progressOn, tally, reducedMotion } from './kijken.js';
import { record } from './groei.js';

const GAME = 'inlegwerk';
const SVGNS = 'http://www.w3.org/2000/svg';
const MAX_UNDO = 200;
// a pointer that moves less than this is a tap, not a drag; a fingertip rolls a little while it taps
const TAP = { mouse: 5, pen: 6, touch: 10 };
/** How far (in cells) from a free place a dragged piece still snaps into it. */
const SNAP = 0.75;
/** A finger carries the piece this far (pixels) above itself, so it stays in sight. */
const LIFT = 26;
const count = tally(GAME);

const st = {
  ctx: null,
  pz: null,
  at: new Map(), // piece -> its placement, for the pieces the player laid, in the order they were laid
  turn: new Map(), // piece -> how it lies in the tray (kept while it lies on the board)
  undo: [], // the placements before each move
  sel: -1, // the piece picked
  keys: false, // picked with the keys: the arrows move `cur`
  cur: null, // the place on the board the keys point at (one of board.lays)
  hint: null, // the place the last hint showed
  wrong: -1, // the laid piece the last hint pointed out
  hints: 0,
  focus: -1, // the piece in the Tab order (roving)
  drag: null,
  col: undefined, // the column (pixels) that up and down keep to
  lay: null, // tableLayout
  W: 0,
  H: 0,
  z: 10,
  els: new Map(),
  watch: null,
  clock: null,
  done: false,
};

// ---------- words (every key literal, for the message tables) ----------

/** A piece in words, for a screen reader. */
function pieceName(i) {
  switch (PIECES[i].id) {
    case 'paar': return msg('Paar');
    case 'staaf3': return msg('Korte staaf');
    case 'knik': return msg('Knik');
    case 'klaver': return msg('Klaver');
    case 'staaf4': return msg('Lange staaf');
    case 'ruit': return msg('Ruit');
    case 'schaal': return msg('Schaal');
    case 'ster': return msg('Driepoot');
    case 'schip': return msg('Schip');
    case 'hoef': return msg('Hoefijzer');
    case 'winkel': return msg('Winkelhaak');
    default: return msg('Steel');
  }
}
/** A place in words: the row and the place in that row of the piece's first cell, from the top left. */
function placeWords(l) {
  const [r, q] = cellsOf(l).map(([a, b]) => [b, a]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
  const { side } = st.pz.board;
  return { r: r + side + 1, c: q - Math.max(0, -r) + 1 };
}

// ---------- the page ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: IW_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  bindLevels(ctx, IW_LABELS);
  renderMore(ctx);
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  progressSwitch($('progressBtn'), () => { if (st.done) status(doneStatus()); });
  st.pz = generate(ctx.pick.seed, ctx.level);
  st.pz.left.forEach((i, k) => st.turn.set(i, st.pz.turns[k]));
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const ms = saved && restore(saved) && Number.isFinite(saved.ms) && saved.ms >= 0 ? saved.ms : 0;
  st.done = st.at.size === st.pz.left.length;
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  build();
  bindTools();
  bindPointer();
  bindKeys();
  new ResizeObserver(() => layout()).observe($('table'));
  layout();
  if (st.done) finish(ms, false);
  else {
    st.watch.start();
    status(st.at.size ? '' : msg('Leg alle stukken in tot het bord vol is.'));
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

/** A kept game, checked before it is used: this puzzle's pieces, each once, on free cells. */
function restore(saved) {
  const { pz } = st;
  const at = placements(saved.at);
  if (!at) return false;
  st.at = new Map(at.map((p) => [p.i, p]));
  if (Array.isArray(saved.turn)) pz.left.forEach((i, k) => { if (TURNS[i].includes(saved.turn[k])) st.turn.set(i, saved.turn[k]); });
  st.undo = Array.isArray(saved.undo) ? saved.undo.map(placements).filter(Boolean).slice(-MAX_UNDO) : [];
  st.hints = Number.isInteger(saved.hints) && saved.hints >= 0 ? saved.hints : 0;
  return true;
}
/** Kept placements [[i, t, q, r], ...] as placements; null when they do not lie on this puzzle's board. */
function placements(list) {
  if (!Array.isArray(list) || !list.every((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isInteger))) return null;
  const at = list.map(([i, t, q, r]) => ({ i, t, q, r }));
  return at.every((p) => st.pz.left.includes(p.i)) && taken(st.pz.board, [...st.pz.given, ...at]) ? at : null;
}
const packed = (at) => at.map((p) => [p.i, p.t, p.q, p.r]);

// ---------- drawing ----------

function svg(tag, attrs = {}) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
const r3 = (x) => Math.round(x * 1000) / 1000;
const path = (pts) => `M${pts.map(([x, y]) => `${r3(x)} ${r3(y)}`).join('L')}Z`;
const cellPath = (c, size) => { const { x, y } = centre(c); return path(hexagon(x, y, size)); };

/** A piece's own colour (set here, not as a style attribute: the site's policy refuses those). */
const colour = (el, i) => el.style.setProperty('--c', `var(--z-iw-${i})`);

/** The board (cells, the pieces that lie there, the shade of a place) and an element per piece to lay. */
function build() {
  const { pz } = st;
  const table = $('table');
  table.textContent = '';
  const box = boxOf(pz.board.cells);
  const board = svg('svg', {
    class: 'iw-board', id: 'board', 'aria-hidden': 'true', focusable: 'false',
    viewBox: [box.x - FRAME, box.y - FRAME, box.w + 2 * FRAME, box.h + 2 * FRAME].map(r3).join(' '),
  });
  board.append(svg('path', { class: 'iw-frame', d: path(outline(pz.board.cells)) }));
  pz.board.cells.forEach((c, k) => board.append(svg('path', { class: 'iw-cell', 'data-k': k, d: cellPath(c, 0.93) })));
  for (const p of pz.given) {
    const g = svg('g', { class: 'iw-given', 'data-i': p.i });
    colour(g, p.i);
    drawPiece(g, cellsOf(p), true);
    board.append(g);
  }
  board.append(svg('path', { id: 'shade', class: 'iw-shade', d: '' }));
  table.append(board);
  for (const i of pz.left) {
    const el = h('div', { class: 'iw-piece', 'data-i': i, role: 'button', tabindex: '-1' });
    colour(el, i);
    el.append(svg('svg', { 'aria-hidden': 'true', focusable: 'false' }));
    // a screen reader's own press has no pointer: it picks the piece up as Enter does
    el.addEventListener('click', (e) => { if (e.detail === 0 && !st.done) enter(i); });
    el.addEventListener('focus', () => { if (st.focus !== i) { st.focus = i; tabStops(); } });
    table.append(el);
    st.els.set(i, el);
    redraw(i);
  }
}

/** A piece: its outline, and in each cell a cut facet (a piece that lies fast: a pin instead). */
function drawPiece(into, cells, fast) {
  into.append(svg('path', { class: 'iw-face', d: path(outline(cells)) }));
  for (const c of cells) {
    if (fast) { const { x, y } = centre(c); into.append(svg('circle', { class: 'iw-pin', cx: r3(x), cy: r3(y), r: 0.09 })); }
    else into.append(svg('path', { class: 'iw-facet', d: cellPath(c, 0.6) }));
  }
}

/** Piece i drawn as it is turned now. */
function redraw(i) {
  const cells = turned(i, turnOf(i));
  const box = boxOf(cells);
  const el = st.els.get(i);
  const s = el.firstElementChild;
  s.textContent = '';
  s.setAttribute('viewBox', [box.x, box.y, box.w, box.h].map(r3).join(' '));
  drawPiece(s, cells, false);
  el.style.setProperty('--w', String(r3(box.w)));
  el.style.setProperty('--h', String(r3(box.h)));
}

const turnOf = (i) => st.at.get(i)?.t ?? st.turn.get(i);

/** Measures the table and lays out the board and the tray (again after a resize; a piece in the hand stays there). */
function layout(force = false) {
  const t = $('table');
  const W = t.clientWidth; const H = t.clientHeight;
  if (!W || !H || (!force && Math.abs(W - st.W) < 1 && Math.abs(H - st.H) < 1)) return;
  st.W = W; st.H = H;
  st.lay = tableLayout(W, H, st.pz.board, st.done ? 0 : st.pz.left.length);
  const { board } = st.lay;
  t.style.setProperty('--u', `${board.u}px`);
  t.dataset.tray = st.lay.dir;
  Object.assign($('board').style, { left: `${board.x}px`, top: `${board.y}px`, width: `${board.w}px`, height: `${board.h}px` });
  render(true);
}

/** The middle of a placement on the table, in pixels. */
function spot(p) {
  const { board } = st.lay;
  const all = boxOf(st.pz.board.cells);
  const box = boxOf(cellsOf(p));
  return { x: board.x + (box.cx - all.x + FRAME) * board.u, y: board.y + (box.cy - all.y + FRAME) * board.u };
}
/** The middle of a piece's slot in the tray. */
function slotSpot(i) {
  const s = st.lay.slots[st.pz.left.indexOf(i)];
  return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
}

/** Puts every piece where it lies, with its name and state; `jump`: without a move (a new layout). */
function render(jump = false) {
  if (!st.lay) return;
  const { pz } = st;
  for (const i of pz.left) {
    const el = st.els.get(i);
    const p = st.at.get(i);
    const dragging = st.drag?.i === i && st.drag.moved;
    el.classList.toggle('iw-jump', jump);
    el.classList.toggle('iw-laid', !!p && !dragging);
    el.classList.toggle('iw-sel', st.sel === i);
    el.classList.toggle('iw-wrong', st.wrong === i);
    if (!dragging) {
      const c = p ? spot(p) : st.lay.dir === 'done' ? { x: 0, y: 0 } : slotSpot(i);
      move(el, c, p ? 1 : st.lay.s);
      if (p) el.style.zIndex = '1';
    }
    el.setAttribute('aria-pressed', String(st.sel === i));
    if (st.done) el.setAttribute('aria-disabled', 'true');
    const what = { name: pieceName(i), n: PIECES[i].cells.length };
    el.setAttribute('aria-label', p
      ? msg('{name}, {n} vakjes, op het bord: rij {r}, plek {c}', { ...what, ...placeWords(p) })
      : msg('{name}, {n} vakjes, los', what));
  }
  if (jump) requestAnimationFrame(() => { for (const el of st.els.values()) el.classList.remove('iw-jump'); });
  shade();
  tabStops();
  const left = pz.left.length - st.at.size;
  $('left').replaceChildren(h('strong', {}, String(left)), ' ', h('span', {}, msg('{n|stuk|stukken}', { n: left })));
  $('left').setAttribute('aria-label', msg('Nog {n} {n|stuk|stukken}', { n: left }));
  $('turnBtn').disabled = st.done || st.sel < 0 || TURNS[st.sel].length < 2;
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('hintBtn').disabled = st.done;
}

function move(el, p, s) {
  el.style.transform = `translate(${r3(p.x)}px, ${r3(p.y)}px) translate(-50%, -50%) scale(${r3(s)})`;
}

/** The pieces in the order the arrows walk them: the tray first, then those on the board. */
const order = () => [...st.pz.left.filter((i) => !st.at.has(i)), ...st.at.keys()];
function tabStops() {
  if (!st.els.has(st.focus)) [st.focus] = order();
  for (const [i, el] of st.els) el.tabIndex = !st.done && i === st.focus ? 0 : -1;
}

/** The shade on the board: where the dragged piece lands, where the keys point, or the hint. */
function shade() {
  const el = $('shade');
  const l = st.drag?.moved ? st.drag.land ?? st.hint : st.keys && st.cur ? st.cur : st.hint;
  el.setAttribute('d', l ? path(outline(cellsOf(l))) : '');
  if (!l) { delete el.dataset.kind; return; }
  colour(el, l.i);
  el.dataset.kind = !fits(l) ? 'full' : st.hint && same(l, st.hint) ? 'hint' : 'land';
  el.dataset.at = [l.i, l.t, l.q, l.r].join();
}

// ---------- places ----------

/** The cells taken by every piece but `i`. */
const takenBut = (i) => taken(st.pz.board, [...st.pz.given, ...[...st.at.values()].filter((p) => p.i !== i)]);
const fits = (l) => free(l, takenBut(l.i));
const lays = (i, t = turnOf(i)) => st.pz.board.lays[i].filter((l) => l.t === t);
/** The place in `list` whose middle lies nearest to p (pixels): { l, d } (d in cells). */
function nearest(list, p) {
  let best = null;
  for (const l of list) {
    const c = spot(l);
    const d = Math.hypot(c.x - p.x, c.y - p.y) / st.lay.board.u;
    if (!best || d < best.d - 1e-9) best = { l, d };
  }
  return best;
}
/** The board cell under a point: its index, or -1. */
function cellAt(p) {
  const { board } = st.lay;
  const all = boxOf(st.pz.board.cells);
  const x = (p.x - board.x) / board.u + all.x - FRAME;
  const y = (p.y - board.y) / board.u + all.y - FRAME;
  let best = -1; let dist = 0.58;
  st.pz.board.cells.forEach((c, k) => {
    const m = centre(c);
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < dist) { dist = d; best = k; }
  });
  return best;
}
const covers = (p, k) => layOn(st.pz.board, p).ks.includes(k);

// ---------- playing ----------

/** Any change ends a hint; `st.undo` keeps the placements as they were. */
function change(fn) {
  st.undo.push([...st.at.values()]);
  if (st.undo.length > MAX_UNDO) st.undo.shift();
  st.hint = null;
  st.wrong = -1;
  fn();
}

function put(i, l, byKey = false) {
  const was = st.at.get(i);
  st.sel = -1; st.keys = false; st.cur = null;
  if (was && same(was, l)) { render(); return; } // let go where it lay
  change(() => { st.at.delete(i); st.at.set(i, { i: l.i, t: l.t, q: l.q, r: l.r }); st.turn.set(i, l.t); });
  redraw(i);
  status('');
  const left = st.pz.left.length - st.at.size;
  render();
  persist();
  if (!left) { finish(st.watch.stop(), true); return; }
  say(msg('{name} gelegd. Nog {n} {n|stuk|stukken}.', { name: pieceName(i), n: left }));
  if (byKey) focusPiece(order()[0]);
}

/** A laid piece back to the tray. */
function takeOff(i) {
  change(() => { st.turn.set(i, st.at.get(i).t); st.at.delete(i); });
  st.sel = -1; st.keys = false; st.cur = null;
  status('');
  render();
  persist();
}

function pick(i) {
  st.sel = i;
  st.keys = false; st.cur = null;
  if (i >= 0) {
    st.focus = i;
    st.els.get(i).style.zIndex = String(++st.z);
    status(TURNS[i].length > 1 ? msg('Tik nog eens om te draaien, of tik een vakje op het bord.') : msg('Tik een vakje op het bord.'));
  } else status('');
  if (st.hint && st.hint.i !== i) st.hint = null;
  render();
}

function turn(i, step = 1) {
  if (st.done || i < 0 || TURNS[i].length < 2 || (st.at.has(i) && !st.drag)) return;
  const t = nextTurn(i, turnOf(i), step);
  st.turn.set(i, t);
  st.hint = null;
  redraw(i);
  if (!reducedMotion()) st.els.get(i).firstElementChild.animate?.([{ transform: `rotate(${-60 * step}deg)` }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
  if (st.keys && st.cur) st.cur = nearest(lays(i, t), spot(st.cur)).l;
  render();
  persist();
  if (st.keys) sayPlace(msg('Gedraaid.')); else say(msg('Gedraaid.'));
}

/** A tap on the board with a piece picked: the free place over that cell nearest to the tap. */
function layAt(k, p) {
  const i = st.sel;
  const res = nearest(lays(i).filter((l) => l.ks.includes(k) && fits(l)), p);
  if (res) put(i, res.l);
  else status(msg('Daar past dit stuk zo niet. Draai het, of kies een andere plek.'));
}

function undo() {
  if (st.done || !st.undo.length) return;
  const before = st.undo.pop();
  st.at = new Map(before.map((p) => [p.i, p]));
  for (const p of before) st.turn.set(p.i, p.t);
  st.sel = -1; st.keys = false; st.cur = null; st.hint = null; st.wrong = -1;
  for (const i of st.pz.left) redraw(i);
  status('');
  say(msg('Ongedaan.'));
  render();
  persist();
}

function askHint() {
  if (st.done) return;
  const again = st.hint || st.wrong >= 0; // the hint already shown is not counted twice
  const res = st.hint ? { lay: st.hint } : findHint(st.pz, [...st.at.values()], st.sel);
  if (!res) return;
  if (!again) st.hints += 1;
  if (res.lift !== undefined) {
    st.wrong = res.lift;
    st.sel = -1; st.keys = false; st.cur = null;
    render();
    status(msg('Hint: dit stuk ligt niet goed. Haal het van het bord.'));
    focusPiece(res.lift);
  } else {
    const { i, t } = res.lay;
    st.turn.set(i, t);
    redraw(i);
    st.sel = i;
    st.hint = layOn(st.pz.board, res.lay);
    // Enter lays it at once; a finger drags it, or taps the shade
    st.keys = true;
    st.cur = st.hint;
    render();
    status(msg('Hint: dit stuk hoort op de gestippelde plek.'));
    say(msg('{name}: rij {r}, plek {c}. Enter legt het neer.', { name: pieceName(i), ...placeWords(st.hint) }));
    focusPiece(i);
  }
  persist();
}

function focusPiece(i) {
  if (st.done || !st.els.has(i)) return;
  st.focus = i;
  tabStops();
  st.els.get(i).focus({ preventScroll: true });
}

function bindTools() {
  $('turnBtn').addEventListener('click', () => turn(st.sel));
  $('undoBtn').addEventListener('click', undo);
  $('hintBtn').addEventListener('click', askHint);
}

// ---------- the pointer ----------

function bindPointer() {
  const table = $('table');
  const point = (e) => { const r = table.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  /** The piece the player may take at p: on the board by its cell, in the tray by its whole slot. */
  const pieceAt = (p) => {
    const k = cellAt(p);
    if (k >= 0) return [...st.at.values()].find((q) => covers(q, k))?.i ?? -1;
    const s = st.lay.slots.findIndex((b) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h);
    const i = st.pz.left[s];
    return s >= 0 && !st.at.has(i) ? i : -1;
  };
  table.addEventListener('pointerdown', (e) => {
    if (st.done || !st.lay || !e.isPrimary || e.button > 0 || e.target.closest?.('.z-end')) return;
    e.preventDefault();
    const p = point(e);
    const i = pieceAt(p);
    if (i >= 0) {
      const q = st.at.get(i);
      const c = q ? spot(q) : slotSpot(i);
      const s = q ? 1 : st.lay.s;
      const touch = e.pointerType === 'touch';
      // held where it was taken; a small one from the tray grows about the pointer
      st.drag = { i, id: e.pointerId, tap: TAP[e.pointerType] ?? 6, from: p, off: { x: (p.x - c.x) / s, y: touch ? null : (p.y - c.y) / s }, at: c, moved: false, land: null };
      try { table.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
      return;
    }
    const k = cellAt(p);
    if (k < 0) { if (st.sel >= 0) pick(-1); return; }
    if (st.hint?.ks.includes(k)) { put(st.hint.i, st.hint); return; }
    if (st.sel >= 0) { layAt(k, p); return; }
    if (st.pz.given.some((g) => covers(g, k))) status(msg('Dit stuk ligt vast.'));
  });
  const carry = (d, p) => {
    // under a finger the piece hangs above it, whole in sight; near the table's foot it comes down to the finger, so
    // the bottom row stays in reach on a phone on its side. A mouse holds the piece where it was taken.
    const half = (boxOf(turned(d.i, turnOf(d.i))).h * st.lay.board.u) / 2;
    const lift = Math.max(0, Math.min(half + LIFT, st.H - p.y));
    d.at = { x: p.x - d.off.x, y: p.y - (d.off.y === null ? lift : d.off.y) };
    d.p = p;
    move(st.els.get(d.i), d.at, 1);
    const near = nearest(lays(d.i).filter(fits), d.at);
    const land = near && near.d <= SNAP ? near.l : null;
    if (land !== d.land) { d.land = land; shade(); }
  };
  table.addEventListener('pointermove', (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const p = point(e);
    if (!d.moved) {
      if (Math.hypot(p.x - d.from.x, p.y - d.from.y) < d.tap) return;
      d.moved = true;
      st.sel = d.i;
      st.keys = false; st.cur = null;
      if (st.hint && st.hint.i !== d.i) st.hint = null;
      const el = st.els.get(d.i);
      el.classList.add('iw-drag');
      el.style.zIndex = String(++st.z);
      status('');
      render();
    }
    carry(d, p);
  });
  const end = (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    if (d.moved && e.type === 'pointerup') carry(d, point(e));
    st.drag = null;
    st.els.get(d.i).classList.remove('iw-drag');
    if (e.type !== 'pointerup') { if (d.moved) { st.sel = -1; back(d.i); } return; }
    if (!d.moved) {
      if (st.at.has(d.i)) { takeOff(d.i); pick(d.i); } else if (st.sel === d.i) turn(d.i); else pick(d.i);
      return;
    }
    st.sel = -1;
    if (d.land) { put(d.i, d.land); return; }
    const { board } = st.lay;
    const over = d.at.x > board.x && d.at.x < board.x + board.w && d.at.y > board.y && d.at.y < board.y + board.h;
    if (!over && st.at.has(d.i)) { takeOff(d.i); return; }
    back(d.i);
    if (over) status(msg('Daar past dit stuk zo niet. Draai het, of kies een andere plek.'));
  };
  /** Not laid: back where it was (a laid piece turned on the way lies as it lay). */
  const back = (i) => { redraw(i); render(); };
  table.addEventListener('pointerup', end);
  table.addEventListener('pointercancel', end);
  table.addEventListener('lostpointercapture', end);
}

// ---------- the keys ----------

/** Enter on a piece: picks it up for the arrows (a laid one from where it lies), or lays it. */
function enter(i) {
  if (st.sel === i && st.keys && st.cur) {
    if (fits(st.cur)) put(i, st.cur, true);
    else status(msg('Daar past dit stuk zo niet. Draai het, of kies een andere plek.'));
    return;
  }
  const from = st.at.get(i);
  if (from) takeOff(i);
  pick(i);
  st.keys = true;
  st.col = undefined;
  const { board } = st.lay;
  const middle = { x: board.x + board.w / 2, y: board.y + board.h / 2 };
  const all = lays(i);
  st.cur = from ? layOn(st.pz.board, from) : (nearest(all.filter(fits), middle) ?? nearest(all, middle)).l;
  status('');
  render();
  sayPlace(msg('{name} gepakt. Pijltjes: de plek, R: draaien, Enter: neerleggen, Escape: terug.', { name: pieceName(i) }));
}

function sayPlace(first = '') {
  const w = placeWords(st.cur);
  say([first, fits(st.cur) ? msg('Rij {r}, plek {c}: past.', w) : msg('Rij {r}, plek {c}: past niet.', w)].filter(Boolean).join(' '));
}

/** The next place that way: one cell along the row, or the nearest on the next row that has one. */
function step(dx, dy) {
  const c = spot(st.cur);
  const u = st.lay.board.u;
  const ahead = lays(st.sel).map((l) => ({ l, p: spot(l) })).filter(({ l, p }) => (dx ? l.r === st.cur.r && (p.x - c.x) * dx > u / 2 : (p.y - c.y) * dy > u / 2));
  if (!ahead.length) return;
  // up and down zigzag about one column: `st.col` remembers it
  if (dx || st.col === undefined || Math.abs(st.col - c.x) > u * 0.75) st.col = c.x;
  const score = ({ p }) => (dx ? Math.abs(p.x - c.x) : Math.abs(p.y - c.y) * 100 + Math.abs(p.x - st.col));
  st.cur = ahead.reduce((a, b) => (score(b) < score(a) - 1e-6 ? b : a)).l;
  if (dx) st.col = spot(st.cur).x;
  render();
  sayPlace();
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && k.toLowerCase() === 'z') { e.preventDefault(); if (!st.drag) undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const on = e.target?.closest?.('.iw-piece');
    const i = on ? Number(on.dataset.i) : -1;
    if (k.toLowerCase() === 'r') {
      // also while the mouse carries a piece
      if (st.drag?.moved) { turnCarried(e.shiftKey ? -1 : 1); return; }
      turn(st.sel >= 0 ? st.sel : i, e.shiftKey ? -1 : 1);
      return;
    }
    if (st.drag) return;
    if (k === 'Escape' && (st.sel >= 0 || st.hint)) { e.preventDefault(); st.hint = null; const was = st.sel; pick(-1); if (was >= 0 && on) focusPiece(was); return; }
    if (!on) return;
    if ((k === 'Delete' || k === 'Backspace') && st.at.has(i)) { e.preventDefault(); takeOff(i); say(msg('{name} terug bij de losse stukken.', { name: pieceName(i) })); return; }
    if (k === 'Enter' || k === ' ') { e.preventDefault(); if (!e.repeat) enter(i); return; }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (!dir) return;
    e.preventDefault();
    if (st.keys && st.sel === i) { step(...dir); return; }
    const list = order();
    focusPiece(list[(list.indexOf(i) + dir[0] + dir[1] + list.length) % list.length]);
  });
}

/** R while the mouse carries a piece: it turns about its middle; a laid one is off the board from then on. */
function turnCarried(by) {
  const { i, p } = st.drag;
  if (TURNS[i].length < 2) return;
  if (st.at.has(i)) change(() => { st.turn.set(i, st.at.get(i).t); st.at.delete(i); });
  turn(i, by);
  st.drag.off = { x: 0, y: st.drag.off.y === null ? null : 0 };
  st.drag.land = null;
  $('table').dispatchEvent(new PointerEvent('pointermove', { pointerId: st.drag.id, clientX: p.x + $('table').getBoundingClientRect().left, clientY: p.y + $('table').getBoundingClientRect().top }));
}

// ---------- words on the page, the end, the kept game ----------

/** Words for a screen reader only; the same words twice are said twice (emptied first). */
function say(text) {
  const el = $('say');
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = text; });
}
function status(text) { $('status').textContent = text; }

function doneStatus() {
  const base = msg('Opgelost: het bord is vol.');
  if (!progressOn()) return base;
  const t = count.of(st.ctx.level);
  return `${base} ${msg('Op dit niveau: {all} opgelost, {right} zonder hint.', { all: t.all, right: t.right })}`;
}

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh) {
    const alone = st.hints === 0;
    count.add(ctx.level, alone); // stores nothing unless Voortgang is on
    record(GAME, ctx.level, { n: 1, r: alone ? 1 : 0, timed: st.clock?.on() ? 1 : 0, ms }); // Groei: the same, per day
  }
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  bindLevels(ctx, IW_LABELS);
  renderMore(ctx);
  $('tools').hidden = true;
  layout(true);
  status(doneStatus());
  if (fresh) {
    const lines = [[msg('Stukken'), st.pz.left.length], [msg('Hints'), st.hints]];
    if (!$('timer').hidden) lines.push([msg('Tijd'), formatTime(ms)]);
    showEnd({ title: msg('Opgelost'), lines });
  }
}

function persist() {
  const { ctx, pz } = st;
  if (!ctx || !pz || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    at: packed([...st.at.values()]),
    turn: pz.left.map((i) => st.turn.get(i)),
    undo: st.undo.map(packed),
    hints: st.hints,
    ms: Math.round(st.watch.value()),
  });
}

boot();
