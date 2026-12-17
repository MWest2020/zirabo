#!/usr/bin/env node
// Guard: a build that ships to players never carries the test build (docs/how-to/test-build.md;
// Mark, 17 Dec 2026: everything open on the branch previews, never in production or the app).
//
//   node scripts/check-no-test-build.mjs [dir ...]     default: public/
//
// A dir is a build of the site as it ships: public/ (what `scripts/deploy.sh` puts on
// honeybomb.pages.dev, and later honeybomb.westerweel.work), app/www/ (scripts/build-app.mjs),
// android/app/src/main/assets/public (after `cap sync android`) or base/assets/public unpacked from
// the AAB (android.yml). It fails when
//   - js/klassiek/test-build.js is anything but `export const TEST_BUILD = null;` and `//` comment lines;
//   - any file carries the test build's marker or its sentences (scripts/test-build.on.js);
//   - sw.js has the test build's cache name (…-test).
// scripts/stage-preview.sh makes the one copy that may have them (tests/unit/test-build.test.mjs
// proves this guard catches that copy).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEST_BUILD as ON } from './test-build.on.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const show = (f) => (relative(ROOT, f).startsWith('..') ? f : relative(ROOT, f));

/** The flag file, relative to a build dir. */
export const FLAG_FILE = join('js', 'klassiek', 'test-build.js');
export const NULL_LINE = 'export const TEST_BUILD = null;';

/** What gives the test build away: its marker and its sentences in both languages (not the one word "Testversie"). */
export function needles() {
  const words = Object.values(ON.strings).flatMap((t) => [t.title, t.settings]);
  return [...new Set([ON.marker, ...words])];
}

// every file, a symlinked file too (read through the link); a symlinked folder is a problem of its own
function files(dir, problems) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const f = join(dir, d.name);
    if (d.isDirectory()) return files(f, problems);
    if (d.isFile()) return [f];
    if (d.isSymbolicLink()) {
      const st = statSync(f, { throwIfNoEntry: false });
      if (st?.isFile()) return [f];
      problems.push(`${show(f)}: a symlink the guard cannot check; a build that ships has none`);
    }
    return [];
  });
}

/** test-build.js in a build that ships: `//` comment lines, blank lines and the null line, nothing else. */
export function flagFileOk(src) {
  if (/[\r\u2028\u2029]/.test(src)) return false; // other line ends could end a // comment early
  const code = src.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l));
  return code.length === 1 && code[0] === NULL_LINE;
}

/** The problems in one build dir; [] when it is clean. */
export function checkDir(dir) {
  const problems = [];
  const flag = join(dir, FLAG_FILE);
  if (!existsSync(join(dir, 'puzzels', 'index.html')) || !existsSync(flag)) {
    return [`${dir}: not a build of the site (no puzzels/index.html or ${FLAG_FILE}); check the path`];
  }
  if (!flagFileOk(readFileSync(flag, 'utf8'))) problems.push(`${show(flag)}: must be exactly \`${NULL_LINE}\` in a build that ships`);
  const look = needles().map((n) => [n, Buffer.from(n, 'utf8')]);
  for (const f of files(dir, problems)) {
    const buf = readFileSync(f);
    for (const [n, b] of look) if (buf.includes(b)) problems.push(`${show(f)}: carries the test build (${JSON.stringify(n)})`);
  }
  const sw = join(dir, 'sw.js');
  if (existsSync(sw) && /const CACHE = '[^']*-test';/.test(readFileSync(sw, 'utf8'))) problems.push(`${show(sw)}: the test build's cache name`);
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.slice(2);
  const list = (dirs.length ? dirs : [join(ROOT, 'public')]).map((d) => resolve(d));
  const all = list.flatMap((d) => checkDir(d));
  if (all.length) {
    console.error('A build that ships carries the test build (docs/how-to/test-build.md):');
    for (const p of all) console.error(` - ${p}`);
    process.exit(1);
  }
  console.log(`no test build in ${(dirs.length ? dirs : ['public']).join(', ')}`);
}
