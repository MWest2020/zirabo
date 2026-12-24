// Backgammon's levels against each other (docs/design.md, "Backgammon"): self-play games with the game's own dice
// (one seeded random source for both sides), each pairing played from both seats on the same dice, so luck
// cancels out as far as it can. Prints games, points (cubeless: a gammon counts two, a backgammon three) and the time per move.
//   node scripts/backgammon-match.mjs sterk normaal 100        # 100 pairs of games
//   node scripts/backgammon-match.mjs normaal makkelijk 200 --ms=800
import { YOU, CPU, newPosition, legalPlays, result, throwDie } from '../public/js/klassiek/backgammon.js';
import { chooseMove, mulberry32, seedOf } from '../public/js/klassiek/backgammon-ai.js';
import { makeRng } from '../public/js/klassiek/rng.js';

/** One game: `players[side]` a level; the dice from `seed`. Returns { winner, points, moves, ms } */
export function playGame(players, seed, { ms } = {}) {
  const rng = makeRng(`bg-match:${seed}`);
  let pos = newPosition();
  // the opening: one die each until they differ; the higher plays both
  let a;
  let b;
  do { a = throwDie(rng); b = throwDie(rng); } while (a === b);
  let side = a > b ? YOU : CPU;
  let roll = [a, b];
  let turns = 0;
  const time = [0, 0];
  const moves = [0, 0];
  for (;;) {
    const t0 = performance.now();
    const steps = chooseMove(pos, side, roll, players[side], mulberry32(seedOf(seed, turns)), ms ? { ms } : {});
    time[side] += performance.now() - t0;
    moves[side] += 1;
    if (steps.length) {
      const play = legalPlays(pos, side, roll).find((p) => p.steps.length === steps.length && p.steps.every((s, i) => s.from === steps[i].from && s.die === steps[i].die));
      if (!play) throw new Error('an illegal play');
      pos = { s: side === YOU ? [play.me, play.op] : [play.op, play.me] };
    }
    const end = result(pos);
    if (end) return { ...end, time, moves };
    side = 1 - side;
    roll = [throwDie(rng), throwDie(rng)];
    turns += 1;
    if (turns > 3000) throw new Error('an endless game');
  }
}

/** `pairs` pairs of games of level `x` against level `y`, each pair on the same dice with the seats swapped. */
export function match(x, y, pairs, { ms, seed = 'm', onGame } = {}) {
  const score = { games: [0, 0], points: [0, 0], gammons: [0, 0], ms: [0, 0], moves: [0, 0] };
  for (let i = 0; i < pairs; i++) {
    for (const swap of [false, true]) {
      const players = swap ? [y, x] : [x, y];
      const g = playGame(players, `${seed}${i}`, { ms });
      const w = (g.winner === YOU) !== swap ? 0 : 1; // 0: x won, 1: y won
      score.games[w] += 1;
      score.points[w] += g.points;
      if (g.gammon) score.gammons[w] += 1;
      for (const s of [YOU, CPU]) {
        const who = (s === YOU) !== swap ? 0 : 1;
        score.ms[who] += g.time[s];
        score.moves[who] += g.moves[s];
      }
      onGame?.(score);
    }
  }
  return score;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [x = 'sterk', y = 'normaal', n = '50'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const ms = Number(process.argv.find((a) => a.startsWith('--ms='))?.slice(5)) || undefined;
  const t0 = performance.now();
  const s = match(x, y, Number(n), { ms, onGame: (sc) => { if ((sc.games[0] + sc.games[1]) % 20 === 0) process.stderr.write(`${sc.games.join('-')} `); } });
  const total = s.games[0] + s.games[1];
  console.log(`\n${x} vs ${y}: games ${s.games[0]}-${s.games[1]} of ${total} (${((100 * s.games[0]) / total).toFixed(1)}%), points ${s.points[0]}-${s.points[1]}, gammons ${s.gammons[0]}-${s.gammons[1]}`);
  console.log(`ms per move: ${x} ${(s.ms[0] / s.moves[0]).toFixed(1)}, ${y} ${(s.ms[1] / s.moves[1]).toFixed(1)}; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
