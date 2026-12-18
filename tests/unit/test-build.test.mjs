// The test build (docs/how-to/test-build.md): everything open on a branch preview of the Pages project,
// never on honeybomb.pages.dev, honeybomb.westerweel.work, localhost or in the app; and the guard that
// keeps it out of every build that ships.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, copyFileSync, chmodSync, readdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { TEST_HOST, isTestHost, testUnlockOn, showTestBadge, testText } from '../../public/js/klassiek/test-unlock.js';
import { TEST_BUILD } from '../../public/js/klassiek/test-build.js';
import { TEST_BUILD as ON } from '../../scripts/test-build.on.js';
import { testUnlocked, isUnlocked, unlockSource } from '../../public/js/klassiek/platform.js';
import { checkDir, flagFileOk, needles, NULL_LINE } from '../../scripts/check-no-test-build.mjs';
import { build } from '../../scripts/build-app.mjs';
import { installFakeApp } from '../fake-play.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const cfg = JSON.parse(read('public/config.json'));

// ---------- the host rule ----------

test('the host rule: one label before honeybomb.pages.dev, nothing else', () => {
  const yes = [
    'feat-test-unlock.honeybomb.pages.dev', // a branch alias
    'testversie.honeybomb.pages.dev',
    '1a2b3c4d.honeybomb.pages.dev', // a deployment's own address
    'x.honeybomb.pages.dev',
    'X.HONEYBOMB.PAGES.DEV', // hostnames are case-insensitive
    'x.honeybomb.pages.dev.', // the fully qualified form
  ];
  const no = [
    'honeybomb.pages.dev', // the production deployment (behind Access, but it is production)
    'honeybomb.westerweel.work', 'cortibo.nl', 'www.cortibo.nl', // production's own domains
    'zirabo.westerweel.work', 'zirabo.pages.dev', 'x.zirabo.pages.dev', // the public site
    'x.honeybomb.pages.dev.evil.com',
    'a.b.honeybomb.pages.dev', // two labels
    'xhoneybomb.pages.dev', 'evil-honeybomb.pages.dev', 'honeybomb.pages.dev.evil.com',
    'x.honeybomb-pages.dev', 'x.honeybomb.pages.devx', 'x.honeybombxpages.dev',
    '.honeybomb.pages.dev', '-x.honeybomb.pages.dev', 'x-.honeybomb.pages.dev', 'x_y.honeybomb.pages.dev',
    'x.honeybomb.pages.dev:443', 'https://x.honeybomb.pages.dev', 'x.honeybomb.pages.dev/',
    'x.honeybomb.pages.dev..', ' x.honeybomb.pages.dev', 'x.honeybomb.pages.dev\n',
    'localhost', '127.0.0.1', '[::1]', '::1', 'other.pages.dev', '',
  ];
  for (const h of yes) assert.equal(isTestHost(h), true, h);
  for (const h of no) assert.equal(isTestHost(h), false, h);
  for (const h of [undefined, null, 42, {}, ['x.honeybomb.pages.dev']]) assert.equal(isTestHost(h), false, String(h));
  // a label is at most 63 characters (Cloudflare cuts a branch alias to fewer)
  assert.equal(isTestHost(`${'a'.repeat(63)}.honeybomb.pages.dev`), true);
  assert.equal(isTestHost(`${'a'.repeat(64)}.honeybomb.pages.dev`), false);
  assert.equal(TEST_HOST.flags, '', 'no i/m flag: the rule reads one lower-case line');
});

test('testUnlockOn: only the test build, only outside the app, only on a branch preview', () => {
  const host = 'feat-x.honeybomb.pages.dev';
  assert.equal(testUnlockOn(ON, { host }), true);
  assert.equal(testUnlockOn(ON, { host, native: true }), false);
  assert.equal(testUnlockOn(ON, { host, native: 'false' }), false, 'native must be exactly false');
  assert.equal(testUnlockOn(ON, { host: 'honeybomb.pages.dev' }), false);
  assert.equal(testUnlockOn(ON, { host: 'honeybomb.westerweel.work' }), false);
  assert.equal(testUnlockOn(ON, { host: 'localhost' }), false);
  assert.equal(testUnlockOn(ON), false);
  for (const flag of [null, undefined, false, true, 1, 'on', {}, { unlocked: 'true' }, { unlocked: 1 }]) {
    assert.equal(testUnlockOn(flag, { host }), false, JSON.stringify(flag));
  }
});

test('the repository and production carry TEST_BUILD = null: nothing opens, on any host', () => {
  assert.equal(TEST_BUILD, null);
  delete globalThis.window;
  for (const host of ['feat-x.honeybomb.pages.dev', 'honeybomb.pages.dev', 'honeybomb.westerweel.work', 'localhost']) {
    assert.equal(testUnlocked(host), false, host);
    assert.equal(isUnlocked(cfg, host), false, host);
    assert.notEqual(unlockSource(cfg, host), 'test', host);
  }
  // the test build's own flag passed in: a branch preview only
  assert.equal(testUnlocked('feat-x.honeybomb.pages.dev', ON), true);
  assert.equal(testUnlocked('honeybomb.pages.dev', ON), false);
});

test('in the app (Capacitor, Android or any other platform) the test build opens nothing', () => {
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  globalThis.window = { localStorage: storage, document: { addEventListener() {} } };
  try {
    installFakeApp({}, globalThis.window);
    assert.equal(testUnlocked('feat-x.honeybomb.pages.dev', ON), false);
    globalThis.window = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } };
    assert.equal(testUnlocked('feat-x.honeybomb.pages.dev', ON), false);
  } finally {
    delete globalThis.window;
  }
});

test('no URL, storage or setting reaches the switch: test-unlock.js reads only the host and the build', () => {
  const src = read('public/js/klassiek/test-unlock.js').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*\*[\s\S]*?\*\//g, '');
  for (const w of ['location', 'search', 'hash', 'URLSearchParams', 'localStorage', 'sessionStorage', 'cookie', 'loadPref', 'import ']) {
    assert.ok(!src.includes(w), `test-unlock.js uses ${w}`);
  }
  const platform = read('public/js/klassiek/platform.js');
  assert.match(platform, /^import \{ TEST_BUILD \} from '\.\/test-build\.js';$/m);
  assert.match(platform, /return testUnlockOn\(flag, \{ host: hostname, native: anyNative\(\) \}\);/);
  assert.match(platform, /export function isUnlocked\(cfg, hostname\) \{\n\s+if \(testUnlocked\(hostname\)\) return true;/);
});

test('the badge: once, never takes a tap, its text from the test build', () => {
  const made = [];
  const doc = {
    body: { append: (el) => made.push(el) },
    getElementById: (id) => made.find((el) => el.id === id) ?? null,
    createElement: () => ({ dataset: {}, style: {}, setAttribute(k, v) { this[k] = v; } }),
  };
  const el = showTestBadge(ON, doc);
  assert.equal(el.textContent, 'Testversie');
  assert.equal(el.dataset.testBuild, ON.marker);
  assert.equal(el.style.pointerEvents, 'none');
  assert.equal(el.style.position, 'fixed');
  assert.equal(showTestBadge(ON, doc), el);
  assert.equal(made.length, 1);
  assert.equal(showTestBadge(ON, {}), null);
  // the words follow <html lang>
  const en = { ...doc, documentElement: { lang: 'en-GB' } };
  made.length = 0;
  assert.equal(showTestBadge(ON, en).title, ON.strings.en.title);
  assert.equal(testText(ON, 'settings', 'en'), ON.strings.en.settings);
  assert.equal(testText(ON, 'settings', 'de'), ON.strings.nl.settings);
});

// ---------- the guard ----------

test('the guard: public/ as it ships is clean', () => {
  assert.deepEqual(checkDir(join(ROOT, 'public')), []);
  assert.equal(flagFileOk(read('public/js/klassiek/test-build.js')), true);
});

test('the guard catches the preview copy (scripts/stage-preview.sh) and a flag file that is not null', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'zb-test-build-'));
  try {
    const out = join(tmp, 'public');
    execFileSync(join(ROOT, 'scripts/stage-preview.sh'), [out], { stdio: 'ignore' });
    assert.equal(read('scripts/test-build.on.js'), readFileSync(join(out, 'js/klassiek/test-build.js'), 'utf8'));
    assert.match(readFileSync(join(out, 'sw.js'), 'utf8'), /^const CACHE = '[^']*-test';$/m);
    const problems = checkDir(out).join('\n');
    assert.match(problems, /must be exactly `export const TEST_BUILD = null;`/);
    assert.match(problems, new RegExp(ON.marker));
    assert.match(problems, /the test build's cache name/);
    // the app is built from it: the build stops
    assert.throws(() => build({ src: out, out: join(tmp, 'www') }), /test build/);
    // the marker alone, anywhere else, is caught too
    writeFileSync(join(out, 'js/klassiek/test-build.js'), `${NULL_LINE}\n`);
    writeFileSync(join(out, 'sw.js'), readFileSync(join(ROOT, 'public/sw.js')));
    writeFileSync(join(out, 'js/extra.js'), `// ${ON.marker}\n`);
    assert.deepEqual(checkDir(out).map((p) => p.replace(/^.*?js\//, 'js/')), [`js/extra.js: carries the test build (${JSON.stringify(ON.marker)})`]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  // not the build of the site at all
  assert.match(checkDir(join(ROOT, 'docs')).join(), /not a build of the site/);
});

test('stage-preview.sh never deletes and never writes into a repository (only --check-target, in a fake repository)', () => {
  // a fresh fake repository with a copy of the script: only its --check-target mode runs, which stops
  // before anything is made; no real path is ever handed to the script here
  const fake = mkdtempSync(join(tmpdir(), 'zb-fake-repo-'));
  const outside = mkdtempSync(join(tmpdir(), 'zb-outside-'));
  try {
    mkdirSync(join(fake, 'scripts'));
    mkdirSync(join(fake, 'app', 'www'), { recursive: true });
    copyFileSync(join(ROOT, 'scripts/stage-preview.sh'), join(fake, 'scripts/stage-preview.sh'));
    chmodSync(join(fake, 'scripts/stage-preview.sh'), 0o755);
    const check = (target) => {
      try {
        return execFileSync(join(fake, 'scripts/stage-preview.sh'), ['--check-target', target], { cwd: outside, stdio: 'pipe' }).toString();
      } catch (e) {
        return `${e.stderr}`;
      }
    };
    for (const bad of [fake, join(fake, 'app', 'www'), join(fake, 'public'), `${fake}/app/..`, join(fake, 'new-dir'), outside]) {
      assert.match(check(bad), /refused/, bad);
    }
    // a link into the fake repository counts as the repository
    symlinkSync(fake, join(outside, 'link'));
    assert.match(check(join(outside, 'link', 'new-dir')), /refused/);
    unlinkSync(join(outside, 'link'));
    // options and argument counts: never taken as a path
    for (const args of [['-v'], ['--version'], ['--check-tagret', join(outside, 'x')], [], [''], [join(outside, 'a'), join(outside, 'b')]]) {
      let out = '';
      try {
        out = execFileSync(join(fake, 'scripts/stage-preview.sh'), ['--check-target', ...args], { cwd: outside, stdio: 'pipe' }).toString();
      } catch (e) {
        out = `${e.stderr}`;
      }
      assert.match(out, /usage|unknown option/, JSON.stringify(args));
    }
    assert.match(check(join(outside, 'public')), /^allowed: /);
    assert.match(check('public').trim(), /^allowed: .*zb-outside-[^/]+\/public$/, 'relative to where the caller stands');
    // --check-target made nothing
    assert.deepEqual(readdirSync(outside), []);
  } finally {
    rmSync(fake, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
  const src = read('scripts/stage-preview.sh');
  assert.doesNotMatch(src, /rm -r|rm -f|rm -rf/);
  assert.ok(src.indexOf('if [ "$check" = true ]') < src.indexOf('mkdir "$abs"'));
});

test('flagFileOk: comments and the null line only', () => {
  assert.equal(flagFileOk(`// a comment\n\n${NULL_LINE}\n`), true);
  assert.equal(flagFileOk('export const TEST_BUILD = { unlocked: true };\n'), false);
  assert.equal(flagFileOk(`${NULL_LINE}\nexport const X = 1;\n`), false);
  assert.equal(flagFileOk(`/* ${NULL_LINE} */ export const TEST_BUILD = {};\n`), false);
  assert.equal(flagFileOk(`// x\u2028export const TEST_BUILD = {unlocked:true};\n${NULL_LINE}\n`), false);
  assert.equal(flagFileOk(`// x\r${NULL_LINE}\n`), false);
  assert.equal(flagFileOk(''), false);
});

test('needles: the marker and the sentences, not the everyday word "Testversie"', () => {
  const n = needles();
  assert.ok(n.includes(ON.marker));
  assert.ok(n.includes(ON.strings.nl.settings) && n.includes(ON.strings.en.title));
  assert.ok(!n.includes('Testversie'));
});

test('the app build carries no test build (scripts/build-app.mjs runs the guard on app/www)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'zb-app-'));
  try {
    build({ out: tmp });
    assert.deepEqual(checkDir(tmp), []);
    assert.equal(readFileSync(join(tmp, 'js/klassiek/test-build.js'), 'utf8'), read('public/js/klassiek/test-build.js'));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  assert.match(read('scripts/build-app.mjs'), /problems\.push\(\.\.\.testBuildProblems\(out\)\);/);
});

// ---------- where it runs ----------

test('deploy.sh: production checks public/ first; a preview deploys the staged copy and never on main', () => {
  const s = read('scripts/deploy.sh');
  assert.match(s, /else\n\s+node scripts\/check-no-test-build\.mjs public\nfi/);
  assert.match(s, /scripts\/stage-preview\.sh "\$dir"/);
  assert.match(s, /tr '\[:upper:\]' '\[:lower:\]'\)" == "main" \|\| "\$branch" == "HEAD" \]\]; then/);
  // an unknown argument (a typo) stops before anything else
  assert.match(s, /case "\$#:\$\{1:-\}" in\n\s+0:\|1:preview\) ;;\n\s+\*\) echo "usage: scripts\/deploy\.sh \[preview\]" >&2; exit 1 ;;\nesac/);
  assert.ok(s.indexOf('usage: scripts/deploy.sh') < s.indexOf('node generator/validate.mjs'));
  assert.match(s, /npx wrangler pages deploy "\$dir" \\/);
  // the guard runs before wrangler
  assert.ok(s.indexOf('check-no-test-build.mjs public') < s.indexOf('npx wrangler pages deploy'));
});

test('CI and the Android workflow run the guard: public/, the app pages, the AAB itself', () => {
  assert.match(read('.github/workflows/ci.yml'), /run: node scripts\/check-no-test-build\.mjs public\n/);
  const android = read('.github/workflows/android.yml');
  assert.match(android, /npx cap sync android\n\s+# [^\n]*\n\s+node scripts\/check-no-test-build\.mjs app\/www android\/app\/src\/main\/assets\/public\n/);
  assert.match(android, /unzip -q "\$aab" 'base\/assets\/public\/\*' -d "\$RUNNER_TEMP\/aab"\n\s+node scripts\/check-no-test-build\.mjs "\$RUNNER_TEMP\/aab\/base\/assets\/public"\n/);
});

test('the service worker keeps both modules offline', () => {
  const sw = read('public/sw.js');
  assert.match(sw, /'\/js\/klassiek\/test-build\.js'/);
  assert.match(sw, /'\/js\/klassiek\/test-unlock\.js'/);
  assert.doesNotMatch(sw, /-test';/);
});
