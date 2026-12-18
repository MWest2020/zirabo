// Schuifpuzzel page (flag 'schuifpuzzel', 'preview'): the sliding tile puzzle in 3 × 3, 4 × 4 or 5 × 5. Tap
// a tile in line with the empty place (it and the tiles between slide one place), drag it there, or use
// the arrows (the tile beside the empty place moves the way of the arrow). The tiles show one of our own
// pictures (Legpuzzel's six, cut to a square) or numbers ("Cijfers"). A move counter, undo, a look at the
// whole picture, the shared end card. An endless game: new puzzles only; 3 × 3 free, the rest with the full
// version. Progress is kept on the device. With the flag legpuzzel-foto (one switch for both games): "Eigen
// foto", the player's own photo cut to a square, kept on this device only (foto.js, foto-kaart.js).
import {
  generateSchuif, SCHUIF_LEVELS, SCHUIF_LABELS, slide, slideLine, slideDirection, tileForArrow, isSolved, validTiles,
  pictureSlice, rc, solvable,
} from './schuifpuzzel.js';
import { pictureUrl } from './legpuzzel.js';
import { loadProgress, saveProgress, formatTime, loadPref, savePref, flagOn } from './platform.js';
import { isPhotoSeed, loadPhoto, photoPicture, SQUARE_KEY } from './foto.js';
import { fotoButton } from './foto-kaart.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx, lang } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'schuifpuzzel';
const MAX_UNDO = 500;
const TAP = 6; // a pointer that moves less than this is a tap, not a drag
const MODE = 'schuifpuzzel:mode';

const st = {
  ctx: null,
  pz: null,
  n: 3,
  tiles: [],
  undo: [],
  moves: 0,
  els: new Map(), // tile number -> its button
  mode: 'plaat',
  peek: false,
  drag: null,
  watch: null,
  done: false,
  picture: false, // the picture is in (fetched once)
  foto: false, // flag legpuzzel-foto: the player's own photo as the picture
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: SCHUIF_LEVELS, defaultLevel: '3', flag: 'schuifpuzzel', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  st.foto = flagOn(ctx.cfg, 'legpuzzel-foto', ctx.host);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, SCHUIF_LABELS);
  more();
  // a photo puzzle (its seed starts with "foto"): the square photo kept on this device for that seed. Gone
  // (a newer photo took its place, the flag is off, the storage was cleared): one of our pictures.
  let pictures;
  let lost = false;
  if (isPhotoSeed(ctx.pick.seed)) {
    const photo = st.foto ? loadPhoto(globalThis.localStorage, SQUARE_KEY) : null;
    if (photo?.seed === ctx.pick.seed) pictures = [photoPicture(photo)];
    else lost = true;
  }
  const pz = generateSchuif(ctx.pick.seed, ctx.level, pictures);
  st.pz = pz;
  st.n = pz.n;
  st.tiles = pz.tiles.slice();
  // a photo puzzle shows a picture (the photo, or ours in its place, as the line says); the numbers stay one tap away
  st.mode = pictures || lost || loadPref(MODE, 'plaat') !== 'cijfers' ? 'plaat' : 'cijfers';
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const count = (x) => (Number.isInteger(x) && x >= 0 ? x : null);
  // a kept board must be one this puzzle can reach (a whole permutation that the parity allows)
  const ok = (t) => validTiles(t, st.n) && solvable(t, st.n);
  let ms = 0;
  if (saved && ok(saved.tiles)) {
    st.tiles = saved.tiles.slice();
    st.moves = count(saved.moves) ?? 0;
    if (Array.isArray(saved.undo)) {
      st.undo = saved.undo.filter((u) => ok(u?.tiles) && count(u.moves) !== null)
        .map((u) => ({ tiles: u.tiles.slice(), moves: u.moves })).slice(-MAX_UNDO);
    }
    if (Number.isFinite(saved.ms) && saved.ms >= 0) ms = saved.ms;
  }
  $('app').dataset.picture = pz.picture.id;
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  buildTiles();
  bindTools();
  bindPointer();
  bindKeys();
  look();
  render();
  if (isSolved(st.tiles)) finish(ms, false);
  else st.watch.start();
  if (lost && !st.done) status(tx('Die foto staat niet meer op dit apparaat: dit is een plaat van ons.', 'That photo is no longer on this device: this is one of our pictures.'));
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

// ---------- building ----------

/** The bar under the game: "Nieuwe puzzel" and, with the flag legpuzzel-foto, "Eigen foto" (foto-kaart.js). */
function more() {
  renderMore(st.ctx);
  if (!st.foto) return;
  fotoButton(() => ({
    game: GAME, level: st.ctx.level, seed: st.ctx.pick.seed, key: SQUARE_KEY, shape: 'square',
    intro: ['Maak een foto of kies er een uit je galerij, en schuif hem als puzzel.', 'Take a photo or choose one from your gallery, and slide it back together.'],
  }));
}

function buildTiles() {
  const board = $('board');
  board.textContent = '';
  board.dataset.n = String(st.n);
  board.style.setProperty('--n', String(st.n));
  st.els.clear();
  // every tile, the last one too (it fills the empty place when the puzzle is solved)
  for (let t = 1; t <= st.n * st.n; t++) {
    const last = t === st.n * st.n;
    const b = h('button', { type: 'button', class: `sp-tile${last ? ' sp-last' : ''}`, 'data-t': last ? 0 : t, tabindex: '-1' },
      h('span', { class: 'sp-num', 'aria-hidden': 'true' }, last ? '' : String(t)));
    const slice = pictureSlice(st.pz.picture, st.n, last ? 0 : t);
    b.style.setProperty('--bg-size', slice.size);
    b.style.setProperty('--bg-pos', slice.position);
    if (last) { b.setAttribute('aria-hidden', 'true'); b.hidden = true; }
    board.append(b);
    st.els.set(last ? 0 : t, b);
  }
  board.append(h('div', { class: 'sp-peek', id: 'peek', 'aria-hidden': 'true', hidden: true }));
}

/** The look: the picture (fetched once, when first shown) or the numbers. */
function look() {
  const pic = st.mode === 'plaat';
  $('board').dataset.mode = st.mode;
  $('modeBtn').setAttribute('aria-pressed', String(!pic));
  $('peekBtn').hidden = !pic;
  if (!pic) { st.peek = false; return; }
  if (st.picture) return;
  st.picture = true;
  const url = st.pz.picture.url ?? pictureUrl(st.pz.picture);
  const img = new Image();
  img.addEventListener('error', () => {
    st.picture = false; // the next switch to the picture tries again
    if (st.mode === 'plaat') status(tx('De plaat kon niet laden. Kies Cijfers of herlaad de pagina.', 'The picture could not load. Choose Numbers or reload the page.'));
  });
  img.addEventListener('load', () => {
    $('board').style.setProperty('--sp-pic', `url("${url}")`);
    $('app').dataset.pictureReady = 'true';
  }, { once: true });
  img.src = url;
}

// ---------- drawing ----------

function render() {
  const { n } = st;
  const hole = st.tiles.indexOf(0);
  st.tiles.forEach((t, place) => {
    if (!t) return;
    const el = st.els.get(t);
    const { row, col } = rc(place, n);
    el.style.setProperty('--r', String(row));
    el.style.setProperty('--c', String(col));
    const can = !st.done && slideLine(st.tiles, n, place).length > 0;
    el.tabIndex = can ? 0 : -1;
    el.classList.toggle('sp-home', t === place + 1);
    el.disabled = st.done;
    el.setAttribute('aria-label', tx(`Tegel ${t}, rij ${row + 1}, kolom ${col + 1}${can ? `, schuift ${word(slideDirection(st.tiles, n, place))}` : ''}`,
      `Tile ${t}, row ${row + 1}, column ${col + 1}${can ? `, slides ${slideDirection(st.tiles, n, place)}` : ''}`));
  });
  const last = st.els.get(0);
  const { row, col } = rc(hole, n);
  last.style.setProperty('--r', String(row));
  last.style.setProperty('--c', String(col));
  // solved: the last part of the picture fills the empty place (the numbers have no 9th, 16th or 25th)
  last.hidden = !st.done || st.mode !== 'plaat';
  $('moves').textContent = tx(`${st.moves} ${st.moves === 1 ? 'zet' : 'zetten'}`, `${st.moves} ${st.moves === 1 ? 'move' : 'moves'}`);
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('peekBtn').setAttribute('aria-pressed', String(st.peek));
  $('peekBtn').disabled = st.done;
  $('modeBtn').disabled = st.done;
  $('peek').hidden = !st.peek;
}

const WORDS = { left: 'naar links', right: 'naar rechts', up: 'omhoog', down: 'omlaag' };
const word = (dir) => WORDS[dir] ?? '';

// ---------- playing ----------

/** Slides the tile at place i (and those between it and the empty place). */
function move(place) {
  cancelDrag();
  if (st.done) return false;
  const res = slide(st.tiles, st.n, place);
  if (!res) {
    status(tx('Die tegel staat niet in lijn met het lege vakje.', 'That tile is not in line with the empty place.'));
    return false;
  }
  const t = st.tiles[place];
  const dir = slideDirection(st.tiles, st.n, place);
  const others = res.moved - 1;
  st.undo.push({ tiles: st.tiles.slice(), moves: st.moves });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
  st.tiles = res.tiles;
  st.moves += res.moved;
  st.peek = false;
  status('');
  say(tx(`Tegel ${t}${others ? ` en ${others} andere` : ''} ${word(dir)}.`,
    `Tile ${t}${others ? ` and ${others} ${others === 1 ? 'other' : 'others'}` : ''} ${dir}.`));
  changed();
  return true;
}

function undo() {
  cancelDrag();
  if (st.done || !st.undo.length) return;
  const prev = st.undo.pop();
  st.tiles = prev.tiles;
  st.moves = prev.moves;
  st.peek = false;
  status('');
  say(tx('Ongedaan.', 'Undone.'));
  changed();
}

function changed() {
  render();
  persist();
  if (isSolved(st.tiles)) finish(st.watch.stop(), true);
}

function bindTools() {
  $('undoBtn').addEventListener('click', () => undo());
  $('peekBtn').addEventListener('click', () => { st.peek = !st.peek; render(); });
  $('modeBtn').addEventListener('click', () => {
    st.mode = st.mode === 'plaat' ? 'cijfers' : 'plaat';
    savePref(MODE, st.mode);
    look();
    render();
  });
}

/** A drag that ends without its own slide (a key, undo, a lost pointer): the tiles go back. */
function cancelDrag() {
  const d = st.drag;
  if (!d) return;
  st.drag = null;
  for (const el of d.els) {
    el.classList.remove('sp-drag');
    el.style.removeProperty('--dx');
    el.style.removeProperty('--dy');
  }
}

/** The place of a tile button, from its number. */
const placeOf = (el) => st.tiles.indexOf(Number(el.dataset.t));

function bindPointer() {
  const board = $('board');
  board.addEventListener('pointerdown', (e) => {
    if (st.done || !e.isPrimary || e.button > 0) return;
    cancelDrag();
    const el = e.target.closest?.('.sp-tile');
    if (!el || el.classList.contains('sp-last')) return;
    e.preventDefault();
    const place = placeOf(el);
    const line = slideLine(st.tiles, st.n, place);
    const dir = slideDirection(st.tiles, st.n, place);
    const cell = board.querySelector('.sp-tile').getBoundingClientRect().width;
    st.drag = { id: e.pointerId, place, line, dir, cell, x: e.clientX, y: e.clientY, d: 0, moved: false, els: line.map((k) => st.els.get(st.tiles[k])) };
    try { board.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
  });
  board.addEventListener('pointermove', (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < TAP) return;
    d.moved = true;
    if (!d.line.length) return;
    // the tiles follow the finger along their way, at most one place
    const along = { left: -dx, right: dx, up: -dy, down: dy }[d.dir];
    d.d = Math.max(0, Math.min(d.cell, along));
    const [ox, oy] = { left: [-d.d, 0], right: [d.d, 0], up: [0, -d.d], down: [0, d.d] }[d.dir];
    for (const el of d.els) {
      el.classList.add('sp-drag');
      el.style.setProperty('--dx', `${ox}px`);
      el.style.setProperty('--dy', `${oy}px`);
    }
  });
  const end = (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    cancelDrag();
    if (e.type !== 'pointerup') return;
    // a tap slides; a drag slides when it went a third of the way
    if (!d.moved || d.d >= d.cell / 3) move(d.place);
    else if (!d.line.length) move(d.place);
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', end);
  board.addEventListener('lostpointercapture', end);
  // Enter or space on a tile (a click without a pointer)
  board.addEventListener('click', (e) => {
    if (e.detail !== 0) return; // a pointer's click: handled on pointerup
    const el = e.target.closest?.('.sp-tile');
    if (!el || el.classList.contains('sp-last')) return;
    const focusT = Number(el.dataset.t);
    move(placeOf(el));
    refocus(focusT);
  });
}

/** After a slide by key the focus stays on that tile, or the next tile that can move. */
function refocus(t) {
  if (st.done) return;
  const el = st.els.get(t);
  if (el && el.tabIndex === 0) { el.focus({ preventScroll: true }); return; }
  [...st.els.values()].find((x) => x.tabIndex === 0)?.focus({ preventScroll: true });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    const onTile = !!e.target?.classList?.contains('sp-tile');
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && k.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
      if (onTile) refocus(Number(e.target.dataset.t));
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    if (k === 'Escape' && st.peek) { st.peek = false; render(); return; }
    if (!k.startsWith('Arrow')) return;
    // the arrows slide from a tile or from the page itself; on a button, a link or the switch they are theirs
    if (!onTile && e.target?.closest?.('button, a, select, input, [role="group"]:not(#board)')) return;
    e.preventDefault();
    const place = tileForArrow(st.tiles, st.n, k);
    if (place < 0) return;
    const t = st.tiles[place];
    move(place);
    if (onTile) refocus(t);
  });
}

/** Words for a screen reader only (#say, polite). */
function say(text) { $('say').textContent = text; }

function status(text) { $('status').textContent = text; }

function finish(ms, fresh) {
  st.done = true;
  st.peek = false;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx, pz } = st;
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  status('');
  render();
  bindLevels(ctx, SCHUIF_LABELS);
  more();
  $('tools').hidden = true;
  if (fresh) {
    const name = st.mode === 'plaat' ? (lang() === 'en' ? pz.picture.en : pz.picture.nl) : '';
    showEnd({ title: tx('Opgelost', 'Solved'), lines: [[tx('Zetten', 'Moves'), st.moves], [tx('Tijd', 'Time'), formatTime(ms)]], note: name });
    say(tx(`Opgelost in ${st.moves} ${st.moves === 1 ? 'zet' : 'zetten'}, ${formatTime(ms)}.`, `Solved in ${st.moves} ${st.moves === 1 ? 'move' : 'moves'}, ${formatTime(ms)}.`));
  }
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.tiles.length || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { tiles: st.tiles, moves: st.moves, undo: st.undo.slice(-50), ms: Math.round(st.watch.value()) });
}

boot();
