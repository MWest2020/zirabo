// Dammen (flag 'dammen', 'on' since 23 Dec 2026; Mark, 22 Dec 2026): 8×8 only ("dammen 8 x 8. niet 10x10") with the
// international rules on that board (Brazilian draughts), the computer at three levels for grown-ups, the worker
// wrapper, the page's pure helpers, and the game's place in the platform (flag, tile, offline, licence). Rules,
// computer and worker come from Bazibo (MIT, same maker); many of these tests are Bazibo's, moved to these rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VARIANTS, BOARD, RULES_NAME, QUIET_LIMIT, initialBoard, boardFrom, legalMoves, applyMove, newGame, play, countPieces, isDark, sameMove,
  pickTargets, validSaved,
} from '../../public/js/klassiek/dammen.js';
import { LEVELS, SEARCH, THINK_MS, chooseMove, mulberry32, seedOf } from '../../public/js/klassiek/dammen-ai.js';
import { createThinker } from '../../public/js/klassiek/think.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const S = VARIANTS['8'];
const sq = (cfg, r, c) => r * cfg.size + c;
const empty = (cfg) => new Array(cfg.size * cfg.size).fill(0);
const put = (cfg, pieces) => {
  const b = empty(cfg);
  for (const [r, c, v] of pieces) {
    assert.ok(isDark(cfg, sq(cfg, r, c)), `(${r},${c}) is a light square`);
    b[sq(cfg, r, c)] = v;
  }
  return b;
};
const tos = (moves) => moves.map((m) => m.to).sort((a, b) => a - b);

// ---------- the rules ----------

test('one board: 8×8 with 12 men each, the international rules on it (Brazilian draughts: flying kings, take the most); no 10×10', () => {
  assert.deepEqual(Object.keys(VARIANTS), ['8']);
  assert.equal(BOARD, S);
  assert.equal(S.size, 8);
  assert.equal(S.flying, true);
  assert.equal(S.maxCapture, true);
  assert.deepEqual(RULES_NAME, { nl: 'Braziliaans dammen', en: 'Brazilian draughts' });
  const board = initialBoard(S);
  assert.deepEqual(countPieces(board), [0, 12, 12]);
  board.forEach((v, i) => v && assert.ok(isDark(S, i)));
  assert.equal(legalMoves(board, S, 1).length, 7);
  assert.equal(legalMoves(board, S, 2).length, 7);
});

test('boardFrom reads a picture of the board', () => {
  const b = boardFrom(S, ['. b . . . . . .', '', '', '', '', '', '', 'W . . . . . . .']);
  assert.equal(b[sq(S, 0, 1)], 2);
  assert.equal(b[sq(S, 7, 0)], 3);
});

test('a man moves one step diagonally forward, never back', () => {
  const b = put(S, [[5, 2, 1], [2, 3, 2]]);
  assert.deepEqual(tos(legalMoves(b, S, 1)), [sq(S, 4, 1), sq(S, 4, 3)]);
  assert.deepEqual(tos(legalMoves(b, S, 2)), [sq(S, 3, 2), sq(S, 3, 4)]);
  assert.deepEqual(tos(legalMoves(put(S, [[5, 0, 1]]), S, 1)), [sq(S, 4, 1)]);
});

test('capturing is compulsory: only the capture is legal', () => {
  const b = put(S, [[5, 2, 1], [4, 3, 2], [5, 6, 1]]);
  const moves = legalMoves(b, S, 1);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].from, sq(S, 5, 2));
  assert.equal(moves[0].to, sq(S, 3, 4));
  assert.deepEqual(moves[0].captured, [sq(S, 4, 3)]);
  const after = applyMove(b, S, moves[0]);
  assert.equal(after[sq(S, 4, 3)], 0);
  assert.equal(after[sq(S, 3, 4)], 1);
});

test('a man captures backwards too', () => {
  const moves = legalMoves(put(S, [[3, 2, 1], [4, 3, 2]]), S, 1);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].to, sq(S, 5, 4));
});

test('a multi-capture is one move and must go on to the end', () => {
  const b = put(S, [[7, 0, 1], [6, 1, 2], [4, 3, 2], [0, 7, 2]]);
  const moves = legalMoves(b, S, 1);
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].path, [sq(S, 5, 2), sq(S, 3, 4)]);
  assert.deepEqual(moves[0].captured, [sq(S, 6, 1), sq(S, 4, 3)]);
  assert.deepEqual(countPieces(applyMove(b, S, moves[0])), [0, 1, 1]);
});

test('majority capture: you must take the most (a branch that takes fewer is not offered)', () => {
  // from (7,2): over (6,1) to (5,0) takes one; over (6,3) to (5,4) and on over (4,5) to (3,6) takes two
  const b = put(S, [[7, 2, 1], [6, 1, 2], [6, 3, 2], [4, 5, 2]]);
  const moves = legalMoves(b, S, 1);
  assert.deepEqual(moves.map((m) => m.captured.length), [2]);
  // two men: the one that takes more must move
  const pieces = [[6, 1, 1], [5, 2, 2], [6, 5, 1], [5, 6, 2], [3, 6, 2]];
  const most = legalMoves(put(S, pieces), S, 1);
  assert.ok(most.length >= 1);
  for (const m of most) {
    assert.equal(m.from, sq(S, 6, 5));
    assert.equal(m.captured.length, 2);
  }
  // a king counts as one piece: taking two men beats taking one king
  const kv = put(S, [[6, 1, 1], [5, 2, 4], [6, 5, 1], [5, 6, 2], [3, 6, 2]]);
  const kvm = legalMoves(kv, S, 1);
  assert.ok(kvm.length >= 1);
  for (const m of kvm) assert.equal(m.captured.length, 2);
});

test('jumped men stay until the move ends: never jumped twice', () => {
  const b = put(S, [[6, 3, 1], [5, 4, 2], [3, 4, 2], [3, 2, 2], [5, 2, 2]]);
  const moves = legalMoves(b, S, 1);
  for (const m of moves) assert.equal(new Set(m.captured).size, m.captured.length);
  const round = moves.find((m) => m.captured.length === 4);
  assert.ok(round, 'no move takes all four');
  assert.equal(round.to, sq(S, 6, 3));
  assert.deepEqual(countPieces(applyMove(b, S, round)), [0, 1, 0]);
});

test('kings: a man is crowned on the far row; one that passes it during a capture and goes on stays a man', () => {
  const b = put(S, [[2, 1, 1], [1, 2, 2]]);
  const [m] = legalMoves(b, S, 1);
  assert.equal(m.to, sq(S, 0, 3));
  assert.equal(m.promote, true);
  assert.equal(applyMove(b, S, m)[sq(S, 0, 3)], 3);
  const [down] = legalMoves(put(S, [[6, 1, 2]]), S, 2).filter((x) => x.to === sq(S, 7, 0));
  assert.equal(applyMove(put(S, [[6, 1, 2]]), S, down)[sq(S, 7, 0)], 4);
  const pass = put(S, [[2, 1, 1], [1, 2, 2], [1, 4, 2]]);
  const moves = legalMoves(pass, S, 1);
  assert.equal(moves.length, 1);
  assert.deepEqual(moves[0].path, [sq(S, 0, 3), sq(S, 2, 5)]);
  assert.equal(moves[0].promote, false);
});

test('kings fly: any distance along a free diagonal', () => {
  assert.equal(legalMoves(put(S, [[7, 0, 3]]), S, 1).length, 7);
  assert.equal(legalMoves(put(S, [[4, 3, 3]]), S, 1).length, 13);
  assert.equal(legalMoves(put(S, [[7, 0, 3], [4, 3, 1]]), S, 1).filter((m) => m.from === sq(S, 7, 0)).length, 2);
});

test('a flying king captures from afar, lands on any free square beyond, and must pick the landing that goes on', () => {
  const b = put(S, [[7, 0, 3], [4, 3, 2]]);
  const moves = legalMoves(b, S, 1);
  assert.deepEqual(tos(moves), [sq(S, 0, 7), sq(S, 1, 6), sq(S, 2, 5), sq(S, 3, 4)].sort((a, c) => a - c));
  for (const m of moves) assert.deepEqual(m.captured, [sq(S, 4, 3)]);
  assert.equal(legalMoves(put(S, [[7, 0, 3], [4, 3, 2], [3, 4, 2]]), S, 1).every((m) => !m.captured.length), true);
  // over (5,2): only the landing on (3,4) goes on, over (2,3)
  const king = put(S, [[7, 0, 3], [5, 2, 2], [2, 3, 2]]);
  const km = legalMoves(king, S, 1);
  assert.ok(km.length >= 1);
  for (const m of km) {
    assert.equal(m.captured.length, 2);
    assert.equal(m.path[0], sq(S, 3, 4));
  }
});

test('a player who cannot move loses; one with no men too', () => {
  const blocked = put(S, [[7, 0, 1], [6, 1, 2], [5, 2, 2]]);
  assert.equal(legalMoves(blocked, S, 1).length, 0);
  assert.deepEqual(newGame(S, blocked, 1).over, { winner: 2, reason: 'stuck' });
  let g = newGame(S, put(S, [[5, 2, 1], [4, 3, 2]]), 1);
  assert.equal(g.over, null);
  g = play(g, S, legalMoves(g.board, S, 1)[0]);
  assert.deepEqual(g.over, { winner: 1, reason: 'stuck' });
});

test('draws: the same position a third time; QUIET_LIMIT king moves without a capture', () => {
  // (two kings not on one diagonal: a flying king would take the other)
  let g = newGame(S, put(S, [[7, 0, 3], [0, 1, 4]]), 1);
  const go = (from, to) => {
    const m = legalMoves(g.board, S, g.turn).find((x) => x.from === from && x.to === to);
    assert.ok(m, `no move ${from}->${to}`);
    g = play(g, S, m);
  };
  for (let k = 0; k < 2; k++) {
    assert.equal(g.over, null);
    go(sq(S, 7, 0), sq(S, 6, 1));
    go(sq(S, 0, 1), sq(S, 1, 2));
    go(sq(S, 6, 1), sq(S, 7, 0));
    go(sq(S, 1, 2), sq(S, 0, 1));
  }
  assert.deepEqual(g.over, { draw: true, reason: 'repeat' });
  const q = { ...newGame(S, put(S, [[7, 0, 3], [6, 5, 1], [0, 1, 4]]), 1), quiet: QUIET_LIMIT - 1 };
  assert.deepEqual(play(q, S, legalMoves(q.board, S, 1).find((m) => m.from === sq(S, 7, 0))).over, { draw: true, reason: 'quiet' });
  assert.equal(play(q, S, legalMoves(q.board, S, 1).find((m) => m.from === sq(S, 6, 5))).quiet, 0);
});

test('play() leaves the old game as it was (undo keeps snapshots)', () => {
  const g = newGame(S);
  const before = g.board.slice();
  play(g, S, legalMoves(g.board, S, 1)[0]);
  assert.deepEqual(g.board, before);
  assert.equal(g.turn, 1);
});

// ---------- the page's pure helpers ----------

test('pickTargets: the next squares to tap, jump by jump; with "take the most" only the longest way', () => {
  const b = put(S, [[7, 2, 1], [6, 1, 2], [6, 3, 2], [4, 5, 2], [6, 7, 2]]);
  const moves = legalMoves(b, S, 1);
  const first = pickTargets(moves, sq(S, 7, 2), []);
  assert.deepEqual(first.targets, [sq(S, 5, 4)]);
  const mid = pickTargets(moves, sq(S, 7, 2), [sq(S, 5, 4)]);
  assert.ok(mid.done || mid.targets.length);
  let steps = [sq(S, 5, 4)];
  let r = mid;
  while (!r.done) { steps = [...steps, r.targets[0]]; r = pickTargets(moves, sq(S, 7, 2), steps); }
  assert.ok(moves.some((m) => sameMove(m, r.done)));
  assert.deepEqual(pickTargets(moves, sq(S, 7, 2), [sq(S, 0, 0)]), { targets: [], done: null });
});

test('validSaved: a kept game comes back as it was; anything that does not fit (a game on the old 10×10 board too) is dropped', () => {
  const g = play(newGame(S), S, legalMoves(initialBoard(S), S, 1)[0]);
  const back = validSaved({ bord: '8', g: { board: g.board, turn: g.turn, seen: g.seen, quiet: g.quiet } });
  assert.equal(back.cfg, S);
  assert.deepEqual(back.game.board, g.board);
  assert.equal(back.game.turn, 2);
  assert.equal(back.game.over, null);
  assert.equal(validSaved(null), null);
  assert.equal(validSaved({ bord: '12', g }), null);
  assert.equal(validSaved({ bord: '10', g }), null, 'no 10×10 any more');
  assert.equal(validSaved({ bord: '10', g: { board: new Array(100).fill(0), turn: 1 } }), null, 'a kept 10×10 game is dropped');
  assert.equal(validSaved({ bord: '8', g: { ...g, board: new Array(100).fill(0) } }), null, 'a 10×10 board is not an 8×8 one');
  const bad = g.board.slice();
  bad[0] = 1; // a light square
  assert.equal(validSaved({ bord: '8', g: { ...g, board: bad } }), null);
  assert.equal(validSaved({ bord: '8', g: { ...g, turn: 3 } }), null);
});

// ---------- the computer ----------

function playOut(cfg, levels, seed, maxPlies = 200, opts = {}) {
  const rand = mulberry32(seed);
  let g = newGame(cfg);
  let plies = 0;
  while (!g.over && plies < maxPlies) {
    const lv = levels[g.turn];
    const m = chooseMove(g.board, cfg, g.turn, lv, rand, opts[g.turn] || {});
    assert.ok(legalMoves(g.board, cfg, g.turn).some((x) => sameMove(x, m) && x.captured.join() === m.captured.join()), 'an illegal move');
    g = play(g, cfg, m);
    plies++;
  }
  return g;
}

test('three levels for grown-ups: Makkelijk looks two moves ahead with some noise, Normaal four, Sterk deepens to eight', () => {
  assert.deepEqual(LEVELS, ['makkelijk', 'normaal', 'sterk']);
  assert.equal(SEARCH.makkelijk.depth, 2);
  assert.ok(SEARCH.makkelijk.noise > 0);
  assert.equal(SEARCH.normaal.depth, 4);
  assert.equal(SEARCH.sterk.depth, 8);
  assert.ok(SEARCH.sterk.nodes > SEARCH.normaal.nodes);
  assert.notEqual(seedOf('abc', 1), seedOf('abc', 2));
  assert.equal(seedOf('abc', 1), seedOf('abc', 1));
});

test('every level plays only legal moves', () => {
  for (let seed = 1; seed <= 3; seed++) {
    playOut(S, { 1: 'makkelijk', 2: 'normaal' }, seed, 100, { 2: { nodes: 4000 } });
    playOut(S, { 1: 'makkelijk', 2: 'sterk' }, seed, 40, { 2: { nodes: 3000 } });
  }
});

test('Normaal and Sterk never leave a man to be taken for nothing when a safe move exists', () => {
  // (5,2)->(4,3) runs into the dark man on (3,4); every other move is safe
  const b = put(S, [[5, 2, 1], [6, 7, 1], [3, 4, 2], [0, 1, 2]]);
  const bad = (m) => m.from === sq(S, 5, 2) && m.to === sq(S, 4, 3);
  for (let seed = 1; seed <= 6; seed++) {
    for (const level of ['normaal', 'sterk']) assert.ok(!bad(chooseMove(b, S, 1, level, mulberry32(seed), { nodes: 20000 })), `${level} gave a man away`);
  }
});

test('Normaal beats Makkelijk on 8×8', () => {
  let points = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const g = playOut(S, { 1: 'normaal', 2: 'makkelijk' }, seed, 200, { 1: { ms: 1e6 }, 2: { ms: 1e6 } });
    points += g.over?.winner === 1 ? 1 : g.over?.winner === 2 ? 0 : 0.5;
  }
  assert.ok(points >= 3, `Normaal scored ${points} of 4`);
});

test('the computer answers within its budget: Sterk on the full opening stops at THINK_MS', () => {
  assert.ok(THINK_MS <= 2500);
  const board = initialBoard(S);
  const t0 = performance.now();
  const m = chooseMove(board, S, 1, 'sterk', mulberry32(1));
  const took = performance.now() - t0;
  assert.ok(took < THINK_MS + 800, `took ${Math.round(took)} ms`);
  assert.ok(legalMoves(board, S, 1).some((x) => sameMove(x, m)));
  // and a short limit is kept as well
  const t1 = performance.now();
  chooseMove(board, S, 1, 'sterk', mulberry32(1), { nodes: 1e9, ms: 150 });
  assert.ok(performance.now() - t1 < 1000);
});

// ---------- the worker wrapper (think.js) ----------

/** A fake worker: records what it was asked; the test answers, errors or stays silent. */
function fakeWorkers() {
  const made = [];
  const makeWorker = () => {
    const w = { posted: [], terminated: false, onmessage: null, onerror: null, onmessageerror: null };
    w.postMessage = (m) => w.posted.push(m);
    w.terminate = () => (w.terminated = true);
    w.reply = (data) => w.onmessage?.({ data });
    made.push(w);
    return w;
  };
  return { made, makeWorker };
}
/** Manual timers, so a timeout can be fired by hand. */
function manualTimers() {
  const timers = new Map();
  let n = 0;
  return {
    setTimer: (fn) => (timers.set(++n, fn), n),
    clearTimer: (id) => timers.delete(id),
    fireAll: () => {
      const fns = [...timers.values()];
      timers.clear();
      fns.forEach((f) => f());
    },
  };
}
const PAGE_MOVE = { from: 1, to: 2, path: [2], captured: [] };
const WORKER_MOVE = { from: 3, to: 4, path: [4], captured: [] };

test('think: the worker answers', async () => {
  const { made, makeWorker } = fakeWorkers();
  const th = createThinker({ makeWorker, onPage: () => PAGE_MOVE, ...manualTimers() });
  const p = th.ask(7, { level: 3 });
  assert.equal(made.length, 1);
  assert.equal(made[0].posted[0].id, 7);
  made[0].reply({ id: 7, ok: true, move: WORKER_MOVE });
  assert.deepEqual(await p, WORKER_MOVE);
  assert.equal(th.busy, false);
});

test('think: cancelling a search stops that worker; the next job gets a fresh one at once', async () => {
  const { made, makeWorker } = fakeWorkers();
  const th = createThinker({ makeWorker, onPage: () => PAGE_MOVE, ...manualTimers() });
  const first = th.ask(1, {});
  th.cancel();
  assert.equal(await first, null);
  assert.equal(made[0].terminated, true);
  const second = th.ask(2, {});
  assert.equal(made.length, 2, 'a fresh worker');
  made[1].reply({ id: 1, ok: true, move: PAGE_MOVE }); // a stale answer is ignored
  made[1].reply({ id: 2, ok: true, move: WORKER_MOVE });
  assert.deepEqual(await second, WORKER_MOVE);
  assert.equal(th.broken, false);
});

test('think: a worker error answers from the page at once, and the session stays on the page', async () => {
  const { made, makeWorker } = fakeWorkers();
  let pageCalls = 0;
  const th = createThinker({ makeWorker, onPage: () => (pageCalls++, PAGE_MOVE), ...manualTimers() });
  const p = th.ask(1, {});
  made[0].onerror({});
  assert.deepEqual(await p, PAGE_MOVE);
  assert.equal(th.broken, true);
  assert.deepEqual(await th.ask(2, {}), PAGE_MOVE);
  assert.equal(made.length, 1, 'no new worker after an error');
  assert.equal(pageCalls, 2);
  // a message that cannot be read counts as an error too
  const b = fakeWorkers();
  const th2 = createThinker({ makeWorker: b.makeWorker, onPage: () => PAGE_MOVE, ...manualTimers() });
  const q = th2.ask(1, {});
  b.made[0].onmessageerror({});
  assert.deepEqual(await q, PAGE_MOVE);
  assert.equal(th2.broken, true);
});

test('think: a timeout answers from the page and replaces the worker, without giving up on workers', async () => {
  const { made, makeWorker } = fakeWorkers();
  const timers = manualTimers();
  const th = createThinker({ makeWorker, onPage: () => PAGE_MOVE, ...timers });
  const p = th.ask(1, {});
  timers.fireAll();
  assert.deepEqual(await p, PAGE_MOVE);
  assert.equal(made[0].terminated, true);
  assert.equal(th.broken, false);
  const q = th.ask(2, {});
  assert.equal(made.length, 2);
  made[1].reply({ id: 2, ok: true, move: WORKER_MOVE });
  assert.deepEqual(await q, WORKER_MOVE);
});

test('think: a reply without a move, a page that throws, and no worker at all', async () => {
  const { made, makeWorker } = fakeWorkers();
  const th = createThinker({ makeWorker, onPage: () => PAGE_MOVE, ...manualTimers() });
  const p = th.ask(1, {});
  made[0].reply({ id: 1, ok: false, error: 'bad job' });
  assert.deepEqual(await p, PAGE_MOVE);
  const throwing = createThinker({ makeWorker: () => null, onPage: () => { throw new Error('boom'); }, ...manualTimers() });
  assert.equal(await throwing.ask(1, {}), null); // the screen then plays any legal move
  assert.equal(throwing.broken, true);
  const noWorker = createThinker({ makeWorker: () => { throw new Error('no workers'); }, onPage: () => PAGE_MOVE, ...manualTimers() });
  assert.deepEqual(await noWorker.ask(1, {}), PAGE_MOVE);
});


// ---------- its place in the platform ----------

test("the flag 'dammen' is 'on' (Mark, 22 Dec 2026: 'cortibo live: dammen, liggend, focus, woordzoeker'): cortibo.nl, previews, localhost and the apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.dammen, 'on');
  assert.equal(flagOn(cfg, 'dammen', 'feat-dammen.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'dammen', 'localhost'), true);
  for (const h of ['cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'dammen', h), true, h);
  assert.equal(appConfig(cfg).platform.flags.dammen, 'on');
});

test('the page, its tile in Bordspellen, offline, the mark, the colour and the licence', () => {
  const app = read('public/js/klassiek/dammen-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'dammen', archive: false \}\)/);
  assert.match(app, /new Worker\(new URL\('\.\/dammen-worker\.js', import\.meta\.url\), \{ type: 'module' \}\)/);
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="bordspellen"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="dammen" data-flag="dammen" hidden>/);
  assert.match(home, /id="tileDammen" href="\/klassiek\/dammen\/\?nieuw=1"/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/dammen/', '/js/klassiek/dammen.js', '/js/klassiek/dammen-ai.js', '/js/klassiek/dammen-worker.js', '/js/klassiek/dammen-app.js', '/js/klassiek/think.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="dammen" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="dammen"\] \{ --accent: var\(--z-draughts\);/);
  assert.match(read('public/licenses.txt'), /Bazibo[\s\S]*MIT License/);
  for (const f of ['dammen.js', 'dammen-ai.js', 'dammen-worker.js', 'think.js']) assert.match(read(`public/js/klassiek/${f}`), /Bazibo[\s\S]{0,120}MIT/, f);
  const page = read('public/klassiek/dammen/index.html');
  assert.match(page, /<div class="kl" id="app" data-game="dammen">/);
  // one board: no switch, no 10×10 anywhere on the page or in its texts
  assert.doesNotMatch(page, /data-board|id="boards"|10 ?[×x] ?10/);
  assert.doesNotMatch(app, /bindBoards|BOARDS|'10'/);
  assert.doesNotMatch(read('public/js/klassiek/lang.js'), /10 × 10 of 8 × 8/);
});
