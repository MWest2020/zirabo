// Cortibo's public site (zirabo.westerweel.work, scripts/build-site.mjs): the landing page and the
// privacy policy only. The puzzles stay on the acceptance site behind Cloudflare Access.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { FILES, buildSite, problems, publicPrivacy } from '../../scripts/build-site.mjs';

const built = () => mkdtempSync(join(tmpdir(), 'zirabo-site-'));
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

test('the public site carries the allowlist and nothing else: no puzzle, no script, no Function', () => {
  const tmp = built();
  const dir = buildSite(join(tmp, 'site'));
  try {
    const files = walk(dir).map((f) => relative(dir, f)).sort();
    assert.deepEqual(files, FILES.map(([, to]) => to).sort());
    for (const f of files) {
      assert.doesNotMatch(f, /^(puzzels|klassiek|embed|puzzles|js|r|og|about|functions)\//, f);
      assert.doesNotMatch(f, /\.m?js$|^_routes\.json$|^_worker|^config\.json$/, f);
    }
    assert.deepEqual(problems(dir), []);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('the build refuses a stray file, a script or a link to the puzzles', () => {
  const tmp = built();
  const dir = buildSite(join(tmp, 'site'));
  try {
    writeFileSync(join(dir, 'extra.js'), '');
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    writeFileSync(join(dir, 'index.html'), html.replace('</body>', '<script src="/x.js"></script><a href="/puzzels/">x</a></body>'));
    const bad = problems(dir).join('\n');
    assert.match(bad, /extra\.js: not on the allowlist/);
    assert.match(bad, /extra\.js: a script file/);
    assert.match(bad, /index\.html: <script>/);
    assert.match(bad, /index\.html: links to a puzzle page/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('the privacy page on the public site: same text, no script, links home instead of to the puzzles', () => {
  const src = readFileSync(new URL('../../public/privacy/index.html', import.meta.url), 'utf8');
  const out = publicPrivacy(src);
  assert.doesNotMatch(out, /<script/);
  assert.doesNotMatch(out, /\/puzzels\//);
  assert.match(out, /<a class="kl-back" href="\/"/);
  const text = (h) => h.slice(h.indexOf('<main>'), h.indexOf('</main>'));
  assert.equal(text(out), text(src));
  assert.throws(() => publicPrivacy(src.replace('<a href="/puzzels/">Puzzels</a>', '')), /expected exactly one/);
});

test('the landing page: what Cortibo is, "binnenkort in Google Play", no store badge, nothing from elsewhere', () => {
  const html = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="nl">/);
  assert.match(html, /Binnenkort in Google Play/);
  assert.match(html, /Coming soon to Google Play/);
  assert.match(html, /<a href="\/privacy\/">/);
  assert.match(html, /<a href="\/privacy\/#en">/);
  assert.doesNotMatch(html, /play\.google\.com|badge|apps\.apple|<script|style="/i);
  for (const page of ['index.html', '404.html']) {
    const h = readFileSync(new URL(`../../site/${page}`, import.meta.url), 'utf8');
    for (const [, s] of h.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (/^https?:/.test(s)) assert.match(s, /^https:\/\/(westerweel\.work|zirabo\.westerweel\.work\/|cortibo\.nl\/)/, `${page}: ${s}`);
    }
  }
});

test('_headers: no script allowed, no framing, noindex only on the *.pages.dev mirror', () => {
  const h = readFileSync(new URL('../../site/_headers', import.meta.url), 'utf8');
  const csp = h.match(/Content-Security-Policy: (.+)/)[1];
  assert.match(csp, /script-src 'none'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(h, /X-Frame-Options: DENY/);
  assert.match(h, /^https:\/\/zirabo\.pages\.dev\/\*\n {2}X-Robots-Tag: noindex/m);
  assert.match(h, /^https:\/\/:version\.zirabo\.pages\.dev\/\*\n {2}X-Robots-Tag: noindex/m);
  assert.doesNotMatch(h.split('# the project')[0], /X-Robots-Tag/);
});

test('public/_headers: the *.pages.dev copies of cortibo.nl are not indexed; cortibo.nl itself is', () => {
  const h = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  const block = (head) => {
    const m = new RegExp(`^${head.replace(/[.*/:]/g, '\\$&')}\\n((?:  .*\\n?)*)`, 'm').exec(h);
    assert.ok(m, head);
    return m[1];
  };
  for (const head of ['https://honeybomb.pages.dev/*', 'https://:branch.honeybomb.pages.dev/*']) assert.match(block(head), /^  X-Robots-Tag: noindex$/m, head);
  assert.doesNotMatch(block('/*'), /X-Robots-Tag/, 'cortibo.nl (the /* block) stays indexable');
  for (const line of h.split('\n').filter((l) => /X-Robots-Tag/.test(l) && !l.startsWith('#'))) assert.equal(line, '  X-Robots-Tag: noindex');
  assert.equal(h.split('\n').filter((l) => l === '  X-Robots-Tag: noindex').length, 2, 'only the two pages.dev blocks');
});
