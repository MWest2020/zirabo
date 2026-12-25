// The computer player for Backgammon (docs/plans/new-games-2026-12.md, card 3): Cortibo's own, written for this
// game (no other engine's code or weights; GNU Backgammon and other GPL code are not used). It only ever plays a
// legal play (backgammon.js legalPlays) and throws the same dice as the player (the page's one random source).
//
// The evaluation, hand-written, from the side that just moved (the other side is on roll), in equity: about -1 a
// sure loss, +1 a sure win, 2 a gammon, 3 a backgammon (cubeless: the cube multiplies it):
//   - a race (the checkers have passed each other): the pip counts with the waste of the last checkers, the roll's
//     worth, a normal curve for the dice's spread, and the gammon chances (the loser still far from home)
//   - contact: the pip lead, the blots weighted by the rolls (of 36) that hit them and what a hit costs, made
//     points by their worth (the 5, 4, 6 and bar points first) where the other side still has checkers to block,
//     the longest prime, anchors in the other home, the home board against checkers on the bar, stacks and builders
// The levels (the card): Makkelijk = the evaluation with noise, Normaal = the evaluation, Sterk = one roll ahead:
// for its best candidates the 21 different rolls of the other side, each answered with that side's best play, the
// average kept; within a time budget (a candidate not finished is not counted), so a slow phone never stalls.
// The doubling cube (cubeOffer, cubeTake): the same evaluation, as the equity of the side on roll (Sterk a roll
// ahead), against thresholds per level; in a match the score decides first where it settles the question.
import { BAR, OFF, CHECKERS, legalPlays, other, mayDouble, result, validPosition, validCube } from './backgammon.js';

export const LEVELS = Object.freeze(['makkelijk', 'normaal', 'sterk']);
export const LABELS = Object.freeze({ makkelijk: 'Makkelijk', normaal: 'Normaal', sterk: 'Sterk' });

/**
 * Per level: `ahead` 0 (the evaluation of the play) or 1 (one roll ahead), `noise` (equity: Makkelijk picks among
 * plays close to its best), `cands` (Sterk: how many of the best plays it looks ahead for), `ms` (time budget).
 */
export const SEARCH = Object.freeze({
  makkelijk: Object.freeze({ ahead: 0, noise: 0.09, cands: 1, ms: 300 }),
  normaal: Object.freeze({ ahead: 0, noise: 0, cands: 1, ms: 300 }),
  sterk: Object.freeze({ ahead: 1, noise: 0, cands: 16, ms: 1500 }),
});
/** On the page (no worker) Sterk looks ahead for fewer plays, in less time. */
export const PAGE_MS = 500;
export const PAGE_CANDS = 4;
/** The hint: what Sterk would play. */
export const HINT_LEVEL = 'sterk';

/** The 21 different rolls and how many of the 36 each is (a double once, the others twice). */
export const ROLLS = Object.freeze((() => {
  const out = [];
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) out.push(Object.freeze({ roll: Object.freeze([b, a]), w: a === b ? 1 : 2 }));
  return out;
})());

const now = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed for the computer's choice from the game's own seed and the turn. */
export function seedOf(seed, turn) {
  let x = 2166136261;
  for (const ch of `${seed}:${turn}`) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  return x >>> 0;
}

// ---------- the evaluation ----------

/** The normal curve's area below x (Abramowitz and Stegun 7.1.26, good to 1e-7). */
export function phi(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

const pipsOf = (a) => {
  let t = 0;
  for (let p = 1; p <= BAR; p++) t += p * a[p];
  return t;
};

/** A race's effective pips: the pips, plus the waste of checkers deep in the home, at least the rolls they need. */
function effective(a, pip) {
  const left = CHECKERS - a[OFF];
  const waste = 2 * a[1] + 1.2 * a[2] + 0.5 * a[3];
  return Math.max(pip + waste, left * 4.1 + 2);
}

/** Turns a side needs to bring every checker home and bear one off (for the gammon). */
function turnsToSave(a) {
  let out = 0;
  for (let p = 7; p <= BAR; p++) out += (p - 6) * a[p];
  return out / 8.17 + 1;
}

/** A race, `me` just moved and `op` is on roll. */
function race(me, op, myPip, opPip) {
  const myEff = effective(me, myPip);
  const opEff = effective(op, opPip);
  // the side on roll is worth about four pips; the spread of the dice grows with the pips still to go
  const lead = opEff - myEff - 4;
  const sigma = Math.max(3, 1.9 * Math.sqrt((myEff + opEff) / 2));
  const win = phi(lead / sigma);
  let eq = 2 * win - 1;
  const myTurns = myEff / 8.17;
  const opTurns = opEff / 8.17;
  if (op[OFF] === 0) eq += Math.min(win, phi((turnsToSave(op) - myTurns - 0.5) / 0.8));
  if (me[OFF] === 0) eq -= Math.min(1 - win, phi((turnsToSave(me) - opTurns + 0.5) / 0.8));
  return eq;
}

// the worth of a made point of ours (our numbering), in pips, where the other side still has checkers behind it
const POINT = [0, 0.5, 1.5, 3, 4.5, 5.5, 5, 4, 2.5, 1.5, 1, 0.5, 0.3, 0, 0, 0, 0, 0, 0.5, 2, 4, 3.5, 2, 1, 0.5];
// the longest row of made points with the other side's checkers behind it
const PRIME = [0, 0, 1, 3, 6, 11, 18];

/**
 * Rolls (of 36) on which a checker of the other side hits our blot on `b`. `attackers`: their checkers in our
 * numbering (their bar is our 0); `blocked[p]`: our point p closed; `onBar`: their checkers on the bar, which must
 * come in first (on our points 1..6) before any other checker moves.
 */
function shotsAt(b, attackers, nAtt, blocked, onBar) {
  let hits = 0;
  for (const r of ROLLS) {
    const [d1, d2] = r.roll;
    let hit = false;
    if (!onBar) {
      for (let i = 0; i < nAtt && !hit; i++) {
        const x = attackers[i];
        if (x >= b) continue;
        const dist = b - x;
        if (dist === d1 || dist === d2) hit = true;
        else if (d1 !== d2) {
          if (dist === d1 + d2 && (!blocked[x + d1] || !blocked[x + d2])) hit = true;
        } else if (dist % d1 === 0 && dist / d1 <= 4) hit = clearPath(x, b, d1, blocked);
      }
    } else if (d1 !== d2) {
      const in1 = !blocked[d1];
      const in2 = !blocked[d2];
      for (let i = 0; i < nAtt && !hit; i++) {
        const x = attackers[i];
        if (x >= b) continue;
        const dist = b - x;
        if (x === 0) {
          // coming in on the blot, or coming in and going on with the other die (one on the bar only)
          if ((dist === d1 && in1) || (dist === d2 && in2)) hit = true;
          else if (onBar === 1 && dist === d1 + d2 && (in1 || in2)) hit = true;
        } else if (onBar === 1) {
          // one die brings the checker in, the other is free for this one
          if ((dist === d1 && in2) || (dist === d2 && in1)) hit = true;
        }
      }
    } else if (!blocked[d1]) {
      const left = Math.max(0, 4 - onBar); // dice still free once every checker on the bar is in
      for (let i = 0; i < nAtt && !hit; i++) {
        const x = attackers[i];
        if (x >= b) continue;
        const dist = b - x;
        if (dist % d1) continue;
        const k = dist / d1;
        if (x === 0 ? k <= left + 1 : k <= left) hit = clearPath(x, b, d1, blocked);
      }
    }
    if (hit) hits += r.w;
  }
  return hits;
}

/** Whether the steps of `d` from `x` to `b` land on no closed point on the way. */
function clearPath(x, b, d, blocked) {
  for (let k = x + d; k < b; k += d) if (blocked[k]) return false;
  return true;
}

const blockedBuf = new Uint8Array(26);
const attackBuf = new Int32Array(26);
const behindBuf = new Int32Array(26);

/**
 * A side's structure in pips, against the other side's checkers: its made points by their worth where the other
 * side still has checkers to pass, its longest prime, stacks and builders. Counted for both sides (ours minus
 * theirs), so the evaluation reads the same from either side.
 */
function structure(a, b) {
  // behind[p]: b's checkers that still have to pass a's point p (b's point q is a's 25 - q, b's bar a's 0)
  let run = 0;
  for (let p = 1; p <= 25; p++) {
    run += b[26 - p];
    behindBuf[p] = run;
  }
  let score = 0;
  let primeRun = 0;
  let prime = 0;
  for (let p = 1; p <= 24; p++) {
    const n = a[p];
    if (n >= 2) {
      score += POINT[p] * (behindBuf[p] > 0 ? 1 : 0.15);
      if (behindBuf[p] > 0 && p <= 18) {
        primeRun += 1;
        if (primeRun > prime) prime = primeRun;
      } else primeRun = 0;
      if (n > 3) score -= 0.7 * (n - 3);
    } else {
      primeRun = 0;
      if (n === 1 && p >= 7 && p <= 11 && behindBuf[p] > 0) score += 0.6; // a builder for the home board
    }
  }
  return score + PRIME[Math.min(6, prime)];
}

/** Contact, `me` just moved and `op` is on roll: an advantage in pips turned into equity. */
function contact(me, op, myPip, opPip) {
  let adv = opPip - myPip - 4;
  adv += structure(me, op) - structure(op, me);
  // their checkers in our numbering (their point q is our 25 - q, their bar our 0), and which of ours they must pass
  let nAtt = 0;
  for (let q = BAR; q >= 1; q--) if (op[q]) attackBuf[nAtt++] = 25 - q;
  let run = 0;
  for (let p = 1; p <= 25; p++) {
    run += op[26 - p];
    behindBuf[p] = run;
  }
  for (let p = 1; p <= 24; p++) blockedBuf[p] = me[p] >= 2 ? 1 : 0;
  // the home boards (their 1..6 is our 24..19): how hard a hit hurts, how hard it is to come in
  let theirHome = 0;
  for (let q = 1; q <= 6; q++) if (op[q] >= 2) theirHome += 1;
  let ourHome = 0;
  for (let p = 1; p <= 6; p++) if (me[p] >= 2) ourHome += 1;
  // our blots (they are on roll): the rolls that hit them, and the pips and the tempo a hit costs
  let risk = 0;
  for (let p = 1; p <= 24; p++) {
    if (me[p] !== 1 || behindBuf[p] === 0) continue;
    const shots = shotsAt(p, attackBuf, nAtt, blockedBuf, op[BAR]);
    if (!shots) continue;
    risk += (shots / 36) * (25 - p + 4) * (1 + 0.16 * theirHome);
  }
  adv -= risk;
  // checkers on the bar: theirs facing our home board, ours facing theirs
  if (op[BAR]) adv += op[BAR] * ((ourHome * ourHome) / 36) * 12 + (ourHome === 6 ? 10 * op[BAR] : 0);
  if (me[BAR]) adv -= me[BAR] * ((theirHome * theirHome) / 36) * 12 + (theirHome === 6 ? 10 * me[BAR] : 0);
  // gammons in contact: checkers still back while the other side bears off
  if (me[OFF] === 0 && op[OFF] > 0) for (let p = 19; p <= BAR; p++) adv -= 1.5 * me[p];
  if (op[OFF] === 0 && me[OFF] > 0) for (let q = 19; q <= BAR; q++) adv += 1.5 * op[q];
  return Math.tanh(adv / 40);
}

/** The worth of a position for `me`, who just moved (`op` is on roll), in equity. */
export function evaluate(me, op) {
  if (me[OFF] === CHECKERS || op[OFF] === CHECKERS) {
    const r = result({ s: [me, op] });
    return r.winner === 0 ? r.points : -r.points;
  }
  const myPip = pipsOf(me);
  const opPip = pipsOf(op);
  let myBack = 0;
  for (let p = BAR; p >= 1; p--) if (me[p]) { myBack = p; break; }
  let opBack = 0;
  for (let q = BAR; q >= 1; q--) if (op[q]) { opBack = q; break; }
  if (myBack + opBack <= 25) return race(me, op, myPip, opPip);
  return contact(me, op, myPip, opPip);
}

// ---------- choosing a play ----------

/** The other side's best answer to a roll, as equity for us (the side that moved before it). */
function bestReply(me, op, roll) {
  // the other side to play: its own arrays first
  const pos = { s: [op, me] };
  const replies = legalPlays(pos, 0, roll);
  let best = -Infinity;
  for (const r of replies) {
    const v = evaluate(r.me, r.op);
    if (v > best) best = v;
  }
  return -best;
}

/** One roll ahead: the average over the 21 rolls of the other side's best answer; null when `limit` passes first. */
function lookAhead(me, op, limit = Infinity) {
  if (me[OFF] === CHECKERS) return evaluate(me, op);
  let sum = 0;
  for (const r of ROLLS) {
    if (now() > limit) return null;
    sum += r.w * bestReply(me, op, r.roll);
  }
  return sum / 36;
}

/**
 * The plays of `roll` for `side` in `pos`, each with its worth, best first: [{ steps, me, op, score }].
 * `taken`: steps of this turn already played (a hint in the middle of a turn).
 */
export function rankPlays(pos, side, roll, { level = 'normaal', rand = Math.random, taken = [], ms, cands } = {}) {
  const set = SEARCH[level] ?? SEARCH.normaal;
  // the time budget counts from the start: the plays of a double are many
  const limit = now() + (ms ?? set.ms);
  const plays = legalPlays(pos, side, roll, taken);
  for (const p of plays) p.score = evaluate(p.me, p.op);
  plays.sort((a, b) => b.score - a.score);
  if (set.ahead && plays.length > 1) {
    const n = Math.min(plays.length, cands ?? set.cands);
    let done = 0;
    for (let i = 0; i < n; i++) {
      // a play far behind the best is not worth the look
      if (i > 0 && plays[i].score < plays[0].score - 0.4) break;
      // a look not finished in time is not counted (none finished: the evaluation's order stands)
      const ahead = lookAhead(plays[i].me, plays[i].op, limit);
      if (ahead === null) break;
      plays[i].ahead = ahead;
      done = i + 1;
    }
    const looked = plays.slice(0, done).sort((a, b) => b.ahead - a.ahead);
    for (const p of looked) p.score = p.ahead;
    plays.splice(0, done, ...looked);
  }
  if (set.noise > 0 && plays.length > 1) {
    for (const p of plays) p.noisy = p.score + set.noise * gauss(rand);
    plays.sort((a, b) => b.noisy - a.noisy);
  }
  return plays;
}

/** A normal deviate from `rand` (Box and Muller). */
function gauss(rand) {
  const u = Math.max(1e-9, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** The computer's play for `roll`: its steps (empty when the roll cannot be played). */
export function chooseMove(pos, side, roll, level, rand = Math.random, opts = {}) {
  const plays = rankPlays(pos, side, roll, { level, rand, ...opts });
  return plays.length ? plays[0].steps.slice(opts.taken?.length ?? 0) : [];
}

/** The hint: what Sterk would play with the dice still to play (`taken`: the steps already played this turn). */
export function hintMove(pos, side, roll, taken = [], opts = {}) {
  return chooseMove(pos, side, roll, HINT_LEVEL, () => 0.5, { ...opts, taken });
}

// ---------- the doubling cube ----------

/**
 * Per level, in equity of the side on roll (cubeless, gammons in it): `double` the least to offer a double with the
 * cube in the middle, `redouble` with the cube its own (owning it is worth something, so a little more), `tooGood`
 * from where it plays on for a gammon rather than let the other side drop, `take` the least to take a double;
 * `noise` Makkelijk's spread (it errs now and then, both ways).
 */
export const CUBE = Object.freeze({
  makkelijk: Object.freeze({ double: 0.5, redouble: 0.6, tooGood: 0.95, take: -0.5, noise: 0.14 }),
  normaal: Object.freeze({ double: 0.45, redouble: 0.55, tooGood: 0.92, take: -0.5, noise: 0 }),
  sterk: Object.freeze({ double: 0.42, redouble: 0.52, tooGood: 0.92, take: -0.55, noise: 0 }),
});

/**
 * The equity of `side` on roll in `pos` (before its throw), cubeless with gammons: Sterk over the 21 rolls, each with
 * its best play (one roll ahead), the others the evaluation. `limit`: Sterk's time (not finished: the evaluation).
 */
export function equityOnRoll(pos, side, level = 'normaal', limit = Infinity) {
  const me = pos.s[side];
  const op = pos.s[other(side)];
  if (level === 'sterk') {
    // lookAhead answers for the side that just moved (`op` here), over the rolls of the side on roll
    const v = lookAhead(op, me, limit);
    if (v !== null) return -v;
  }
  return -evaluate(op, me);
}

/**
 * Whether `side` playing on may well win a gammon: the other side bore off none and still has a checker on the bar
 * or three or more far from home (its points 13 to 24). Only then is a big lead "too good" to double: without
 * gammon chances the double that the other side drops is the most a lead can win.
 */
function gammonChances(pos, side) {
  const op = pos.s[other(side)];
  if (op[OFF] > 0) return false;
  if (op[BAR] > 0) return true;
  let far = 0;
  for (let q = 13; q <= 24; q++) far += op[q];
  return far >= 3;
}

const away = (m, side) => m.target - m.score[side];

/**
 * Does `side`, on roll in `pos` before its throw, offer a double? `cube` { value, owner }, `m` the match: { target
 * (1: one game), score: [two], crawford (this game is the Crawford game) }. Answers { double, eq, why }.
 * In a match the score decides first: no double that cannot change the match (a win at this cube already wins
 * it, or it stands one point from the match itself), and a free double when the other side already wins the match
 * with one game at this cube (after the Crawford game the side behind doubles at once). Else the equity against the
 * level's thresholds: from `double` (or `redouble`), not when it is too good (it plays on for the gammon).
 */
export function cubeOffer(pos, side, cube, m = { target: 1, score: [0, 0], crawford: false }, level = 'normaal', rand = Math.random, limit = Infinity) {
  if (!mayDouble(cube, side, m.crawford)) return { double: false, eq: null, why: 'rule' };
  if (m.target > 1 && (away(m, side) <= 1 || cube.value >= away(m, side))) return { double: false, eq: null, why: 'match' };
  const t = CUBE[level] ?? CUBE.normaal;
  const eq = equityOnRoll(pos, side, level, limit) + (t.noise ? t.noise * gauss(rand) : 0);
  const tooGood = eq >= t.tooGood && gammonChances(pos, side);
  // a free double: the other side already wins the match with one game at this cube (after the Crawford game, the
  // side one point away at once), so a bigger cube costs nothing; unless it is too good, playing on for a gammon
  if (m.target > 1 && cube.value >= away(m, other(side)) && !tooGood) return { double: true, eq, why: 'free' };
  const from = cube.owner === side ? t.redouble : t.double;
  return { double: eq >= from && !tooGood, eq, why: tooGood ? 'too good' : 'equity' };
}

/**
 * Does `side` take a double that the other side (on roll) just offered? Answers { take, eq, why }. In a match: a
 * drop that would lose the match is never right (take); one point from the match itself, when taking puts the match
 * on this game (the doubled cube wins it for the other side), the take needs an even game (dropping keeps the lead,
 * as at 4-3 of 5: a drop is 4-4); else its equity against the level's `take`.
 */
export function cubeTake(pos, side, cube, m = { target: 1, score: [0, 0], crawford: false }, level = 'normaal', rand = Math.random, limit = Infinity) {
  const doubler = other(side);
  if (m.target > 1 && cube.value >= away(m, doubler)) return { take: true, eq: null, why: 'match' };
  const t = CUBE[level] ?? CUBE.normaal;
  const eq = -equityOnRoll(pos, doubler, level, limit) + (t.noise ? t.noise * gauss(rand) : 0);
  const allIn = m.target > 1 && away(m, side) === 1 && cube.value * 2 >= away(m, doubler);
  return { take: eq >= (allIn ? 0 : t.take), eq, why: allIn ? 'match point' : 'equity' };
}

/**
 * A cube question from the page (the worker's job, or the page itself when there is no worker), checked: { cube:
 * 'offer' | 'take', pos, side, value, owner, match: { target, score, crawford }, level, seed }. Answers { double }
 * or { take }; throws on a bad question.
 */
export function cubeJob(q, limit = Infinity) {
  const { pos, side, level, seed } = q;
  const cube = { value: q.value, owner: q.owner ?? null };
  const m = q.match || {};
  const score = Array.isArray(m.score) && m.score.length === 2 && m.score.every((x) => Number.isInteger(x) && x >= 0) ? m.score : null;
  if (!validPosition(pos) || (side !== 0 && side !== 1) || !LEVELS.includes(level) || !validCube(cube) || !score || !(m.target === 1 || m.target === 5)) throw new Error('bad cube job');
  const match = { target: m.target, score, crawford: !!m.crawford };
  const rand = mulberry32(seed >>> 0);
  if (q.cube === 'offer') return { double: cubeOffer(pos, side, cube, match, level, rand, limit).double };
  if (q.cube === 'take') return { take: cubeTake(pos, side, cube, match, level, rand, limit).take };
  throw new Error('bad cube job');
}

export { other };
