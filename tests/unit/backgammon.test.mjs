// Backgammon (flag 'backgammon', 'preview'; Mark, 24 Dec 2026): the standard rules first (dice orders, doubles four
// times, closed points, a hit to the bar and in from the bar first, both dice when they can be played else the larger,
// bearing off with the higher-die rule, a gammon counts two and a backgammon three, the doubling cube and the Crawford
// rule), checked against a plain reference that tries every order of the dice without any shortcut; then the computer
// at three levels within its budget, its cube decisions, the worker, and the game's place in the platform (flag, tile,
// offline, store listing). The standard rules in Cortibo's own code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  YOU, CPU, BAR, OFF, CHECKERS, newPosition, clonePos, pips, allHome, diceOf, target, doStep, undoStep, maxUse,
  turnRule, diceLeft, afterSteps, nextSteps, legalPlays, keyOf, result, validPosition, throwDie, playText,
  CUBE_MAX, newCube, mayDouble, takeDouble, gameValue, dropResult, crawfordAfter, keptCrawford, validCube,
} from '../../public/js/klassiek/backgammon.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/**
 * A position from two maps in each side's own numbering ({ 6: 5, 8: 3, bar: 1 }); what is not placed is borne off.
 */
function at(you, cpu = { 6: 5, 8: 3, 13: 5, 24: 2 }) {
  const side = (m) => {
    const a = new Array(26).fill(0);
    for (const [k, n] of Object.entries(m)) a[k === 'bar' ? BAR : Number(k)] = n;
    a[OFF] = CHECKERS - a.reduce((x, y) => x + y, 0);
    return a;
  };
  const pos = { s: [side(you), side(cpu)] };
  assert.ok(validPosition(pos), 'a valid test position');
  return pos;
}
const plays = (pos, roll, side = YOU) => legalPlays(pos, side, roll).map((p) => playText(p.steps)).sort();
const firstSteps = (pos, roll, side = YOU) => nextSteps(pos, side, roll).map((s) => `${s.from}/${s.to}:${s.die}`).sort();

// ---------- a plain reference: every order of the dice, every checker, no shortcuts ----------

function refTarget(me, op, from, d) {
  if (me[from] === 0) return -1;
  if (me[25] > 0 && from !== 25) return -1;
  const to = from - d;
  if (to > 0) return op[25 - to] > 1 ? -1 : to;
  if (from === 25) return -1;
  if (me.slice(7, 26).some((n) => n > 0)) return -1;
  if (to === 0) return 0;
  return me.slice(from + 1, 7).some((n) => n > 0) ? -1 : 0;
}
function refApply(me, op, from, to) {
  const m = me.slice();
  const o = op.slice();
  m[from] -= 1;
  if (to === 0) m[0] += 1;
  else {
    m[to] += 1;
    if (o[25 - to] === 1) { o[25 - to] = 0; o[25] += 1; }
  }
  return [m, o];
}
/** The keys of the positions a roll can end in, by the book: the most dice, else the larger die. */
function refPlays(pos, side, roll) {
  const leaves = [];
  const rec = (me, op, rem, used) => {
    let any = false;
    const tried = new Set();
    for (let i = 0; i < rem.length; i++) {
      if (tried.has(rem[i])) continue;
      tried.add(rem[i]);
      for (let from = 1; from <= 25; from++) {
        const to = refTarget(me, op, from, rem[i]);
        if (to < 0) continue;
        any = true;
        const [m, o] = refApply(me, op, from, to);
        rec(m, o, rem.filter((_, j) => j !== i), used.concat(rem[i]));
      }
    }
    if (!any) leaves.push({ used, me, op });
  };
  const dice = roll[0] === roll[1] ? [roll[0], roll[0], roll[0], roll[0]] : roll.slice();
  rec(pos.s[side], pos.s[1 - side], dice, []);
  const max = Math.max(...leaves.map((l) => l.used.length));
  let ok = leaves.filter((l) => l.used.length === max);
  if (max === 1 && roll[0] !== roll[1]) {
    const big = Math.max(...roll);
    if (ok.some((l) => l.used[0] === big)) ok = ok.filter((l) => l.used[0] === big);
  }
  return { max, keys: new Set(ok.map((l) => keyOf(l.me, l.op))) };
}

/** Every full turn reachable step by step through nextSteps (as the page plays it): the keys of where they end. */
function stepwise(pos, side, roll) {
  const rule = turnRule(pos, side, roll);
  const keys = new Set();
  const lengths = new Set();
  const rec = (taken) => {
    const next = nextSteps(pos, side, roll, taken, rule);
    if (!next.length) {
      const end = afterSteps(pos, side, taken);
      keys.add(keyOf(end.s[side], end.s[1 - side]));
      lengths.add(taken.length);
      return;
    }
    for (const s of next) rec(taken.concat(s));
  };
  rec([]);
  return { keys, lengths, rule };
}

/** Positions from seeded random games, both sides to move, for the checks against the reference. */
function samplePositions(n, seed = 7) {
  const rng = makeRng(seed);
  const out = [];
  while (out.length < n) {
    let pos = newPosition();
    let side = rng.int(2);
    for (let t = 0; t < 400 && !result(pos) && out.length < n; t++) {
      const roll = [throwDie(rng), throwDie(rng)];
      if (rng.int(3) === 0) out.push({ pos: clonePos(pos), side, roll });
      const list = legalPlays(pos, side, roll);
      const p = list[rng.int(list.length)];
      if (p.steps.length) pos = { s: side === YOU ? [p.me, p.op] : [p.op, p.me] };
      side = 1 - side;
    }
  }
  return out;
}

// ---------- the board ----------

test('the start: fifteen checkers a side (2 on 24, 5 on 13, 3 on 8, 5 on 6), 167 pips each, none home yet', () => {
  const pos = newPosition();
  for (const side of [YOU, CPU]) {
    const a = pos.s[side];
    assert.equal(a.reduce((x, y) => x + y, 0), CHECKERS);
    assert.deepEqual([a[24], a[13], a[8], a[6], a[BAR], a[OFF]], [2, 5, 3, 5, 0, 0]);
    assert.equal(pips(a), 167);
    assert.equal(allHome(a), false);
  }
  // the other side's 24 point is our 1 point: no point holds both colours
  assert.ok(validPosition(pos));
  assert.equal(result(pos), null);
});

test('a checker moves its die\'s number of points; a point with two or more of the other colour is closed', () => {
  const pos = newPosition();
  const me = pos.s[YOU];
  const op = pos.s[CPU];
  assert.equal(target(me, op, 13, 5), 8);
  assert.equal(target(me, op, 8, 2), 6);
  // our 1 point is their 24 (two checkers): closed; our 12 is their 13 (five): closed
  assert.equal(target(me, op, 6, 5), -1);
  assert.equal(target(me, op, 24, 5), -1); // our 19 is their 6 (five checkers)
  assert.equal(target(me, op, 24, 3), 21);
  assert.equal(target(me, op, 13, 1), -1);
  assert.equal(target(me, op, 24, 6), 18);
  // a point without a checker of ours moves nothing; a die must be 1 to 6
  assert.equal(target(me, op, 20, 3), -1);
  assert.equal(target(me, op, 13, 0), -1);
  assert.equal(target(me, op, 13, 7), -1);
});

test('a single checker (a blot) is hit: it goes to the bar; taking the step back puts it back', () => {
  const pos = at({ 13: 2, 6: 13 }, { 17: 1, 6: 14 }); // their 17 is our 8
  const me = pos.s[YOU];
  const op = pos.s[CPU];
  const before = clonePos(pos);
  const s = doStep(me, op, 13, 5);
  assert.deepEqual(s, { from: 13, to: 8, die: 5, hit: true });
  assert.equal(op[17], 0);
  assert.equal(op[BAR], 1);
  assert.equal(pips(op), pips(before.s[CPU]) - 17 + 25);
  undoStep(me, op, s);
  assert.deepEqual(pos, before);
});

test('a checker on the bar must come in first, on the other side\'s home; nothing else moves until it is in', () => {
  // ours on the bar; their 6 point (our 19) closed: a 6 cannot bring it in, a 5 can (our 20)
  const pos = at({ bar: 1, 13: 5, 6: 9 }, { 6: 2, 8: 13 });
  assert.equal(target(pos.s[YOU], pos.s[CPU], 13, 5), -1);
  assert.equal(target(pos.s[YOU], pos.s[CPU], BAR, 6), -1);
  assert.equal(target(pos.s[YOU], pos.s[CPU], BAR, 5), 20);
  assert.deepEqual(firstSteps(pos, [6, 5]), ['25/20:5']);
  // once in, the 6 is free for any checker
  const all = legalPlays(pos, YOU, [6, 5]);
  assert.ok(all.length > 1);
  for (const p of all) {
    assert.equal(p.steps.length, 2);
    assert.deepEqual([p.steps[0].from, p.steps[0].die], [BAR, 5]);
  }
});

test('a closed home board: a checker on the bar cannot come in, the roll is lost', () => {
  const pos = at({ bar: 1, 13: 14 }, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 3, 8: 2 });
  for (const roll of [[6, 5], [1, 1], [4, 2]]) {
    assert.equal(turnRule(pos, YOU, roll).max, 0, String(roll));
    assert.deepEqual(nextSteps(pos, YOU, roll), []);
    const list = legalPlays(pos, YOU, roll);
    assert.equal(list.length, 1);
    assert.deepEqual(list[0].steps, []);
  }
});

test('two on the bar: a double brings both in and plays on; when only one can come in, the rest of the roll is lost', () => {
  const open = at({ bar: 2, 13: 13 }, { 6: 10, 8: 5 });
  const list = legalPlays(open, YOU, [3, 3]);
  assert.ok(list.length > 0);
  for (const p of list) {
    assert.equal(p.steps.length, 4);
    assert.deepEqual(p.steps.slice(0, 2).map((s) => s.from), [BAR, BAR]);
  }
  // their 1..5 points closed (our 20..24): only a 6 comes in; with 6-4 one checker comes in and the 4 is lost
  const shut = at({ bar: 2, 13: 13 }, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 8: 5 });
  assert.equal(turnRule(shut, YOU, [6, 4]).max, 1);
  assert.deepEqual(plays(shut, [6, 4]), ['bar/19']);
});

test('both dice when they can be played, in whichever order makes that possible', () => {
  // one checker on our 10, the rest on our 1; their checkers close our 4: the 6 first is blocked, the 3 first works
  const pos = at({ 10: 1, 1: 14 }, { 21: 2, 6: 13 });
  assert.deepEqual(firstSteps(pos, [6, 3]), ['10/7:3']);
  assert.deepEqual(plays(pos, [6, 3]), ['10/7/1']);
  assert.equal(turnRule(pos, YOU, [6, 3]).max, 2);
});

test('only one die of two can be played: it must be the larger when that one can be; else the smaller', () => {
  // our 20 and fourteen on our 1; their checkers close our 10: 20/14 and 20/16 each leave no second step
  const either = at({ 20: 1, 1: 14 }, { 15: 2, 6: 13 });
  assert.deepEqual(turnRule(either, YOU, [6, 4]), { dice: [6, 4], max: 1, larger: 6 });
  assert.deepEqual(plays(either, [6, 4]), ['20/14']);
  assert.deepEqual(firstSteps(either, [4, 6]), ['20/14:6']);
  // our 14 closed too: the 6 cannot be played at all, so the 4 it is
  const small = at({ 20: 1, 1: 14 }, { 15: 2, 11: 2, 6: 11 });
  assert.deepEqual(turnRule(small, YOU, [6, 4]), { dice: [6, 4], max: 1, larger: 0 });
  assert.deepEqual(plays(small, [6, 4]), ['20/16']);
});

test('a double is played four times, as far as it can be', () => {
  const start = newPosition();
  const sixes = legalPlays(start, YOU, [6, 6]);
  assert.equal(turnRule(start, YOU, [6, 6]).max, 4);
  for (const p of sixes) assert.equal(p.steps.length, 4);
  assert.ok(sixes.some((p) => playText(p.steps) === '24/18 24/18 13/7 13/7'));
  // a lone checker on our 10 with the rest home on our 1 and our 4 closed: 3-3 plays 10/7 only, then nothing
  const stuck = at({ 10: 1, 1: 14 }, { 21: 2, 6: 13 });
  assert.equal(turnRule(stuck, YOU, [3, 3]).max, 1);
  assert.deepEqual(plays(stuck, [3, 3]), ['10/7']);
});

test('bearing off: only with all fifteen home; a die takes off from its own point', () => {
  const home = at({ 6: 2, 5: 3, 3: 4, 1: 6 }, { 6: 15 });
  assert.equal(allHome(home.s[YOU]), true);
  assert.equal(target(home.s[YOU], home.s[CPU], 6, 6), OFF);
  assert.equal(target(home.s[YOU], home.s[CPU], 5, 5), OFF);
  // one checker still outside: no bearing off, not even with an exact die
  const out = at({ 7: 1, 6: 2, 5: 3, 3: 4, 1: 5 }, { 6: 15 });
  assert.equal(target(out.s[YOU], out.s[CPU], 6, 6), -1);
  // that checker comes home with the first die, then the second may bear off
  const in7 = nextSteps(out, YOU, [1, 6]).find((s) => s.from === 7 && s.die === 1);
  assert.ok(in7);
  assert.ok(nextSteps(out, YOU, [1, 6], [in7]).some((s) => s.from === 6 && s.to === OFF && s.die === 6));
  // 7/6/off and 7/1/off end in the same position: one play
});

test('bearing off with a higher die: from the highest point only; with a checker higher, the die must move inside', () => {
  const low = at({ 4: 2, 2: 3, 1: 1 }, { 6: 15 });
  // a 6 with nothing above the 4: off from the 4, not from the 2
  assert.equal(target(low.s[YOU], low.s[CPU], 4, 6), OFF);
  assert.equal(target(low.s[YOU], low.s[CPU], 2, 6), -1);
  assert.deepEqual(plays(low, [6, 5]), ['4/af 4/af']);
  // a 5 with a checker on the 6 and none on the 5: the 6 moves to the 1; the 4 may not be borne off with it
  const high = at({ 6: 1, 4: 2, 1: 2 }, { 6: 15 });
  assert.equal(target(high.s[YOU], high.s[CPU], 6, 5), 1);
  assert.equal(target(high.s[YOU], high.s[CPU], 4, 5), -1);
  // 5-1: 6/1 then the 1 from anywhere (off from the 1, or a step inside)
  for (const p of legalPlays(high, YOU, [5, 1])) assert.ok(p.steps.some((s) => s.from === 6 && s.die === 5), playText(p.steps));
});

test('one checker can bear off with both dice: 8/3 then 3/off; a hit during the bear-off stops it until home again', () => {
  const pos = at({ 8: 1, 2: 3 }, { 6: 15 });
  assert.ok(plays(pos, [5, 3]).includes('8/3/af'));
  // our blot on the 2 is hit (their 23): back to the bar, and bearing off waits until it is home
  const hit = at({ 6: 2, 2: 1 }, { 24: 1, 6: 14 });
  const s = doStep(hit.s[CPU], hit.s[YOU], 24, 1);
  assert.equal(s.hit, true);
  assert.equal(hit.s[YOU][BAR], 1);
  assert.equal(allHome(hit.s[YOU]), false);
  assert.equal(target(hit.s[YOU], hit.s[CPU], 6, 6), -1);
  for (const p of legalPlays(hit, YOU, [6, 5])) assert.equal(p.steps[0].from, BAR);
});

test('the end: fifteen off wins one point; a gammon (the loser bore off none) two; a backgammon three', () => {
  const single = at({}, { 6: 10 });
  assert.deepEqual(result(single), { winner: YOU, gammon: false, backgammon: false, points: 1 });
  // a gammon: none borne off, every checker out of the winner's home and off the bar
  const gammon = at({}, { 6: 10, 18: 5 });
  gammon.s[CPU][OFF] = 0;
  assert.deepEqual(result(gammon), { winner: YOU, gammon: true, backgammon: false, points: 2 });
  // a backgammon: none borne off and a checker still in the winner's home (the loser's 19 to 24) ...
  const inHome = at({}, { 6: 14, 19: 1 });
  inHome.s[CPU][OFF] = 0;
  assert.deepEqual(result(inHome), { winner: YOU, gammon: true, backgammon: true, points: 3 });
  // ... or on the bar
  const onBar = at({}, { 6: 14, bar: 1 });
  onBar.s[CPU][OFF] = 0;
  assert.equal(result(onBar).points, 3);
  // one checker borne off saves both, wherever the rest stand
  const saved = at({}, { 6: 10, 24: 4 });
  assert.equal(saved.s[CPU][OFF], 1);
  assert.deepEqual(result(saved), { winner: YOU, gammon: false, backgammon: false, points: 1 });
  const lost = at({ 6: 1 }, {});
  assert.deepEqual(result(lost), { winner: CPU, gammon: false, backgammon: false, points: 1 });
  // the computer's backgammon of you, from your side: your checker in its home is your 19..24
  const theirs = at({ 20: 1, 13: 14 }, {});
  theirs.s[YOU][OFF] = 0;
  assert.deepEqual(result(theirs), { winner: CPU, gammon: true, backgammon: true, points: 3 });
});

test('the doubling cube: 1 in the middle; either side may double then, after a take only the owner; at most 64', () => {
  const c = newCube();
  assert.deepEqual(c, { value: 1, owner: null });
  assert.ok(mayDouble(c, YOU) && mayDouble(c, CPU));
  const taken = takeDouble(c, CPU); // you doubled, the computer took
  assert.deepEqual(taken, { value: 2, owner: CPU });
  assert.equal(mayDouble(taken, YOU), false, 'the cube is the computer\'s: you may not double');
  assert.equal(mayDouble(taken, CPU), true, 'its owner may redouble');
  const back = takeDouble(taken, YOU);
  assert.deepEqual(back, { value: 4, owner: YOU });
  let cube = c;
  let side = YOU;
  while (mayDouble(cube, side)) {
    cube = takeDouble(cube, 1 - side);
    side = 1 - side;
  }
  assert.equal(cube.value, CUBE_MAX);
  assert.equal(CUBE_MAX, 64);
  assert.equal(mayDouble(cube, side), false);
  // the Crawford game: no double for anyone
  assert.equal(mayDouble(c, YOU, true), false);
  assert.equal(mayDouble({ value: 2, owner: YOU }, YOU, true), false);
});

test('the game\'s value: its points times the cube; a dropped double: the cube before the double, never a gammon', () => {
  const gammon = at({}, { 6: 10, 18: 5 });
  gammon.s[CPU][OFF] = 0;
  assert.equal(gameValue(result(gammon), { value: 4, owner: CPU }), 8);
  const bg = at({}, { 6: 14, bar: 1 });
  bg.s[CPU][OFF] = 0;
  assert.equal(gameValue(result(bg), { value: 2, owner: YOU }), 6);
  assert.equal(gameValue(result(at({}, { 6: 10 })), newCube()), 1);
  // the computer drops your double from 2 to 4: you win 2
  const drop = dropResult(YOU);
  assert.deepEqual(drop, { winner: YOU, gammon: false, backgammon: false, points: 1, drop: true });
  assert.equal(gameValue(drop, { value: 2, owner: YOU }), 2);
});

test('the Crawford rule: the game after a side first comes one point from the match is played without the cube', () => {
  // a match to five: 2-0 goes on as before; at 4-0 the next game is the Crawford game; after it, the cube is back
  assert.equal(crawfordAfter('no', [2, 0], 5), 'no');
  assert.equal(crawfordAfter('no', [4, 0], 5), 'now');
  assert.equal(crawfordAfter('no', [1, 4], 5), 'now');
  assert.equal(crawfordAfter('now', [4, 1], 5), 'done');
  assert.equal(crawfordAfter('now', [4, 3], 5), 'done');
  // once only: the other side coming to 4 later has no Crawford game
  assert.equal(crawfordAfter('done', [4, 4], 5), 'done');
  // a single game has none
  assert.equal(crawfordAfter('no', [0, 0], 1), 'no');
  // a kept cube is checked: a power of two up to 64, an owner from 2 on
  assert.ok(validCube({ value: 1, owner: null }) && validCube({ value: 64, owner: CPU }));
  for (const bad of [null, { value: 3, owner: YOU }, { value: 128, owner: YOU }, { value: 2, owner: null }, { value: 1, owner: YOU }, { value: 0, owner: null }, { value: 2, owner: 2 }]) assert.equal(validCube(bad), false, JSON.stringify(bad));
});

test('every legal play matches the reference that tries every order of the dice (400 positions from random games)', () => {
  for (const { pos, side, roll } of samplePositions(400)) {
    const ref = refPlays(pos, side, roll);
    const ours = legalPlays(pos, side, roll);
    const keys = new Set(ours.map((p) => keyOf(p.me, p.op)));
    assert.deepEqual([...keys].sort(), [...ref.keys].sort(), `${JSON.stringify(pos.s)} side ${side} roll ${roll}`);
    assert.equal(keys.size, ours.length, 'one play per resulting position');
    assert.equal(turnRule(pos, side, roll).max, ref.max);
    for (const p of ours) {
      assert.equal(p.steps.length, ref.max);
      // the steps really lead to the play's position
      const end = afterSteps(pos, side, p.steps);
      assert.equal(keyOf(end.s[side], end.s[1 - side]), keyOf(p.me, p.op));
    }
  }
});

test('step by step (as the page plays a turn) reaches exactly the legal plays, every one of the full length', () => {
  for (const { pos, side, roll } of samplePositions(150, 11)) {
    const ref = refPlays(pos, side, roll);
    const got = stepwise(pos, side, roll);
    assert.deepEqual([...got.keys].sort(), [...ref.keys].sort(), `${JSON.stringify(pos.s)} side ${side} roll ${roll}`);
    assert.deepEqual([...got.lengths], [ref.max]);
  }
});

test('maxUse, diceLeft and afterSteps: dice counted, an illegal step refused', () => {
  const start = newPosition();
  assert.equal(maxUse(start.s[YOU].slice(), start.s[CPU].slice(), [6, 5]), 2);
  assert.deepEqual(diceOf([4, 4]), [4, 4, 4, 4]);
  assert.deepEqual(diceLeft([4, 4], [{ die: 4 }]), [4, 4, 4]);
  assert.equal(diceLeft([6, 5], [{ die: 3 }]), null);
  assert.equal(afterSteps(start, YOU, [{ from: 6, to: 1, die: 5 }]), null); // our 1 is closed
  assert.ok(afterSteps(start, YOU, [{ from: 13, to: 8, die: 5 }]));
  // a step the page was not offered is not legal: nextSteps after a full turn offers nothing more
  const rule = turnRule(start, YOU, [3, 1]);
  assert.deepEqual(nextSteps(start, YOU, [3, 1], [{ from: 8, to: 5, die: 3, hit: false }, { from: 6, to: 5, die: 1, hit: false }], rule), []);
});

test('300 seeded random games all end, every checker kept, never two colours on one point', () => {
  const rng = makeRng('random-games');
  let gammons = 0;
  for (let g = 0; g < 300; g++) {
    let pos = newPosition();
    let side = g % 2;
    let turns = 0;
    while (!result(pos)) {
      const roll = [throwDie(rng), throwDie(rng)];
      const list = legalPlays(pos, side, roll);
      assert.ok(list.length >= 1);
      const p = list[rng.int(list.length)];
      if (p.steps.length) pos = { s: side === YOU ? [p.me, p.op] : [p.op, p.me] };
      assert.ok(validPosition(pos));
      side = 1 - side;
      turns += 1;
      assert.ok(turns < 2000, 'a game ends');
    }
    if (result(pos).gammon) gammons += 1;
  }
  // random play leaves many gammons, but not every game is one
  assert.ok(gammons > 10 && gammons < 290, `${gammons} gammons`);
});

test('the dice come from the game\'s random source: 1 to 6, each about a sixth of the time', () => {
  const rng = makeRng('dice');
  const count = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60000; i++) count[throwDie(rng)] += 1;
  assert.equal(count[0], 0);
  for (let d = 1; d <= 6; d++) assert.ok(Math.abs(count[d] - 10000) < 400, `${d}: ${count[d]}`);
  // the same seed, the same throws
  const a = makeRng('same');
  const b = makeRng('same');
  for (let i = 0; i < 50; i++) assert.equal(throwDie(a), throwDie(b));
});

test('a play as text: chained steps, a hit, the bar and bearing off; in Dutch and in English', () => {
  assert.equal(playText([{ from: 13, to: 8, die: 5, hit: false }, { from: 6, to: 5, die: 1, hit: true }]), '13/8 6/5*');
  assert.equal(playText([{ from: 13, to: 8, die: 5, hit: false }, { from: 8, to: 5, die: 3, hit: false }]), '13/8/5');
  assert.equal(playText([{ from: BAR, to: 22, die: 3, hit: true }, { from: 22, to: 16, die: 6, hit: false }]), 'bar/22*/16');
  assert.equal(playText([{ from: 4, to: OFF, die: 6, hit: false }], 'nl'), '4/af');
  assert.equal(playText([{ from: 4, to: OFF, die: 6, hit: false }], 'en'), '4/off');
  assert.equal(playText([]), '');
});

test('a kept position is checked: fifteen a side, whole numbers, no point shared', () => {
  assert.equal(validPosition(newPosition()), true);
  const bad = newPosition();
  bad.s[0][13] = 6;
  assert.equal(validPosition(bad), false);
  const shared = newPosition();
  shared.s[1][24] = 0;
  shared.s[1][12] = 2; // their 12 is our 13, where five of ours stand
  assert.equal(validPosition(shared), false);
  assert.equal(validPosition(null), false);
  assert.equal(validPosition({ s: [[1, 2], [3]] }), false);
  const frac = newPosition();
  frac.s[1][6] = 4.5;
  assert.equal(validPosition(frac), false);
});

// ---------- the computer ----------

import { LEVELS, LABELS, SEARCH, PAGE_MS, PAGE_CANDS, HINT_LEVEL, ROLLS, evaluate, rankPlays, chooseMove, hintMove, mulberry32, seedOf, phi, CUBE, equityOnRoll, cubeOffer, cubeTake, cubeJob } from '../../public/js/klassiek/backgammon-ai.js';
import { match } from '../../scripts/backgammon-match.mjs';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';
import { HOWTO } from '../../public/js/klassiek/howto.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { ART } from '../../public/js/klassiek/art.js';

/** Whether `steps` are a legal full play of `roll` (each step one the rules offer, as many as they ask). */
function legalFull(pos, side, roll, steps) {
  const rule = turnRule(pos, side, roll);
  const done = [];
  for (const s of steps) {
    const next = nextSteps(pos, side, roll, done, rule).find((x) => x.from === s.from && x.die === s.die && x.to === s.to);
    if (!next) return false;
    done.push(next);
  }
  return done.length === rule.max;
}

test('three levels: Makkelijk (free) the evaluation with noise, Normaal the evaluation, Sterk one roll ahead within its time', () => {
  assert.deepEqual([...LEVELS], ['makkelijk', 'normaal', 'sterk']);
  assert.deepEqual(LABELS, { makkelijk: 'Makkelijk', normaal: 'Normaal', sterk: 'Sterk' });
  assert.equal(SEARCH.makkelijk.ahead, 0);
  assert.ok(SEARCH.makkelijk.noise > 0);
  assert.equal(SEARCH.normaal.ahead, 0);
  assert.equal(SEARCH.normaal.noise, 0);
  assert.equal(SEARCH.sterk.ahead, 1);
  assert.equal(SEARCH.sterk.noise, 0);
  assert.ok(SEARCH.sterk.ms <= 2000 && PAGE_MS < SEARCH.sterk.ms && PAGE_CANDS < SEARCH.sterk.cands);
  assert.equal(HINT_LEVEL, 'sterk');
  // the 21 different rolls weigh 36
  assert.equal(ROLLS.length, 21);
  assert.equal(ROLLS.reduce((t, r) => t + r.w, 0), 36);
});

test('every level plays only legal plays (200 positions), and nothing when the roll cannot be played', () => {
  const sample = samplePositions(200, 23);
  for (const level of LEVELS) {
    for (const { pos, side, roll } of sample) {
      const steps = chooseMove(pos, side, roll, level, mulberry32(5), { ms: 40 });
      assert.ok(legalFull(pos, side, roll, steps), `${level}: ${playText(steps)} for ${roll}`);
    }
  }
  const shut = at({ bar: 1, 13: 14 }, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 3, 8: 2 });
  for (const level of LEVELS) assert.deepEqual(chooseMove(shut, YOU, [6, 5], level), []);
});

test('the computer answers within its budget: Sterk in its time (worker and page), the others at once', () => {
  const sample = samplePositions(60, 31);
  let worst = { sterk: 0, page: 0, normaal: 0 };
  for (const { pos, side, roll } of sample) {
    let t = performance.now();
    chooseMove(pos, side, roll, 'sterk', mulberry32(1));
    worst.sterk = Math.max(worst.sterk, performance.now() - t);
    t = performance.now();
    chooseMove(pos, side, roll, 'sterk', mulberry32(1), { ms: PAGE_MS, cands: PAGE_CANDS });
    worst.page = Math.max(worst.page, performance.now() - t);
    t = performance.now();
    chooseMove(pos, side, roll, 'normaal', mulberry32(1));
    worst.normaal = Math.max(worst.normaal, performance.now() - t);
  }
  // one candidate's look ahead may run past the limit: at most a candidate's worth (well under 0.5 s here)
  assert.ok(worst.sterk < SEARCH.sterk.ms + 500, `sterk ${worst.sterk} ms`);
  assert.ok(worst.page < PAGE_MS + 500, `page ${worst.page} ms`);
  assert.ok(worst.normaal < 200, `normaal ${worst.normaal} ms`);
  // a time limit of 1 ms: the best play by the evaluation, looked ahead for one candidate at most
  const t = performance.now();
  const steps = chooseMove(newPosition(), YOU, [6, 6], 'sterk', mulberry32(1), { ms: 1 });
  assert.ok(performance.now() - t < 1000);
  assert.ok(legalFull(newPosition(), YOU, [6, 6], steps));
});

test('the evaluation: a sure win and a gammon, a race lead, a blot in reach worse than a safe point', () => {
  const won = at({}, { 6: 10 });
  assert.equal(evaluate(won.s[YOU], won.s[CPU]), 1);
  const gam = at({}, { 6: 15 });
  gam.s[CPU][OFF] = 0;
  assert.equal(evaluate(gam.s[YOU], gam.s[CPU]), 2);
  const bg = at({}, { 6: 14, 20: 1 });
  bg.s[CPU][OFF] = 0;
  assert.equal(evaluate(bg.s[YOU], bg.s[CPU]), 3);
  assert.equal(evaluate(bg.s[CPU], bg.s[YOU]), -3);
  // a race: 40 pips against 80, our side just moved
  const ahead = at({ 6: 5, 3: 5 }, { 6: 10, 5: 4 });
  const behind = at({ 6: 10, 5: 4 }, { 6: 5, 3: 5 });
  assert.ok(evaluate(ahead.s[YOU], ahead.s[CPU]) > 0.5);
  assert.ok(evaluate(behind.s[YOU], behind.s[CPU]) < -0.2);
  // the same checkers, a point made instead of two blots in front of their back checkers
  const safe = at({ 13: 4, 8: 3, 6: 6, 5: 2 }, { 24: 2, 13: 5, 8: 3, 6: 5 });
  const loose = at({ 13: 4, 8: 3, 6: 6, 5: 1, 4: 1 }, { 24: 2, 13: 5, 8: 3, 6: 5 });
  assert.ok(evaluate(safe.s[YOU], safe.s[CPU]) > evaluate(loose.s[YOU], loose.s[CPU]));
  assert.ok(Math.abs(phi(0) - 0.5) < 1e-6 && phi(3) > 0.998 && phi(-3) < 0.002);
});

test('Normaal opens as a player would: 3-1 and 4-2 make a point, 6-1 the bar point, 6-5 runs a back checker', () => {
  const start = newPosition();
  const best = (roll) => playText(chooseMove(start, YOU, roll, 'normaal'));
  assert.equal(best([3, 1]), '8/5 6/5');
  assert.equal(best([4, 2]), '8/4 6/4');
  assert.equal(best([6, 1]), '13/7 8/7');
  assert.equal(best([6, 5]), '24/18/13');
  // a free hit on a blot in its home board's way, and bearing off before anything else
  const blot = at({ 13: 5, 8: 3, 6: 7 }, { 21: 1, 13: 6, 8: 3, 6: 5 }); // their 21 is our 4
  assert.ok(chooseMove(blot, YOU, [4, 2], 'normaal').some((s) => s.hit));
  const home = at({ 6: 3, 5: 3, 4: 3 }, { 6: 15 });
  for (const level of ['normaal', 'sterk']) assert.ok(chooseMove(home, YOU, [6, 5], level).every((s) => s.to === OFF), level);
});

test('Makkelijk varies its plays (noise), Normaal does not; the same seed gives the same play', () => {
  const start = newPosition();
  const easy = new Set();
  const normal = new Set();
  for (let i = 0; i < 40; i++) {
    easy.add(playText(chooseMove(start, YOU, [5, 2], 'makkelijk', mulberry32(i))));
    normal.add(playText(chooseMove(start, YOU, [5, 2], 'normaal', mulberry32(i))));
  }
  assert.ok(easy.size > 1, [...easy].join(' | '));
  assert.equal(normal.size, 1);
  assert.equal(playText(chooseMove(start, YOU, [5, 2], 'makkelijk', mulberry32(9))), playText(chooseMove(start, YOU, [5, 2], 'makkelijk', mulberry32(9))));
  assert.equal(seedOf('abc', 3), seedOf('abc', 3));
  assert.notEqual(seedOf('abc', 3), seedOf('abc', 4));
});

test('the hint is what Sterk plays, also for the rest of a turn already begun', () => {
  const start = newPosition();
  assert.equal(playText(hintMove(start, YOU, [3, 1])), '8/5 6/5');
  // after 8/5 the hint finishes the turn with the 1
  const first = nextSteps(start, YOU, [3, 1]).find((s) => s.from === 8 && s.die === 3);
  const rest = hintMove(start, YOU, [3, 1], [first]);
  assert.equal(rest.length, 1);
  assert.equal(rest[0].die, 1);
  assert.ok(legalFull(start, YOU, [3, 1], [first, ...rest]));
  // the ranking knows its plays: best first, each a legal one
  const ranked = rankPlays(start, YOU, [6, 4], { level: 'sterk' });
  assert.ok(ranked.length > 5);
  for (const p of ranked) assert.ok(legalFull(start, YOU, [6, 4], p.steps));
});

test('the levels: Normaal beats Makkelijk in matches on the same dice; Sterk looks a roll ahead and never picks worse there', () => {
  const nm = match('normaal', 'makkelijk', 100, { seed: 'unit-nm' });
  assert.ok(nm.points[0] > nm.points[1], `normaal ${nm.points[0]} - makkelijk ${nm.points[1]}`);
  // Sterk against Normaal needs hundreds of games to rise above the dice (scripts/backgammon-match.mjs; the
  // numbers in docs/design.md): here the search itself. Normaal's play is always among those Sterk looks ahead
  // for, and Sterk's choice is at least as good one roll ahead; on some positions it is another play.
  let differ = 0;
  const sample = samplePositions(80, 41);
  for (const { pos, side, roll } of sample) {
    const end = afterSteps(pos, side, chooseMove(pos, side, roll, 'normaal'));
    const normal = keyOf(end.s[side], end.s[1 - side]);
    const ranked = rankPlays(pos, side, roll, { level: 'sterk', ms: 5000 });
    if (ranked.length < 2) continue;
    const mine = ranked.find((p) => keyOf(p.me, p.op) === normal);
    assert.ok(mine && Number.isFinite(mine.ahead), "Normaal's play was looked ahead for");
    assert.ok(ranked[0].ahead >= mine.ahead - 1e-12);
    if (keyOf(ranked[0].me, ranked[0].op) !== normal) differ += 1;
  }
  assert.ok(differ >= 4, `${differ} of ${sample.length} differ`);
});

// the cube's positions, from your side (you on roll unless said otherwise)
const RACE_FAR = () => at({ 6: 5, 3: 5 }, { 6: 10, 5: 4 }); // 45 pips against 80: you double, the other side drops
const RACE_EVEN = () => at({ 6: 5, 5: 5, 4: 5 }, { 6: 5, 5: 5, 4: 4, 3: 1 }); // about even: no double, a take
const EVEN_REV = [{ 6: 5, 5: 5, 4: 5, 1: 0 }, { 6: 2, 5: 5, 4: 4, 3: 4 }]; // you on roll a little behind: the computer better
const CLOSED_OUT = () => at({ 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 3, 8: 2 }, { bar: 3, 13: 5, 8: 3, 6: 4 }); // a gammon to play for
const MONEY = { target: 1, score: [0, 0], crawford: false };

test('the computer\'s cube: it doubles a big lead and drops it; no double and a take when it is close; Makkelijk errs a little', () => {
  for (const level of LEVELS) {
    const far = RACE_FAR();
    // the side ahead: the cube in the middle, a clear lead in a race: double
    if (level !== 'makkelijk') {
      assert.equal(cubeOffer(far, YOU, newCube(), MONEY, level).double, true, level);
      assert.equal(cubeTake(far, CPU, newCube(), MONEY, level).take, false, `${level}: a race that far behind is a drop`);
      const even = RACE_EVEN();
      assert.equal(cubeOffer(even, YOU, newCube(), MONEY, level).double, false, `${level}: no double when close`);
      assert.equal(cubeTake(even, CPU, newCube(), MONEY, level).take, true, `${level}: a take when close`);
      // the start: nobody doubles, and a double there is taken
      assert.equal(cubeOffer(newPosition(), YOU, newCube(), MONEY, level).double, false);
      assert.equal(cubeTake(newPosition(), CPU, newCube(), MONEY, level).take, true);
      // too good: a closed-out side with checkers back, gammon chances: play on, no double
      const shut = cubeOffer(CLOSED_OUT(), YOU, newCube(), MONEY, level);
      assert.equal(shut.double, false, `${level}: too good to double`);
      assert.equal(shut.why, 'too good');
    }
    // the rules come first: not with the cube the other side's, not in the Crawford game, not past 64
    assert.equal(cubeOffer(far, YOU, { value: 2, owner: CPU }, MONEY, level).why, 'rule');
    assert.equal(cubeOffer(far, YOU, newCube(), { ...MONEY, target: 5, crawford: true }, level).double, false);
    assert.equal(cubeOffer(far, YOU, { value: 64, owner: YOU }, MONEY, level).double, false);
  }
  // Makkelijk: the same thresholds as a rule, with noise; over many seeds it doubles a big lead mostly, not always
  let yes = 0;
  for (let i = 0; i < 200; i++) if (cubeOffer(RACE_FAR(), YOU, newCube(), MONEY, 'makkelijk', mulberry32(i)).double) yes += 1;
  assert.ok(yes > 120, `${yes} of 200`);
  // the same seed, the same answer
  assert.equal(cubeOffer(RACE_EVEN(), YOU, newCube(), MONEY, 'makkelijk', mulberry32(7)).double, cubeOffer(RACE_EVEN(), YOU, newCube(), MONEY, 'makkelijk', mulberry32(7)).double);
  assert.ok(CUBE.sterk.take < CUBE.normaal.double && CUBE.normaal.redouble > CUBE.normaal.double);
});

test('the computer\'s cube in a match: the score first (dead cube, post-Crawford), then the equity', () => {
  const far = RACE_FAR();
  const even = RACE_EVEN();
  // one point from the match itself: a double cannot help (any win takes the match)
  assert.equal(cubeOffer(far, YOU, newCube(), { target: 5, score: [4, 2], crawford: false }, 'normaal').double, false);
  // the cube already as high as the points it needs: no double
  assert.equal(cubeOffer(far, YOU, { value: 2, owner: YOU }, { target: 5, score: [3, 0], crawford: false }, 'normaal').double, false);
  // after the Crawford game the side behind doubles at once, also in an even position (a free double)
  assert.equal(cubeOffer(even, YOU, newCube(), { target: 5, score: [1, 4], crawford: false }, 'normaal').why, 'free');
  assert.equal(cubeOffer(even, YOU, newCube(), { target: 5, score: [1, 4], crawford: false }, 'normaal').double, true);
  // a free redouble too: you at 0 of 5 own the cube on 4; the computer at 1 of 5 already wins the match with one
  // game at 4, so your redouble to 8 costs nothing
  assert.equal(cubeOffer(even, YOU, { value: 4, owner: YOU }, { target: 5, score: [0, 1], crawford: false }, 'normaal').double, true);
  // the side at 4 takes the early double, but drops a hopeless one (one point, it keeps the lead)
  assert.equal(cubeTake(newPosition(), CPU, newCube(), { target: 5, score: [1, 4], crawford: false }, 'normaal').take, true);
  assert.equal(cubeTake(far, CPU, newCube(), { target: 5, score: [1, 4], crawford: false }, 'normaal').take, false);
  // at 4-3 the take puts the match on this game and a drop is 4-4: it takes only an even game or better
  assert.equal(cubeTake(even, CPU, newCube(), { target: 5, score: [3, 4], crawford: false }, 'normaal').why, 'match point');
  assert.equal(cubeTake(even, CPU, newCube(), { target: 5, score: [3, 4], crawford: false }, 'normaal').take, false);
  assert.equal(cubeTake(at(EVEN_REV[0], EVEN_REV[1]), CPU, newCube(), { target: 5, score: [3, 4], crawford: false }, 'normaal').take, true);
  // a drop that would lose the match is never made: you at 3 of 5 redouble the cube on 2, the computer takes, however
  // far behind (dropping gives you the 2 you need)
  assert.equal(cubeTake(far, CPU, { value: 2, owner: YOU }, { target: 5, score: [3, 0], crawford: false }, 'normaal').take, true);
  assert.equal(cubeTake(far, CPU, { value: 2, owner: YOU }, { target: 5, score: [3, 0], crawford: false }, 'normaal').why, 'match');
  // otherwise as in one game: at 0-0 of 5 the far race is a drop
  assert.equal(cubeTake(far, CPU, newCube(), { target: 5, score: [0, 0], crawford: false }, 'normaal').take, false);
});

test('the cube\'s equity: the side on roll; Sterk looks a roll ahead within its time; the cube job is checked', () => {
  const far = RACE_FAR();
  assert.ok(equityOnRoll(far, YOU, 'normaal') > 0.9);
  assert.ok(equityOnRoll(far, CPU, 'normaal') < -0.5);
  const even = RACE_EVEN();
  const n = equityOnRoll(even, YOU, 'normaal');
  const st = equityOnRoll(even, YOU, 'sterk');
  assert.ok(Math.abs(n - st) < 0.25, `${n} ${st}`);
  // no time: Sterk answers with the evaluation
  const t = performance.now();
  assert.equal(equityOnRoll(newPosition(), YOU, 'sterk', t), equityOnRoll(newPosition(), YOU, 'normaal'));
  // the job as the worker and the page get it
  const q = { cube: 'offer', pos: far, side: YOU, value: 1, owner: null, match: MONEY, level: 'normaal', seed: 3 };
  assert.deepEqual(cubeJob(q), { double: true });
  assert.deepEqual(cubeJob({ ...q, cube: 'take', side: CPU }), { take: false });
  for (const bad of [{ ...q, value: 3 }, { ...q, level: 'x' }, { ...q, match: { target: 7, score: [0, 0] } }, { ...q, pos: { s: [[1], [2]] } }, { ...q, cube: 'nope' }]) assert.throws(() => cubeJob(bad));
});

test('the worker answers a job with a legal play (also a hint), and an error for a bad job', async () => {
  const sent = [];
  globalThis.self = { postMessage: (m) => sent.push(m) };
  await import('../../public/js/klassiek/backgammon-worker.js');
  const pos = newPosition();
  self.onmessage({ data: { id: 1, pos, side: CPU, roll: [6, 5], taken: [], level: 'makkelijk', seed: 3 } });
  assert.equal(sent[0].id, 1);
  assert.equal(sent[0].ok, true);
  assert.ok(legalFull(pos, CPU, [6, 5], sent[0].move));
  self.onmessage({ data: { id: 2, pos, side: YOU, roll: [3, 1], taken: [], hint: true, seed: 1 } });
  assert.equal(playText(sent[1].move), '8/5 6/5');
  self.onmessage({ data: { id: 3, pos, side: YOU, roll: [3, 7], level: 'sterk', seed: 1 } });
  assert.equal(sent[2].ok, false);
  self.onmessage({ data: { id: 4, pos: { s: [[1], [2]] }, side: YOU, roll: [3, 1], level: 'sterk', seed: 1 } });
  assert.equal(sent[3].ok, false);
  self.onmessage({ data: { id: 5, pos, side: YOU, roll: [3, 1], taken: [{ from: 6, to: 1, die: 5 }], level: 'sterk', seed: 1 } });
  assert.equal(sent[4].ok, false);
  self.onmessage({ data: null });
  assert.equal(sent[5].ok, false);
  // a cube question: the computer's answer to your double, and its own double
  self.onmessage({ data: { id: 7, cube: 'take', pos: RACE_FAR(), side: CPU, value: 1, owner: null, match: MONEY, level: 'normaal', seed: 1 } });
  assert.deepEqual(sent[6], { id: 7, ok: true, move: { take: false } });
  self.onmessage({ data: { id: 8, cube: 'offer', pos: RACE_FAR(), side: YOU, value: 2, owner: CPU, match: MONEY, level: 'sterk', seed: 1 } });
  assert.deepEqual(sent[7], { id: 8, ok: true, move: { double: false } });
  self.onmessage({ data: { id: 9, cube: 'offer', pos: RACE_FAR(), side: YOU, value: 5, owner: YOU, match: MONEY, level: 'sterk', seed: 1 } });
  assert.equal(sent[8].ok, false);
  delete globalThis.self;
});

// ---------- the page and the platform ----------

test("the flag 'backgammon' is 'on' since 25 Dec 2026 (Mark: 'Live.'): cortibo.nl, the previews and the next store build", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.backgammon, 'on');
  assert.equal(flagOn(cfg, 'backgammon', 'backgammon-preview.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'backgammon', 'localhost'), true);
  for (const host of ['cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'backgammon', host), true, host);
  assert.equal(appConfig(cfg).platform.flags.backgammon, 'on');
  assert.match(cfg.platform.flags._comment, /backgammon \(Mark, 24 Dec 2026/);
  assert.match(cfg.platform.flags._comment, /'on' since 25 Dec 2026 \(Mark, mail 25 Dec 11:26 CET: 'Live\.'/);
});

test('the page, its tile in Bordspellen, offline, the mark, the colour, the how-to and English', () => {
  const app = read('public/js/klassiek/backgammon-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'backgammon', archive: false \}\)/);
  assert.match(app, /new Worker\(new URL\('\.\/backgammon-worker\.js', import\.meta\.url\), \{ type: 'module' \}\)/);
  // our own engine: no other engine's name or licence in the code
  for (const f of ['backgammon.js', 'backgammon-ai.js', 'backgammon-worker.js', 'backgammon-app.js']) {
    const src = read(`public/js/klassiek/${f}`);
    assert.doesNotMatch(src.replace(/GNU Backgammon and other GPL code are not used/, ''), /gnubg|GNU|GPL/i, f);
  }
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="bordspellen"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="backgammon" data-flag="backgammon" hidden>/);
  assert.match(home, /id="tileBackgammon" href="\/klassiek\/backgammon\/\?nieuw=1"/);
  // the tile's drawing and the how-to card's are the same
  const tile = /<div class="z-tile" data-game="backgammon"[\s\S]*?<svg class="z-art"[^>]*>([\s\S]*?)<\/svg>/.exec(home)[1].replace(/\s+/g, '');
  assert.equal(ART.backgammon.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/\s+/g, ''), tile);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/backgammon/', '/js/klassiek/backgammon.js', '/js/klassiek/backgammon-ai.js', '/js/klassiek/backgammon-worker.js', '/js/klassiek/backgammon-app.js', '/js/klassiek/think.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="backgammon" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="backgammon"\] \{ --accent: var\(--z-gammon\);/);
  assert.equal(HOWTO.backgammon.nl.length, 3);
  assert.match(HOWTO.backgammon.nl.join(' '), /rechtsonder/);
  assert.match(HOWTO.backgammon.en.join(' '), /bottom right/);
  const page = read('public/klassiek/backgammon/index.html');
  assert.match(page, /<div class="kl" id="app" data-game="backgammon">/);
  for (const t of ['Backgammon heeft JavaScript nodig.', 'Backgammon tegen de computer.', 'Partij', 'Eén spel', 'Tot 5 punten', 'Gooi']) assert.ok(EN[t], t);
  const board = /aria-label="(Backgammonbord[^"]+)"/.exec(page)[1];
  assert.ok(EN[board], "the board's name");
});

test('the store listing names Backgammon now that its flag is on: the Play texts, the App Store review notes', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.backgammon, 'on');
  assert.match(read('tests/unit/store-listing.test.mjs'), /cfg\.platform\.flags\[g\.flag\] === 'on'/);
  for (const f of ['store/listing-nl.md', 'store/listing-en.md', 'store/app-store.md']) assert.match(read(f), /Backgammon: |Backgammon against/, f);
});

test('review fixes: the evaluation reads the same from both sides; a closed-out side shoots at nothing; a 0 ms budget looks at nothing', () => {
  // a mirror position: the side that just moved is a little behind (the other is on roll), from either side
  const mirror = at({ 3: 2, 4: 3, 5: 3, 6: 3, 7: 2, 23: 2 }, { 3: 2, 4: 3, 5: 3, 6: 3, 7: 2, 23: 2 });
  const a = evaluate(mirror.s[YOU], mirror.s[CPU]);
  assert.ok(a < 0 && a > -0.2, String(a));
  const start = newPosition();
  assert.ok(evaluate(start.s[YOU], start.s[CPU]) < 0);
  // their checker on the bar against our closed board cannot hit our blot on the 10, so it costs nothing
  const closed = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 13: 2 };
  const blot = at({ ...closed, 10: 1 }, { bar: 1, 18: 2, 6: 12 });
  const safe = at({ ...closed, 9: 1 }, { bar: 1, 18: 2, 6: 12 }); // their 18 is our 7: a blot on 9 is also 2 away
  assert.ok(Math.abs(evaluate(blot.s[YOU], blot.s[CPU]) - evaluate(safe.s[YOU], safe.s[CPU])) < 0.05);
  // no time: the evaluation's order, nothing looked ahead
  const t = performance.now();
  const ranked = rankPlays(start, YOU, [6, 6], { level: 'sterk', ms: 0 });
  assert.ok(performance.now() - t < 200);
  assert.ok(ranked.every((p) => p.ahead === undefined));
  // a step from outside the board is never legal
  assert.equal(target(at({}, { 6: 15 }).s[YOU], at({}, { 6: 15 }).s[CPU], OFF, 1), -1);
});

test('go-live review: a match kept before the cube (no crawford field) at one point from the target is the Crawford game', () => {
  // PR #95's saves had matches to five but no Crawford state: read it from the score, the safe way (no cube now)
  assert.equal(keptCrawford({ score: [4, 1] }, 5), 'now');
  assert.equal(keptCrawford({ score: [2, 4] }, 5), 'now');
  assert.equal(keptCrawford({ score: [3, 2] }, 5), 'no');
  assert.equal(keptCrawford({ score: [0, 0] }, 5), 'no');
  assert.equal(keptCrawford({ score: [4, 1] }, 1), 'no');
  // a kept state is kept as it is; a broken one is read from the score as well
  for (const c of ['no', 'now', 'done']) assert.equal(keptCrawford({ score: [4, 1], crawford: c }, 5), c);
  assert.equal(keptCrawford({ score: [4, 1], crawford: 'x' }, 5), 'now');
  // after that game the cube is back, and no second Crawford game comes
  assert.equal(crawfordAfter(keptCrawford({ score: [4, 1] }, 5), [4, 2], 5), 'done');
  assert.equal(crawfordAfter('done', [4, 3], 5), 'done');
});
