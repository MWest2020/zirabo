#!/usr/bin/env node
// The Android app's copy of the site (docs/how-to/android.md): public/ into app/www/, which
// Capacitor packs into the app (capacitor.config.json, webDir). app/www/ is generated and gitignored.
//
//   node scripts/build-app.mjs        (npm run app:build; `npm run app:sync` also runs `cap sync android`)
//
// What differs from the website:
//   - only what the app shows: no Pages Function files (_headers, _routes.json), no /embed/ (for
//     iframes on westerweel.work), no service worker (the app has every file already);
//   - every page gets the site's Content-Security-Policy as a <meta> (the app has no _headers) and
//     /js/native.js (the back button);
//   - config.json without the website's payment link: the app sells through Google Play only, and
//     nothing in it may lead to buying elsewhere (Google Play's Payments policy). The build stops if a
//     payment link is left anywhere in the app's files (the website's texts about it stay in the
//     shared code, never shown in the app: tests/unit/app.test.mjs);
//   - never the test build (docs/how-to/test-build.md): the build stops when js/klassiek/test-build.js
//     is not null or a file carries the test build (scripts/check-no-test-build.mjs);
//   - the code's flags (`platform.flags`) decided at build time: a 'preview' flag is 'off' in the app,
//     unless it is built with ZIRABO_TEST_FLAGS=1 (a test build for the internal testing track, never
//     for production); then 'on'. The policy allows exactly the issuer's address of every flag that is
//     on in the app (devices.js FLAG_URLS), and nothing else outside the app.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FLAG_URLS } from '../public/js/klassiek/devices.js';
import { checkDir as testBuildProblems } from './check-no-test-build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'public');
const OUT = join(ROOT, 'app', 'www');

/** Paths under public/ that the app leaves out. */
export const LEFT_OUT = ['_headers', '_routes.json', 'embed', 'sw.js'];

/** The site's policy (public/_headers) minus what only matters for frames: a <meta> cannot set frame-ancestors. */
export const APP_CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'";

/** The app's policy for its (resolved) config: APP_CSP plus the issuer's address of each flag that is on. */
export function appCsp(cfg) {
  const urls = Object.entries(FLAG_URLS).filter(([name]) => cfg?.platform?.flags?.[name] === 'on').map(([, url]) => url);
  return urls.length ? APP_CSP.replace("connect-src 'self'", `connect-src 'self' ${urls.join(' ')}`) : APP_CSP;
}

/** A page as the app serves it: the policy and the native script right after <meta charset>. */
export function appPage(html, file = 'page', csp = APP_CSP) {
  const at = html.search(/<meta charset="utf-8">/i);
  if (at < 0) throw new Error(`${file}: no <meta charset="utf-8"> to put the app's policy after`);
  const end = at + '<meta charset="utf-8">'.length;
  const add = `\n  <meta http-equiv="Content-Security-Policy" content="${csp}">\n  <script type="module" src="/js/native.js"></script>`;
  return html.slice(0, end) + add + html.slice(end);
}

/**
 * The app's config: the website's payment link and the comments (which name it) removed, and every
 * 'preview' and 'web' flag decided: 'on' in a test build (`testFlags`), else 'off' ('web' is the website's only:
 * the store forms still say "no data"). 'on' and 'off' stay.
 */
export function appConfig(cfg, { testFlags = false } = {}) {
  const strip = (v) => {
    if (Array.isArray(v)) return v.map(strip);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '_comment').map(([k, x]) => [k, strip(x)]));
  };
  const out = strip(cfg);
  if (out.platform?.unlock) {
    delete out.platform.unlock.payUrl;
    delete out.platform.unlock.codePage; // westerweel.work/code/ names the websites, which sell the code
  }
  if (out.platform?.flags) {
    for (const [name, v] of Object.entries(out.platform.flags)) {
      out.platform.flags[name] = v === 'on' || ((v === 'preview' || v === 'web') && testFlags) ? 'on' : 'off';
    }
  }
  return out;
}

/** ZIRABO_TEST_FLAGS=1: a test build, whose 'preview' flags are on (the internal testing track only). */
export const testFlagsFromEnv = (env = process.env) => env.ZIRABO_TEST_FLAGS === '1';

/** Text that must never be in the app (a way to buy outside Google Play). */
export const FORBIDDEN = [/buy\.stripe\.com/i, /westerweel\.work\/(en\/)?code/i];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else yield p;
  }
}

export function build({ src = SRC, out = OUT, testFlags = testFlagsFromEnv() } = {}) {
  const cfg = appConfig(JSON.parse(readFileSync(join(src, 'config.json'), 'utf8')), { testFlags });
  const csp = appCsp(cfg);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(src, out, {
    recursive: true,
    filter: (p) => !LEFT_OUT.includes(relative(src, p).split(/[\\/]/)[0]),
  });
  let pages = 0;
  for (const f of files(out)) {
    const rel = relative(out, f);
    if (f.endsWith('.html')) {
      writeFileSync(f, appPage(readFileSync(f, 'utf8'), rel, csp));
      pages += 1;
    } else if (rel === 'config.json') {
      writeFileSync(f, `${JSON.stringify(cfg, null, 2)}\n`);
    }
  }
  const problems = [];
  for (const f of files(out)) {
    if (!/\.(html|js|json|css|txt|webmanifest|svg)$/.test(f)) continue;
    const text = readFileSync(f, 'utf8');
    for (const re of FORBIDDEN) if (re.test(text)) problems.push(`${relative(out, f)}: ${re}`);
  }
  for (const gone of LEFT_OUT) if (existsSync(join(out, gone))) problems.push(`${gone} should not be in the app`);
  // never the test build's unlock (docs/how-to/test-build.md): the flag file null, no marker or its texts
  problems.push(...testBuildProblems(out));
  if (problems.length) throw new Error(`the app's files are not right:\n  ${problems.join('\n  ')}`);
  return { pages, flags: cfg.platform?.flags ?? {} };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { pages, flags } = build();
  const on = Object.entries(flags).filter(([, v]) => v === 'on').map(([k]) => k);
  console.log(`app/www: ${pages} pages; flags on: ${on.length ? on.join(', ') : 'none'}${testFlagsFromEnv() ? ' (test build: never for production)' : ''}`);
}
