// Legpuzzel page (flag 'legpuzzel', 'preview'): a jigsaw of one of our own pictures in 16, 32 or 64
// pieces. The table holds the board (with a faint picture, which can be switched off) and the tray with
// the loose pieces, packed in rows. Drag a piece to its place: close enough, it snaps in (a finger carries a
// small piece just above itself, so it stays in sight). Let go on the
// table it lies there at full size; let go in the tray it goes back into the tray. Or tap a piece and
// then its place on the board. Keys: the arrows choose a loose piece, Enter or space picks it up, the
// arrows then choose a place on the board and Enter lays it there (Escape puts it back). When the tray
// cannot hold every piece at a size a finger can take, it shows them in turns ("Meer stukjes").
// "Plaat bekijken" shows the whole picture; "Alleen randstukjes" leaves only the edge pieces in the
// tray. An endless game: new puzzles only (no puzzle of the day, no archive). Progress is kept on the
// device.
import {
  generateLegpuzzel, LEG_LEVELS, LEG_LABELS, pictureUrl, piecePath, pieceBox, tableLayout, trayFit, packTray,
  inBox, clampCentre, targetCentre, snaps, cellAt, validPlaced, levelsThatFit, fallbackLevel,
} from './legpuzzel.js';
import { loadProgress, saveProgress, formatTime, loadPref, savePref, rememberExtra, flagOn } from './platform.js';
import { isPhotoSeed, loadPhoto, savePhoto, photoPicture, processPhoto } from './foto.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl } from './shell.js';
import { tx, lang } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'legpuzzel';
const SVGNS = 'http://www.w3.org/2000/svg';
// a pointer that moves less than this is a tap, not a drag; a fingertip rolls a little while it taps
const TAP = { mouse: 6, pen: 6, touch: 10 };
// a piece smaller than this (its cell's shorter side) hides under a fingertip: dragged by a finger it rides
// just above it, so the player sees where it goes (32 pieces on a phone)
const FINGER = 56;

const st = {
  ctx: null,
  pz: null,
  placed: new Set(),
  free: new Map(), // i -> { x, y }: a piece the player left on the table (full size), its middle in table pixels
  tray: { list: [], at: new Map(), scale: 1, perPage: 1, page: 0, pages: 1 }, // the pieces in the tray now
  W: 0,
  H: 0,
  lay: null,
  size: { w: 0, h: 0 }, // a piece's box (its cell and the pad for the tabs) at full size
  cell: { w: 0, h: 0 }, // a piece's cell at full size
  els: [],
  z: 10,
  drag: null,
  rect: null, // the table's place on the screen while a pointer is down
  sel: -1, // the piece picked by a tap or by Enter
  focus: -1, // the piece that holds the tab stop
  cursor: 0, // the board cell the keys point at while a piece is picked
  keys: false, // a piece was picked with the keys: the arrows move the cursor
  edgesOnly: false,
  ghost: true,
  peek: false,
  watch: null,
  done: false,
  offered: '', // the levels the switch offers now (levelsThatFit)
  smaller: '', // why the level asked for was not played
  remember: false, // a smaller size than asked for: it becomes the tile's puzzle once a piece is laid
  foto: false, // flag legpuzzel-foto: the player's own photo as the picture
  lost: false, // a photo puzzle whose photo is gone: nothing is saved until a piece is laid
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LEG_LEVELS, defaultLevel: '16', flag: 'legpuzzel', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  st.foto = flagOn(ctx.cfg, 'legpuzzel-foto', ctx.host);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LEG_LABELS);
  more();
  // a level whose pieces would be too small on this screen is never offered; asked for (a link, the
  // tile's remembered level, a puzzle left unfinished on a bigger screen), the same picture comes in
  // the biggest size that fits. The saved game of the size asked for stays until a piece is laid here
  // (then this one is the new puzzle the tile goes on with, and the platform keeps one per game).
  // A table not laid out yet (a hidden tab, a WebView not shown) decides nothing: every level stays.
  const tw = $('table').clientWidth;
  const th = $('table').clientHeight;
  const fits = tw && th ? levelsThatFit(tw, th) : LEG_LEVELS;
  if (!fits.includes(ctx.level)) {
    const was = ctx.level;
    ctx.level = fallbackLevel(was, fits);
    const extra = ctx.pick.kind === 'extra';
    history.replaceState(history.state, '', puzzleUrl(GAME, ctx.level, extra ? { seed: ctx.pick.seed } : {}) + location.hash);
    if (extra) st.remember = true;
    st.smaller = tx(`${was} stukjes worden te klein op dit scherm: deze plaat in ${ctx.level}.`,
      `${was} pieces get too small on this screen: this picture in ${ctx.level}.`);
  }
  offerLevels(fits);
  // a photo puzzle (its seed starts with "foto"): the photo kept on this device for that seed. Gone (a
  // newer photo took its place, the flag is off, the storage was cleared): one of our pictures, afresh.
  let pictures;
  let lost = false;
  if (isPhotoSeed(ctx.pick.seed)) {
    const photo = st.foto ? loadPhoto() : null;
    if (photo?.seed === ctx.pick.seed) pictures = [photoPicture(photo)];
    else lost = true;
  }
  const pz = generateLegpuzzel(ctx.pick.seed, ctx.level, pictures);
  st.pz = pz;
  const url = pz.picture.url ?? pictureUrl(pz.picture);
  $('app').dataset.picture = pz.picture.id;
  // the picture is fetched once: the board's faint picture, the peek and the pieces' pattern take it
  // when it is in (several requests at once for the same file each went over the wire in WebKit)
  const img = new Image();
  img.addEventListener('error', () => status(tx('De plaat kon niet laden. Herlaad de pagina.', 'The picture could not load. Reload the page.')));
  img.addEventListener('load', () => {
    for (const id of ['ghost', 'peek']) $(id).style.backgroundImage = `url("${url}")`;
    document.getElementById('lpPicImage')?.setAttribute('href', url);
    $('app').dataset.pictureReady = 'true';
  }, { once: true });
  img.src = url;

  // a saved game belongs to its picture (a game kept for a photo that is gone is not this one)
  let saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  if (saved?.pic && saved.pic !== pz.picture.id) saved = null;
  st.lost = lost;
  if (lost && !saved) st.smaller = (st.smaller ? `${st.smaller} ` : '') + tx('Die foto staat niet meer op dit apparaat: dit is een plaat van ons.', 'That photo is no longer on this device: this is one of our pictures.');
  let ms = 0;
  if (saved && validPlaced(saved.placed, pz)) {
    for (const i of saved.placed) st.placed.add(i);
    // the pieces left on the table, as shares of the table (so they keep their place on another size)
    if (saved.free && typeof saved.free === 'object') {
      for (const [k, v] of Object.entries(saved.free)) {
        const i = Number(k);
        if (Number.isInteger(i) && i >= 0 && i < pz.pieces.length && !st.placed.has(i) && Array.isArray(v)
          && v.length === 2 && v.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) st.free.set(i, { u: v[0], v: v[1] });
      }
    }
    if (Number.isFinite(saved.ms) && saved.ms >= 0) ms = saved.ms;
  }
  st.ghost = loadPref('legpuzzel:ghost', true) !== false;
  st.done = st.placed.size === pz.pieces.length;
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  buildPieces();
  bindTools();
  bindPointer();
  bindKeys();
  new ResizeObserver(() => layout()).observe($('table'));
  layout();
  if (st.done) finish(ms, false);
  else st.watch.start();
  if (st.smaller && !st.done) status(st.smaller);
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

// ---------- building ----------

function buildPieces() {
  const { pz } = st;
  const box = $('pieces');
  box.textContent = '';
  // the picture once, as a pattern every piece is filled with: one image for the whole puzzle, so the
  // browser fetches and decodes it once (an <image> per piece made WebKit fetch it per piece)
  const defs = document.createElementNS(SVGNS, 'svg');
  defs.setAttribute('class', 'lp-defs');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('focusable', 'false');
  defs.innerHTML = `<defs><pattern id="lpPic" patternUnits="userSpaceOnUse" x="0" y="0" width="${pz.picture.w}" height="${pz.picture.h}">`
    + `<image id="lpPicImage" x="0" y="0" width="${pz.picture.w}" height="${pz.picture.h}" preserveAspectRatio="none"/></pattern></defs>`;
  box.append(defs);
  st.els = pz.pieces.map((p) => {
    const b = pieceBox(pz, p.i);
    const d = piecePath(pz, p.i);
    const el = h('div', { class: 'lp-piece', 'data-i': p.i, role: 'button', tabindex: '-1' });
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', `${r2(b.x)} ${r2(b.y)} ${r2(b.w)} ${r2(b.h)}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path class="lp-face" d="${d}" fill="url(#lpPic)"/><path class="lp-cut" d="${d}"/>`;
    el.append(svg);
    box.append(el);
    return el;
  });
  // the tray's order numbers the pieces for the ear: "Stukje 3 van 16" says nothing about its place
  pz.order.forEach((i, k) => { st.els[i].dataset.n = String(k + 1); });
}

const r2 = (x) => Math.round(x * 100) / 100;

/** The bar under the game: "Nieuwe puzzel" and, with the flag legpuzzel-foto, "Eigen foto". */
function more() {
  renderMore(st.ctx);
  if (!st.foto) return;
  const b = h('button', { type: 'button', class: 'kl-btn', id: 'fotoBtn' }, tx('Eigen foto', 'Your own photo'));
  b.addEventListener('click', openFoto);
  $('newPuzzle')?.after(b);
}

/**
 * "Eigen foto": take a photo or pick one from the gallery (the browser's or the app's own picker; the
 * capture input asks for the camera where the device has one). The photo stays on this device.
 */
function openFoto() {
  let dlg = $('fotoDialog');
  if (!dlg) {
    dlg = h('dialog', { id: 'fotoDialog', 'aria-labelledby': 'fotoTitle' });
    $('app').append(dlg);
  }
  dlg.textContent = '';
  const camera = h('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'fotoCamera', hidden: true });
  const pick = h('input', { type: 'file', accept: 'image/*', id: 'fotoKies', hidden: true });
  const note = h('p', { class: 'kl-hint', id: 'fotoStatus', role: 'status' });
  const take = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'fotoMaken' }, tx('Foto maken', 'Take a photo'));
  const gallery = h('button', { type: 'button', class: 'kl-btn', id: 'fotoGalerij' }, tx('Uit galerij kiezen', 'Choose from gallery'));
  const cancel = h('button', { type: 'button', class: 'kl-btn', id: 'fotoAnnuleren' }, tx('Annuleren', 'Cancel'));
  take.addEventListener('click', () => camera.click());
  gallery.addEventListener('click', () => pick.click());
  cancel.addEventListener('click', () => dlg.close());
  const kept = loadPhoto();
  const again = kept && kept.seed !== st.ctx.pick.seed
    ? h('button', { type: 'button', class: 'kl-btn', id: 'fotoVerder' }, tx('Je vorige foto', 'Your last photo'))
    : null;
  again?.addEventListener('click', () => location.replace(puzzleUrl(GAME, st.ctx.level, { seed: kept.seed })));
  // a photo still being read when the card closes is dropped (it never replaces the kept one)
  let turn = 0;
  dlg.addEventListener('close', () => { turn += 1; }, { once: true });
  const chosen = async (input) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const mine = turn;
    note.textContent = tx('Even geduld…', 'One moment…');
    for (const b of [take, gallery, again]) if (b) b.disabled = true;
    try {
      let photo = await processPhoto(file);
      // a busy photo that does not fit the storage: once more, smaller
      if (mine === turn && !savePhoto(photo)) {
        photo = await processPhoto(file, { seed: photo.seed, max: 900, quality: 0.7 });
        if (mine === turn && !savePhoto(photo)) throw new Error('storage');
      }
      if (mine !== turn) return;
      location.replace(puzzleUrl(GAME, st.ctx.level, { seed: photo.seed }));
    } catch (e) {
      if (mine !== turn) return;
      note.textContent = e?.message === 'storage'
        ? tx('Er is op dit apparaat geen plek om de foto te bewaren.', 'There is no room on this device to keep the photo.')
        : tx('Deze foto kan de puzzel niet lezen. Kies een andere.', 'The puzzle cannot read this photo. Choose another one.');
      for (const b of [take, gallery, again]) if (b) b.disabled = false;
    }
  };
  camera.addEventListener('change', () => chosen(camera));
  pick.addEventListener('change', () => chosen(pick));
  dlg.append(
    h('h2', { id: 'fotoTitle' }, tx('Eigen foto', 'Your own photo')),
    h('p', {}, tx('Maak een foto of kies er een uit je galerij, en leg hem als puzzel.', 'Take a photo or choose one from your gallery, and do it as a jigsaw.')),
    h('p', { class: 'kl-hint' }, tx('De foto blijft op dit apparaat. Hij wordt nergens heen gestuurd.', 'The photo stays on this device. It is never sent anywhere.')),
    note, camera, pick,
    h('div', { class: 'kl-actions' }, take, gallery, again, cancel),
  );
  dlg.showModal();
}

/**
 * The level switch offers the levels this table holds (and the one being played, after a turn of the
 * phone). Drawn again only when that changes; the switch keeps its height, so the table does not change.
 */
function offerLevels(fits) {
  const { ctx } = st;
  const levels = LEG_LEVELS.filter((l) => fits.includes(l) || l === ctx.level);
  const key = levels.join(',');
  if (key === st.offered) return;
  st.offered = key;
  ctx.levels = levels;
  bindLevels(ctx, LEG_LABELS);
  more();
}

/** Measures the table and lays out the board, the tray and every piece (again after a resize). */
function layout(force = false) {
  const t = $('table');
  const W = t.clientWidth;
  const H = t.clientHeight;
  if (!W || !H || (!force && Math.abs(W - st.W) < 1 && Math.abs(H - st.H) < 1)) return;
  if (!st.done) offerLevels(levelsThatFit(W, H));
  cancelDrag();
  const old = st.W ? { W: st.W, H: st.H } : null;
  // the pieces on the table keep their share of it
  const shares = new Map();
  for (const [i, q] of st.free) shares.set(i, 'u' in q ? q : { u: q.x / old.W, v: q.y / old.H });
  st.W = W;
  st.H = H;
  const { pz } = st;
  const lay = tableLayout(W, H, pz.picture.w / pz.picture.h, { done: st.done });
  st.lay = lay;
  const k = lay.board.w / pz.picture.w;
  const b0 = pieceBox(pz, 0);
  st.size = { w: b0.w * k, h: b0.h * k };
  st.cell = { w: lay.board.w / pz.cols, h: lay.board.h / pz.rows };
  const place = { left: `${lay.board.x}px`, top: `${lay.board.y}px`, width: `${lay.board.w}px`, height: `${lay.board.h}px` };
  Object.assign($('board').style, place);
  Object.assign($('peek').style, place);
  $('table').dataset.tray = lay.dir;
  for (const el of st.els) { el.style.width = `${st.size.w}px`; el.style.height = `${st.size.h}px`; }
  st.free.clear();
  for (const [i, s] of shares) {
    const p = clampCentre({ x: s.u * W, y: s.v * H }, st.cell.w, st.cell.h, W, H);
    // a piece that would now lie in the tray goes back into it
    if (!inBox(p, lay.trayBox) || lay.dir === 'done') st.free.set(i, p);
  }
  fillTray(true);
  render(true);
}

/** The piece's size in table pixels, for the tray's sums. */
const pieceDims = () => ({ cellW: st.cell.w, cellH: st.cell.h, pad: st.pz.pad * (st.lay.board.w / st.pz.picture.w) });

/** The pieces that belong in the tray: not laid, not on the table, and edge pieces only with the filter. */
const trayList = () => st.pz.order.filter((i) => !st.placed.has(i) && !st.free.has(i) && (!st.edgesOnly || st.pz.pieces[i].edge));

/**
 * Packs the tray: its scale for the pieces it holds now (bigger as it empties), the turn it shows, and
 * one place per piece in that turn, row by row without gaps. `keepPage`: stay on the turn shown.
 */
function fillTray(keepPage = false) {
  const tr = st.tray;
  tr.list = trayList();
  tr.at = new Map();
  if (!st.lay || st.lay.dir === 'done') { tr.pages = 1; return; }
  const box = st.lay.trayBox;
  const fit = trayFit(tr.list.length, box, pieceDims());
  tr.scale = fit.scale;
  tr.perPage = fit.perPage;
  tr.pages = Math.max(1, Math.ceil(tr.list.length / tr.perPage));
  tr.page = keepPage ? Math.min(tr.page, tr.pages - 1) : 0;
  const shown = tr.list.slice(tr.page * tr.perPage, (tr.page + 1) * tr.perPage);
  const at = packTray(shown.length, box, pieceDims(), tr.scale, st.W, st.H);
  shown.forEach((i, k) => tr.at.set(i, at[k]));
  // a picked piece that is no longer in sight is put down
  if (st.sel >= 0 && !st.free.has(st.sel) && !tr.at.has(st.sel)) { st.sel = -1; st.keys = false; status(''); }
}

// ---------- drawing ----------

/** Puts every piece where it lies; `jump`: no animation (a new layout). */
function render(jump = false) {
  if (!st.lay) return;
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
      el.style.zIndex = '';
      el.removeAttribute('tabindex');
      el.removeAttribute('role');
      el.removeAttribute('aria-label');
      el.removeAttribute('aria-pressed');
      el.classList.remove('picked');
      el.hidden = false;
      continue;
    }
    // with the edge filter on, only edge pieces show, on the table too
    const free = !st.edgesOnly || p.edge ? st.free.get(p.i) : null;
    const inTray = st.tray.at.get(p.i);
    const shown = !!(free || inTray) || dragging;
    el.hidden = !shown;
    if (!dragging && free) move(el, free, 1);
    else if (!dragging && inTray) move(el, inTray, st.tray.scale);
    el.setAttribute('role', 'button');
    el.tabIndex = p.i === st.focus ? 0 : -1;
    el.classList.toggle('picked', st.sel === p.i);
    el.setAttribute('aria-pressed', String(st.sel === p.i));
    el.setAttribute('aria-label', tx(`Stukje ${el.dataset.n} van ${pz.pieces.length}${p.edge ? ', rand' : ''}`,
      `Piece ${el.dataset.n} of ${pz.pieces.length}${p.edge ? ', edge' : ''}`));
  }
  if (jump) requestAnimationFrame(() => { for (const el of st.els) el.classList.remove('lp-jump'); });
  $('count').textContent = `${st.placed.size}/${pz.pieces.length}`;
  $('count').setAttribute('aria-label', tx(`${st.placed.size} van ${pz.pieces.length} stukjes gelegd`, `${st.placed.size} of ${pz.pieces.length} pieces placed`));
  $('ghost').classList.toggle('on', st.ghost);
  $('ghostBtn').setAttribute('aria-pressed', String(st.ghost));
  $('edgeBtn').setAttribute('aria-pressed', String(st.edgesOnly));
  $('peekBtn').setAttribute('aria-pressed', String(st.peek));
  $('peek').hidden = !st.peek;
  for (const id of ['peekBtn', 'edgeBtn', 'ghostBtn', 'nextBtn']) $(id).disabled = st.done;
  // "Meer stukjes" only while the tray shows its pieces in turns
  $('nextBtn').hidden = st.tray.pages < 2;
  const turn = `${st.tray.page + 1}/${st.tray.pages}`;
  let mark = $('nextBtn').querySelector('.lp-turn');
  if (!mark) { mark = h('span', { class: 'lp-turn', 'aria-hidden': 'true' }); $('nextBtn').append(mark); }
  mark.textContent = turn;
  drawCursor();
}

function move(el, p, s) {
  el.style.transform = `translate(${r2(p.x - st.size.w / 2)}px, ${r2(p.y - st.size.h / 2)}px) scale(${r2(s * 1000) / 1000})`;
}

/** The loose pieces the player can pick now: the tray's turn in its order, then those on the table. */
function looseOrder() {
  return [...st.tray.at.keys(), ...[...st.free.keys()].filter((i) => !st.edgesOnly || st.pz.pieces[i].edge)];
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
  const r = st.rect ?? $('table').getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

/** A drag that ends without a drop (the pointer was lost, the table changed size): the piece goes back. */
function cancelDrag() {
  const d = st.drag;
  if (!d) return;
  st.drag = null;
  st.rect = null;
  st.els[d.i]?.classList.remove('dragging');
  render();
}

function bindPointer() {
  const table = $('table');
  table.addEventListener('pointerdown', (e) => {
    if (st.done || !st.lay || !e.isPrimary || e.button > 0) return;
    cancelDrag();
    st.rect = table.getBoundingClientRect();
    const el = e.target.closest?.('.lp-piece');
    const i = el ? Number(el.dataset.i) : -1;
    const p = point(e);
    if (i >= 0 && !st.placed.has(i)) {
      e.preventDefault();
      const q = st.free.get(i) ?? st.tray.at.get(i);
      if (!q) return;
      st.drag = { i, id: e.pointerId, tap: TAP[e.pointerType] ?? 6, touch: e.pointerType === 'touch', from: p, off: { x: p.x - q.x, y: p.y - q.y }, at: q, moved: false };
      el.style.zIndex = String(++st.z);
      try { table.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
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
    if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < d.tap) return;
    if (!d.moved) {
      d.moved = true;
      if (d.touch && Math.min(st.cell.w, st.cell.h) < FINGER) d.off = { x: 0, y: st.cell.h / 2 + 12 };
      st.sel = -1;
      st.keys = false;
      st.peek = false;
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
    st.rect = null;
    st.els[d.i].classList.remove('dragging');
    if (e.type !== 'pointerup') { render(); return; }
    if (!d.moved) {
      // a tap: pick this piece (or put it down again)
      pick(st.sel === d.i ? -1 : d.i, false);
      return;
    }
    // where the pointer was let go (a last move can come a frame late, or not at all)
    const p = point(e);
    drop(d.i, clampCentre({ x: p.x - d.off.x, y: p.y - d.off.y }, st.cell.w, st.cell.h, st.W, st.H));
  };
  table.addEventListener('pointerup', end);
  table.addEventListener('pointercancel', end);
  table.addEventListener('lostpointercapture', end);
}

/** The player did something on a size played instead of the one asked for: from now on it is the tile's puzzle. */
function played() {
  if (!st.remember) return;
  st.remember = false;
  rememberExtra(GAME, st.ctx.level, st.ctx.pick.seed);
}

/** A piece let go with its middle at p: in its place when close enough; in the tray back into it; else it lies there. */
function drop(i, p) {
  played();
  const { pz, lay } = st;
  if (snaps(pz, i, p, lay.board)) { placeIt(i); return; }
  status('');
  if (inBox(p, lay.trayBox) && !inBox(p, lay.board)) {
    // back into the tray: from the table the tray packs itself again; from the tray it goes back to its slot
    if (st.free.delete(i)) fillTray(true);
  } else {
    // on the table: its place in the tray stays open, so nothing else moves
    st.free.set(i, clampCentre(p, st.cell.w, st.cell.h, st.W, st.H));
    st.tray.at.delete(i);
    if (!st.tray.at.size) fillTray(true);
  }
  render();
  persist();
}

/** Picks a piece (a tap or Enter): -1 puts it down again. */
function pick(i, keys) {
  st.sel = i;
  st.keys = keys && i >= 0;
  if (i >= 0) {
    st.peek = false; // the picture would hide the board the piece goes to
    st.focus = i;
    st.els[i].style.zIndex = String(++st.z);
    status(keys ? '' : tx('Tik zijn plek op de plaat.', 'Tap its place on the picture.'));
    if (keys) {
      const col = st.cursor % st.pz.cols;
      const row = Math.floor(st.cursor / st.pz.cols);
      say(tx(`Gepakt. Rij ${row + 1}, kolom ${col + 1}. Pijltjes kiezen een plek, Enter legt het neer, Escape legt het terug.`,
        `Picked up. Row ${row + 1}, column ${col + 1}. The arrows choose a place, Enter lays it there, Escape puts it back.`));
    }
  } else {
    status('');
  }
  render();
}

/** Lays the picked piece on a board cell: its own place snaps in; another place says so. */
function layAt(i, cell) {
  st.peek = false;
  if (!cell) { pick(-1, false); return; }
  if (cell.i === i) { placeIt(i); return; }
  // said once (the status line is read out); the same words again are read again
  const line = tx('Daar hoort dit stukje niet.', 'This piece does not go there.');
  status($('status').textContent === line ? `${line} ` : line);
  render();
}

function placeIt(i) {
  played();
  const keyed = document.activeElement?.classList?.contains('lp-piece');
  st.placed.add(i);
  st.free.delete(i);
  st.tray.at.delete(i);
  st.sel = -1;
  st.keys = false;
  const el = st.els[i];
  el.classList.add('snap');
  setTimeout(() => el.classList.remove('snap'), 400);
  const left = st.pz.pieces.length - st.placed.size;
  say(left ? tx(`Op zijn plek. Nog ${left}.`, `In place. ${left} to go.`) : '');
  status('');
  // the edge filter goes off by itself once every edge piece lies
  if (st.edgesOnly && left && !st.pz.pieces.some((p) => p.edge && !st.placed.has(p.i))) {
    st.edgesOnly = false;
    status(tx('Alle randstukjes liggen.', 'Every edge piece is in place.'));
    fillTray();
  } else if (!st.tray.at.size) {
    // this turn of the tray is empty: the next one
    fillTray(true);
  }
  render();
  persist();
  if (!left) { finish(st.watch.stop(), true); return; }
  // the keys go on with the next loose piece; a finger or a mouse leaves the focus alone
  if (keyed) focusPiece();
}

function focusPiece() {
  if (st.done || st.focus < 0) return;
  const el = st.els[st.focus];
  if (!el) return;
  el.style.zIndex = String(++st.z);
  el.focus({ preventScroll: true });
}

function bindTools() {
  $('peekBtn').addEventListener('click', () => { cancelDrag(); st.peek = !st.peek; render(); });
  $('edgeBtn').addEventListener('click', () => {
    cancelDrag();
    st.edgesOnly = !st.edgesOnly;
    if (st.edgesOnly && !st.pz.pieces.some((p) => p.edge && !st.placed.has(p.i))) {
      st.edgesOnly = false;
      status(tx('Alle randstukjes liggen al.', 'Every edge piece is already in place.'));
    }
    if (st.sel >= 0 && st.edgesOnly && !st.pz.pieces[st.sel].edge) pick(-1, false);
    fillTray();
    render();
  });
  $('ghostBtn').addEventListener('click', () => { st.ghost = !st.ghost; savePref('legpuzzel:ghost', st.ghost); render(); });
  $('nextBtn').addEventListener('click', () => {
    cancelDrag();
    const tr = st.tray;
    tr.page = (tr.page + 1) % tr.pages;
    if (st.sel >= 0 && !st.free.has(st.sel)) pick(-1, false);
    fillTray(true);
    render();
    say(tx(`Stukjes ${tr.page + 1} van ${tr.pages}.`, `Pieces ${tr.page + 1} of ${tr.pages}.`));
  });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key;
    const onPiece = !!e.target?.classList?.contains('lp-piece');
    if (k === 'Escape' && (st.sel >= 0 || st.peek)) {
      e.preventDefault();
      const had = st.sel >= 0;
      st.peek = false;
      pick(-1, false);
      if (had || onPiece) focusPiece();
      return;
    }
    // the arrows and Enter only while a piece has the focus: elsewhere they scroll and press as usual
    if (!onPiece) return;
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
  // the finished picture takes the whole table
  layout(true);
  bindLevels(ctx, LEG_LABELS);
  more();
  $('tools').hidden = true;
  if (fresh) {
    showEnd({ title: tx('Klaar', 'Done'), lines: [[tx('Stukjes', 'Pieces'), pz.pieces.length], [tx('Tijd', 'Time'), formatTime(ms)]], note: name });
  }
}

function persist() {
  const { ctx, pz } = st;
  if (!ctx || !pz || !st.watch || !st.W) return;
  if (st.lost && !st.placed.size && !st.free.size) return;
  const free = {};
  for (const [i, q] of st.free) free[i] = [Math.round((q.x / st.W) * 1000) / 1000, Math.round((q.y / st.H) * 1000) / 1000];
  saveProgress(GAME, ctx.level, ctx.pick.id, { pic: pz.picture.id, placed: [...st.placed], free, ms: Math.round(st.watch.value()) });
}

boot();
