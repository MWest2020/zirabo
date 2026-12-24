// Schaak (flag 'schaak', 'preview'; Mark, 24 Dec 2026): the full laws of chess (perft counts of the standard
// positions, castling, en passant, promotion, check, mate, stalemate, threefold repetition, fifty moves, too little
// material), the move list's notation and a kept game replayed, the computer at three levels for grown-ups within
// its budget, the worker, and the game's place in the platform (flag, tile, offline, licence, store listing).
// Rules and the first half of these tests come from Bazibo (github.com/MWest2020/bazibo, tests/schaak.test.js;
// MIT, same maker); the notation, the search and the levels are Cortibo's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, FLAG_EP, FLAG_CASTLE_K, FLAG_CASTLE_Q, FLAG_DOUBLE, FIFTY_PLIES, START_FEN,
  CASTLE_WK, CASTLE_WQ, CASTLE_BK, CASTLE_BQ,
  fromFen, toFen, legalMoves, applyMove, newGame, play, outcome, perft, isCheck, insufficientMaterial, positionKey,
  squareOf, squareName, moveText, moveFromText, sameMove, workCopy, legalOn, makeMove, unmakeMove, san, replay,
} from '../../public/js/klassiek/schaak.js';
import { LEVELS, LABELS, SEARCH, PAGE_NODES, PAGE_MS, MATE, analyse, chooseMove, hintMove, evaluate, mulberry32, seedOf, hashOf, clearTable, keyAfter, noteGame } from '../../public/js/klassiek/schaak-ai.js';
import { SHAPES, pieceSvg } from '../../public/js/klassiek/schaak-pieces.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const sq = squareOf;
const from = (fen) => fromFen(fen);
const texts = (moves) => moves.map(moveText).sort();
const movesOf = (fen, square) => texts(legalMoves(from(fen)).filter((m) => m.from === sq(square)));
/** Play moves given as texts ('e2e4', 'e7e8q') from a FEN; fails on an illegal one. */
function line(list, fen = START_FEN) {
  let g = newGame(fen);
  for (const t of list) {
    const m = moveFromText(g.pos, t);
    assert.ok(m, `${t} is not legal in ${toFen(g.pos)}`);
    g = play(g, m);
  }
  return g;
}

// ---------- the board and FEN ----------

test('the start: 32 pieces, white to move, every castling right, squares named a8..h1', () => {
  const pos = from(START_FEN);
  assert.equal(pos.board.filter(Boolean).length, 32);
  assert.equal(pos.turn, WHITE);
  assert.equal(pos.castling, CASTLE_WK | CASTLE_WQ | CASTLE_BK | CASTLE_BQ);
  assert.equal(pos.board[sq('e1')], KING);
  assert.equal(pos.board[sq('d8')], QUEEN + 8);
  assert.equal(squareName(0), 'a8');
  assert.equal(squareName(63), 'h1');
  assert.equal(sq('e4'), 36);
  assert.equal(toFen(pos), START_FEN);
  const kiwi = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
  assert.equal(toFen(from(kiwi)), kiwi);
  for (const bad of ['', 'x', '8/8/8/8/8/8/8/8 w - - 0 1', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBN w KQkq - 0 1', 42]) assert.throws(() => fromFen(bad));
});

// ---------- perft: the move generator against the known numbers ----------

test('perft from the start position: 20, 400, 8902, 197281', () => {
  assert.deepEqual([1, 2, 3, 4].map((d) => perft(from(START_FEN), d)), [20, 400, 8902, 197281]);
});

test('perft of "Kiwipete" (castling, en passant, promotions, pins): 48, 2039, 97862', () => {
  const kiwi = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
  assert.deepEqual([1, 2, 3].map((d) => perft(from(kiwi), d)), [48, 2039, 97862]);
});

test('perft of the other standard positions (en passant pins, promotions, checks)', () => {
  // the Chess Programming Wiki's "Perft Results" positions 3, 4 and 5
  assert.deepEqual([1, 2, 3, 4].map((d) => perft(from('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), d)), [14, 191, 2812, 43238]);
  assert.deepEqual([1, 2, 3].map((d) => perft(from('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1'), d)), [6, 264, 9467]);
  assert.deepEqual([1, 2, 3].map((d) => perft(from('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8'), d)), [44, 1486, 62379]);
});

test('make and unmake leave a position exactly as it was', () => {
  const s = workCopy(from('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'));
  const before = JSON.stringify(s);
  for (const m of legalOn(s)) {
    const u = makeMove(s, m);
    unmakeMove(s, m, u);
    assert.equal(JSON.stringify(s), before, moveText(m));
  }
});

// ---------- every piece ----------

test('a pawn: one step, two from its first row, captures diagonally, never backwards or onto a piece', () => {
  assert.deepEqual(movesOf(START_FEN, 'e2'), ['e2e3', 'e2e4']);
  assert.deepEqual(movesOf('4k3/8/8/8/8/4P3/8/4K3 w - - 0 1', 'e3'), ['e3e4']); // no double step off the first row
  assert.deepEqual(movesOf('4k3/8/8/8/8/4p3/4P3/4K3 w - - 0 1', 'e2'), []); // blocked
  assert.deepEqual(movesOf('4k3/8/8/8/8/4n3/4P3/4K3 w - - 0 1', 'e2'), []); // blocked: no capture straight ahead
  assert.deepEqual(movesOf('4k3/8/8/8/4p3/8/4P3/4K3 w - - 0 1', 'e2'), ['e2e3']); // the double step needs both squares free
  assert.deepEqual(movesOf('4k3/8/8/3p1n2/4P3/8/8/4K3 w - - 0 1', 'e4'), ['e4d5', 'e4e5', 'e4f5']);
  assert.deepEqual(movesOf('4k3/4p3/8/8/8/8/8/4K3 b - - 0 1', 'e7'), ['e7e5', 'e7e6']); // black goes down
  const dbl = legalMoves(from(START_FEN)).find((m) => moveText(m) === 'e2e4');
  assert.equal(dbl.flag, FLAG_DOUBLE);
  assert.equal(applyMove(from(START_FEN), dbl).ep, sq('e3'));
});

test('a knight jumps in an L over other pieces; a king steps one square', () => {
  assert.deepEqual(movesOf(START_FEN, 'g1'), ['g1f3', 'g1h3']);
  assert.equal(movesOf('4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', 'd4').length, 8);
  assert.equal(movesOf('4k3/8/8/8/8/8/8/N3K3 w - - 0 1', 'a1').length, 2);
  assert.deepEqual(movesOf('8/8/8/8/3K4/8/8/7k w - - 0 1', 'd4'), ['d4c3', 'd4c4', 'd4c5', 'd4d3', 'd4d5', 'd4e3', 'd4e4', 'd4e5']);
});

test('bishop, rook and queen slide until a piece; they take the first piece of the other side', () => {
  assert.equal(movesOf('4k3/8/8/8/3B4/8/8/4K3 w - - 0 1', 'd4').length, 13);
  assert.equal(movesOf('4k3/8/8/8/3R4/8/8/4K3 w - - 0 1', 'd4').length, 14);
  assert.equal(movesOf('4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1', 'd4').length, 27);
  // a rook on a1 with its own pawn on a3 and a black knight on c1
  assert.deepEqual(movesOf('4k3/8/8/8/8/P7/8/R1n1K3 w - - 0 1', 'a1'), ['a1a2', 'a1b1', 'a1c1']);
  assert.deepEqual(movesOf(START_FEN, 'a1'), []);
  assert.deepEqual(movesOf(START_FEN, 'f1'), []);
});

// ---------- check ----------

test('check: only moves that save the king; a pinned piece stays; the king never walks into check', () => {
  // the white king on e1 in check from a rook on e8: step aside, block or take
  const fen = '4r1k1/8/8/8/8/8/3N4/R3K3 w - - 0 1';
  assert.ok(isCheck(from(fen)));
  const all = texts(legalMoves(from(fen)));
  assert.ok(all.every((t) => t.startsWith('e1') || t === 'd2e4'), all.join());
  assert.ok(all.includes('d2e4')); // the knight blocks
  assert.ok(!all.includes('e1e2')); // still on the file
  assert.ok(!all.includes('e1c1')); // never castle out of check
  // a bishop pinned to its king may only move along the pin
  assert.deepEqual(movesOf('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1', 'e2'), []);
  assert.deepEqual(movesOf('4k3/8/8/b7/8/8/3B4/4K3 w - - 0 1', 'd2'), ['d2a5', 'd2b4', 'd2c3']);
  // kings never stand next to each other
  assert.deepEqual(movesOf('8/8/8/3k4/8/3K4/8/8 w - - 0 1', 'd3'), ['d3c2', 'd3c3', 'd3d2', 'd3e2', 'd3e3']);
});

test('checkmate: the side in check without a move loses (back rank, scholar\'s mate)', () => {
  const g = line(['a1a8'], '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
  assert.deepEqual(g.over, { winner: WHITE, reason: 'mate' });
  const s = line(['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
  assert.deepEqual(s.over, { winner: WHITE, reason: 'mate' });
  const fool = line(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.deepEqual(fool.over, { winner: BLACK, reason: 'mate' });
});

test('stalemate: no legal move and not in check is a draw', () => {
  const g = newGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.deepEqual(g.over, { draw: true, reason: 'stalemate' });
  assert.equal(outcome(from('7k/8/8/5Q2/8/8/8/6K1 b - - 0 1')), null);
});

// ---------- castling ----------

test('castling both ways: the king two squares, the rook jumps over it', () => {
  const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
  const moves = legalMoves(from(fen));
  const ks = moves.find((m) => m.flag === FLAG_CASTLE_K);
  const qs = moves.find((m) => m.flag === FLAG_CASTLE_Q);
  assert.equal(moveText(ks), 'e1g1');
  assert.equal(moveText(qs), 'e1c1');
  const a = applyMove(from(fen), ks);
  assert.equal(a.board[sq('g1')], KING);
  assert.equal(a.board[sq('f1')], ROOK);
  assert.equal(a.board[sq('h1')], 0);
  assert.equal(a.castling, CASTLE_BK | CASTLE_BQ);
  const b = applyMove(from(fen), qs);
  assert.equal(b.board[sq('c1')], KING);
  assert.equal(b.board[sq('d1')], ROOK);
  assert.equal(b.board[sq('a1')], 0);
  const black = texts(legalMoves(from(fen.replace(' w ', ' b '))).filter((m) => m.flag >= FLAG_CASTLE_K));
  assert.deepEqual(black, ['e8c8', 'e8g8']);
});

test('castling: not out of check, not through or into an attacked square, not with pieces between', () => {
  const castles = (fen) => texts(legalMoves(from(fen)).filter((m) => m.flag === FLAG_CASTLE_K || m.flag === FLAG_CASTLE_Q));
  assert.deepEqual(castles('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1'), ['e1c1', 'e1g1']);
  assert.deepEqual(castles('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1'), []); // in check
  assert.deepEqual(castles('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1'), ['e1c1']); // f1 attacked: not through it
  assert.deepEqual(castles('4k3/8/8/8/8/8/6r1/R3K2R w KQ - 0 1'), ['e1c1']); // g1 attacked: not into check
  assert.deepEqual(castles('4k3/8/8/8/8/8/3r4/R3K2R w KQ - 0 1'), ['e1g1']); // d1 attacked
  assert.deepEqual(castles('4k3/8/8/8/8/8/1r6/R3K2R w KQ - 0 1'), ['e1c1', 'e1g1']); // b1 attacked: only the rook passes it
  assert.deepEqual(castles('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1'), []); // pieces between
  assert.deepEqual(castles('4k3/8/8/8/8/8/8/R2QK2R w KQ - 0 1'), ['e1g1']);
});

test('castling rights: lost when the king or that rook moves, or the rook is taken', () => {
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  const castles = (g) => texts(legalMoves(g.pos).filter((m) => m.flag === FLAG_CASTLE_K || m.flag === FLAG_CASTLE_Q));
  // the king walks away and back: no castling any more
  assert.deepEqual(castles(line(['e1e2', 'e8e7', 'e2e1', 'e7e8'], fen)), []);
  // the h1 rook moves and back: only the queen's side is left
  assert.deepEqual(castles(line(['h1h2', 'a8a7', 'h2h1', 'a7a8'], fen)), ['e1c1']);
  // the a8 rook is taken (by a bishop, no check): black keeps only the king's side
  const g = line(['g2a8'], 'r3k2r/8/8/8/8/8/6B1/R3K2R w KQkq - 0 1');
  assert.deepEqual(castles(g), ['e8g8']);
  assert.equal(g.pos.castling, CASTLE_WK | CASTLE_WQ | CASTLE_BK);
  // a FEN that claims a right without the rook on its square does not get it
  assert.equal(from('4k3/8/8/8/8/8/8/4K2R w KQ - 0 1').castling, CASTLE_WK);
});

// ---------- en passant ----------

test('en passant: only right after the double step, the pawn passed is taken', () => {
  const g = line(['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  const ep = legalMoves(g.pos).find((m) => m.flag === FLAG_EP);
  assert.equal(moveText(ep), 'e5d6');
  const after = applyMove(g.pos, ep);
  assert.equal(after.board[sq('d5')], 0);
  assert.equal(after.board[sq('d6')], PAWN);
  // one move later it is gone
  const late = line(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6']);
  assert.ok(!legalMoves(late.pos).some((m) => m.flag === FLAG_EP));
  // a single step twice is no double step
  const two = line(['e2e4', 'd7d6', 'e4e5', 'd6d5']);
  assert.ok(!legalMoves(two.pos).some((m) => m.flag === FLAG_EP));
  // black takes en passant too
  const b = line(['a2a3', 'd7d5', 'a3a4', 'd5d4', 'e2e4']);
  assert.equal(moveText(legalMoves(b.pos).find((m) => m.flag === FLAG_EP)), 'd4e3');
});

test('en passant is not allowed when it leaves the own king in check (the pin along the row)', () => {
  // white king a5, pawns b5 and c5 side by side after ...c7c5, black rook h5: taking would open the row
  const fen = '8/8/8/KPp4r/8/8/8/4k3 w - c6 0 1';
  assert.ok(!legalMoves(from(fen)).some((m) => m.flag === FLAG_EP));
  assert.ok(legalMoves(from('8/8/8/KPp5/8/8/8/4k3 w - c6 0 1')).some((m) => m.flag === FLAG_EP));
});

// ---------- promotion ----------

test('promotion: a pawn on the far row becomes a queen, rook, bishop or knight (also by capturing)', () => {
  const fen = '1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1';
  const moves = legalMoves(from(fen)).filter((m) => m.from === sq('a7'));
  assert.deepEqual(texts(moves), ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r', 'a7b8b', 'a7b8n', 'a7b8q', 'a7b8r']);
  const knight = moves.find((m) => moveText(m) === 'a7b8n');
  assert.equal(applyMove(from(fen), knight).board[sq('b8')], KNIGHT);
  assert.equal(applyMove(from(fen), moves.find((m) => moveText(m) === 'a7a8q')).board[sq('a8')], QUEEN);
  // black promotes on the first row
  const b = legalMoves(from('4k3/8/8/8/8/8/p7/4K3 b - - 0 1')).filter((m) => m.from === sq('a2'));
  assert.equal(b.length, 4);
  assert.equal(applyMove(from('4k3/8/8/8/8/8/p7/4K3 b - - 0 1'), b.find((m) => m.promo === ROOK)).board[sq('a1')], ROOK + 8);
  // moveFromText without a letter means the queen
  assert.equal(moveFromText(from(fen), 'a7a8').promo, QUEEN);
});

// ---------- draws ----------

test('a draw when the same position comes back a third time (the side to move and the rights count)', () => {
  const dance = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  const once = line(dance);
  assert.equal(once.over, null);
  const twice = line([...dance, ...dance]);
  assert.deepEqual(twice.over, { draw: true, reason: 'repeat' });
  // after the kings moved, the same pieces with lost castling rights are a new position
  const k = line(['e2e4', 'e7e5', 'e1e2', 'e8e7', 'e2e1', 'e7e8', 'e1e2', 'e8e7', 'e2e1', 'e7e8']);
  assert.equal(k.over, null);
  const k2 = line(['e2e4', 'e7e5', 'e1e2', 'e8e7', 'e2e1', 'e7e8', 'e1e2', 'e8e7', 'e2e1', 'e7e8', 'e1e2', 'e8e7']);
  assert.deepEqual(k2.over, { draw: true, reason: 'repeat' });
  // an en passant square only counts when the capture is possible
  const p = from('4k3/8/8/8/4P3/8/8/4K3 b - e3 0 1');
  assert.equal(positionKey(p), positionKey(from('4k3/8/8/8/4P3/8/8/4K3 b - - 0 1')));
  const q = from('4k3/8/8/8/3pP3/8/8/4K3 b - e3 0 1');
  assert.notEqual(positionKey(q), positionKey(from('4k3/8/8/8/3pP3/8/8/4K3 b - - 0 1')));
});

test('a draw after 50 moves by each side without a capture or a pawn move', () => {
  assert.equal(FIFTY_PLIES, 100);
  const fen = (half) => `4k3/8/8/8/8/8/8/R3K3 w - - ${half} 60`;
  assert.equal(outcome(from(fen(99))), null);
  assert.deepEqual(outcome(from(fen(100))), { draw: true, reason: 'fifty' });
  // a pawn move or a capture starts the count again
  const g = play(newGame('4k3/8/8/8/8/8/P7/R3K3 w - - 99 60'), moveFromText(from('4k3/8/8/8/8/8/P7/R3K3 w - - 99 60'), 'a2a3'));
  assert.equal(g.pos.half, 0);
  assert.equal(g.over, null);
  const h = play(newGame('4k3/8/8/8/8/8/8/R3K3 w - - 98 60'), moveFromText(from('4k3/8/8/8/8/8/8/R3K3 w - - 98 60'), 'a1a2'));
  assert.equal(h.pos.half, 99);
  assert.equal(h.over, null);
});

test('a draw when neither side can mate: K-K, K+B-K, K+N-K, bishops on one colour', () => {
  assert.ok(insufficientMaterial(from('4k3/8/8/8/8/8/8/4K3 w - - 0 1').board));
  assert.ok(insufficientMaterial(from('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1').board));
  assert.ok(insufficientMaterial(from('4k3/8/8/8/8/8/8/1N2K3 w - - 0 1').board));
  assert.ok(insufficientMaterial(from('4kb2/8/8/8/8/8/8/2B1K3 w - - 0 1').board)); // f8 and c1 are both dark
  assert.ok(!insufficientMaterial(from('4k1b1/8/8/8/8/8/8/2B1K3 w - - 0 1').board)); // g8 is light
  assert.ok(!insufficientMaterial(from('4k3/8/8/8/8/8/8/1NN1K3 w - - 0 1').board));
  assert.ok(!insufficientMaterial(from('4k3/8/8/8/8/8/P7/4K3 w - - 0 1').board));
  assert.ok(!insufficientMaterial(from('4k3/8/8/8/8/8/8/R3K3 w - - 0 1').board));
  // taking the last piece ends the game at once
  const g = line(['e1d1'], '4k3/8/8/8/8/8/8/3qK3 w - - 0 1');
  assert.deepEqual(g.over, { draw: true, reason: 'material' });
});

test('play() leaves the old game as it was (take-back keeps snapshots) and sameMove compares moves', () => {
  const g0 = newGame();
  const copy = JSON.stringify(g0);
  const m = moveFromText(g0.pos, 'e2e4');
  const g1 = play(g0, m);
  assert.equal(JSON.stringify(g0), copy);
  assert.equal(g1.pos.turn, BLACK);
  assert.ok(sameMove(m, { from: sq('e2'), to: sq('e4'), promo: 0 }));
  assert.ok(!sameMove(m, { from: sq('e2'), to: sq('e3') }));
  assert.ok(!sameMove({ from: 8, to: 0, promo: QUEEN }, { from: 8, to: 0, promo: KNIGHT }));
});

test('200 seeded games with random moves all end, each in a mate or a draw', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const rand = mulberry32(seed);
    let g = newGame();
    let plies = 0;
    while (!g.over) {
      const moves = legalMoves(g.pos);
      g = play(g, moves[Math.floor(rand() * moves.length)]);
      plies++;
      assert.ok(plies < 6000, `seed ${seed} goes on and on`);
    }
    assert.ok(g.over.winner || g.over.draw);
    seen.add(g.over.reason);
  }
  // random games reach every ending
  for (const r of ['mate', 'stalemate', 'repeat', 'fifty', 'material']) assert.ok(seen.has(r), `no game ended by ${r}`);
});


// ---------- Cortibo: the move list and a kept game ----------

test('san: pawn moves and captures, pieces, castling, promotion, check and mate, in English and Dutch letters', () => {
  const r = replay(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6', 'd7c6', 'e1g1']);
  assert.deepEqual(r.played.map((m, i) => san(r.positions[i], m)), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O']);
  assert.deepEqual(r.played.map((m, i) => san(r.positions[i], m, 'nl')), ['e4', 'e5', 'Pf3', 'Pc6', 'Lb5', 'a6', 'Lxc6', 'dxc6', 'O-O']);
  // queen side castling, promotion with check, a capture that promotes, en passant
  const p = from('r3k2r/1P6/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(san(p, moveFromText(p, 'e1c1')), 'O-O-O');
  assert.equal(san(p, moveFromText(p, 'b7a8q')), 'bxa8=Q+');
  assert.equal(san(p, moveFromText(p, 'b7b8n'), 'nl'), 'b8=P');
  const ep = from('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  assert.equal(san(ep, moveFromText(ep, 'e5d6')), 'exd6');
  // the fool's mate
  const fool = replay(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.equal(san(fool.positions[3], fool.played[3]), 'Qh4#');
  assert.equal(san(fool.positions[3], fool.played[3], 'nl'), 'Dh4#');
});

test('san tells two pieces of a kind apart by file, else by rank, else by both', () => {
  const files = from('4k3/8/8/8/8/8/8/R4RK1 w - - 0 1');
  assert.equal(san(files, moveFromText(files, 'a1d1')), 'Rad1');
  const ranks = from('4k3/8/8/8/R7/8/8/R3K3 w - - 0 1');
  assert.equal(san(ranks, moveFromText(ranks, 'a1a2')), 'R1a2');
  const both = from('1k6/8/8/8/8/2Q1Q3/8/2Q1K3 w - - 0 1');
  assert.equal(san(both, moveFromText(both, 'c3d2')), 'Qc3d2');
  const knights = from('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1');
  assert.equal(san(knights, moveFromText(knights, 'b1d2')), 'Nbd2');
});

test('replay: a kept game comes back from its moves; a move that is not legal, or an odd value, gives null', () => {
  const r = replay(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7']);
  assert.equal(r.played.length, 7);
  assert.equal(r.positions.length, 8);
  assert.deepEqual(r.game.over, { winner: WHITE, reason: 'mate' });
  assert.equal(replay([]).positions.length, 1);
  assert.equal(replay(['e2e5']), null);
  assert.equal(replay(['e2e4', 'e2e4']), null);
  assert.equal(replay('e2e4'), null);
  assert.equal(replay([42]), null);
  assert.equal(replay(Array(1300).fill('e2e4')), null);
  // a move after the end is refused
  assert.equal(replay(['f2f3', 'e7e5', 'g2g4', 'd8h4', 'a2a3']), null);
  // a promotion needs its piece: 'a7a8' alone means the queen
  const g = replay(['a2a4', 'b7b5', 'a4b5', 'a7a6', 'b5a6', 'c8b7', 'a6b7', 'b8c6', 'b7a8n']);
  assert.ok(g);
  assert.equal(g.game.pos.board[sq('a8')], KNIGHT);
});

// ---------- the computer ----------

test('three levels for grown-ups: Makkelijk 2 plies with noise, Normaal 4, Sterk deepens to its budget; each within its time', () => {
  assert.deepEqual(LEVELS, ['makkelijk', 'normaal', 'sterk']);
  assert.deepEqual(LABELS, { makkelijk: 'Makkelijk', normaal: 'Normaal', sterk: 'Sterk' });
  assert.equal(SEARCH.makkelijk.depth, 2);
  assert.ok(SEARCH.makkelijk.noise >= 40, 'Makkelijk errs now and then');
  assert.equal(SEARCH.normaal.depth, 4);
  assert.ok(SEARCH.sterk.depth >= 12 && SEARCH.sterk.nodes > SEARCH.normaal.nodes);
  for (const l of LEVELS) assert.ok(SEARCH[l].ms > 0 && SEARCH[l].ms <= 3000, l);
  assert.ok(PAGE_NODES < SEARCH.normaal.nodes && PAGE_MS <= 1000);
});

test('the computer answers within its budget at every level, in the opening and in a busy middle game', () => {
  const fens = [START_FEN, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'];
  for (const level of LEVELS) {
    for (const fen of fens) {
      clearTable();
      const t0 = performance.now();
      const r = analyse(from(fen), level, mulberry32(1), { plies: 20 });
      const took = performance.now() - t0;
      assert.ok(legalMoves(from(fen)).some((x) => sameMove(x, r.move)), level);
      // its time limit plus one slice between two clock checks
      assert.ok(took < SEARCH[level].ms + 400, `${level} took ${Math.round(took)} ms (limit ${SEARCH[level].ms})`);
      assert.ok(r.nodes <= SEARCH[level].nodes + 1, level);
      assert.ok(r.depth >= Math.min(2, SEARCH[level].depth), `${level} finished depth ${r.depth}`);
    }
  }
  // Sterk looks deeper than Normaal in the same time
  clearTable();
  const deep = analyse(from(fens[0]), 'sterk', mulberry32(1), { plies: 20 });
  assert.ok(deep.depth >= 5, `Sterk reached only depth ${deep.depth}`);
});

test('the time limit and the budget each stop a search, also on the page budget', () => {
  const t0 = performance.now();
  const r = analyse(from(START_FEN), 'sterk', mulberry32(1), { nodes: 1e9, ms: 150 });
  assert.ok(performance.now() - t0 < 600, `took ${Math.round(performance.now() - t0)} ms`);
  assert.ok(r.move);
  const page = analyse(from(START_FEN), 'sterk', mulberry32(1), { nodes: PAGE_NODES, ms: 60000 });
  assert.ok(page.nodes <= PAGE_NODES + 1);
});

test('every level plays only legal moves, also in odd positions, and returns null without a move', () => {
  const fens = [START_FEN, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', '1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1'];
  for (const fen of fens) {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 2; seed++) {
        const m = chooseMove(from(fen), level, mulberry32(seed), { nodes: 6000 });
        assert.ok(legalMoves(from(fen)).some((x) => sameMove(x, m)), `${level} ${fen}`);
      }
    }
  }
  assert.equal(chooseMove(from('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'sterk', mulberry32(1)), null);
  // one legal move (out of check): played at once
  const r = analyse(from('7k/8/5Q1K/8/8/8/8/8 b - - 0 1'), 'sterk', mulberry32(1));
  assert.equal(moveText(r.move), 'h8g8');
  assert.equal(r.nodes, 0);
});

test('every level finds a mate in one; Normaal and Sterk find a mate in two', () => {
  const ones = [
    ['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8'],
    ['r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'f3f7'],
    ['rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 1', 'd8h4'],
  ];
  for (const [fen, want] of ones) {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 3; seed++) assert.equal(moveText(chooseMove(from(fen), level, mulberry32(seed))), want, `${level} ${fen}`);
    }
  }
  // mate in two: 1. Re8+ Rxe8 2. Rxe8#
  for (const level of ['normaal', 'sterk']) {
    let g = newGame('2r3k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1');
    const rand = mulberry32(5);
    for (let ply = 0; ply < 3 && !g.over; ply++) g = play(g, chooseMove(g.pos, g.pos.turn === WHITE ? level : 'sterk', rand));
    assert.deepEqual(g.over, { winner: WHITE, reason: 'mate' }, `${level} missed the mate in two`);
  }
});

test('Normaal and Sterk take a free queen and do not leave their own queen to be taken', () => {
  const free = '4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1';
  for (const level of ['normaal', 'sterk']) assert.equal(moveText(chooseMove(from(free), level, mulberry32(1))), 'd2d5');
  const hanging = '4k3/8/8/4p3/3Q4/8/8/4K3 w - - 0 1';
  for (const level of ['normaal', 'sterk']) {
    for (let seed = 1; seed <= 3; seed++) {
      const m = chooseMove(from(hanging), level, mulberry32(seed));
      const after = applyMove(from(hanging), m);
      const lost = legalMoves(after).some((r) => r.captured === QUEEN);
      assert.ok(!lost || moveText(m) === 'd4e5', `${level} leaves the queen: ${moveText(m)}`);
    }
  }
});

test('Makkelijk errs like a beginner, not like a die: it varies its moves, but never gives away its queen for nothing', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 20; seed++) seen.add(moveText(chooseMove(from(START_FEN), 'makkelijk', mulberry32(seed), { plies: 0 })));
  assert.ok(seen.size >= 4, `only ${seen.size} different first moves`);
  const hanging = '4k3/8/8/4p3/3Q4/8/8/4K3 w - - 0 1';
  for (let seed = 1; seed <= 20; seed++) {
    const m = chooseMove(from(hanging), 'makkelijk', mulberry32(seed));
    const lost = legalMoves(applyMove(from(hanging), m)).some((r) => r.captured === QUEEN);
    assert.ok(!lost || moveText(m) === 'd4e5', `Makkelijk left its queen: ${moveText(m)}`);
  }
});

/** A whole game between two levels (short time limits), from a seed; returns the outcome. */
function match(white, black, seed, ms) {
  let g = newGame();
  const positions = [g.pos];
  const rand = mulberry32(seed);
  for (let plies = 0; !g.over && plies < 400; plies++) {
    const level = g.pos.turn === WHITE ? white : black;
    const m = chooseMove(g.pos, level, rand, { history: positions.slice(0, -1), plies, ms: ms[level], nodes: SEARCH[level].nodes });
    assert.ok(legalMoves(g.pos).some((x) => sameMove(x, m)));
    g = play(g, m);
    positions.push(g.pos);
  }
  return g.over;
}

test('Normaal beats Makkelijk, with either colour, and the games end', () => {
  for (let seed = 1; seed <= 2; seed++) {
    const o = match(seed % 2 ? 'normaal' : 'makkelijk', seed % 2 ? 'makkelijk' : 'normaal', seed, { normaal: 300, makkelijk: 150 });
    assert.ok(o, `game ${seed} did not end`);
    assert.equal(o.winner, seed % 2 ? WHITE : BLACK, `Normaal did not win game ${seed}: ${JSON.stringify(o)}`);
  }
});

test('the evaluation counts material, the bishop pair and passed pawns, and pushes a lone king to the edge', () => {
  assert.equal(evaluate(from(START_FEN).board, WHITE), 0);
  assert.ok(evaluate(from('4k3/8/8/8/8/8/8/3QK3 w - - 0 1').board, WHITE) > 800);
  assert.ok(evaluate(from('4k3/8/8/8/8/8/8/3QK3 w - - 0 1').board, BLACK) < -800);
  const edge = evaluate(from('7k/8/8/8/8/8/8/3QK3 w - - 0 1').board, WHITE);
  const centre = evaluate(from('8/8/8/4k3/8/8/8/3QK3 w - - 0 1').board, WHITE);
  assert.ok(edge > centre);
  // a passed pawn far up is worth more than one at home; a blocked one by a pawn ahead on its file is not passed
  assert.ok(evaluate(from('4k3/8/1P6/8/8/8/8/4K3 w - - 0 1').board, WHITE) > evaluate(from('4k3/8/8/8/8/8/1P6/4K3 w - - 0 1').board, WHITE));
  assert.ok(evaluate(from('4k3/1p6/8/8/8/8/1P6/4K3 w - - 0 1').board, WHITE) < 30);
  // mirrored positions are worth the same to each side
  assert.equal(evaluate(from('r3k2r/pp3ppp/2n5/3p4/3P4/2N5/PP3PPP/R3K2R w - - 0 1').board, WHITE), 0);
});

test('Sterk mates with king and queen, and with king and rook, against a lone king', () => {
  for (const fen of ['8/8/8/4k3/8/8/8/3QK3 w - - 0 1', '8/8/8/4k3/8/8/8/R3K3 w - - 0 1']) {
    let g = newGame(fen);
    const positions = [g.pos];
    const rand = mulberry32(3);
    for (let ply = 0; ply < 120 && !g.over; ply++) {
      const m = g.pos.turn === WHITE ? chooseMove(g.pos, 'sterk', rand, { history: positions.slice(0, -1), ms: 400 }) : chooseMove(g.pos, 'normaal', rand, { ms: 100 });
      g = play(g, m);
      positions.push(g.pos);
    }
    assert.deepEqual(g.over, { winner: WHITE, reason: 'mate' }, fen);
  }
});

test('a move back into an earlier position counts as a draw: the side that is better avoids it, the side that is worse takes it', () => {
  // white is a queen up and has shuffled: it does not repeat
  let g = line(['d1d2', 'h8g8', 'd2d1', 'g8h8', 'd1d2', 'h8g8', 'd2d1', 'g8h8'], '7k/8/8/8/8/8/8/3QK3 w - - 0 1');
  const positions = replay(['d1d2', 'h8g8', 'd2d1', 'g8h8', 'd1d2', 'h8g8', 'd2d1', 'g8h8'], '7k/8/8/8/8/8/8/3QK3 w - - 0 1').positions;
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 3; seed++) {
      const m = chooseMove(g.pos, level, mulberry32(seed), { history: positions.slice(0, -1) });
      assert.notEqual(play(g, m).over?.reason, 'repeat', level);
    }
  }
  // the keys of the search: the same position gives the same key, another side to move another
  const a = hashOf(workCopy(from(START_FEN)));
  const b = hashOf(workCopy(line(['g1f3', 'g8f6', 'f3g1', 'f6g8']).pos));
  assert.deepEqual([a.lo, a.hi], [b.lo, b.hi]);
  const c = hashOf(workCopy(from(START_FEN.replace(' w ', ' b '))));
  assert.notDeepEqual([a.lo, a.hi], [c.lo, c.hi]);
});

test('the keys kept move by move match the keys worked out from scratch (castling, en passant, promotion, captures)', () => {
  let checked = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const rand = mulberry32(seed);
    let g = newGame(seed % 2 ? 'r3k2r/1P4p1/8/3pP3/8/8/6P1/R3K2R w KQkq d6 0 1' : START_FEN);
    for (let ply = 0; ply < 40 && !g.over; ply++) {
      for (const m of legalMoves(g.pos)) {
        const want = hashOf(workCopy(applyMove(g.pos, m)));
        assert.deepEqual(keyAfter(g.pos, m), { lo: want.lo, hi: want.hi }, `${moveText(m)} in ${toFen(g.pos)}`);
        checked++;
      }
      const moves = legalMoves(g.pos);
      g = play(g, moves[Math.floor(rand() * moves.length)]);
    }
  }
  assert.ok(checked > 10000, String(checked));
});


test('a mate on the hundredth half-move counts as a mate in the search, not as the fifty-move draw', () => {
  // white mates with Ra8# as the 100th quiet half-move; the computer must still see it as a mate
  for (const level of LEVELS) {
    const r = analyse(from('6k1/5ppp/8/8/8/8/8/R5K1 w - - 99 120'), level, mulberry32(1), { plies: 200 });
    assert.equal(moveText(r.move), 'a1a8', level);
    assert.ok(r.score > MATE - 1000, `${level}: ${r.score}`);
  }
});

test('noteGame keeps the table while the game grows and forgets it after an undo', () => {
  clearTable();
  noteGame(['e2e4']);
  const fen = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
  const cold = analyse(from(fen), 'normaal', mulberry32(1), { noise: 0, plies: 20, ms: 60000 }).nodes;
  noteGame(['e2e4', 'e7e5']);
  const warm = analyse(from(fen), 'normaal', mulberry32(1), { noise: 0, plies: 20, ms: 60000 }).nodes;
  assert.ok(warm < cold, `a warm table saves work: ${warm} vs ${cold}`);
  noteGame(['d2d4']);
  const again = analyse(from(fen), 'normaal', mulberry32(1), { noise: 0, plies: 20, ms: 60000 }).nodes;
  assert.equal(again, cold, 'after an undo the table starts empty');
});

test('the hint is what Normaal plays, without noise: it takes a hanging queen and finds a mate in one', () => {
  assert.equal(moveText(hintMove(from('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1'), mulberry32(1))), 'd2d5');
  assert.equal(moveText(hintMove(from('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'), mulberry32(1))), 'a1a8');
  assert.ok(MATE > 10000);
});

test('seedOf: the same game and ply give the same seed, another ply another', () => {
  assert.equal(seedOf('abc123', 4), seedOf('abc123', 4));
  assert.notEqual(seedOf('abc123', 4), seedOf('abc123', 5));
  assert.notEqual(seedOf('abc123', 4), seedOf('abc124', 4));
});

test('the worker answers a job with a legal move (also a hint), and an error for a bad job', async () => {
  const sent = [];
  globalThis.self = { postMessage: (m) => sent.push(m) };
  await import('../../public/js/klassiek/schaak-worker.js');
  self.onmessage({ data: { id: 1, moves: ['e2e4'], level: 'makkelijk', seed: 3 } });
  assert.equal(sent[0].id, 1);
  assert.equal(sent[0].ok, true);
  const after = replay(['e2e4']).game.pos;
  assert.ok(legalMoves(after).some((m) => sameMove(m, sent[0].move)));
  self.onmessage({ data: { id: 2, moves: ['f2f3', 'e7e5', 'g2g4'], level: 'sterk', seed: 1, hint: true } });
  assert.equal(moveText({ ...sent[1].move }), 'd8h4');
  self.onmessage({ data: { id: 3, moves: ['e2e5'], level: 'sterk', seed: 1 } });
  assert.equal(sent[2].ok, false);
  self.onmessage({ data: null });
  assert.equal(sent[3].ok, false);
  delete globalThis.self;
});

// ---------- the pieces, the page and the platform ----------

test('the pieces: six of our own drawings, each a body and one foot, white and black', () => {
  assert.deepEqual(Object.keys(SHAPES).map(Number).sort(), [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING].sort());
  for (const k of [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING]) {
    assert.match(SHAPES[k], /class="pb"/, String(k));
    assert.doesNotMatch(SHAPES[k], /<script|href|xlink/i);
    assert.match(pieceSvg(k, WHITE), /^<svg class="sk-pc sk-white" viewBox="0 0 100 100"/);
    assert.match(pieceSvg(k, BLACK), /sk-black/);
  }
});

test("the flag 'schaak' is 'preview': previews and localhost, never cortibo.nl or the store apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.schaak, 'preview');
  assert.equal(flagOn(cfg, 'schaak', 'schaak.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'schaak', 'localhost'), true);
  for (const h of ['cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'schaak', h), false, h);
  assert.equal(appConfig(cfg).platform.flags.schaak, 'off');
  assert.equal(appConfig(cfg, { testFlags: true }).platform.flags.schaak, 'on');
  assert.match(cfg.platform.flags._comment, /schaak \(Mark, 24 Dec 2026/);
});

test('the page, its tile in Bordspellen, offline, the mark, the colour, the how-to, English and the licence', () => {
  const app = read('public/js/klassiek/schaak-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'schaak', archive: false \}\)/);
  assert.match(app, /new Worker\(new URL\('\.\/schaak-worker\.js', import\.meta\.url\), \{ type: 'module' \}\)/);
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="bordspellen"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="schaak" data-flag="schaak" hidden>/);
  assert.match(home, /id="tileSchaak" href="\/klassiek\/schaak\/\?nieuw=1"/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/schaak/', '/js/klassiek/schaak.js', '/js/klassiek/schaak-ai.js', '/js/klassiek/schaak-worker.js', '/js/klassiek/schaak-pieces.js', '/js/klassiek/schaak-app.js', '/js/klassiek/think.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="schaak" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="schaak"\] \{ --accent: var\(--z-chess\);/);
  assert.match(read('public/licenses.txt'), /Schaak's rules and computer player[\s\S]*web\/games\/schaak\/[\s\S]*MIT License/);
  for (const f of ['schaak.js', 'schaak-ai.js', 'schaak-worker.js']) assert.match(read(`public/js/klassiek/${f}`), /Bazibo[\s\S]{0,120}MIT/, f);
  assert.equal(HOWTO.schaak.nl.length, 3);
  assert.match(HOWTO.schaak.nl.join(' '), /Schaakmat/);
  assert.match(HOWTO.schaak.nl.join(' '), /pat/);
  const page = read('public/klassiek/schaak/index.html');
  assert.match(page, /<div class="kl" id="app" data-game="schaak">/);
  // every fixed Dutch text of the page has its English
  for (const t of ['Schaak', 'Schaak · Cortibo', 'Speel als', 'Wit', 'Zwart', 'Draai bord', 'Zetten', 'Kies een stuk', 'Schaak heeft JavaScript nodig.', 'Schaak tegen de computer.']) assert.ok(EN[t], t);
  const board = /aria-label="(Schaakbord[^"]+)"/.exec(page)[1];
  assert.ok(EN[board], 'the board\'s name');
});

test('the store listing names only the games the build shows: a preview game such as Schaak is not one of them', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.notEqual(cfg.platform.flags.schaak, 'on');
  // the listing check counts the home's tiles whose flag is 'on' (tests/unit/store-listing.test.mjs)
  assert.match(read('tests/unit/store-listing.test.mjs'), /cfg\.platform\.flags\[g\.flag\] === 'on'/);
  for (const f of ['store/listing-nl.md', 'store/listing-en.md']) assert.doesNotMatch(read(f), /Schaak:|Chess:/, f);
});
