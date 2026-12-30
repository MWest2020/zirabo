// Tegelberg page (flag 'tegelberg', 'preview'): the traditional tile-matching patience with our own layouts and
// tiles (tegelberg.js, tegelberg-faces.js). Tap a free tile, then its equal: both go. A tile is free when nothing
// lies on it and its left or right side is open; the others are shaded a little. Hint (searched off the page,
// tegelberg-worker.js), unlimited Ongedaan, and Schud: the tiles left are dealt again over the same places, solvable
// (tegelberg.js reshuffle). No clock unless the player turns it on (kijken.js); the tally stays on this device,
// and only while Voortgang is on. Makkelijk is free and endless (and can never get stuck); Normaal and Moeilijk
// are in the full version. A reload keeps the game.
import {
  TB_LEVELS, TB_LABELS, deal, freeTiles, freePairs, isFree, shuffleState, hint as findHint, validOn, validFaces,
} from './tegelberg.js';
import { faceSvg } from './tegelberg-faces.js';
import { loadProgress, saveProgress, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, stopwatch, puzzleFinished } from './shell.js';
import { makeRng } from './rng.js';
import { msg, tx } from './lang.js';
import { showEnd } from './endcard.js';
import { clockSwitch, progressSwitch, progressOn, tally, reducedMotion } from './kijken.js';
import { record } from './groei.js';

const GAME = 'tegelberg';
const SVGNS = 'http://www.w3.org/2000/svg';
const MAX_UNDO = 400;
/** The side of a tile, as a share of its width; each layer up moves this much up and left. */
const SIDE = 0.1;
/** A tile's height, as a multiple of its width. */
const TALL = 1.3;
const BUDGET = 12000;
const count = tally(GAME);

const st = {
  ctx: null,
  d: null, // the deal
  on: [], // a tile lies at this place
  faces: [],
  undo: [], // { p: [a, b] } a pair taken, { f: faces } a shuffle
  sel: -1,
  hintPair: null,
  hints: 0,
  shuffles: 0,
  watch: null,
  clock: null,
  done: false,
  els: [],
  worker: null,
  asking: 0, // the id of the hint asked for; any move raises it, so an answer about an older table is dropped
  focusI: -1, // the one tile in the Tab order (roving): the last one focused, else the first free one
};

// ---------- words (every key literal, for the message tables) ----------

/** A face in words, for a screen reader and the status line. */
function faceName(f) {
  const n = Number(f.slice(1));
  if (f[0] === 's') return msg('{n} {n|stip|stippen}', { n });
  if (f[0] === 'b') return msg('{n} {n|stokje|stokjes}', { n });
  if (f[0] === 'c') return msg('cijfer {n}', { n });
  if (f === 'wn') return msg('pijl naar het noorden');
  if (f === 'wo') return msg('pijl naar het oosten');
  if (f === 'wz') return msg('pijl naar het zuiden');
  if (f === 'ww') return msg('pijl naar het westen');
  if (f === 'dz') return msg('zon');
  if (f === 'db') return msg('blad');
  if (f === 'dm') return msg('maan');
  if (f === 'ds') return msg('ster');
  return msg('raam');
}

// ---------- the page ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: TB_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  bindLevels(ctx, TB_LABELS);
  renderMore(ctx);
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  progressSwitch($('progressBtn'), () => { if (st.done) status(doneStatus()); });
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  // a kept game names the deal that was kept, so only that one is built again (no new trials)
  st.d = deal(ctx.pick.seed, ctx.level, null, Number.isInteger(saved?.k) ? saved.k : null);
  st.on = st.d.places.map(() => true);
  st.faces = st.d.faces.slice();
  let ms = 0;
  if (saved && restore(saved)) ms = Number.isFinite(saved.ms) && saved.ms >= 0 ? saved.ms : 0;
  else if (Number.isInteger(saved?.k)) {
    // a save that does not fit (an older layout, say): a fresh game, the hardest of the tries as always
    st.d = deal(ctx.pick.seed, ctx.level);
    st.on = st.d.places.map(() => true);
    st.faces = st.d.faces.slice();
  }
  // no line above the board in play (KISS): the layout's name is on the end card; the board carries its id
  $('board').dataset.layout = st.d.layout.id;
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  build();
  bindTools();
  bindKeys();
  render();
  if (!st.on.some(Boolean)) finish(ms, false);
  else {
    st.watch.start();
    status(st.undo.length ? '' : msg('Tik twee gelijke vrije stenen.'));
    stuckCheck();
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

/** A kept game, checked before it is used: the same deal's places and faces, only shuffled among the tiles left. */
function restore(saved) {
  const n = st.d.places.length;
  if (saved.layout !== st.d.layout.id) return false;
  const on = typeof saved.on === 'string' && saved.on.length === n && /^[01]+$/.test(saved.on) ? [...saved.on].map((c) => c === '1') : null;
  if (!on || !validOn(on, n) || !sameFaces(saved.faces)) return false;
  // the tiles still on the table hold every face an even number of times
  const left = new Map();
  on.forEach((v, i) => { if (v) left.set(saved.faces[i], (left.get(saved.faces[i]) ?? 0) + 1); });
  if ([...left.values()].some((c) => c % 2)) return false;
  // never shuffled: every face where the deal put it
  if (!(saved.shuffles > 0) && saved.faces.some((f, i) => f !== st.d.faces[i])) return false;
  st.on = on;
  st.faces = saved.faces.slice();
  st.undo = Array.isArray(saved.undo) ? saved.undo.filter((u) => (Array.isArray(u?.p) && u.p.length === 2 && u.p[0] !== u.p[1]
    && u.p.every((i) => Number.isInteger(i) && i >= 0 && i < n && !on[i]))
    || sameFaces(u?.f)).slice(-MAX_UNDO) : [];
  st.hints = Number.isInteger(saved.hints) && saved.hints >= 0 ? saved.hints : 0;
  st.shuffles = Number.isInteger(saved.shuffles) && saved.shuffles >= 0 ? saved.shuffles : 0;
  return true;
}

/** True when `faces` are this deal's faces, in any order (a shuffle only moves them). */
function sameFaces(faces) {
  const n = st.d.places.length;
  return validFaces(faces, n) && [...faces].sort().join() === [...st.d.faces].sort().join();
}

function svg(tag, attrs = {}) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/** The board: one symbol per face, then a button per place, lowest layer first. */
function build() {
  const { d } = st;
  const board = $('board');
  board.textContent = '';
  const { w, h: ht, depth } = d.geo;
  // the board's size in tile widths: the layout, plus one side per layer (the pile rises up and to the left)
  const across = w / 2 + SIDE * depth;
  const down = (ht / 2) * TALL + SIDE * depth;
  board.style.setProperty('--across', String(across));
  board.style.setProperty('--down', String(down));
  board.style.setProperty('--aspect', String(across / down));
  const defs = svg('svg', { class: 'tb-defs', 'aria-hidden': 'true', focusable: 'false' });
  const syms = svg('defs');
  for (const f of new Set(d.faces)) {
    const s = svg('symbol', { id: `tbf-${f}`, viewBox: '0 0 100 130' });
    s.innerHTML = faceSvg(f);
    syms.append(s);
  }
  defs.append(syms);
  board.append(defs);
  const order = d.places.map((_, i) => i).sort((a, b) => {
    const p = d.places[a]; const q = d.places[b];
    return p.z - q.z || p.y - q.y || p.x - q.x;
  });
  st.els = new Array(d.places.length);
  order.forEach((i, k) => {
    const p = d.places[i];
    const b = h('button', { type: 'button', class: 'tb-tile', 'data-i': i, 'data-z': p.z, tabindex: '-1' });
    b.style.setProperty('--l', String(p.x / 2 + SIDE * (depth - 1 - p.z)));
    b.style.setProperty('--t', String((p.y / 2) * TALL + SIDE * (depth - 1 - p.z)));
    b.style.setProperty('--k', String(k + 1));
    b.style.setProperty('--z', String(p.z));
    b.addEventListener('focus', () => {
      // only a free tile takes the Tab stop (a held one tapped keeps it where it was)
      if (st.focusI === i || !isFree(i, st.on, st.d.geo)) return;
      if (st.els[st.focusI]) st.els[st.focusI].tabIndex = -1;
      st.focusI = i;
      if (!st.done) b.tabIndex = 0;
    });
    const face = svg('svg', { class: 'tb-face', viewBox: '0 0 100 130', 'aria-hidden': 'true', focusable: 'false' });
    face.append(svg('use', { href: `#tbf-${st.faces[i]}` }));
    b.append(face);
    board.append(b);
    st.els[i] = b;
  });
  board.addEventListener('click', (e) => {
    const b = e.target.closest?.('.tb-tile');
    if (b) tap(Number(b.dataset.i), e.detail === 0);
  });
}

/** Every tile's face, state and name. */
function render() {
  const { d } = st;
  const free = new Set(freeTiles(st.on, d.geo));
  // the roving Tab stop: the tile last focused while it is free, else the first free tile
  if (!free.has(st.focusI)) st.focusI = free.size ? [...free][0] : -1;
  st.els.forEach((b, i) => {
    const use = b.querySelector('use');
    if (use.getAttribute('href') !== `#tbf-${st.faces[i]}`) use.setAttribute('href', `#tbf-${st.faces[i]}`);
    const on = st.on[i];
    if (on) b.classList.remove('tb-going');
    b.hidden = !on && !b.classList.contains('tb-going');
    b.classList.toggle('tb-free', on && free.has(i));
    b.classList.toggle('tb-blocked', on && !free.has(i));
    b.classList.toggle('tb-sel', i === st.sel);
    b.classList.toggle('tb-hint', !!st.hintPair && st.hintPair.includes(i));
    b.setAttribute('aria-pressed', String(i === st.sel));
    b.tabIndex = !st.done && i === st.focusI ? 0 : -1;
    b.disabled = st.done;
    // a tile with another on it is out of sight: a screen reader skips it too
    const covered = on && d.geo.above[i].some((j) => st.on[j]);
    if (covered) b.setAttribute('aria-hidden', 'true'); else b.removeAttribute('aria-hidden');
    if (on && !covered) {
      const p = d.places[i];
      const where = { face: faceName(st.faces[i]), r: p.y / 2 + 1, c: p.x / 2 + 1 };
      const layer = p.z ? msg(', laag {z}', { z: p.z + 1 }) : '';
      b.setAttribute('aria-label', (free.has(i) ? msg('{face}, vrij, rij {r}, kolom {c}', where) : msg('{face}, ligt vast, rij {r}, kolom {c}', where)) + layer);
    }
  });
  const left = st.on.filter(Boolean).length;
  $('left').replaceChildren(h('strong', {}, String(left)), ' ', h('span', {}, msg('{n|steen|stenen}', { n: left })));
  $('left').setAttribute('aria-label', msg('{n} {n|steen|stenen}', { n: left }));
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('hintBtn').disabled = st.done;
  $('shuffleBtn').disabled = st.done || left < 2;
}

// ---------- playing ----------

function tap(i, byKey = false) {
  if (st.done || !st.on[i]) return;
  if (!isFree(i, st.on, st.d.geo)) {
    status(msg('Die steen ligt nog vast: er ligt iets op, of hij zit links en rechts klem.'));
    return;
  }
  if (st.sel === i) { st.sel = -1; status(''); render(); return; }
  if (st.sel >= 0 && st.faces[st.sel] === st.faces[i]) { take(st.sel, i, byKey); return; }
  const before = st.sel;
  st.sel = i;
  if (before >= 0) status(msg('Die twee zijn niet gelijk. Nu gekozen: {face}.', { face: faceName(st.faces[i]) }));
  else { status(''); say(msg('Gekozen: {face}.', { face: faceName(st.faces[i]) })); }
  render();
}

/** Takes the pair a, b away. */
function take(a, b, byKey) {
  st.asking += 1;
  st.undo.push({ p: [a, b] });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
  st.on[a] = false;
  st.on[b] = false;
  st.sel = -1;
  st.hintPair = null;
  for (const i of [a, b]) {
    const el = st.els[i];
    if (reducedMotion()) continue;
    el.classList.add('tb-going');
    setTimeout(() => { el.classList.remove('tb-going'); el.hidden = !st.on[i]; }, 240);
  }
  status('');
  render();
  persist();
  if (!st.on.some(Boolean)) { finish(st.watch.stop(), true); return; }
  // the status speaks when the pile is stuck; otherwise a screen reader hears what went
  if (!stuckCheck()) say(msg('Weg: twee keer {face}.', { face: faceName(st.faces[a]) }));
  if (byKey) focusNear(st.d.places[a]);
}

/** No free pair left: say what helps (Makkelijk never comes here). */
function stuckCheck() {
  const stuck = !freePairs(st.on, st.faces, st.d.geo).length;
  $('shuffleBtn').classList.toggle('kl-primary', stuck);
  if (stuck) status(msg('Geen vrij paar meer. Schud de stenen, of maak een zet ongedaan.'));
  return stuck;
}

function undo() {
  if (st.done || !st.undo.length) return;
  st.asking += 1;
  const u = st.undo.pop();
  if (u.p) for (const i of u.p) st.on[i] = true;
  else st.faces = u.f.slice();
  st.sel = -1;
  st.hintPair = null;
  status('');
  say(msg('Ongedaan.'));
  render();
  persist();
  stuckCheck();
}

/**
 * Deals the tiles left again, solvable. When the places themselves can no longer be cleared in pairs (two left on
 * top of each other), pairs go back first, as few as needed.
 */
function shuffle() {
  if (st.done) return;
  const rng = makeRng(`${st.ctx.pick.seed}:schud:${st.shuffles}:${st.undo.length}`);
  st.asking += 1;
  const res = shuffleState(st.on, st.faces, st.undo, st.d.geo, rng);
  if (!res) { status(msg('Schudden lukt hier niet. Maak een zet ongedaan.')); return; }
  st.on = res.on;
  st.faces = res.faces;
  st.undo = res.undo.slice(-MAX_UNDO);
  st.shuffles += 1;
  st.sel = -1;
  st.hintPair = null;
  render();
  persist();
  const line = res.back ? msg('{n} {n|paar|paren} teruggelegd en geschud: zo kan de berg weer leeg.', { n: res.back }) : msg('Geschud: zo kan de berg weer leeg.');
  if (!stuckCheck()) status(line);
  else say(line);
}

/** A hint: two tiles that may go now, searched off the page (the page itself as a fallback). */
function askHint() {
  if (st.done) return;
  // the pair already shown: shown again, not counted again
  if (st.hintPair) {
    status(msg('Hint: twee keer {face}.', { face: faceName(st.faces[st.hintPair[0]]) }));
    st.els[st.hintPair[0]]?.focus({ preventScroll: true });
    return;
  }
  const id = ++st.asking;
  const job = { id, layout: st.d.layout.id, on: st.on.slice(), faces: st.faces.slice(), budget: BUDGET };
  $('hintBtn').disabled = true;
  const done = (res, forId) => {
    if (forId !== st.asking || st.done) return;
    $('hintBtn').disabled = false;
    showHint(res);
  };
  st.job = job;
  // the search on the page itself, for the latest question (a worker that failed, or none)
  const here = () => findHint(st.job.on, st.job.faces, st.d.geo, 2000);
  try {
    if (!st.worker) {
      st.worker = new Worker(new URL('./tegelberg-worker.js', import.meta.url), { type: 'module' });
      st.worker.onmessage = (e) => { const r = e.data ?? {}; done(r.ok ? r.hint : here(), r.id); };
      st.worker.onerror = () => { st.worker = null; done(here(), st.job.id); };
    }
    st.worker.postMessage(job);
  } catch {
    done(here(), id);
  }
}

function showHint(res) {
  if (!res?.pair) { if (!stuckCheck()) status(''); render(); return; }
  const [a, b] = res.pair;
  // the table may have changed since the question: the pair must still be there, free and equal
  if (!st.on[a] || !st.on[b] || st.faces[a] !== st.faces[b] || !isFree(a, st.on, st.d.geo) || !isFree(b, st.on, st.d.geo)) { render(); return; }
  st.hints += 1;
  st.hintPair = res.pair;
  if (!res.pair.includes(st.sel)) st.sel = -1;
  render();
  persist();
  const face = faceName(st.faces[a]);
  if (res.stuck) status(msg('Dit paar mag weg, maar zo wordt de berg niet leeg. Schud, of maak zetten ongedaan.'));
  else if (res.sure) status(msg('Hint: twee keer {face}.', { face }));
  else status(msg('Hint: twee keer {face} (niet verder doorgerekend).', { face }));
  st.els[a]?.focus({ preventScroll: true });
}

function bindTools() {
  $('undoBtn').addEventListener('click', undo);
  $('hintBtn').addEventListener('click', askHint);
  $('shuffleBtn').addEventListener('click', shuffle);
}

/** The free tile nearest to a place (after a pair went by key, the focus stays close by). */
function focusNear(p) {
  const free = freeTiles(st.on, st.d.geo);
  let best = -1; let dist = Infinity;
  for (const i of free) {
    const q = st.d.places[i];
    const dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (dd < dist) { dist = dd; best = i; }
  }
  if (best >= 0) st.els[best].focus({ preventScroll: true });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    if (e.key === 'Escape' && st.sel >= 0) { st.sel = -1; status(''); render(); return; }
    if (!e.key.startsWith('Arrow')) return;
    const at = e.target?.closest?.('.tb-tile');
    if (!at && e.target?.closest?.('button, a, [role="group"]:not(#board)')) return;
    e.preventDefault();
    // the arrows walk over the free tiles: the nearest one that way
    const free = freeTiles(st.on, st.d.geo);
    if (!free.length) return;
    if (!at) { st.els[free[0]].focus(); return; }
    const p = st.d.places[Number(at.dataset.i)];
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    let best = -1; let score = Infinity;
    for (const i of free) {
      const q = st.d.places[i];
      const ax = q.x - p.x; const ay = q.y - p.y;
      const along = ax * dx + ay * dy;
      if (along <= 0) continue;
      const s = along + 2 * Math.abs(ax * dy + ay * dx);
      if (s < score) { score = s; best = i; }
    }
    if (best >= 0) st.els[best].focus();
  });
}

/** Words for a screen reader only; the same words twice are said twice (emptied first). */
function say(text) {
  const el = $('say');
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = text; });
}
function status(text) { $('status').textContent = text; }

function doneStatus() {
  const base = msg('Opgelost: de berg is leeg.');
  if (!progressOn()) return base;
  const t = count.of(st.ctx.level);
  return `${base} ${msg('Op dit niveau: {all} opgelost, {right} zonder hint of schudden.', { all: t.all, right: t.right })}`;
}

function finish(ms, fresh) {
  st.done = true;
  st.sel = -1;
  st.hintPair = null;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh) {
    const alone = st.hints === 0 && st.shuffles === 0;
    count.add(ctx.level, alone); // stores nothing unless Voortgang is on
    record(GAME, ctx.level, { n: 1, r: alone ? 1 : 0, timed: st.clock?.on() ? 1 : 0, ms }); // Groei: the same, per day
  }
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  render();
  bindLevels(ctx, TB_LABELS);
  renderMore(ctx);
  $('tools').hidden = true;
  status(doneStatus());
  if (fresh) {
    const lines = [[msg('Paren'), st.d.places.length / 2], [msg('Hints'), st.hints], [msg('Geschud'), st.shuffles]];
    if (!$('timer').hidden) lines.push([msg('Tijd'), formatTime(ms)]);
    showEnd({ title: msg('Opgelost'), lines, note: tx(st.d.layout.nl, st.d.layout.en) });
    // an empty table has nothing to look at
    const peek = $('endPeek');
    if (peek) peek.hidden = true;
  }
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.d || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    layout: st.d.layout.id,
    k: st.d.k,
    on: st.on.map((v) => (v ? '1' : '0')).join(''),
    faces: st.faces,
    undo: st.undo.slice(-MAX_UNDO),
    hints: st.hints,
    shuffles: st.shuffles,
    ms: Math.round(st.watch.value()),
  });
}

boot();
