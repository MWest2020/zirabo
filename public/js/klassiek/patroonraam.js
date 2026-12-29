// Patroonraam (flag 'patroonraam'; Mark, mail 29 Dec 2026): a 3 x 3 grid of figures in which every row follows
// the same rules, the bottom-right square missing. Our own rule-based generator (no item set of any test):
// four attributes (shape, count, direction, colour), each either the same everywhere or under one row rule:
//   'row'   the same within a row, another value in every row
//   'prog'  a step along the row (count +1 or -1; direction a quarter turn with or against the clock)
//   'dist'  three values, each once in every row (a Latin square)
// The level is the number of attributes under a rule: Makkelijk 1, Normaal 2, Moeilijk 3. The options are
// balanced (a design where each tested attribute's right value is in exactly half the options, or a third
// for three values), so counting which value is most common among them never finds the answer. Every
// puzzle is checked here against every reading of the grid a player might reasonably take (constant, per
// row, per column, a step per row or column, three each once per row or column, a sum for the count): all
// readings that fit the eight visible squares must name the same missing square, or the grid is thrown
// away. tests/unit/patroonraam.test.mjs checks the same with a checker of its own. Pure functions, no DOM.
import { makeRng } from './rng.js';

export const PATROON_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const PATROON_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
/** Attributes under a rule, per level. */
export const RULES_PER_LEVEL = { makkelijk: 1, normaal: 2, moeilijk: 3 };
/** Options per level (balanced designs: 2 x 2, 3 x 2, six corners of a cube). */
export const OPTIONS_PER_LEVEL = { makkelijk: 4, normaal: 6, moeilijk: 6 };

export const ATTRS = ['shape', 'count', 'rot', 'colour'];
/** Shapes without a direction of their own (never turned). */
export const PLAIN = ['cirkel', 'vierkant', 'driehoek', 'ster', 'kruis'];
/** Shapes with one clear direction (used when the direction is under a rule): a quarter turn is unmistakable. */
export const POINTED = ['pijl', 'druppel', 'halfrond'];
/** Colours: light, middle, dark; they differ in lightness as much as in hue (Okabe-Ito yellow and vermilion, a dark blue). */
export const COLOURS = ['geel', 'oranje', 'blauw'];
/** Directions in quarter turns from "up", with the clock. */
export const ROTS = [0, 1, 2, 3];
export const COUNTS = [1, 2, 3, 4];

const domain = (attr, pointed) => (attr === 'shape' ? (pointed ? POINTED : PLAIN) : attr === 'count' ? COUNTS : attr === 'rot' ? ROTS : COLOURS);
const KINDS = { shape: ['row', 'dist'], count: ['row', 'prog', 'dist'], rot: ['row', 'prog', 'dist'], colour: ['row', 'dist'] };

/** The value of `attr` in row r, column c under `rule`. */
export function fill(rule, r, c) {
  if (rule.kind === 'const') return rule.value;
  if (rule.kind === 'row') return rule.rows[r];
  if (rule.kind === 'prog') {
    const v = rule.rows[r] + rule.step * c;
    return rule.mod ? ((v % rule.mod) + rule.mod) % rule.mod : v;
  }
  return rule.set[(c + rule.shift * r + rule.offset) % 3]; // dist
}

function makeRule(rng, attr, kind, pointed) {
  const dom = domain(attr, pointed);
  if (kind === 'const') return { attr, kind, value: attr === 'rot' ? 0 : attr === 'count' ? rng.pick([1, 2, 3]) : rng.pick(dom) };
  if (kind === 'row') return { attr, kind, rows: rng.shuffle(dom).slice(0, 3) };
  if (kind === 'dist') return { attr, kind, set: rng.shuffle(dom).slice(0, 3), shift: rng.pick([1, 2]), offset: rng.int(3) };
  // prog
  if (attr === 'count') {
    const step = rng.pick([1, -1]);
    return { attr, kind, step, rows: [0, 1, 2].map(() => (step > 0 ? rng.pick([1, 2]) : rng.pick([3, 4]))) };
  }
  return { attr, kind, step: rng.pick([1, -1]), mod: 4, rows: [0, 1, 2].map(() => rng.int(4)) };
}

/**
 * Every rule the generator can draw for `attr` (with pointed shapes or not), for the tests: the space of one
 * property is finite, so its every grid can be checked.
 */
export function ruleSpace(attr, pointed) {
  const dom = domain(attr, pointed);
  const out = [];
  const perms3 = [];
  for (const a of dom) for (const b of dom) for (const c of dom) if (a !== b && b !== c && a !== c) perms3.push([a, b, c]);
  for (const rows of perms3) out.push({ attr, kind: 'row', rows });
  for (const set of perms3) for (const shift of [1, 2]) for (let offset = 0; offset < 3; offset++) out.push({ attr, kind: 'dist', set, shift, offset });
  if (attr === 'count') {
    for (const step of [1, -1]) {
      const bases = step > 0 ? [1, 2] : [3, 4];
      for (const a of bases) for (const b of bases) for (const c of bases) out.push({ attr, kind: 'prog', step, rows: [a, b, c] });
    }
  }
  if (attr === 'rot') {
    for (const step of [1, -1]) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) out.push({ attr, kind: 'prog', step, mod: 4, rows: [a, b, c] });
  }
  return out;
}

/** The 3 x 3 values of one rule, for the tests. */
export const ruleGrid = (rule) => [0, 1, 2].map((r) => [0, 1, 2].map((c) => ({ [rule.attr]: fill(rule, r, c) })));

// ---------- the readings of a grid (the generator's own check; the tests have an independent one) ----------

/** Every value the readings of `attr` that fit the eight visible squares give for the missing one. */
export function readings(grid, attr) {
  const v = (r, c) => grid[r][c][attr];
  const out = new Set();
  const cyc = attr === 'rot';
  const sub = (a, b) => (cyc ? (((a - b) % 4) + 4) % 4 : a - b);
  const add = (a, b) => (cyc ? (((a + b) % 4) + 4) % 4 : a + b);
  const numeric = attr === 'count' || attr === 'rot';
  for (const t of [false, true]) {
    // t: read by columns (the grid transposed); the missing square stays at (2, 2)
    const g = (r, c) => (t ? v(c, r) : v(r, c));
    const full = [0, 1].map((r) => [g(r, 0), g(r, 1), g(r, 2)]);
    const last = [g(2, 0), g(2, 1)];
    // the same within each line
    if (full.every((l) => l[0] === l[1] && l[1] === l[2]) && last[0] === last[1]) out.add(last[0]);
    // a step along each line (the same step everywhere, or each line its own)
    if (numeric) {
      const d = sub(last[1], last[0]);
      if (full.every((l) => sub(l[1], l[0]) === sub(l[2], l[1]))) out.add(add(last[1], d));
    }
    // three values, each once in every line
    const set = new Set(full[0]);
    if (set.size === 3 && full.every((l) => new Set(l).size === 3 && l.every((x) => set.has(x)))
      && last[0] !== last[1] && last.every((x) => set.has(x))) out.add([...set].find((x) => !last.includes(x)));
    // a count: the third from the first two (a sum, a difference either way or without sign, a product), or
    // every line adding up to the same total
    if (attr === 'count') {
      const ops = [(a, b) => a + b, (a, b) => a - b, (a, b) => b - a, (a, b) => Math.abs(a - b), (a, b) => a * b];
      for (const op of ops) if (full.every((l) => l[2] === op(l[0], l[1]))) out.add(op(last[0], last[1]));
      const total = full[0][0] + full[0][1] + full[0][2];
      if (full.every((l) => l[0] + l[1] + l[2] === total)) out.add(total - last[0] - last[1]);
      // the line totals in a step of their own (say 6, 7, 8)
      // (two totals always make a step, so this reading only counts where the step is not nothing: a steady
      // total is the reading above)
      const t1 = full[1][0] + full[1][1] + full[1][2];
      if (t1 !== total) out.add(2 * t1 - total - last[0] - last[1]);
    }
    // a direction: the third turned by the first two together (a sum or a difference of quarter turns)
    if (cyc) {
      const ops = [(a, b) => a + b, (a, b) => a - b, (a, b) => b - a];
      for (const op of ops) if (full.every((l) => l[2] === sub(op(l[0], l[1]), 0))) out.add(sub(op(last[0], last[1]), 0));
    }
  }
  // the same everywhere
  const seen = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (r < 2 || c < 2) seen.push(v(r, c));
  if (seen.every((x) => x === seen[0])) out.add(seen[0]);
  // a reading that names a value no square can have (a count of 0 or 5) is no answer a player could pick
  if (attr === 'count') for (const x of [...out]) if (!COUNTS.includes(x)) out.delete(x);
  return out;
}

/** True when every reading of every attribute names the same missing square, and that square is `answer`. */
export function unambiguous(grid, answer) {
  return ATTRS.every((a) => {
    const r = readings(grid, a);
    return r.size === 1 && r.has(answer[a]);
  }) && !coupled(grid, answer);
}

/**
 * True when one property gives another away over the eight visible squares (every square with value x of A
 * has value y of B) and that link names another value for B at the gap than the rules do: a player who reads
 * "the stars are always yellow" would then pick the wrong square.
 */
export function coupled(grid, answer) {
  const seen = grid.flat().slice(0, 8);
  for (const a of ATTRS) for (const b of ATTRS) {
    if (a === b) continue;
    const link = new Map();
    let fn = true;
    for (const sq of seen) {
      if (link.has(sq[a]) && link.get(sq[a]) !== sq[b]) { fn = false; break; }
      link.set(sq[a], sq[b]);
    }
    if (fn && link.has(answer[a]) && link.get(answer[a]) !== answer[b]) return true;
  }
  return false;
}

/**
 * The rules of a puzzle with two or three are really separate: at most one 'row' (two would be one pattern,
 * AAA BBB CC?), at most one 'prog' (two would step together), and no two 'dist' with the same shift (they
 * would move as one permuted tile).
 */
export function separate(rules) {
  const ruled = rules.filter((r) => r.kind !== 'const');
  const n = (k) => ruled.filter((r) => r.kind === k).length;
  const shifts = ruled.filter((r) => r.kind === 'dist').map((r) => r.shift);
  return n('row') <= 1 && n('prog') <= 1 && new Set(shifts).size === shifts.length;
}

// ---------- options ----------

/** A wrong value for `attr` near the answer: what a player who misread the rule would pick. */
function wrongValues(rng, rule, answer, pointed, n) {
  const dom = domain(rule.attr, pointed);
  const right = answer[rule.attr];
  let near = [];
  if (rule.kind === 'prog' && rule.attr === 'count') near = [right - rule.step, right + rule.step];
  else if (rule.kind === 'prog') near = [(right + 2) % 4, (right - rule.step + 4) % 4];
  else if (rule.kind === 'row' || rule.kind === 'dist') near = [...(rule.rows ?? rule.set)];
  near = rng.shuffle([...new Set(near)].filter((x) => x !== right && dom.includes(x)));
  const rest = rng.shuffle(dom.filter((x) => x !== right && !near.includes(x)));
  return [...near, ...rest].slice(0, n);
}

/** The options: the answer and balanced wrong ones, shuffled. */
function makeOptions(rng, level, rules, answer, pointed) {
  const ruled = rng.shuffle(rules.filter((r) => r.kind !== 'const'));
  const fixed = rng.shuffle(rules.filter((r) => r.kind === 'const' && !(r.attr === 'rot' && !pointed)));
  const set = (base, attr, value) => ({ ...base, [attr]: value });
  let opts = [];
  if (level === 'makkelijk') {
    // 2 x 2: the ruled attribute, and one that stays the same everywhere
    const [a] = ruled;
    const b = fixed[0];
    const wa = wrongValues(rng, a, answer, pointed, 1)[0];
    const wb = rng.pick(domain(b.attr, pointed).filter((x) => x !== answer[b.attr]));
    opts = [answer, set(answer, a.attr, wa), set(answer, b.attr, wb), set(set(answer, a.attr, wa), b.attr, wb)];
  } else if (level === 'normaal') {
    // 3 x 2: one ruled attribute with three values, the other with two
    const [a, b] = ruled;
    const wa = wrongValues(rng, a, answer, pointed, 2);
    const wb = wrongValues(rng, b, answer, pointed, 1)[0];
    for (const x of [answer[a.attr], ...wa]) for (const y of [answer[b.attr], wb]) opts.push(set(set(answer, a.attr, x), b.attr, y));
  } else {
    // six corners of the cube of three ruled attributes: all but two opposite ones, so every attribute is
    // right in three options and wrong in three
    const [a, b, c] = ruled;
    const w = [a, b, c].map((r) => wrongValues(rng, r, answer, pointed, 1)[0]);
    const drop = rng.int(3); // drop the corner wrong only in this attribute, and its opposite
    for (let m = 0; m < 8; m++) {
      const bits = [m & 1, (m >> 1) & 1, (m >> 2) & 1];
      const only = bits.every((x, i) => (i === drop ? x === 1 : x === 0));
      const opposite = bits.every((x, i) => (i === drop ? x === 0 : x === 1));
      if (only || opposite) continue;
      let o = answer;
      [a, b, c].forEach((r, i) => { if (bits[i]) o = set(o, r.attr, w[i]); });
      opts.push(o);
    }
  }
  return rng.shuffle(opts);
}

const same = (x, y) => ATTRS.every((a) => x[a] === y[a]);

/**
 * A puzzle from `seed` at `level`: { level, rules (one per attribute), grid (3 x 3, [2][2] the answer),
 * answer, options, answerIndex, ruled (the number of rules) }.
 */
export function makePuzzle(seed, level = 'makkelijk') {
  const n = RULES_PER_LEVEL[level] ?? 1;
  const rng = makeRng(`patroonraam:${level}:${seed}`);
  for (let attempt = 0; attempt < 500; attempt++) {
    const chosen = rng.shuffle(ATTRS).slice(0, n);
    const pointed = chosen.includes('rot');
    const rules = ATTRS.map((attr) => makeRule(rng, attr, chosen.includes(attr) ? rng.pick(KINDS[attr]) : 'const', pointed));
    // Makkelijk: a direction that turns is shown with a single figure, so the turn is plain to see
    if (level === 'makkelijk' && pointed) rules[1] = { attr: 'count', kind: 'const', value: 1 };
    if (!separate(rules)) continue;
    const grid = [0, 1, 2].map((r) => [0, 1, 2].map((c) => Object.fromEntries(rules.map((rule) => [rule.attr, fill(rule, r, c)]))));
    const answer = grid[2][2];
    if (!ATTRS.every((a) => domain(a, pointed).includes(answer[a]))) continue;
    if (!grid.flat().every((sq) => ATTRS.every((a) => domain(a, pointed).includes(sq[a])))) continue;
    // a ruled attribute must change somewhere among the visible squares (else it is no rule to see)
    if (rules.some((r) => r.kind !== 'const' && new Set(grid.flat().slice(0, 8).map((sq) => sq[r.attr])).size < 2)) continue;
    if (!unambiguous(grid, answer)) continue;
    const options = makeOptions(rng, level, rules, answer, pointed);
    if (options.length !== OPTIONS_PER_LEVEL[level]) continue;
    if (options.some((o, i) => options.findIndex((p) => same(o, p)) !== i)) continue;
    if (!options.every((o) => ATTRS.every((a) => domain(a, pointed).includes(o[a])))) continue;
    return { seed, level, rules, grid, answer, options, answerIndex: options.findIndex((o) => same(o, answer)), ruled: n, pointed };
  }
  throw new Error(`patroonraam: no puzzle for ${seed} at ${level}`);
}

export const matches = same;

/** The attribute the first hint names: one that is under a rule. */
/** The property the first hint names: one of the ruled ones, picked by the seed (not always the first in order). */
export function hintAttr(p) {
  const ruled = p.rules.filter((r) => r.kind !== 'const');
  let h = 7;
  for (const ch of String(p.seed)) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return ruled[h % ruled.length].attr;
}

/** The wrong option the second hint strikes out: always the same one for a puzzle, never the answer. */
export function struckOption(p) {
  const wrong = p.options.map((_, i) => i).filter((i) => i !== p.answerIndex);
  let h = 0;
  for (const ch of String(p.seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return wrong[h % wrong.length];
}

/**
 * The rules as data for the page's sentences: one entry per ruled attribute, { attr, kind, step } for a step
 * and { attr, kind, values } otherwise (the values the page names in words).
 */
export function explain(p) {
  const out = [];
  for (const r of p.rules) {
    if (r.kind === 'const') continue;
    if (r.kind === 'prog') out.push({ attr: r.attr, kind: r.kind, step: r.step });
    else out.push({ attr: r.attr, kind: r.kind, values: r.kind === 'row' ? r.rows : r.set });
  }
  return out;
}

/** The pixel layout of n figures in a square of 100: their centres and their size (radius). */
export function layout(n) {
  if (n === 1) return { r: 27, at: [[50, 50]] };
  if (n === 2) return { r: 18, at: [[28, 50], [72, 50]] };
  if (n === 3) return { r: 16, at: [[50, 29], [28, 70], [72, 70]] };
  return { r: 16, at: [[29, 29], [71, 29], [29, 71], [71, 71]] };
}

/** An SVG path of `shape` with radius r around (0, 0), pointing up (a direction is added with a rotate). */
export function shapePath(shape, r) {
  const f = (x) => +x.toFixed(2);
  const poly = (pts) => `M${pts.map(([x, y]) => `${f(x * r)} ${f(y * r)}`).join('L')}Z`;
  switch (shape) {
    case 'cirkel': return `M${f(-0.92 * r)} 0a${f(0.92 * r)} ${f(0.92 * r)} 0 1 0 ${f(1.84 * r)} 0a${f(0.92 * r)} ${f(0.92 * r)} 0 1 0 ${f(-1.84 * r)} 0Z`;
    case 'vierkant': return poly([[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]);
    case 'driehoek': return poly([[0, -0.95], [0.95, 0.72], [-0.95, 0.72]]);
    case 'ster': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? 0.45 : 1;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad + 0.08]);
      }
      return poly(pts);
    }
    case 'kruis': return poly([[-0.3, -0.9], [0.3, -0.9], [0.3, -0.3], [0.9, -0.3], [0.9, 0.3], [0.3, 0.3], [0.3, 0.9], [-0.3, 0.9], [-0.3, 0.3], [-0.9, 0.3], [-0.9, -0.3], [-0.3, -0.3]]);
    case 'pijl': return poly([[0, -1], [0.8, -0.1], [0.3, -0.1], [0.3, 0.95], [-0.3, 0.95], [-0.3, -0.1], [-0.8, -0.1]]);
    case 'druppel': return `M0 ${f(-1 * r)}C${f(0.35 * r)} ${f(-0.55 * r)} ${f(0.72 * r)} ${f(-0.15 * r)} ${f(0.72 * r)} ${f(0.25 * r)}A${f(0.72 * r)} ${f(0.72 * r)} 0 0 1 ${f(-0.72 * r)} ${f(0.25 * r)}C${f(-0.72 * r)} ${f(-0.15 * r)} ${f(-0.35 * r)} ${f(-0.55 * r)} 0 ${f(-1 * r)}Z`;
    case 'halfrond': return `M${f(-0.95 * r)} ${f(0.4 * r)}A${f(0.95 * r)} ${f(0.95 * r)} 0 0 1 ${f(0.95 * r)} ${f(0.4 * r)}Z`;
    default: throw new Error(shape);
  }
}
