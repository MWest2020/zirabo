// Legpuzzel page (flag 'legpuzzel', 'preview'): a jigsaw of one of our own pictures in 16, 32 or 64
// pieces. The table holds the board (with a faint picture, which can be switched off) and the tray with
// the loose pieces. Drag a piece to its place: close enough, it snaps in. Or tap a piece and then its
// place on the board. Keys: the arrows choose a loose piece, Enter or space picks it up, the arrows
// then choose a place on the board and Enter lays it there (Escape puts it back). "Plaat bekijken"
// shows the whole picture; "Alleen randstukjes" leaves only the edge pieces in the tray. An endless
// game: new puzzles only (no puzzle of the day, no archive). Progress is kept on the device.
import {
  generateLegpuzzel, LEG_LEVELS, LEG_LABELS, pictureUrl, piecePath, pieceBox, tableLayout, scatter,
  clampCentre, targetCentre, snaps, cellAt, validPlaced,
} from './legpuzzel.js';
import { loadProgress, saveProgress, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx, lang } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'legpuzzel';
const SVGNS = 'http://www.w3.org/2000/svg';
const TAP = 6; // a pointer that moves less than this is a tap, not a drag

const st = {
  ctx: null,
  pz: null,
  placed: new Set(),
  loose: new Map(), // i -> { x, y, big } (the middle in table pixels; big: lying on the board, full size)
  saved: null, // the loose places from the last visit, with the table's size then
  W: 0,
  H: 0,
  lay: null,
  tray: 1, // a loose piece's scale in the tray
  size: { w: 0, h: 0 }, // a piece's box (its cell and the pad for the tabs) at full size
  cell: { w: 0, h: 0 }, // a piece's cell at full size
  els: [],
  z: 10,
  drag: null,
  sel: -1, // the piece picked by a tap or by Enter
  focus: -1, // the piece that holds the tab stop
  cursor: 0, // the board cell the keys point at while a piece is picked
  keys: false, // a piece was picked with the keys: the arrows move the cursor
  edgesOnly: false,
  ghost: true,
  peek: false,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LEG_LEVELS, defaultLevel: '16', flag: 'legpuzzel', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LEG_LABELS);
  renderMore(ctx);
  const pz = generateLegpuzzel(ctx.pick.seed, ctx.level);
  st.pz = pz;
  const url = pictureUrl(pz.picture);
  $('app').dataset.picture = pz.picture.id;
  $('table').dataset.shape = pz.picture.w >= pz.picture.h ? 'wide' : 'tall';
  for (const id of ['ghost', 'peek']) $(id).style.backgroundImage = `url("${url}")`;
  const img = new Image();
  img.addEventListener('error', () => status(tx('De plaat kon niet laden. Herlaad de pagina.', 'The picture could not load. Reload the page.')));
  img.src = url;

  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  if (saved && validPlaced(saved.placed, pz)) {
    for (const i of saved.placed) st.placed.add(i);
    if (saved.loose && typeof saved.loose === 'object') st.saved = saved;
  }
  st.ghost = loadPref('legpuzzel:ghost', true) !== false;
  const ms = Number.isFinite(saved?.ms) && saved.ms >= 0 ? saved.ms : 0;
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  buildPieces(url);
  bindTools();
  bindPointer();
  bindKeys();
  new ResizeObserver(() => layout()).observe($('table'));
  layout();
  if (st.placed.size === pz.pieces.length) {
    finish(ms, false);
  } else {
    st.watch.start();
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

// ---------- building ----------

function buildPieces(url) {
  const { pz } = st;
  const box = $('pieces');
  box.textContent = '';
  st.els = pz.pieces.map((p) => {
    const b = pieceBox(pz, p.i);
    const d = piecePath(pz, p.i);
    const el = h('div', { class: 'lp-piece', 'data-i': p.i, role: 'button', tabindex: '-1' });
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', `${r2(b.x)} ${r2(b.y)} ${r2(b.w)} ${r2(b.h)}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><clipPath id="lpc${p.i}"><path d="${d}"/></clipPath></defs>`
      + `<image href="${url}" x="0" y="0" width="${pz.picture.w}" height="${pz.picture.h}" preserveAspectRatio="none" clip-path="url(#lpc${p.i})"/>`
      + `<path class="lp-cut" d="${d}"/>`;
    el.append(svg);
    box.append(el);
    return el;
  });
  // the tray's order numbers the pieces for the ear: "Stukje 3 van 16" says nothing about its place
  pz.order.forEach((i, k) => { st.els[i].dataset.n = String(k + 1); });
}

const r2 = (x) => Math.round(x * 100) / 100;

/** Measures the table and puts the board and every piece in its place (again after a resize). */
function layout() {
  const t = $('table');
  const W = t.clientWidth;
  const H = t.clientHeight;
  if (!W || !H || (Math.abs(W - st.W) < 1 && Math.abs(H - st.H) < 1)) return;
  const first = !st.W;
  st.W = W;
  st.H = H;
  const { pz } = st;
  const lay = tableLayout(W, H, pz.picture.w / pz.picture.h);
  st.lay = lay;
  const k = lay.board.w / pz.picture.w;
  const b0 = pieceBox(pz, 0);
  st.size = { w: b0.w * k, h: b0.h * k };
  const place = { left: `${lay.board.x}px`, top: `${lay.board.y}px`, width: `${lay.board.w}px`, height: `${lay.board.h}px` };
  Object.assign($('board').style, place);
  Object.assign($('peek').style, place);
  $('table').dataset.tray = lay.dir;
  for (const el of st.els) { el.style.width = `${st.size.w}px`; el.style.height = `${st.size.h}px`; }
  // the loose pieces: kept where they lay when the table has the same size, else laid out in the tray
  const loose = pz.order.filter((i) => !st.placed.has(i));
  const keep = first && st.saved && Math.abs(st.saved.W - W) < 2 && Math.abs(st.saved.H - H) < 2;
  st.loose.clear();
  const cellW = lay.board.w / pz.cols;
  const cellH = lay.board.h / pz.rows;
  st.cell = { w: cellW, h: cellH };
  // the tray's scale: fitted for every piece, so a loose piece keeps its size when others are laid
  const all = scatter(pz.order, lay, { cellW, cellH, pad: pz.pad * k }, lay.tray, W, H, pz.seed);
  st.tray = all.scale;
  const fresh = scatter(loose, lay, { cellW, cellH, pad: pz.pad * k }, st.tray, W, H, pz.seed).at;
  for (const i of loose) {
    const s = keep ? st.saved.loose[i] : null;
    const ok = Array.isArray(s) && Number.isFinite(s[0]) && Number.isFinite(s[1]);
    st.loose.set(i, ok ? { x: s[0], y: s[1], big: !!s[2] } : { ...fresh[i], big: false });
  }
  st.saved = null;
  render(true);
}

// ---------- drawing ----------

/** Puts every piece where it lies; `jump`: no animation (a new layout). */
function render(jump = false) {
  const { pz } = st;
  const visible = looseOrder();
  if (st.focus < 0 || !visible.includes(st.focus)) st.focus = visible[0] ?? -1;
  for (const p of pz.pieces) {
    const el = st.els[p.i];
    el.classList.toggle('lp-jump', jump);
    const placed = st.placed.has(p.i);
    el.classList.toggle('placed', placed);
    const dragging = st.drag?.i === p.i && st.drag.moved;
    if (placed) {
      move(el, targetCentre(pz, p.i, st.lay.board), 1);
      el.removeAttribute('tabindex');
      el.removeAttribute('role');
      el.removeAttribute('aria-label');
      el.removeAttribute('aria-pressed');
      el.classList.remove('picked');
      el.hidden = false;
    } else {
      const q = st.loose.get(p.i);
      if (q && !dragging) move(el, q, q.big ? 1 : st.tray);
      el.setAttribute('role', 'button');
      el.tabIndex = p.i === st.focus ? 0 : -1;
      el.hidden = st.edgesOnly && !p.edge && st.sel !== p.i;
      el.classList.toggle('picked', st.sel === p.i);
      el.setAttribute('aria-pressed', String(st.sel === p.i));
      el.setAttribute('aria-label', tx(`Stukje ${el.dataset.n} van ${pz.pieces.length}${p.edge ? ', rand' : ''}`,
        `Piece ${el.dataset.n} of ${pz.pieces.length}${p.edge ? ', edge' : ''}`));
    }
  }
  if (jump) requestAnimationFrame(() => { for (const el of st.els) el.classList.remove('lp-jump'); });
  $('count').textContent = `${st.placed.size}/${pz.pieces.length}`;
  $('count').setAttribute('aria-label', tx(`${st.placed.size} van ${pz.pieces.length} stukjes gelegd`, `${st.placed.size} of ${pz.pieces.length} pieces placed`));
  $('ghost').classList.toggle('on', st.ghost);
  $('ghostBtn').setAttribute('aria-pressed', String(st.ghost));
  $('edgeBtn').setAttribute('aria-pressed', String(st.edgesOnly));
  $('peekBtn').setAttribute('aria-pressed', String(st.peek));
  $('peek').hidden = !st.peek;
  for (const id of ['peekBtn', 'edgeBtn', 'ghostBtn']) $(id).disabled = st.done;
  drawCursor();
}

function move(el, p, s) {
  el.style.transform = `translate(${r2(p.x - st.size.w / 2)}px, ${r2(p.y - st.size.h / 2)}px) scale(${r2(s * 1000) / 1000})`;
}

/** The loose pieces the player can pick now, in the tray's order. */
function looseOrder() {
  return st.pz.order.filter((i) => !st.placed.has(i) && (!st.edgesOnly || st.pz.pieces[i].edge));
}

function drawCursor() {
  const c = $('cursor');
  const show = st.keys && st.sel >= 0 && !st.done;
  c.hidden = !show;
  if (!show) return;
  const { pz } = st;
  const col = st.cursor % pz.cols;
  const row = Math.floor(st.cursor / pz.cols);
  Object.assign(c.style, { left: `${(col * 100) / pz.cols}%`, top: `${(row * 100) / pz.rows}%`, width: `${100 / pz.cols}%`, height: `${100 / pz.rows}%` });
}

// ---------- playing ----------

/** The point of a pointer event in table pixels. */
function point(e) {
  const r = $('table').getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function bindPointer() {
  const table = $('table');
  table.addEventListener('pointerdown', (e) => {
    if (st.done || !e.isPrimary || e.button > 0) return;
    const el = e.target.closest?.('.lp-piece');
    const i = el ? Number(el.dataset.i) : -1;
    const p = point(e);
    if (i >= 0 && !st.placed.has(i)) {
      e.preventDefault();
      const q = st.loose.get(i);
      st.drag = { i, id: e.pointerId, from: p, off: { x: p.x - q.x, y: p.y - q.y }, moved: false };
      el.style.zIndex = String(++st.z);
      table.setPointerCapture?.(e.pointerId);
      return;
    }
    // a tap on the board with a piece picked: lay it there
    if (st.sel >= 0) {
      e.preventDefault();
      layAt(st.sel, cellAt(st.pz, p, st.lay.board));
    }
  });
  table.addEventListener('pointermove', (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const p = point(e);
    if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < TAP) return;
    if (!d.moved) {
      d.moved = true;
      st.sel = -1;
      st.keys = false;
      if (st.peek) st.peek = false;
      st.els[d.i].classList.add('dragging');
      render();
    }
    // the piece's own cell stays on the table (its tabs may reach past it): an edge piece reaches its place
    const c = clampCentre({ x: p.x - d.off.x, y: p.y - d.off.y }, st.cell.w, st.cell.h, st.W, st.H);
    move(st.els[d.i], c, 1);
    d.at = c;
  });
  const end = (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    st.drag = null;
    st.els[d.i].classList.remove('dragging');
    if (e.type === 'pointercancel') { render(); return; }
    if (!d.moved) {
      // a tap: pick this piece (or put it down again)
      pick(st.sel === d.i ? -1 : d.i, false);
      return;
    }
    drop(d.i, d.at);
  };
  table.addEventListener('pointerup', end);
  table.addEventListener('pointercancel', end);
}

/** A piece let go with its middle at p: in its place when close enough, else it lies where it was let go. */
function drop(i, p) {
  const { pz, lay } = st;
  if (snaps(pz, i, p, lay.board)) { placeIt(i); return; }
  const b = lay.board;
  const big = p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
  const s = big ? 1 : st.tray;
  st.loose.set(i, { ...clampCentre(p, st.cell.w * s, st.cell.h * s, st.W, st.H), big });
  status('');
  render();
  persist();
}

/** Picks a piece (a tap or Enter): -1 puts it down again. */
function pick(i, keys) {
  st.sel = i;
  st.keys = keys && i >= 0;
  if (i >= 0) {
    st.focus = i;
    st.els[i].style.zIndex = String(++st.z);
    status(keys ? '' : tx('Tik zijn plek op de plaat.', 'Tap its place on the picture.'));
    say(keys ? tx('Gepakt. Pijltjes kiezen een plek, Enter legt het neer, Escape legt het terug.', 'Picked up. The arrows choose a place, Enter lays it there, Escape puts it back.') : '');
  } else {
    status('');
  }
  render();
}

/** Lays the picked piece on a board cell: its own place snaps in; another place says so. */
function layAt(i, cell) {
  if (!cell) { pick(-1, false); return; }
  if (cell.i === i) { placeIt(i); return; }
  status(tx('Daar hoort dit stukje niet.', 'This piece does not go there.'));
  say(tx('Daar hoort dit stukje niet.', 'This piece does not go there.'));
}

function placeIt(i) {
  st.placed.add(i);
  st.loose.delete(i);
  st.sel = -1;
  st.keys = false;
  const el = st.els[i];
  el.style.zIndex = '1';
  el.classList.add('snap');
  setTimeout(() => el.classList.remove('snap'), 400);
  const left = st.pz.pieces.length - st.placed.size;
  say(left ? tx(`Op zijn plek. Nog ${left}.`, `In place. ${left} to go.`) : '');
  status('');
  // the edge filter goes off by itself once every edge piece lies
  if (st.edgesOnly && !looseOrder().length && left) {
    st.edgesOnly = false;
    status(tx('Alle randstukjes liggen.', 'Every edge piece is in place.'));
  }
  render();
  persist();
  if (!left) { finish(st.watch.stop(), true); return; }
  // the keys go on with the next loose piece; a finger or a mouse leaves the focus alone
  if (document.activeElement?.classList?.contains('lp-piece')) focusPiece();
}

function focusPiece() {
  if (st.done || st.focus < 0) return;
  st.els[st.focus]?.focus({ preventScroll: true });
}

function bindTools() {
  $('peekBtn').addEventListener('click', () => { st.peek = !st.peek; render(); });
  $('edgeBtn').addEventListener('click', () => {
    st.edgesOnly = !st.edgesOnly;
    if (st.edgesOnly && !st.pz.pieces.some((p) => p.edge && !st.placed.has(p.i))) {
      st.edgesOnly = false;
      status(tx('Alle randstukjes liggen al.', 'Every edge piece is already in place.'));
    }
    if (st.sel >= 0 && st.edgesOnly && !st.pz.pieces[st.sel].edge) pick(-1, false);
    render();
  });
  $('ghostBtn').addEventListener('click', () => { st.ghost = !st.ghost; savePref('legpuzzel:ghost', st.ghost); render(); });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key;
    if (k === 'Escape' && (st.sel >= 0 || st.peek)) {
      e.preventDefault();
      st.peek = false;
      pick(-1, false);
      focusPiece();
      return;
    }
    // the arrows and Enter only while a piece has the focus: elsewhere they scroll and press as usual
    if (!e.target?.classList?.contains('lp-piece')) return;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (st.keys && st.sel >= 0) {
      const { pz } = st;
      if (k in arrows) {
        e.preventDefault();
        const [dx, dy] = arrows[k];
        const col = Math.min(pz.cols - 1, Math.max(0, (st.cursor % pz.cols) + dx));
        const row = Math.min(pz.rows - 1, Math.max(0, Math.floor(st.cursor / pz.cols) + dy));
        st.cursor = row * pz.cols + col;
        drawCursor();
        say(tx(`Rij ${row + 1}, kolom ${col + 1}${st.placed.has(st.cursor) ? ', bezet' : ''}`, `Row ${row + 1}, column ${col + 1}${st.placed.has(st.cursor) ? ', taken' : ''}`));
        return;
      }
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        layAt(st.sel, { i: st.cursor });
        focusPiece();
      }
      return;
    }
    const list = looseOrder();
    if (k in arrows && list.length) {
      e.preventDefault();
      const [dx, dy] = arrows[k];
      const at = Math.max(0, list.indexOf(st.focus));
      st.focus = list[(at + (dx || dy) + list.length) % list.length];
      render();
      focusPiece();
      return;
    }
    if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      const i = Number(e.target.dataset.i);
      if (st.sel === i) { pick(-1, false); return; }
      // the cursor starts at the first free place
      if (!st.keys) st.cursor = st.pz.pieces.find((p) => !st.placed.has(p.i))?.i ?? 0;
      pick(i, true);
    }
  });
}

/** Words for a screen reader only (#say, polite). */
function say(text) { $('say').textContent = text; }

function status(text) { $('status').textContent = text; }

function finish(ms, fresh) {
  st.done = true;
  st.sel = -1;
  st.keys = false;
  st.peek = false;
  st.edgesOnly = false;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx, pz } = st;
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  const name = lang() === 'en' ? pz.picture.en : pz.picture.nl;
  status(tx(`Klaar: ${pz.pieces.length} stukjes in ${formatTime(ms)}.`, `Done: ${pz.pieces.length} pieces in ${formatTime(ms)}.`));
  render();
  bindLevels(ctx, LEG_LABELS);
  renderMore(ctx);
  $('tools').hidden = true;
  if (fresh) {
    showEnd({ title: tx('Klaar', 'Done'), lines: [[tx('Stukjes', 'Pieces'), pz.pieces.length], [tx('Tijd', 'Time'), formatTime(ms)]], note: name });
  }
}

function persist() {
  const { ctx, pz } = st;
  if (!ctx || !pz || !st.watch || !st.W) return;
  const loose = {};
  for (const [i, q] of st.loose) loose[i] = [Math.round(q.x), Math.round(q.y), q.big ? 1 : 0];
  saveProgress(GAME, ctx.level, ctx.pick.id, { placed: [...st.placed], loose, W: st.W, H: st.H, ms: Math.round(st.watch.value()) });
}

boot();
