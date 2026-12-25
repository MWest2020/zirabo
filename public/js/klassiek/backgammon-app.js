// Backgammon page (flag 'backgammon', 'preview'; Mark, 24 Dec 2026: "chess and backgammon are coming right?";
// docs/plans/new-games-2026-12.md, card 3): backgammon against the computer, with the full rules of backgammon.js
// and Cortibo's own computer player (backgammon-ai.js) in a worker (backgammon-worker.js through think.js).
//
// You play the light checkers; your home is the bottom right, on a phone too (the board then stands upright: the
// points become rows, so a thumb taps a whole row). Tap Gooi: both sides' dice come from one random source, made
// from the game's seed, and every throw is listed in the end card ("Worpen"), so nobody has to take the dice on
// trust. Tap a checker (or its point): where it may go is lit; tap there. A checker may go both dice at once.
// Undo takes back a step of this turn; Klaar ends the turn. The computer throws and plays by itself.
// The standard rules, all of them: the doubling cube (Verdubbelen before your throw; the computer's double to take or
// drop), gammons and backgammons, the Crawford rule in a match.
// Levels Makkelijk (free), Normaal and Sterk (full version); Partij: Eén spel or Tot 5 punten.
// Tools: undo, a hint (what Sterk would play, as arrows; counted in the end card), resign (two taps). A game is kept
// on the device and goes on where it was left. An endless game: new games only.
import { YOU, CPU, BAR, OFF, CHECKERS, newPosition, clonePos, pips, turnRule, nextSteps, afterSteps, diceOf, legalPlays, result, validPosition, throwDie, playText, keyOf, newCube, mayDouble, takeDouble, gameValue, dropResult, crawfordAfter, validCube, keptCrawford } from './backgammon.js';
import { LEVELS, LABELS, chooseMove, hintMove, cubeJob, mulberry32, seedOf, PAGE_MS, PAGE_CANDS } from './backgammon-ai.js';
import { createThinker } from './think.js';
import { loadProgress, saveProgress, loadPref, savePref, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, puzzleUrl, stopwatch, puzzleFinished } from './shell.js';
import { makeRng, randomSeed } from './rng.js';
import { tx, word } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'backgammon';
const MATCH_PREF = 'partij:backgammon';
const CPU_WAIT = 450; // ms before the computer moves, so its throw can be seen
const CPU_STEP = 380; // ms between the computer's steps
const OPEN_WAIT = 900; // ms the opening throw stays before the first turn
const CUBE_WAIT = 700; // ms the computer takes over your double, so the question can be read
const SVGNS = 'http://www.w3.org/2000/svg';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? Math.min(ms, 120) : ms));

const st = {
  ctx: null,
  target: 1, // points to win: 1 (Eén spel) or 5 (Tot 5 punten)
  score: [0, 0],
  gameNo: 0,
  rng: null,
  draws: 0, // dice thrown in this game (the random source is rebuilt from the seed and this count)
  start: null, // the position when the turn began
  taken: [], // your steps this turn, in groups (one group per tap)
  turn: YOU,
  // open: the opening throw; roll: your throw (or your double); yourcube: the computer answers your double; move: you
  // play; cpucube: the computer weighs a double; offer: its double waits for your answer; cpu; between; over
  phase: 'open',
  cube: { value: 1, owner: null }, // the doubling cube: its value, its owner (null: in the middle)
  crawford: 'no', // a match: 'now' in the Crawford game (no cube), 'done' after it
  roll: null, // the dice of the turn: [a, b]
  rule: null, // turnRule of your turn
  opening: null, // [your die, the computer's die] while the opening throw is shown
  log: [], // every throw: { g: game, w: 'o' | 0 | 1, d: [a, b] }
  lastCpu: [], // the computer's last play (its steps, its numbering)
  hints: 0,
  hint: null, // a hint's steps (yours) shown as arrows
  sel: null, // the chosen point (25: the bar)
  cursor: 13, // the keyboard's point
  ids: null, // [side][place] -> checker ids (so a checker keeps its element and slides)
  over: null, // the match's end: { winner, gammon, resign }
  game: null, // the last game's result while the card between games is up
  done: false,
  busy: false,
  hinting: false,
  job: 0,
  resignArmed: 0,
  watch: null,
  thinker: null,
  geo: null,
};

/** The position now: the turn's start with your steps of this turn. */
const current = () => (st.phase === 'move' ? afterSteps(st.start, YOU, flat()) : st.phase === 'cpu' && st.cpuPos ? st.cpuPos : st.start);
const flat = () => st.taken.flat();

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'backgammon', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LABELS);
  more();
  let ms = 0;
  const saved = restore(loadProgress(GAME, ctx.level, ctx.pick.id));
  if (saved) ms = saved.ms;
  else {
    st.target = loadPref(MATCH_PREF, '1') === '5' ? 5 : 1;
    newGame(0);
  }
  st.thinker = createThinker({
    makeWorker: () => new Worker(new URL('./backgammon-worker.js', import.meta.url), { type: 'module' }),
    onPage: (q) => (q.cube
      ? cubeJob(q, performance.now() + PAGE_MS)
      : q.hint
      ? hintMove(q.pos, q.side, q.roll, q.taken, { ms: PAGE_MS, cands: PAGE_CANDS })
      : chooseMove(q.pos, q.side, q.roll, q.level, mulberry32(q.seed), { ms: PAGE_MS, cands: PAGE_CANDS })),
    timeout: 8000,
  });
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  bindMatch();
  bindTools();
  bindBoard();
  build();
  render();
  if (st.done) finish(false);
  else {
    st.watch.start();
    if (st.phase === 'between') betweenCard(false);
    if (st.phase === 'cpu') cpuTurn();
    if (st.phase === 'cpucube') cpuStart();
    if (st.phase === 'offer') offerCard();
    if (st.phase === 'move') { autoPick(); render(); turnLine(); }
    if (st.phase === 'roll') status(rollLine());
    if (st.phase === 'open') status(tx('Tik Gooi om te beginnen.', 'Tap Roll to start.'));
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

// ---------- the game's state, kept and restored ----------

/** A new game of the match (number `n`): the start position, a fresh random source, the opening throw to come. */
function newGame(n) {
  st.gameNo = n;
  st.cube = newCube();
  st.rng = makeRng(`${st.ctx.pick.seed}:${n}`);
  st.draws = 0;
  st.start = newPosition();
  st.taken = [];
  st.turn = YOU;
  st.phase = 'open';
  st.roll = null;
  st.rule = null;
  st.opening = null;
  st.lastCpu = [];
  st.sel = null;
  st.hint = null;
  st.game = null;
  st.ids = freshIds(st.start);
}

const die = () => {
  st.draws += 1;
  return throwDie(st.rng);
};

/** A kept game, checked step by step; null when it cannot be played on (a new game starts). */
function restore(saved) {
  if (!saved || saved.v !== 1) return null;
  const n = (x) => (Number.isInteger(x) && x >= 0 ? x : null);
  const target = saved.target === 5 ? 5 : saved.target === 1 ? 1 : null;
  const phases = ['open', 'roll', 'move', 'cpu', 'cpucube', 'offer', 'between', 'over'];
  if (!target || !validPosition(saved.start) || !phases.includes(saved.phase) || n(saved.gameNo) === null || n(saved.draws) === null) return null;
  if (!Array.isArray(saved.score) || saved.score.length !== 2 || saved.score.some((x) => n(x) === null)) return null;
  const goodRoll = (r) => Array.isArray(r) && r.length === 2 && r.every((d) => Number.isInteger(d) && d >= 1 && d <= 6);
  if ((saved.phase === 'move' || saved.phase === 'cpu') && !goodRoll(saved.roll)) return null;
  if (saved.draws > 100000) return null;
  const won = (o) => !!o && (o.winner === YOU || o.winner === CPU);
  const over = won(saved.over) ? saved.over : null;
  const game = won(saved.game) ? saved.game : null;
  if (saved.phase === 'over' && !over) return null;
  if (saved.phase === 'between' && !game) return null;
  st.target = target;
  st.score = saved.score.slice();
  // a game kept before the cube came: the cube in the middle at 1
  st.cube = validCube(saved.cube) ? { value: saved.cube.value, owner: saved.cube.owner } : newCube();
  st.crawford = keptCrawford(saved, target);
  if (saved.phase === 'offer' && !mayDouble(st.cube, CPU, st.crawford === 'now')) return null;
  st.gameNo = saved.gameNo;
  st.rng = makeRng(`${st.ctx.pick.seed}:${saved.gameNo}`);
  for (let i = 0; i < saved.draws; i++) st.rng.int(6);
  st.draws = saved.draws;
  st.start = { s: [saved.start.s[0].slice(), saved.start.s[1].slice()] };
  st.turn = saved.phase === 'cpu' || saved.phase === 'cpucube' || saved.phase === 'offer' ? CPU : YOU;
  st.phase = saved.phase;
  st.roll = (saved.phase === 'move' || saved.phase === 'cpu') && goodRoll(saved.roll) ? saved.roll.slice() : null;
  st.log = Array.isArray(saved.log) ? saved.log.filter((e) => e && Array.isArray(e.d) && e.d.length === 2 && (e.w === 'o' || e.w === 0 || e.w === 1)).slice(-2000) : [];
  st.lastCpu = Array.isArray(saved.lastCpu) ? saved.lastCpu.filter((s) => s && Number.isInteger(s.from) && Number.isInteger(s.to)) : [];
  st.hints = n(saved.hints) ?? 0;
  st.over = over;
  st.game = game;
  st.done = saved.phase === 'over';
  st.taken = [];
  if (st.phase === 'move') {
    st.rule = turnRule(st.start, YOU, st.roll);
    // your steps of this turn, each one checked against what the rules offer
    for (const group of Array.isArray(saved.taken) ? saved.taken : []) {
      if (!Array.isArray(group) || !group.length) break;
      const ok = [];
      for (const s of group) {
        const next = nextSteps(st.start, YOU, st.roll, flat().concat(ok), st.rule).find((x) => x.from === s?.from && x.die === s?.die && x.to === s?.to);
        if (!next) break;
        ok.push(next);
      }
      if (ok.length !== group.length) break;
      st.taken.push(ok);
    }
  }
  st.ids = freshIds(current());
  return { ms: Number.isFinite(saved.ms) && saved.ms >= 0 ? saved.ms : 0 };
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.start || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    v: 1,
    target: st.target,
    score: st.score,
    cube: st.cube,
    crawford: st.crawford,
    gameNo: st.gameNo,
    draws: st.draws,
    start: st.start,
    // the computer's answer to your double is asked again after a reload: you are back before your throw
    phase: st.phase === 'yourcube' ? 'roll' : st.phase,
    roll: st.roll,
    taken: st.phase === 'move' ? st.taken : [],
    log: st.log,
    lastCpu: st.lastCpu,
    hints: st.hints,
    ms: Math.round(st.watch.value()),
    over: st.over,
    game: st.game,
  });
}

// ---------- checkers that keep their element (so a move slides) ----------

function freshIds(pos) {
  let k = 0;
  return pos.s.map((a, side) => a.map((count) => Array.from({ length: count }, () => `c${side}-${k++}`)));
}

/** Moves the ids along with a step of `side` (its own numbering). */
function moveIds(side, s, back = false) {
  const mine = st.ids[side];
  const theirs = st.ids[1 - side];
  if (!back) {
    mine[s.to].push(mine[s.from].pop());
    if (s.hit) theirs[BAR].push(theirs[25 - s.to].pop());
  } else {
    if (s.hit) theirs[25 - s.to].push(theirs[BAR].pop());
    mine[s.from].push(mine[s.to].pop());
  }
}

// ---------- building ----------

function more() {
  renderMore(st.ctx);
  const b = $('newPuzzle');
  if (b) b.textContent = b.textContent.replace(/Nieuwe puzzel|New puzzle/, tx('Nieuw spel', 'New game'));
}

const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  return el;
};

/**
 * The board's drawing in pixels for a box of w x h, lying (`land`) or upright. Worked out along the points (u:
 * twelve points, the bar, the trays) and across them (v: two rows of points and the band between them), then
 * laid on x and y: lying u is x, upright u is y (the board turned a quarter, mirrored, so your home stays at the
 * bottom right).
 */
function geometry(w, hgt, land) {
  const Lu = land ? w : hgt;
  const Lv = land ? hgt : w;
  const f = Math.max(4, Math.round(Math.min(Lu, Lv) * 0.016));
  // the bar: lying it is a little wider than a tray, so the cube stands inside it with air on both sides
  const kB = land ? 0.8 : 0.68;
  const pw = (Lu - 3 * f) / (12 + kB + 0.68);
  const B = pw * kB; // the bar
  const T = pw * 0.68; // the trays
  const M = Math.min(Math.max(pw * 1.0, 34), Lv * 0.16); // the band between the rows (the dice)
  const L = (Lv - 2 * f - M) / 2; // a point's length
  const c = Math.min(pw * 0.88, L / 4.3, land ? Infinity : 33); // a checker (at most 34 px with its outline on a phone)
  const xy = (u, v) => (land ? [u, v] : [v, u]);
  const rect = (u0, v0, du, dv) => (land ? { x: u0, y: v0, w: du, h: dv } : { x: v0, y: u0, w: dv, h: du });
  const fieldU = (right) => f + (right ? 6 * pw + B : 0);
  /** a point's left edge along u and its row */
  const slot = (p) => {
    if (p <= 6) return { u: fieldU(true) + (6 - p) * pw, top: false };
    if (p <= 12) return { u: fieldU(false) + (12 - p) * pw, top: false };
    if (p <= 18) return { u: fieldU(false) + (p - 13) * pw, top: true };
    return { u: fieldU(true) + (p - 19) * pw, top: true };
  };
  const trayU = Lu - f - T;
  return { w, h: hgt, land, f, pw, B, T, M, L, c, Lu, Lv, xy, rect, slot, fieldU, barU: f + 6 * pw, trayU };
}

/** Where the k-th checker (from the edge) of a stack of n on point p stands, as [x, y]. */
function stackAt(g, p, k, n) {
  const { u, top } = g.slot(p);
  const step = n > 1 ? Math.min(g.c, (g.L - g.c) / (n - 1)) : g.c;
  const v = top ? g.f + g.c / 2 + k * step : g.Lv - g.f - g.c / 2 - k * step;
  return g.xy(u + g.pw / 2, v);
}

/** A checker on the bar: yours in the half by the points you come in on (the top), the computer's below. */
function barAt(g, side, k, n) {
  const cb = Math.min(g.c, g.B * 0.94);
  // the cube at an edge of the bar: the stack on that half keeps clear of it (yours stands in the top half)
  const cubeEnd = st.cube.owner === null ? false : (st.cube.owner === YOU) === (side === CPU);
  const room = g.L - cb - (cubeEnd ? cubeAt(g).size + 4 : 0);
  const step = n > 1 ? Math.min(cb, room / (n - 1)) : cb;
  const mid = g.Lv / 2;
  const v = side === YOU ? mid - g.M / 2 - cb / 2 - k * step : mid + g.M / 2 + cb / 2 + k * step;
  return g.xy(g.barU + g.B / 2, v);
}

/** A borne-off checker in its tray: a slice, yours by your home (the bottom row), the computer's by its home. */
function trayAt(g, side, k) {
  // the slices fill the tray from the board's edge; its inner end keeps room for the count
  const lab = Math.min(24, g.L * 0.2);
  const sw = Math.min(g.c * 0.3, (g.L - 6 - lab) / CHECKERS);
  const v = side === YOU ? g.Lv - g.f - 4 - (k + 0.5) * sw : g.f + 4 + (k + 0.5) * sw;
  const at = g.xy(g.trayU + g.T / 2, v);
  const across = g.T - 8;
  const along = Math.max(2, sw - 1.6);
  const box = g.land ? { x: at[0] - across / 2, y: at[1] - along / 2, width: across, height: along } : { x: at[0] - along / 2, y: at[1] - across / 2, width: along, height: across };
  box.rx = Math.min(along, across) / 2;
  const lv = side === YOU ? g.Lv - g.f - g.L + lab / 2 + 1 : g.f + g.L - lab / 2 - 1;
  return { at, sw, box, label: g.xy(g.trayU + g.T / 2, lv) };
}

/**
 * Lying or upright: the screen decides (Mark, 24 Dec 2026: "Als je dan kantelt ga je naar landscape, maar zie je
 * portrait"). A screen on its side, a phone turned or a laptop, gets the board lying: the points along the top and
 * the bottom, the bar down the middle; a screen held upright gets it standing. The same media query as the page's
 * own layout, so the board never stands upright on a screen lying on its side.
 */
function lying() {
  const mq = typeof matchMedia === 'function' ? matchMedia('(orientation: landscape)') : null;
  return mq ? mq.matches : window.innerWidth > window.innerHeight;
}

/** The screen's way, the stage's and the board's sizes: the board is drawn again when one of them changes. */
function boxSizes() {
  const main = document.querySelector('.kl > main');
  return `${lying() ? 'land' : 'port'}:${main?.clientWidth}x${main?.clientHeight}:${$('board').clientWidth}x${$('board').clientHeight}`;
}

/** Builds the board for its box: the frame, the fields, the points, the bar and the trays; then the tap targets. */
function build() {
  const board = $('board');
  const panel = $('panel');
  const land = lying();
  panel.dataset.orient = land ? 'land' : 'port';
  const w = Math.round(board.clientWidth);
  const hh = Math.round(board.clientHeight);
  if (!w || !hh) return;
  const g = geometry(w, hh, land);
  st.geo = g;
  st.drawnFor = boxSizes();
  const s = $('svg');
  s.setAttribute('viewBox', `0 0 ${w} ${hh}`);
  s.setAttribute('width', String(w));
  s.setAttribute('height', String(hh));
  s.textContent = '';
  const r = (u0, v0, du, dv, cls, rx = 0) => {
    const q = g.rect(u0, v0, du, dv);
    return svg('rect', { class: cls, x: q.x, y: q.y, width: q.w, height: q.h, rx });
  };
  s.append(svg('rect', { class: 'bg-frame', x: 0.75, y: 0.75, width: w - 1.5, height: hh - 1.5, rx: Math.round(g.f * 2.2) }));
  for (const right of [false, true]) s.append(r(g.fieldU(right), g.f, 6 * g.pw, g.Lv - 2 * g.f, 'bg-field', g.f));
  // the bar: a quiet groove down the middle of the frame
  s.append(r(g.barU + g.B / 2 - 1, g.f * 2.4, 2, g.Lv - g.f * 4.8, 'bg-bar', 1));
  // the trays: a well each, with a groove for every checker that will come off
  s.append(r(g.trayU, g.f, g.T, g.L, 'bg-tray bg-tray-cpu', g.f));
  s.append(r(g.trayU, g.Lv - g.f - g.L, g.T, g.L, 'bg-tray bg-tray-you', g.f));
  for (const side of [YOU, CPU]) for (let k = 0; k < CHECKERS; k++) s.append(svg('rect', { class: 'bg-groove', ...trayAt(g, side, k).box }));
  const points = svg('g', { class: 'bg-points' });
  for (let p = 1; p <= 24; p++) {
    const { u, top } = g.slot(p);
    const inset = g.pw * 0.08;
    const base = top ? g.f : g.Lv - g.f;
    const tip = top ? g.f + g.L * 0.94 : g.Lv - g.f - g.L * 0.94;
    const round = g.pw * 0.16;
    const a = g.xy(u + inset, base);
    const b = g.xy(u + g.pw - inset, base);
    const t1 = g.xy(u + g.pw / 2 + round, tip + (top ? -round : round));
    const t2 = g.xy(u + g.pw / 2 - round, tip + (top ? -round : round));
    const tc = g.xy(u + g.pw / 2, tip);
    // a slender taper with a rounded tip
    const d = `M${a[0]} ${a[1]}L${t2[0]} ${t2[1]}Q${tc[0]} ${tc[1]} ${t1[0]} ${t1[1]}L${b[0]} ${b[1]}Z`;
    points.append(svg('path', { class: `bg-pt ${(p % 2) ? 'a' : 'b'}`, 'data-p': p, d }));
  }
  s.append(points);
  s.append(svg('g', { class: 'bg-marks', id: 'marks' }));
  s.append(svg('g', { class: 'bg-off', id: 'offs' }));
  s.append(svg('g', { class: 'bg-checkers', id: 'checkers' }));
  s.append(svg('g', { class: 'bg-counts', id: 'counts' }));
  s.append(svg('g', { class: 'bg-over', id: 'over' }));
  s.append(svg('g', { class: 'bg-dice', id: 'dice' }));
  s.append(svg('g', { class: 'bg-cubes', id: 'cube' }));
  // the tap targets: a point's whole half of the board, the bar, your tray
  const hits = $('hits');
  hits.textContent = '';
  const place = (el, q) => {
    el.style.left = `${q.x}px`;
    el.style.top = `${q.y}px`;
    el.style.width = `${q.w}px`;
    el.style.height = `${q.h}px`;
  };
  for (let p = 24; p >= 1; p--) {
    const { u, top } = g.slot(p);
    const b = h('button', { type: 'button', class: 'bg-hit', 'data-p': String(p), tabindex: '-1' });
    place(b, g.rect(u, top ? 0 : g.Lv / 2, g.pw, g.Lv / 2));
    hits.append(b);
  }
  const bar = h('button', { type: 'button', class: 'bg-hit', 'data-p': String(BAR), tabindex: '-1' });
  place(bar, g.rect(g.barU, 0, g.B, g.Lv));
  hits.prepend(bar);
  const off = h('button', { type: 'button', class: 'bg-hit', 'data-p': String(OFF), tabindex: '-1' });
  place(off, g.rect(g.trayU - g.f, g.Lv / 2, g.T + 2 * g.f, g.Lv / 2));
  hits.append(off);
}

// ---------- drawing ----------

const yourTurn = () => !st.done && !st.busy && !st.hinting && st.phase === 'move';

/** The points (and bar) you may move a checker from now. */
function sources() {
  if (!yourTurn()) return new Set();
  return new Set(nextSteps(st.start, YOU, st.roll, flat(), st.rule).map((s) => s.from));
}

/**
 * Where a checker on `from` may go this turn, one die or more in a row: target -> the steps. The shortest way
 * first; between two ways the smaller dice (a checker borne off with the 5 keeps the 6), then the one that hits.
 */
function targetsFor(from) {
  const out = new Map();
  const better = (a, b) => {
    if (a.length !== b.length) return a.length < b.length;
    const sa = a.reduce((x, s) => x + s.die, 0);
    const sb = b.reduce((x, s) => x + s.die, 0);
    if (sa !== sb) return sa < sb;
    return a.filter((s) => s.hit).length > b.filter((s) => s.hit).length;
  };
  const rec = (at, path) => {
    for (const s of nextSteps(st.start, YOU, st.roll, flat().concat(path), st.rule)) {
      if (s.from !== at) continue;
      const next = path.concat(s);
      const had = out.get(s.to);
      if (!had || better(next, had)) out.set(s.to, next);
      if (s.to !== OFF) rec(s.to, next);
    }
  };
  rec(from, []);
  return out;
}

/** Where your checker stands on the board for a place (point, bar), as the top of its stack. */
function topOf(g, pos, side, place) {
  if (place === BAR) return barAt(g, side, Math.max(0, pos.s[side][BAR] - 1), pos.s[side][BAR]);
  const p = side === YOU ? place : 25 - place;
  const n = pos.s[side][place];
  return stackAt(g, p, Math.max(0, n - 1), Math.max(1, n));
}

/** A match's score as shown: never past the target (a gammon at 4 – 0 in a match to 5 shows 5). */
const shownScore = (s) => (st.target > 1 ? Math.min(s, st.target) : s);

/** The keyboard's point takes the focus when a button that had it is gone or off (after a cube answer). */
function focusBoard(from) {
  const a = document.activeElement;
  if (a && a !== document.body && a !== from) return;
  $('hits').querySelector(`[data-p="${st.cursor}"]`)?.focus({ preventScroll: true });
}

function render() {
  const g = st.geo;
  const pos = current();
  if (!g || !pos) return;
  const src = sources();
  const sel = st.sel !== null && src.has(st.sel) ? st.sel : null;
  if (sel === null) st.sel = null;
  const targets = sel !== null ? targetsFor(sel) : new Map();
  drawCheckers(g, pos, src, sel);
  drawMarks(g, pos, sel, targets);
  drawDice(g);
  drawCube(g);
  drawHint(g);
  labels(pos, src, sel, targets);
  // the pips, the tools, the throw button
  $('youPipN').textContent = String(pips(pos.s[YOU]));
  $('themPipN').textContent = String(pips(pos.s[CPU]));
  const match = st.target > 1;
  const crawford = crawfordNow();
  for (const [id, who] of [['you', YOU], ['them', CPU]]) {
    const el = $(`${id}Score`);
    el.hidden = !match;
    el.textContent = match ? `${shownScore(st.score[who])}/${st.target}` : '';
    el.classList.toggle('crawford', match && crawford);
  }
  const of = (who) => (match ? tx(`, ${shownScore(st.score[who])} van ${st.target} punten`, `, ${shownScore(st.score[who])} of ${st.target} points`) : '');
  const cr = crawford ? tx(', Crawford-spel zonder kubus', ', Crawford game, no cube') : '';
  $('youPips').setAttribute('aria-label', tx(`Jij: nog ${pips(pos.s[YOU])} pips`, `You: ${pips(pos.s[YOU])} pips to go`) + of(YOU) + cr);
  $('themPips').setAttribute('aria-label', tx(`Computer: nog ${pips(pos.s[CPU])} pips`, `Computer: ${pips(pos.s[CPU])} pips to go`) + of(CPU) + cr);
  $('turn').dataset.crawford = String(crawford);
  const roll = $('rollBtn');
  const text = $('rollText');
  let label = tx('Gooi', 'Roll');
  let can = false;
  if (st.phase === 'open' || st.phase === 'roll') can = !st.busy && !st.opening;
  else if (st.phase === 'move') {
    label = tx('Klaar', 'Done');
    can = !st.hinting && flat().length >= st.rule.max;
  } else if (st.phase === 'between') {
    label = tx('Volgend spel', 'Next game');
    can = true;
  }
  if (text.textContent !== label) text.textContent = label;
  roll.disabled = !can || st.done;
  roll.dataset.tip = label;
  roll.setAttribute('aria-label', label);
  roll.dataset.ready = String(can);
  const dbl = $('doubleBtn');
  const may = youMayDouble();
  dbl.disabled = !may;
  const dname = may ? tx(`Verdubbelen naar ${st.cube.value * 2}`, `Double to ${st.cube.value * 2}`) : tx('Verdubbelen', 'Double');
  if (dbl.getAttribute('aria-label') !== dname) { dbl.setAttribute('aria-label', dname); dbl.dataset.tip = dname; }
  $('undoBtn').disabled = st.done || st.hinting || st.phase !== 'move' || !st.taken.length;
  $('hintBtn').disabled = !yourTurn() || flat().length >= st.rule.max;
  $('resignBtn').disabled = st.done || st.phase === 'between' || st.phase === 'yourcube';
  $('app').dataset.phase = st.phase;
  $('app').dataset.turn = st.phase === 'cpu' || st.phase === 'cpucube' ? 'cpu' : 'you';
  $('app').dataset.cube = String(st.cube.value);
}

/** The checkers: each keeps its element; a checker borne off fades into its tray as a slice. */
function drawCheckers(g, pos, src, sel) {
  const layer = $('checkers');
  const offs = $('offs');
  const counts = $('counts');
  const seen = new Set();
  const r = g.c / 2;
  // a checker: a disc on a thin edge, dished (a well with its shadow under the rim), a bead in the middle
  const wr = r * 0.62;
  const dd = r * 0.16;
  const wx = Math.sqrt(wr * wr - (dd / 2) * (dd / 2));
  const dish = `M${-wx} ${dd / 2}A${wr} ${wr} 0 1 1 ${wx} ${dd / 2}A${wr} ${wr} 0 0 0 ${-wx} ${dd / 2}Z`;
  const place = (id, side, x, y, cls, scale = 1) => {
    seen.add(id);
    let el = layer.querySelector(`[data-id="${id}"]`);
    if (!el) {
      el = svg('g', { 'data-id': id });
      el.style.transform = `translate(${x}px, ${y}px)`;
      layer.append(el);
    }
    if (el.dataset.r !== String(r)) {
      el.dataset.r = String(r);
      el.textContent = '';
      el.append(
        svg('circle', { class: 'bg-edge', cx: 0, cy: r * 0.11, r }),
        svg('circle', { class: 'bg-top', cx: 0, cy: 0, r }),
        svg('circle', { class: 'bg-well', cx: 0, cy: 0, r: wr }),
        svg('path', { class: 'bg-dish', d: dish }),
        svg('circle', { class: 'bg-ring', cx: 0, cy: 0, r: r * (side === YOU ? 0.2 : 0.22) }),
      );
    }
    const name = `bg-ck ${side === YOU ? 'you' : 'cpu'}${cls ? ` ${cls}` : ''}`;
    if (el.getAttribute('class') !== name) el.setAttribute('class', name);
    const t = `translate(${x}px, ${y}px) scale(${scale})`;
    if (el.style.transform !== t) el.style.transform = t;
  };
  offs.textContent = '';
  counts.textContent = '';
  for (const side of [YOU, CPU]) {
    const ids = st.ids[side];
    for (let place_ = 1; place_ <= 24; place_++) {
      const list = ids[place_];
      const p = side === YOU ? place_ : 25 - place_;
      list.forEach((id, k) => {
        const [x, y] = stackAt(g, p, k, list.length);
        const topOne = k === list.length - 1;
        const cls = side === YOU && topOne ? (sel === place_ ? 'sel' : sel === null && src.has(place_) ? 'can' : '') : '';
        // more than five: the top checker carries the count in place of its bead
        place(id, side, x, y, `${cls}${topOne && list.length > 5 ? ' num' : ''}`.trim());
      });
      // more than five: the count on the top checker
      if (list.length > 5) {
        const [x, y] = stackAt(g, p, list.length - 1, list.length);
        const t = svg('text', { class: `bg-count ${side === YOU ? 'you' : 'cpu'}${side === YOU && sel === place_ ? ' sel' : ''}`, x, y, dy: '.36em' });
        t.style.fontSize = `${Math.round(g.c * 0.46)}px`;
        t.textContent = String(list.length);
        counts.append(t);
      }
    }
    ids[BAR].forEach((id, k) => {
      const [x, y] = barAt(g, side, k, ids[BAR].length);
      const topOne = k === ids[BAR].length - 1;
      place(id, side, x, y, side === YOU && topOne ? (sel === BAR ? 'sel' : sel === null && src.has(BAR) ? 'can' : '') : '', Math.min(1, (g.B * 0.94) / g.c));
    });
    ids[OFF].forEach((id, k) => {
      const { at } = trayAt(g, side, k);
      place(id, side, at[0], at[1], 'gone', 0.3);
    });
    // the slices in the tray, and how many
    const n = ids[OFF].length;
    for (let k = 0; k < n; k++) offs.append(svg('rect', { class: `bg-slice ${side === YOU ? 'you' : 'cpu'}`, ...trayAt(g, side, k).box }));
    {
      // the count, always: an empty tray reads 0
      const [x, y] = trayAt(g, side, 0).label;
      const t = svg('text', { class: `bg-traycount${n ? '' : ' none'}`, x, y: y + 0.5, dy: '.35em' });
      t.style.fontSize = `${Math.round(Math.min(Math.max(g.T * 0.5, 13), 17))}px`;
      t.textContent = String(n);
      offs.append(t);
    }
  }
  for (const el of [...layer.children]) if (!seen.has(el.dataset.id)) el.remove();
}

/** Lit targets (a ghost where the checker lands, the point tinted), the computer's last play, your tray. */
function drawMarks(g, pos, sel, targets) {
  const marks = $('marks');
  const over = $('over');
  marks.textContent = '';
  over.textContent = '';
  for (const el of $('svg').querySelectorAll('.bg-pt.go, .bg-pt.last, .bg-tray.go')) el.classList.remove('go', 'last');
  // the computer's last play: the points it moved to (in your numbering)
  if (st.phase !== 'cpu') {
    for (const s of st.lastCpu) if (s.to !== OFF) $('svg').querySelector(`.bg-pt[data-p="${25 - s.to}"]`)?.classList.add('last');
  }
  if (sel === null) return;
  for (const [to, path] of targets) {
    if (to === OFF) {
      $('svg').querySelector('.bg-tray-you')?.classList.add('go');
      over.append(svg('rect', { class: 'bg-ghost off', ...trayAt(g, YOU, Math.min(pos.s[YOU][OFF], CHECKERS - 1)).box }));
      continue;
    }
    $('svg').querySelector(`.bg-pt[data-p="${to}"]`)?.classList.add('go');
    const hits = path[path.length - 1].hit;
    const n = hits ? 0 : pos.s[YOU][to];
    const [x, y] = stackAt(g, to, Math.min(n, 14), n + 1);
    over.append(svg('circle', { class: `bg-ghost${hits ? ' hit' : ''}`, cx: x, cy: y, r: g.c * (hits ? 0.5 : 0.42) }));
    if (hits) {
      // a hit, not by colour alone: a cross over the checker that goes to the bar
      const k = g.c * 0.17;
      const d = `M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}`;
      over.append(svg('path', { class: 'bg-cross under', d }), svg('path', { class: 'bg-cross', d }));
    } else over.append(svg('circle', { class: 'bg-ghost-dot', cx: x, cy: y, r: Math.max(2, g.c * 0.09) }));
  }
}

/** A die face: pips on a rounded square, used dice dimmed. */
function dieFace(x, y, size, value, side, used) {
  const grp = svg('g', { class: `bg-die ${side === YOU ? 'you' : 'cpu'}${used ? ' used' : ''}`, transform: `translate(${x - size / 2} ${y - size / 2})` });
  const rx = size * 0.26;
  const lip = Math.max(2, size * 0.09);
  grp.append(svg('rect', { class: 'bg-die-edge', x: 0, y: lip, width: size, height: size, rx }));
  // the face sits on its edge; a used die lies pressed down
  const face = svg('g', { class: 'bg-die-face', transform: used ? `translate(0 ${lip})` : '' });
  face.append(svg('rect', { class: 'bg-die-top', x: 0, y: 0, width: size, height: size, rx }));
  grp.append(face);
  const a = size * 0.28;
  const m = size / 2;
  const b = size - a;
  const spots = { 1: [[m, m]], 2: [[a, a], [b, b]], 3: [[a, a], [m, m], [b, b]], 4: [[a, a], [b, a], [a, b], [b, b]], 5: [[a, a], [b, a], [m, m], [a, b], [b, b]], 6: [[a, a], [b, a], [a, m], [b, m], [a, b], [b, b]] }[value];
  for (const [cx, cy] of spots) face.append(svg('circle', { class: 'bg-pip', cx, cy, r: size * (value === 1 ? 0.12 : 0.09) }));
  return grp;
}

/** The dice in the band between the rows: yours in the right half, the computer's in the left; the opening one each. */
function drawDice(g) {
  const layer = $('dice');
  layer.textContent = '';
  const size = Math.min(g.M - 10, g.pw * 0.92, 46);
  const v = g.Lv / 2;
  const row = (values, side, used, right) => {
    const gap = size * 0.28;
    const span = values.length * size + (values.length - 1) * gap;
    const mid = g.fieldU(right) + 3 * g.pw;
    values.forEach((val, i) => {
      const u = mid - span / 2 + size / 2 + i * (size + gap);
      const [x, y] = g.xy(u, v);
      layer.append(dieFace(x, y, size, val, side, i < used));
    });
  };
  if (st.opening) {
    row([st.opening[0]], YOU, 0, true);
    row([st.opening[1]], CPU, 0, false);
    return;
  }
  if (!st.roll || (st.phase !== 'move' && st.phase !== 'cpu')) return;
  const side = st.phase === 'cpu' ? CPU : YOU;
  const all = diceOf(st.roll);
  // the dice used so far come first, dimmed (a double shows four)
  let values = all;
  let used = 0;
  if (side === YOU) {
    const left = all.slice();
    const spent = [];
    for (const s of flat()) {
      const i = left.indexOf(s.die);
      if (i >= 0) spent.push(...left.splice(i, 1));
    }
    values = spent.concat(left);
    used = spent.length;
  } else used = st.cpuUsed ?? 0;
  row(values, side, used, side === YOU);
}

/** The cube's size and where it stands: on the bar, in the middle while nobody owns it, else at its owner's edge. */
function cubeAt(g) {
  const size = Math.max(18, Math.min(g.B * (g.land ? 0.92 : 1.0), g.M * 0.9, 44));
  const owner = st.cube.owner;
  const v = owner === null ? g.Lv / 2 : owner === YOU ? g.Lv - g.f - size / 2 - 3 : g.f + size / 2 + 3;
  const [x, y] = g.xy(g.barU + g.B / 2, v);
  return { x, y, size };
}

/** The doubling cube: a die with its value (in the middle at 1 while nobody owns it), lit when you may double. */
function drawCube(g) {
  const layer = $('cube');
  layer.textContent = '';
  const { x, y, size } = cubeAt(g);
  const owner = st.cube.owner;
  const offered = st.phase === 'offer' || st.phase === 'yourcube';
  const value = offered ? st.cube.value * 2 : st.cube.value;
  const grp = svg('g', { class: `bg-cube${owner === YOU ? ' you' : owner === CPU ? ' cpu' : ''}${youMayDouble() ? ' can' : ''}${offered ? ' offer' : ''}`, transform: `translate(${x - size / 2} ${y - size / 2})` });
  const rx = size * 0.2;
  const lip = Math.max(2, size * 0.08);
  // a ring round the block (shown while you may double, and while a double waits for its answer)
  const halo = 2.5;
  grp.append(svg('rect', { class: 'bg-cube-halo', x: -halo, y: -halo, width: size + 2 * halo, height: size + lip + 2 * halo, rx: rx + halo }));
  grp.append(svg('rect', { class: 'bg-cube-edge', x: 0, y: lip, width: size, height: size, rx }));
  grp.append(svg('rect', { class: 'bg-cube-top', x: 0, y: 0, width: size, height: size, rx }));
  // a fine line inside the face: a block with a bevel, not a die
  const inset = Math.max(2.5, size * 0.09);
  grp.append(svg('rect', { class: 'bg-cube-inset', x: inset, y: inset, width: size - 2 * inset, height: size - 2 * inset, rx: Math.max(1, rx - inset * 0.6) }));
  const t = svg('text', { class: 'bg-cube-n', x: size / 2, y: size / 2, dy: '.36em' });
  t.style.fontSize = `${Math.round(size * (value >= 10 ? 0.46 : 0.56))}px`;
  t.textContent = String(value);
  grp.append(t);
  layer.append(grp);
}

/** The hint: an arrow per step, from the checker to where it lands. */
function drawHint(g) {
  const over = $('over');
  if (!st.hint || st.phase !== 'move') return;
  let pos = current();
  for (const s of st.hint) {
    const [x1, y1] = topOf(g, pos, YOU, s.from);
    const next = afterSteps(pos, YOU, [s]);
    if (!next) break;
    const [x2, y2] = s.to === OFF ? trayAt(g, YOU, pos.s[YOU][OFF]).at : stackAt(g, s.to, Math.max(0, next.s[YOU][s.to] - 1), next.s[YOU][s.to]);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const head = Math.max(8, g.c * 0.36);
    const hx = x2 - ux * head;
    const hy = y2 - uy * head;
    const px = -uy * head * 0.62;
    const py = ux * head * 0.62;
    over.append(svg('path', { class: 'bg-shaft', d: `M${x1} ${y1}L${hx} ${hy}`, 'stroke-width': Math.max(4, g.c * 0.16) }));
    over.append(svg('path', { class: 'bg-head', d: `M${x2} ${y2}L${hx + px} ${hy + py}L${hx - px} ${hy - py}Z` }));
    pos = next;
  }
}

/** The cube for a screen reader (its drawing is hidden): its value and whose it is. */
function cubeName() {
  const v = st.cube.value;
  if (st.cube.owner === null) return tx(`; kubus in het midden op ${v}`, `; cube in the middle at ${v}`);
  return st.cube.owner === YOU ? tx(`; kubus op ${v}, van jou`, `; cube at ${v}, yours`) : tx(`; kubus op ${v}, van de computer`, `; cube at ${v}, the computer's`);
}

/** The tap targets' names for a screen reader, and which ones take the keyboard. */
function labels(pos, src, sel, targets) {
  for (const b of $('hits').querySelectorAll('.bg-hit')) {
    const p = Number(b.dataset.p);
    const t = targets.get(p);
    let name;
    if (p === BAR) {
      const mine = pos.s[YOU][BAR];
      const theirs = pos.s[CPU][BAR];
      name = tx(`Bar: ${mine} van jou, ${theirs} van de computer`, `Bar: you ${mine}, computer ${theirs}`);
    } else if (p === OFF) {
      name = tx(`Afgespeeld: ${pos.s[YOU][OFF]} van jou, ${pos.s[CPU][OFF]} van de computer`, `Borne off: you ${pos.s[YOU][OFF]}, computer ${pos.s[CPU][OFF]}`);
    } else {
      const mine = pos.s[YOU][p];
      const theirs = pos.s[CPU][25 - p];
      const what = mine ? tx(`${mine} van jou`, `${mine} of yours`) : theirs ? tx(`${theirs} van de computer`, `${theirs} of the computer's`) : tx('leeg', 'empty');
      name = tx(`Punt ${p}: ${what}`, `Point ${p}: ${what}`);
    }
    if (sel === p) name += tx(', gekozen', ', selected');
    else if (sel === null && src.has(p)) name += tx(', kan lopen', ', can move');
    if (t) name += t[t.length - 1].hit ? tx(', hierheen en slaan', ', move here and hit') : tx(', hierheen', ', move here');
    if (p === BAR) name += cubeName();
    if (b.getAttribute('aria-label') !== name) b.setAttribute('aria-label', name);
    b.classList.toggle('src', sel === null && src.has(p));
    b.classList.toggle('go', !!t);
    const tab = p === st.cursor ? 0 : -1;
    if (b.tabIndex !== tab) b.tabIndex = tab;
  }
}

function status(text) { $('status').textContent = text; }
function say(text) { $('say').textContent = text; }

/** Whether you may double now: before your throw, the cube in the middle or yours, not in the Crawford game. */
const youMayDouble = () => !st.done && !st.busy && st.phase === 'roll' && mayDouble(st.cube, YOU, crawfordNow());
const crawfordNow = () => st.target > 1 && st.crawford === 'now';
const pts = (n) => (n === 1 ? tx('1 punt', '1 point') : tx(`${n} punten`, `${n} points`));

/** The line before your throw: roll, or double first when you may. */
function rollLine() {
  if (youMayDouble()) return tx('Gooi, of verdubbel.', 'Roll, or double.');
  return tx('Jouw beurt: gooi.', 'Your turn: roll.');
}

const rollWords = (roll) => (roll[0] === roll[1] ? tx(`dubbel ${roll[0]}`, `double ${roll[0]}s`) : tx(`${roll[0]} en ${roll[1]}`, `${roll[0]} and ${roll[1]}`));

/** The line under the board during your turn. */
function turnLine() {
  if (st.phase !== 'move') return;
  const pos = current();
  if (st.rule.max === 0) { status(tx(`Geen zet met ${rollWords(st.roll)}. Tik Klaar.`, `No move with ${rollWords(st.roll)}. Tap Done.`)); return; }
  if (flat().length >= st.rule.max) { status(tx('Tik Klaar, of maak ongedaan.', 'Tap Done, or undo.')); return; }
  if (pos.s[YOU][BAR]) { status(tx('Eerst van de bar.', 'Come in from the bar first.')); return; }
  status(tx(`Jij gooit ${rollWords(st.roll)}.`, `You rolled ${rollWords(st.roll)}.`));
}

// ---------- playing ----------

function tap(p) {
  st.cursor = p;
  if (!yourTurn()) return;
  disarm();
  if (st.sel !== null) {
    const t = targetsFor(st.sel).get(p);
    if (t) { play(t); return; }
    if (p === st.sel) { st.sel = null; render(); return; }
  }
  if (sources().has(p)) {
    st.sel = p;
    st.hint = null;
    render();
    turnLine();
    return;
  }
  st.sel = null;
  autoPick(); // the bar, or the one checker that can move, stays picked
  render();
  const pos = current();
  const mine = p === BAR ? pos.s[YOU][BAR] : p === OFF ? 0 : pos.s[YOU][p];
  if (mine && flat().length < st.rule.max) status(pos.s[YOU][BAR] && p !== BAR ? tx('Eerst je steen van de bar.', 'Bring your checker in from the bar first.') : tx('Deze steen kan nu niet.', 'This checker cannot move.'));
}

/** Plays a group of your steps (one tap: one die or more for one checker). */
function play(steps) {
  st.taken.push(steps);
  for (const s of steps) moveIds(YOU, s);
  st.sel = null;
  st.hint = null;
  const hit = steps.some((s) => s.hit);
  say(`${tx('Jij', 'You')}: ${playText(steps, tx('nl', 'en'))}${hit ? tx(', geslagen', ', hit') : ''}`);
  autoPick();
  render();
  turnLine();
  persist();
}

/** One checker that can move (the bar, or a single stack): it is picked for you. */
function autoPick() {
  if (!yourTurn() || flat().length >= st.rule.max) return;
  const src = sources();
  if (src.size === 1) st.sel = [...src][0];
}

function disarm() {
  st.resignArmed = 0;
  $('resignBtn').setAttribute('aria-pressed', 'false');
}

/** "Gooi": the opening throw, your throw; "Klaar": the turn ends; "Volgend spel" between the games of a match. */
async function rollButton() {
  if (st.done) return;
  disarm();
  if (st.phase === 'between') { nextGame(); return; }
  if (st.phase === 'move') {
    if (flat().length < st.rule.max || st.hinting) return;
    endYourTurn();
    return;
  }
  if (st.busy || st.opening) return;
  if (st.phase === 'open') { await openingThrow(); return; }
  if (st.phase === 'roll') {
    st.roll = [die(), die()];
    st.log.push({ g: st.gameNo, w: YOU, d: st.roll.slice() });
    startYourTurn();
  }
}

/** The opening: one die each until they differ; the higher plays both numbers. */
async function openingThrow() {
  let a;
  let b;
  do {
    a = die();
    b = die();
    st.log.push({ g: st.gameNo, w: 'o', d: [a, b] });
  } while (a === b);
  const you = a > b;
  // the outcome is kept at once (a page closed while the dice show goes on with the right turn)
  st.roll = you ? [a, b] : [b, a];
  st.phase = you ? 'move' : 'cpu';
  st.turn = you ? YOU : CPU;
  st.taken = [];
  st.rule = you ? turnRule(st.start, YOU, st.roll) : null;
  st.opening = [a, b];
  st.busy = true;
  status(you ? tx(`Jij ${a}, computer ${b}: jij begint.`, `You ${a}, computer ${b}: you start.`) : tx(`Jij ${a}, computer ${b}: de computer begint.`, `You ${a}, computer ${b}: the computer starts.`));
  say($('status').textContent);
  render();
  persist();
  const job = st.job;
  // the opening dice stay a moment, also with less motion (they tell who starts)
  await new Promise((r) => setTimeout(r, OPEN_WAIT));
  if (job !== st.job || st.done) return;
  st.opening = null;
  st.busy = false;
  if (you) startYourTurn();
  else cpuTurn();
}

function startYourTurn() {
  st.phase = 'move';
  st.turn = YOU;
  st.taken = [];
  st.hint = null;
  st.rule = turnRule(st.start, YOU, st.roll);
  autoPick();
  render();
  turnLine();
  say($('status').textContent);
  persist();
}

function endYourTurn() {
  const end = current();
  st.start = end;
  st.taken = [];
  st.sel = null;
  st.hint = null;
  const r = result(end);
  if (r) { gameOver(r); return; }
  st.turn = CPU;
  cpuStart();
}

/** The match as the cube sees it: the points to win, the score, whether this is the Crawford game. */
const matchInfo = () => ({ target: st.target, score: st.score.slice(), crawford: crawfordNow() });
/** A cube question for the computer (its own seed, so its dice are never touched). */
const cubeAsk = (kind, side) => ({ cube: kind, pos: clonePos(st.start), side, value: st.cube.value, owner: st.cube.owner, match: matchInfo(), level: st.ctx.level, seed: seedOf(`${st.ctx.pick.seed}:${st.gameNo}:cube`, st.log.length) });

/** The computer's turn begins: a double first when it may and wants one, else its throw. */
async function cpuStart() {
  st.phase = 'cpu';
  st.roll = null;
  if (mayDouble(st.cube, CPU, crawfordNow())) {
    st.phase = 'cpucube';
    st.busy = true;
    render();
    persist();
    const job = ++st.job;
    const ans = await st.thinker.ask(job, cubeAsk('offer', CPU));
    if (job !== st.job || st.done) return;
    st.busy = false;
    if (ans?.double) {
      st.phase = 'offer';
      render();
      persist();
      offerCard();
      return;
    }
  }
  cpuRoll();
}

/** The computer throws and plays. */
function cpuRoll() {
  st.phase = 'cpu';
  st.turn = CPU;
  st.roll = [die(), die()];
  st.log.push({ g: st.gameNo, w: CPU, d: st.roll.slice() });
  cpuTurn();
}

/** The computer's double: the question in the line under the board, Aannemen and Weigeren in place of the tools. */
function offerCard() {
  const next = st.cube.value * 2;
  $('takeSub').textContent = tx(`verder om ${next}`, `play on at ${next}×`);
  $('dropSub').textContent = tx(`verlies ${pts(st.cube.value)}`, `lose ${pts(st.cube.value)}`);
  $('answer').hidden = false;
  $('app').dataset.answer = '';
  const title = tx(`Computer verdubbelt naar ${next}.`, `The computer doubles to ${next}.`);
  status(title);
  say(`${title} ${tx(`Aannemen: je speelt door om ${next} keer de inzet en de kubus is van jou. Weigeren: je verliest dit spel, ${pts(st.cube.value)}.`, `Take: play on for ${next} times the stake; the cube is yours. Drop: you lose this game, ${pts(st.cube.value)}.`)}`);
  if (!document.querySelector('dialog[open]')) $('takeBtn').focus({ preventScroll: true });
}

/** The answer buttons put away. */
function offerDone() {
  $('answer').hidden = true;
  delete $('app').dataset.answer;
}

/** Your answer to the computer's double. */
function answerOffer(take) {
  if (st.phase !== 'offer' || st.done) return;
  disarm();
  offerDone();
  if (!take) { gameOver(dropResult(CPU)); return; }
  st.cube = takeDouble(st.cube, YOU);
  say(tx(`Aangenomen: de kubus staat op ${st.cube.value} en is van jou.`, `Taken: the cube is on ${st.cube.value} and it is yours.`));
  focusBoard($('takeBtn'));
  cpuRoll();
}

/** You double (before your throw): the computer takes (the cube its own, then you throw) or drops (you win the game). */
async function yourDouble() {
  if (!youMayDouble()) return;
  disarm();
  const next = st.cube.value * 2;
  st.phase = 'yourcube';
  st.busy = true;
  status(tx(`Jij verdubbelt naar ${next}…`, `You double to ${next}…`));
  say($('status').textContent);
  render();
  focusBoard($('doubleBtn'));
  const job = ++st.job;
  const started = performance.now();
  const ans = await st.thinker.ask(job, cubeAsk('take', CPU));
  if (job !== st.job || st.done) return;
  await wait(Math.max(0, CUBE_WAIT - (performance.now() - started)));
  if (job !== st.job || st.done) return;
  st.busy = false;
  // no answer at all (it cannot happen: the page answers when the worker does not): the computer takes
  if (ans && ans.take === false) { gameOver(dropResult(YOU)); return; }
  st.cube = takeDouble(st.cube, CPU);
  st.phase = 'roll';
  render();
  status(tx('Aangenomen. Gooi.', 'Taken. Roll.'));
  say(tx(`De computer neemt aan: de kubus staat op ${st.cube.value} en is van de computer. Gooi.`, `The computer takes and now owns the cube at ${st.cube.value}. Roll.`));
  persist();
}

/** The computer's turn: its throw (already made), its play from the worker, step by step on the board. */
async function cpuTurn() {
  st.busy = true;
  st.cpuUsed = 0;
  st.cpuPos = null;
  st.lastCpu = [];
  render();
  status(tx(`Computer gooit ${rollWords(st.roll)}.`, `The computer rolled ${rollWords(st.roll)}.`));
  persist();
  const job = ++st.job;
  const started = performance.now();
  const turnNo = st.log.length;
  const req = { pos: clonePos(st.start), side: CPU, roll: st.roll.slice(), taken: [], level: st.ctx.level, seed: seedOf(`${st.ctx.pick.seed}:${st.gameNo}`, turnNo) };
  const move = await st.thinker.ask(job, req);
  if (job !== st.job) return;
  await wait(Math.max(0, CPU_WAIT - (performance.now() - started)));
  if (job !== st.job) return;
  // never trust a reply blindly: each step must be one the rules offer, else the first legal play
  const rule = turnRule(st.start, CPU, st.roll);
  let steps = [];
  let ok = Array.isArray(move);
  for (const s of ok ? move : []) {
    const next = nextSteps(st.start, CPU, st.roll, steps, rule).find((x) => x.from === s?.from && x.die === s?.die);
    if (!next) { ok = false; break; }
    steps.push(next);
  }
  if (!ok || steps.length !== rule.max) steps = legalPlays(st.start, CPU, st.roll)[0]?.steps ?? [];
  // the steps are shown one by one on a board of their own: what is kept stays the turn's start until the turn is
  // done, so a page closed midway plays the turn again from there, not on top of half of it
  let pos = st.start;
  for (const s of steps) {
    pos = afterSteps(pos, CPU, [s]);
    st.cpuPos = pos;
    moveIds(CPU, s);
    st.cpuUsed += 1;
    render();
    await wait(CPU_STEP);
    if (job !== st.job) return;
  }
  st.busy = false;
  st.start = pos;
  st.cpuPos = null;
  st.lastCpu = steps;
  const text = steps.length ? playText(steps, tx('nl', 'en')) : '';
  const hit = steps.some((s) => s.hit);
  const r = result(st.start);
  if (r) { gameOver(r); return; }
  st.phase = 'roll';
  st.turn = YOU;
  st.roll = null;
  render();
  if (!steps.length) status(tx(`Computer kan niet met ${rollWords(req.roll)}. Jij gooit.`, `The computer cannot move with ${rollWords(req.roll)}. Your roll.`));
  else status(hit ? tx('Geslagen! Gooi.', 'You were hit! Roll.') : rollLine());
  say(steps.length ? `Computer: ${text}${hit ? tx(', jij bent geslagen', ', you were hit') : ''}` : $('status').textContent);
  persist();
}

/** A game has ended: the points to its winner; the match goes on (a card between the games) or ends. */
function gameOver(r) {
  st.busy = false;
  st.phase = 'between';
  const value = gameValue(r, st.cube);
  st.score[r.winner] += value;
  st.game = { winner: r.winner, gammon: r.gammon, backgammon: !!r.backgammon, drop: !!r.drop, points: r.points, cube: st.cube.value, value };
  st.roll = null;
  if (st.score[r.winner] >= st.target) {
    st.over = { ...st.game, resign: false };
    st.phase = 'over';
    finish(true);
    return;
  }
  st.crawford = crawfordAfter(st.crawford, st.score, st.target);
  render();
  persist();
  betweenCard(true);
}

/** The card between two games of a match: who won it, the score, "Volgend spel". */
function betweenCard(fresh) {
  const r = st.game;
  const won = r.winner === YOU;
  const title = won ? tx('Spel gewonnen', 'Game won') : tx('Spel verloren', 'Game lost');
  const lines = [[tx('Stand', 'Score'), `${shownScore(st.score[YOU])} – ${shownScore(st.score[CPU])}`], [tx('Tot', 'Playing to'), st.target]];
  if (st.crawford === 'now') lines.push([tx('Volgend spel', 'Next game'), tx('Crawford, zonder kubus', 'Crawford, no cube')]);
  const card = showEnd({ title, lines, kind: won ? 'won' : 'over', note: gameNote(r) });
  if (!card) return;
  const again = $('endNew');
  const next = again.cloneNode(false);
  next.textContent = tx('Volgend spel', 'Next game');
  next.hidden = false;
  next.addEventListener('click', nextGame);
  again.replaceWith(next);
  status(`${title}. ${tx('Stand', 'Score')} ${shownScore(st.score[YOU])} – ${shownScore(st.score[CPU])}.`);
  if (fresh) say($('status').textContent);
}

/** What a game was worth, in words: how it ended (a gammon, a backgammon, a drop) and the cube. */
function gameNote(r) {
  const won = r.winner === YOU;
  let how;
  if (r.drop) how = won ? tx('De computer weigerde je verdubbeling.', 'The computer dropped your double.') : tx('Je weigerde de verdubbeling.', 'You dropped the double.');
  else if (r.backgammon) how = won ? tx('Backgammon: de computer had nog niets afgespeeld en nog een steen in jouw thuisvak of op de bar. Dat telt drie keer.', 'Backgammon: the computer had not borne off any checkers and still had a checker in your home board or on the bar. It counts triple.') : tx('Backgammon: jij had nog niets afgespeeld en nog een steen in het thuisvak van de computer of op de bar. Dat telt drie keer.', 'Backgammon: you had not borne off any checkers and still had a checker in the computer\'s home board or on the bar. It counts triple.');
  else if (r.gammon) how = won ? tx('Gammon: de computer had nog niets afgespeeld. Dat telt dubbel.', 'Gammon: the computer had not borne off any checkers. It counts double.') : tx('Gammon: jij had nog niets afgespeeld. Dat telt dubbel.', 'Gammon: you had not borne off any checkers. It counts double.');
  else how = '';
  const cube = (r.cube ?? 1) > 1 && !r.drop ? tx(` Kubus op ${r.cube}.`, ` Cube on ${r.cube}.`) : '';
  const value = r.value ?? r.points;
  return `${how}${cube} ${tx(`Het spel is ${pts(value)} waard.`, `The game is worth ${pts(value)}.`)}`.trim();
}

function nextGame() {
  $('endCard')?.remove();
  newGame(st.gameNo + 1);
  render();
  status(crawfordNow() ? tx('Crawford-spel: een speler staat één punt van de winst, dus zonder kubus. Tik Gooi.', 'Crawford game: a player is one point from winning, so no cube. Tap Roll.') : tx('Nieuw spel: tik Gooi.', 'New game: tap Roll.'));
  persist();
}

// ---------- tools ----------

function bindTools() {
  $('rollBtn').addEventListener('click', rollButton);
  $('doubleBtn').addEventListener('click', yourDouble);
  $('takeBtn').addEventListener('click', () => answerOffer(true));
  $('dropBtn').addEventListener('click', () => answerOffer(false));
  $('undoBtn').addEventListener('click', () => {
    if (st.done || st.hinting || st.phase !== 'move' || !st.taken.length) return;
    disarm();
    const group = st.taken.pop();
    for (const s of group.slice().reverse()) moveIds(YOU, s, true);
    st.sel = null;
    st.hint = null;
    autoPick();
    render();
    turnLine();
    persist();
  });
  $('hintBtn').addEventListener('click', () => {
    if (!yourTurn() || flat().length >= st.rule.max) return;
    disarm();
    st.hinting = true;
    st.sel = null;
    status(tx('Even kijken…', 'Thinking…'));
    render();
    const job = ++st.job;
    st.thinker.ask(job, { pos: clonePos(st.start), side: YOU, roll: st.roll.slice(), taken: flat(), hint: true, seed: 1 }).then((move) => {
      if (job !== st.job) return;
      st.hinting = false;
      // the hint's steps, checked: each must be one the rules offer from here
      const steps = [];
      for (const s of Array.isArray(move) ? move : []) {
        const next = nextSteps(st.start, YOU, st.roll, flat().concat(steps), st.rule).find((x) => x.from === s?.from && x.die === s?.die);
        if (!next) break;
        steps.push(next);
      }
      if (!steps.length) { render(); turnLine(); return; }
      st.hints += 1;
      st.hint = steps;
      render();
      status(tx(`Hint: ${playText(steps, 'nl')}`, `Hint: ${playText(steps, 'en')}`));
      say($('status').textContent);
      persist();
    });
  });
  $('resignBtn').addEventListener('click', () => {
    if (st.done || st.phase === 'between') return;
    if (!st.resignArmed || Date.now() - st.resignArmed > 5000) {
      st.resignArmed = Date.now();
      $('resignBtn').setAttribute('aria-pressed', 'true');
      status(tx('Tik nog eens op de vlag om op te geven.', 'Tap the flag again to resign.'));
      return;
    }
    st.job += 1;
    st.thinker.cancel();
    st.busy = false;
    st.hinting = false;
    st.opening = null;
    offerDone();
    st.over = { winner: CPU, gammon: false, resign: true };
    st.phase = 'over';
    finish(true);
  });
}

/** "Partij": one game or a match to five; another choice starts a new match (kept for the next ones). */
function bindMatch() {
  for (const b of $('matchSwitch').querySelectorAll('button')) {
    const t = Number(b.dataset.match);
    b.setAttribute('aria-pressed', String(t === st.target));
    b.addEventListener('click', () => {
      savePref(MATCH_PREF, String(t));
      if (t === st.target) return;
      location.replace(puzzleUrl(GAME, st.ctx.level, { seed: randomSeed() }));
    });
  }
}

/** Taps on the points, the bar and your tray; arrows walk the points (the way you play), Escape lets go. */
function bindBoard() {
  const hits = $('hits');
  hits.addEventListener('click', (e) => {
    const b = e.target.closest('.bg-hit');
    if (b) tap(Number(b.dataset.p));
  });
  // the order the keys walk: the bar, then 24 down to 1, then your tray
  const ORDER = [BAR, ...Array.from({ length: 24 }, (_, i) => 24 - i), OFF];
  hits.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const i = ORDER.indexOf(st.cursor);
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? ORDER.length - 1 : Math.max(0, Math.min(ORDER.length - 1, i + step));
      st.cursor = ORDER[j];
      render();
      hits.querySelector(`[data-p="${st.cursor}"]`)?.focus();
      return;
    }
    if (e.key === 'Escape' && st.sel !== null) { st.sel = null; render(); turnLine(); }
  });
  // the board measures its box: drawn again when the box changes (a turned phone, a resized window)
  const redo = () => {
    // drawn for these sizes already (build keeps them): nothing to do
    if (boxSizes() === st.drawnFor) return;
    // the point the keyboard is on keeps the focus through the new drawing (its button is made again)
    const had = document.activeElement?.closest?.('.bg-hit')?.dataset.p;
    build();
    // a new drawing: the checkers' elements start where they are (no slide across the board)
    $('checkers').textContent = '';
    render();
    if (had !== undefined) hits.querySelector(`[data-p="${had}"]`)?.focus({ preventScroll: true });
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(redo).observe(document.querySelector('.kl > main'));
  window.addEventListener('resize', redo);
  // a turned phone: some browsers tell the new way before the page has its new size, so look again a little later
  const turned = () => {
    redo();
    requestAnimationFrame(redo);
    for (const ms of [150, 400, 900]) setTimeout(redo, ms);
  };
  if (typeof matchMedia === 'function') matchMedia('(orientation: landscape)').addEventListener?.('change', turned);
  screen.orientation?.addEventListener?.('change', turned);
  window.addEventListener('orientationchange', turned);
}

// ---------- the end ----------

function finish(fresh) {
  st.done = true;
  st.sel = null;
  st.hint = null;
  st.busy = false;
  st.watch.stop();
  const ms = st.watch.value();
  $('timer').textContent = formatTime(ms);
  puzzleFinished(st.ctx);
  persist();
  const o = st.over;
  const won = o?.winner === YOU;
  $('app').dataset.done = won ? 'won' : 'true';
  render();
  bindLevels(st.ctx, LABELS);
  more();
  $('tools').hidden = true;
  const title = won ? tx('Gewonnen', 'You won') : tx('Verloren', 'You lost');
  // a finished game opened again: the line says how it ended (the card was shown when it ended)
  if (!fresh) { status(st.target > 1 ? `${title}. ${tx('Stand', 'Score')} ${shownScore(st.score[YOU])} – ${shownScore(st.score[CPU])}.` : `${title}.`); return; }
  const why = o?.resign ? tx('Je hebt opgegeven.', 'You resigned.') : o ? gameNote(o) : '';
  const lines = [];
  if (st.target > 1 || (o && !o.resign && (o.value ?? o.points ?? 1) > 1)) lines.push([tx('Stand', 'Score'), `${shownScore(st.score[YOU])} – ${shownScore(st.score[CPU])}`]);
  lines.push([tx('Tijd', 'Time'), formatTime(ms)]);
  if (st.hints) lines.push([tx('Hints', 'Hints'), st.hints]);
  const card = showEnd({ title, lines, kind: won ? 'won' : 'over', note: why });
  if (card) card.querySelector('#endNew')?.before(throwList());
  const again = $('endNew');
  if (again) again.textContent = tx('Nieuw spel', 'New game');
  say(`${title}. ${why}`);
  status(title);
}

/** "Worpen": every throw of the match, both sides, from the one random source; the totals to compare. */
function throwList() {
  const box = h('details', { class: 'bg-throws', id: 'throws' });
  const turns = st.log.filter((e) => e.w !== 'o');
  box.append(h('summary', {}, `${tx('Worpen', 'Rolls')} (${turns.length})`));
  const sum = [0, 0];
  const doubles = [0, 0];
  for (const e of turns) {
    sum[e.w] += (e.d[0] + e.d[1]) * (e.d[0] === e.d[1] ? 2 : 1);
    if (e.d[0] === e.d[1]) doubles[e.w] += 1;
  }
  box.append(h('p', { class: 'bg-throws-sum' },
    tx(`Ogen: jij ${sum[YOU]}, computer ${sum[CPU]}. Dubbel: jij ${doubles[YOU]}, computer ${doubles[CPU]}.`, `Pips rolled: you ${sum[YOU]}, computer ${sum[CPU]}. Doubles: you ${doubles[YOU]}, computer ${doubles[CPU]}.`)));
  const list = h('ol', { class: 'bg-throws-list' });
  let game = -1;
  for (const e of st.log) {
    if (e.g !== game && st.target > 1) {
      game = e.g;
      list.append(h('li', { class: 'bg-throws-game' }, `${tx('Spel', 'Game')} ${e.g + 1}`));
    }
    if (e.w === 'o') list.append(h('li', { class: 'bg-throws-open' }, h('i', { class: 'bs-chip light', 'aria-hidden': 'true' }), `${e.d[0]} `, h('i', { class: 'bs-chip dark', 'aria-hidden': 'true' }), `${e.d[1]}`, h('span', { class: 'sr-only' }, tx(' (begin)', ' (opening)'))));
    else list.append(h('li', {}, h('i', { class: `bs-chip ${e.w === YOU ? 'light' : 'dark'}`, 'aria-hidden': 'true' }), h('span', { class: 'sr-only' }, e.w === YOU ? tx('Jij: ', 'You: ') : 'Computer: '), `${e.d[0]}-${e.d[1]}`));
  }
  box.append(list);
  return box;
}

if (typeof document !== 'undefined' && document.getElementById('board')) boot();

export { geometry, keyOf };
