// Backgammon (flag 'backgammon', 'preview'; Mark, 24 Dec 2026: "chess and backgammon are coming right?";
// docs/plans/new-games-2026-12.md, card 3): the rules, pure (no DOM), so the page, the computer player and the
// tests share them. The standard rules of backgammon, all of them, written in Cortibo's own code (no other
// engine's source was read or ported). Mark, 24 Dec 2026: "Standaard regels."
//
// Two sides of fifteen checkers race round 24 points into their home (points 1 to 6) and off. A side counts the
// points in its own direction: its checkers move from 24 down to 1, then off. A position keeps, per side, an
// array of 26: index 1..24 the side's own points, 25 its checkers on the bar, 0 the checkers it bore off. The
// other side's point p is this side's point 25 - p, so a side's array alone tells where its checkers stand.
// Side 0 is the player (the light checkers), side 1 the computer.
//
// The standard rules:
//   - two dice; one checker moves per die, the dice in either order; a double is played four times
//   - a point with two or more of the other side's checkers is closed; a single one (a blot) is hit and goes to
//     the bar, and a side with a checker on the bar must bring it in (on the other side's home) before anything else
//   - a side must use both dice if it can; if it can use only one, it must use the larger when that one can be
//     played; with a double as many as it can
//   - bearing off once all fifteen are home (or off): a die takes off a checker from its own point, a higher die
//     one from the highest point when no checker stands higher
//   - the side that bore off all fifteen wins the game: one point, two (a gammon) when the other side bore off none,
//     three (a backgammon) when the other side bore off none and still has a checker on the bar or in the winner's
//     home; times the doubling cube
//   - the doubling cube: at the start of its turn, before it throws, a side may offer to double the game's value
//     when the cube is in the middle or its own (it starts at 1, in the middle). The other side takes (the cube
//     doubles and becomes its own: only it may double next) or drops (it loses the game at the cube's value
//     before the double). The cube goes to 64 at most.
//   - a match to a number of points: the game right after a side first comes one point from winning the match is
//     the Crawford game, played without the cube; after it the cube is back.
export const YOU = 0;
export const CPU = 1;
export const BAR = 25;
export const OFF = 0;
export const CHECKERS = 15;
/** The start, the same for both sides: two on the 24 point, five on 13, three on 8, five on 6. */
export const START = Object.freeze([[24, 2], [13, 5], [8, 3], [6, 5]]);

/** A side's array with the start position. */
function startSide() {
  const a = new Array(26).fill(0);
  for (const [p, n] of START) a[p] = n;
  return a;
}

/** The start position: { s: [side 0's array, side 1's array] }. */
export const newPosition = () => ({ s: [startSide(), startSide()] });
export const clonePos = (pos) => ({ s: [pos.s[0].slice(), pos.s[1].slice()] });
export const other = (side) => 1 - side;

/** A side's pip count: the steps its checkers still have to go (one on the bar counts 25). */
export function pips(a) {
  let t = 0;
  for (let p = 1; p <= BAR; p++) t += p * a[p];
  return t;
}

/** Whether every checker of the side is home (points 1 to 6) or off: only then it may bear off. */
export function allHome(a) {
  for (let p = 7; p <= BAR; p++) if (a[p]) return false;
  return true;
}

/** The dice to play for a roll: two, or four of a double. */
export const diceOf = (roll) => (roll[0] === roll[1] ? [roll[0], roll[0], roll[0], roll[0]] : [roll[0], roll[1]]);

/**
 * Where a checker of `me` on `from` (1..24, or BAR) goes with `die`, or -1 when it may not: 1..24 a point, OFF
 * borne off. `op` is the other side's array (its point 25 - p is our point p).
 */
export function target(me, op, from, die) {
  if (!(die >= 1 && die <= 6) || !(from >= 1 && from <= BAR) || !(me[from] > 0)) return -1;
  if (me[BAR] > 0 && from !== BAR) return -1; // the bar first
  const to = from - die;
  if (to >= 1) return op[25 - to] >= 2 ? -1 : to;
  if (from === BAR || !allHome(me)) return -1;
  if (to === 0) return OFF;
  // a higher die than the point: only from the highest point that has a checker
  for (let p = from + 1; p <= 6; p++) if (me[p]) return -1;
  return OFF;
}

/** Plays one step on the arrays (changes them) and returns it: { from, to, die, hit }. The step must be legal. */
export function doStep(me, op, from, die) {
  const to = target(me, op, from, die);
  if (to < 0) throw new Error(`no step ${from}/${die}`);
  me[from] -= 1;
  let hit = false;
  if (to === OFF) me[OFF] += 1;
  else {
    me[to] += 1;
    if (op[25 - to] === 1) {
      op[25 - to] = 0;
      op[BAR] += 1;
      hit = true;
    }
  }
  return { from, to, die, hit };
}

/** Takes a step played with doStep back. */
export function undoStep(me, op, s) {
  if (s.to === OFF) me[OFF] -= 1;
  else {
    me[s.to] -= 1;
    if (s.hit) {
      op[BAR] -= 1;
      op[25 - s.to] = 1;
    }
  }
  me[s.from] += 1;
}

/** The dice values once each, highest first. */
function distinct(dice) {
  const out = [];
  for (const d of dice) if (!out.includes(d)) out.push(d);
  return out.sort((a, b) => b - a);
}

function without(dice, d) {
  const i = dice.indexOf(d);
  return dice.slice(0, i).concat(dice.slice(i + 1));
}

/** The most dice of `dice` that can be played from here (0 to 4). */
export function maxUse(me, op, dice) {
  if (!dice.length) return 0;
  let best = 0;
  for (const d of distinct(dice)) {
    const rest = without(dice, d);
    for (let from = BAR; from >= 1; from--) {
      if (target(me, op, from, d) < 0) continue;
      const s = doStep(me, op, from, d);
      const n = 1 + maxUse(me, op, rest);
      undoStep(me, op, s);
      if (n > best) {
        best = n;
        if (best === dice.length) return best;
      }
    }
  }
  return best;
}

/**
 * What a roll asks of `side` in `pos`: { dice, max (how many dice must be played), larger (the die that must be
 * played when only one of two can be, else 0) }.
 */
export function turnRule(pos, side, roll) {
  const me = pos.s[side].slice();
  const op = pos.s[other(side)].slice();
  const dice = diceOf(roll);
  const max = maxUse(me, op, dice);
  let larger = 0;
  if (max === 1 && roll[0] !== roll[1]) {
    const big = Math.max(roll[0], roll[1]);
    for (let from = BAR; from >= 1 && !larger; from--) if (target(me, op, from, big) >= 0) larger = big;
  }
  return { dice, max, larger };
}

/** The dice still to play after `taken` (steps with a die each). */
export function diceLeft(roll, taken) {
  let left = diceOf(roll);
  for (const s of taken) {
    if (!left.includes(s.die)) return null;
    left = without(left, s.die);
  }
  return left;
}

/** `pos` with `side`'s steps played (a new position; the steps are checked one by one, null when one is not legal). */
export function afterSteps(pos, side, steps) {
  const next = clonePos(pos);
  const me = next.s[side];
  const op = next.s[other(side)];
  for (const s of steps) {
    if (target(me, op, s.from, s.die) !== s.to) return null;
    doStep(me, op, s.from, s.die);
  }
  return next;
}

/**
 * The steps `side` may play next in its turn: `start` is the position when the turn began, `roll` its dice,
 * `taken` the steps played so far (legal ones, as this function gave them). A step is legal when the turn can
 * still use as many dice as the rules ask (turnRule); the first and only step of a turn that can use one die
 * only is the larger one when that can be played. `rule` may be passed (turnRule's answer) to save the work.
 */
export function nextSteps(start, side, roll, taken = [], rule = turnRule(start, side, roll)) {
  const need = rule.max - taken.length;
  if (need <= 0) return [];
  const pos = afterSteps(start, side, taken);
  const left = diceLeft(roll, taken);
  if (!pos || !left) return [];
  const me = pos.s[side];
  const op = pos.s[other(side)];
  const out = [];
  for (const d of distinct(left)) {
    if (rule.larger && d !== rule.larger) continue;
    const rest = without(left, d);
    for (let from = BAR; from >= 1; from--) {
      if (target(me, op, from, d) < 0) continue;
      const s = doStep(me, op, from, d);
      if (1 + maxUse(me, op, rest) >= need) out.push({ ...s });
      undoStep(me, op, s);
    }
  }
  return out;
}

/** A position's key (both arrays), for telling plays with the same result apart. */
export const keyOf = (me, op) => String.fromCharCode(...me, ...op);

/**
 * Every legal play of a roll, one per resulting position: [{ steps, me, op }] with `me` the side's array after
 * the play and `op` the other side's. A roll that cannot be played gives one play without steps. `taken`: the
 * steps of the turn already played (the plays then finish that turn).
 */
export function legalPlays(pos, side, roll, taken = []) {
  const start = afterSteps(pos, side, taken);
  const leftDice = diceLeft(roll, taken);
  if (!start || !leftDice) return [];
  const me = start.s[side];
  const op = start.s[other(side)];
  const lead = taken.slice();
  const steps = [];
  const leaves = [];
  let best = 0;
  const seen = new Set();
  const rec = (dice) => {
    let moved = false;
    for (const d of distinct(dice)) {
      const rest = without(dice, d);
      for (let from = BAR; from >= 1; from--) {
        if (target(me, op, from, d) < 0) continue;
        moved = true;
        const s = doStep(me, op, from, d);
        steps.push(s);
        const k = keyOf(me, op) + rest.join('');
        if (!seen.has(k)) {
          seen.add(k);
          rec(rest);
        }
        steps.pop();
        undoStep(me, op, s);
      }
    }
    if (moved) return;
    if (steps.length < best) return;
    if (steps.length > best) {
      best = steps.length;
      leaves.length = 0;
    }
    leaves.push({ steps: lead.concat(steps.map((s) => ({ ...s }))), me: me.slice(), op: op.slice() });
  };
  rec(leftDice);
  let plays = leaves;
  // one die only (of two): the larger when it can be played
  if (!taken.length && best === 1 && roll[0] !== roll[1]) {
    const big = Math.max(roll[0], roll[1]);
    if (plays.some((p) => p.steps[0].die === big)) plays = plays.filter((p) => p.steps[0].die === big);
  }
  const out = [];
  const keys = new Set();
  for (const p of plays) {
    const k = keyOf(p.me, p.op);
    if (keys.has(k)) continue;
    keys.add(k);
    out.push(p);
  }
  return out;
}

/**
 * The end of a game: null, or { winner, gammon, backgammon, points }: points 1, 2 for a gammon (the loser bore off
 * none), 3 for a backgammon (none borne off and a checker still on the bar or in the winner's home, the loser's
 * points 19 to 24). The cube multiplies them (gameValue).
 */
export function result(pos) {
  for (const side of [YOU, CPU]) {
    if (pos.s[side][OFF] === CHECKERS) {
      const loser = pos.s[other(side)];
      const gammon = loser[OFF] === 0;
      let backgammon = false;
      if (gammon) for (let p = 19; p <= BAR; p++) if (loser[p]) backgammon = true;
      return { winner: side, gammon, backgammon, points: backgammon ? 3 : gammon ? 2 : 1 };
    }
  }
  return null;
}

// ---------- the doubling cube ----------

/** The cube goes to 64 at most. */
export const CUBE_MAX = 64;
/** The cube at the start of a game: 1, in the middle (no owner). */
export const newCube = () => ({ value: 1, owner: null });

/**
 * Whether `side` may offer a double (at the start of its turn, before it throws): not in the Crawford game, the
 * cube below 64, and in the middle or its own.
 */
export function mayDouble(cube, side, crawford = false) {
  return !crawford && cube.value < CUBE_MAX && (cube.owner === null || cube.owner === side);
}

/** The cube after `taker` took a double: twice the value, its own. */
export const takeDouble = (cube, taker) => ({ value: cube.value * 2, owner: taker });

/** A game's points for its winner: the result's points times the cube. */
export const gameValue = (r, cube) => r.points * cube.value;

/** A dropped double: the doubler wins the game, worth the cube before the double (gameValue with that cube; no gammon counts). */
export const dropResult = (doubler) => ({ winner: doubler, gammon: false, backgammon: false, points: 1, drop: true });

/**
 * The Crawford rule in a match to `target` points, after a game that did not end the match: `state` 'no' (no
 * side has come one point from the match yet), 'now' (the game just played was the Crawford game) or 'done'.
 * Returns the state for the next game: 'now' when a side has just come one point from winning (that game is
 * played without the cube), 'done' after it (the cube is back), else 'no'. A single game (target 1) has none.
 */
export function crawfordAfter(state, score, target) {
  if (target <= 1) return 'no';
  if (state === 'now') return 'done';
  if (state === 'no' && score.some((s) => s === target - 1)) return 'now';
  return state === 'done' ? 'done' : 'no';
}

/**
 * The Crawford state of a kept match. A match kept before the cube came (PR #95, no `crawford`) is read from its
 * score: a side one point from the target means this game (or, between games, the next) is the Crawford game; the
 * safe reading, since the cube stays out of that one game and comes back after it.
 */
export function keptCrawford(saved, target) {
  if (target <= 1) return 'no';
  if (['no', 'now', 'done'].includes(saved.crawford)) return saved.crawford;
  return saved.score.some((s) => s === target - 1) ? 'now' : 'no';
}

/** Whether a kept cube can be played: a power of two from 1 to 64, the owner a side or none (1 has none). */
export function validCube(c) {
  if (!c || !Number.isInteger(c.value) || c.value < 1 || c.value > CUBE_MAX || (c.value & (c.value - 1))) return false;
  if (c.value === 1) return c.owner === null;
  return c.owner === YOU || c.owner === CPU;
}

/** Whether a kept position can be played: two arrays of 26 whole numbers, fifteen checkers each, no point shared. */
export function validPosition(pos) {
  if (!pos || !Array.isArray(pos.s) || pos.s.length !== 2) return false;
  for (const a of pos.s) {
    if (!Array.isArray(a) || a.length !== 26 || !a.every((n) => Number.isInteger(n) && n >= 0 && n <= CHECKERS)) return false;
    if (a.reduce((x, y) => x + y, 0) !== CHECKERS) return false;
  }
  for (let p = 1; p <= 24; p++) if (pos.s[0][p] && pos.s[1][25 - p]) return false;
  return true;
}

/** A die from the game's random source (rng.js makeRng): 1 to 6. */
export const throwDie = (rng) => 1 + rng.int(6);

/** The bar and borne off in a play's text, per language (playText). */
export const PLAY_WORDS = Object.freeze({ nl: ['bar', 'af'], en: ['bar', 'off'], de: ['Bar', 'ab'], fr: ['barre', 'sortie'], es: ['barra', 'fuera'], uk: ['бар', 'вихід'] });

/**
 * A play as text, in the side's own numbering: "13/8 6/5*", a checker moving on with the next die "13/8/5",
 * from the bar "bar/22", borne off "6/af" (Dutch) or "6/off".
 */
export function playText(steps, lang = 'nl') {
  if (!steps.length) return '';
  const [bar, off] = PLAY_WORDS[lang] ?? PLAY_WORDS.nl;
  const name = (p) => (p === BAR ? bar : p === OFF ? off : String(p));
  const parts = [];
  let cur = null;
  for (const s of steps) {
    if (cur && cur.to === s.from && s.from !== OFF) {
      cur.path.push(name(s.to));
      cur.to = s.to;
    } else {
      if (cur) parts.push(cur);
      cur = { path: [name(s.from), name(s.to)], to: s.to };
    }
    if (s.hit) cur.path[cur.path.length - 1] += '*';
  }
  parts.push(cur);
  return parts.map((c) => c.path.join('/')).join(' ');
}
