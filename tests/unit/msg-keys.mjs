// The keys the code asks for: every string literal in the first argument of a msg( call in
// public/js/klassiek (tests/unit/lang.test.mjs checks each is in every language's table).
import { readFileSync, readdirSync } from 'node:fs';

const DIR = new URL('../../public/js/klassiek/', import.meta.url);

/** The end (exclusive) of the string or template literal that starts at src[i]. */
function skipString(src, i) {
  const q = src[i];
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === '\\') { j++; continue; }
    if (q === '`' && src[j] === '$' && src[j + 1] === '{') { j = skipBalanced(src, j + 1) - 1; continue; }
    if (src[j] === q) return j + 1;
  }
  throw new Error(`unterminated string at ${i}`);
}

/** The end (exclusive) of the bracket that opens at src[i]. */
function skipBalanced(src, i) {
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '"' || c === "'" || c === '`') { j = skipString(src, j) - 1; continue; }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') { depth--; if (!depth) return j + 1; }
  }
  throw new Error(`unbalanced at ${i}`);
}

/** The first argument's text of the call whose '(' is at src[open]. */
function firstArg(src, open) {
  const end = skipBalanced(src, open);
  const inner = src.slice(open + 1, end - 1);
  let depth = 0;
  for (let j = 0; j < inner.length; j++) {
    const c = inner[j];
    if (c === '"' || c === "'" || c === '`') { j = skipString(inner, j) - 1; continue; }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') depth--;
    else if (c === ',' && !depth) return inner.slice(0, j);
  }
  return inner;
}

const unquote = (s) => s.slice(1, -1).replace(/\\(.)/g, '$1');

/** [{ file, key }] for every literal key, and `dynamic`: calls whose key is not a literal. */
export function msgKeys(files = readdirSync(DIR).filter((f) => f.endsWith('.js') && !/^lang(-\w+)?\.js$/.test(f))) {
  const keys = [];
  const dynamic = [];
  for (const file of files) {
    const src = readFileSync(new URL(file, DIR), 'utf8');
    for (const m of src.matchAll(/(?<![\w$.])msg\(/g)) {
      const arg = firstArg(src, m.index + 3);
      const lits = [...arg.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => unquote(x[0]));
      if (!lits.length) dynamic.push(`${file}: msg(${arg.trim()}`);
      for (const key of lits) keys.push({ file, key });
    }
  }
  return { keys, dynamic };
}
