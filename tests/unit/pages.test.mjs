import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8');

test('/embed/ is the game page without the footer (kept in sync with index.html)', () => {
  const body = (html) => html.slice(html.indexOf('<div class="app"'), html.indexOf('</body>'))
    .replace(/<footer[\s\S]*?<\/footer>/, '').replace(/ target="_blank" rel="noopener"/g, '').replace(/\s+/g, ' ');
  assert.equal(body(read('embed/index.html')), body(read('honeybomb/index.html')));
  assert.match(read('embed/index.html'), /<body class="embed">/);
  // Links in the frame open in a new tab even before the script runs.
  for (const a of read('embed/index.html').match(/<a [^>]*>/g)) assert.match(a, /target="_blank" rel="noopener"/, a);
});

test('no page loads anything from another origin', () => {
  for (const p of ['index.html', 'honeybomb/index.html', 'embed/index.html', 'about/index.html', 'puzzels/index.html', 'puzzels/instellingen/index.html', 'puzzels/groei/index.html', 'klassiek/woordzoeker/index.html', 'klassiek/logigram/index.html', 'klassiek/raadsel/index.html', 'klassiek/schijn/index.html', 'klassiek/lichtspoor/index.html', 'klassiek/reeksen/index.html', 'klassiek/patroonraam/index.html', 'klassiek/draaiblok/index.html', 'klassiek/sudoku/index.html', 'klassiek/kluis/index.html', 'klassiek/schaak/index.html', 'klassiek/backgammon/index.html', 'klassiek/rekenpuzzel/index.html', 'klassiek/dammen/index.html', 'klassiek/trapjes/index.html', 'klassiek/groeiwoord/index.html', 'klassiek/sterren/index.html', 'klassiek/kruiswoord/index.html', 'klassiek/woordraden/index.html', 'klassiek/schenken/index.html', 'klassiek/kiezels/index.html', 'klassiek/tweeling/index.html', 'klassiek/legpuzzel/index.html', 'klassiek/schuifpuzzel/index.html', 'privacy/index.html']) {
    const html = read(p);
    const srcs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const s of srcs) {
      const external = /^https?:/.test(s);
      // Only plain links to Mark's site may point elsewhere; no external scripts, styles or images.
      if (external) assert.match(s, /^https:\/\/westerweel\.work/, `${p}: ${s}`);
    }
    assert.doesNotMatch(html, /<script(?![^>]*src="\/js\/)/, `${p}: inline or external script`);
    assert.doesNotMatch(html, /style="/, `${p}: inline style (blocked by the CSP)`);
  }
});

test('frame-ancestors: only /embed may be framed by Mark\'s site', () => {
  const h = read('_headers');
  assert.match(h, /\/\*\n[\s\S]*?frame-ancestors 'self'\n/);
  assert.match(h, /\/embed\n[\s\S]*?frame-ancestors 'self' https:\/\/westerweel\.work https:\/\/www\.westerweel\.work https:\/\/honeybomb\.westerweel\.work/);
});

test('/privacy/: the Play privacy policy, linked from Instellingen, nothing the app may not show', () => {
  const html = read('privacy/index.html');
  assert.match(html, /<title>Privacy · Cortibo<\/title>/);
  assert.match(html, /lang="nl" id="nl"/);
  assert.match(html, /lang="en" id="en"/);
  assert.match(html, /mailto:mark@westerweel\.work/);
  // the app ships this page too: never a way to pay outside Google Play (docs/how-to/android.md)
  for (const w of [/Stripe/, /Naar betalen/, /website/i, /preview/i, /iDEAL/, /buy\.stripe\.com/]) assert.doesNotMatch(html, w);
  assert.match(read('puzzels/instellingen/index.html'), /<a href="\/privacy\/">Privacy<\/a>/);
});

test('PRIVACY.md (the same text on GitHub) carries the same dates as /privacy/', () => {
  const md = readFileSync(new URL('../../PRIVACY.md', import.meta.url), 'utf8');
  const html = read('privacy/index.html');
  for (const re of [/Laatst bijgewerkt: [^.<]+\./, /Last updated: [^.<]+\./]) assert.equal(md.match(re)?.[0], html.match(re)?.[0], String(re));
});

test('the how-to cards\' pictures (js/klassiek/art.js) are the home\'s tiles, drawing for drawing', async () => {
  const { ART } = await import('../../public/js/klassiek/art.js');
  const home = read('puzzels/index.html');
  const tiles = [...home.matchAll(/<div class="z-tile" data-game="(\w+)"[\s\S]*?(<svg class="z-art"[\s\S]*?<\/svg>)/g)];
  assert.equal(tiles.length, Object.keys(ART).length);
  for (const [, game, svg] of tiles) assert.equal(ART[game], svg.replace(/\n\s*/g, ''), game);
});

// 24 Dec 2026: the Kluis tile was never closed, so the Rekenpuzzel tile sat inside it; with Kluis 'preview' and
// Rekenpuzzel 'on', cortibo.nl hid Rekenpuzzel with it (on the previews both showed, so nothing caught it).
test('the home: every tile sits straight in its section\'s grid, never inside another tile, and every div is closed', () => {
  const html = read('puzzels/index.html');
  const stack = [];
  for (const m of html.matchAll(/<(\/?)div\b[^>]*>/g)) {
    if (m[1]) { stack.pop(); continue; }
    const cls = /class="([^"]+)"/.exec(m[0])?.[1] ?? '';
    if (cls === 'z-tile') {
      const game = /data-game="([^"]+)"/.exec(m[0])?.[1];
      assert.equal(stack.at(-1), 'z-tiles', `tile ${game} is inside ${stack.at(-1)}`);
    }
    stack.push(cls);
  }
  assert.equal(stack.length, 0, `${stack.length} div(s) left open: ${stack.join(', ')}`);
});

// 29 Dec 2026: the Kluis symbol was never closed (since #110 put Raadsel's after it), so marks.svg was no
// well-formed XML; an <svg><use href="/img/marks.svg#…"> needs the whole file to parse
test('marks.svg is well-formed: every tag closed in order, one symbol per game page', () => {
  const svg = read('img/marks.svg').replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)\b[^>]*?(\/?)>/g)) {
    if (m[3]) continue; // <x ... />
    if (m[1]) assert.equal(stack.pop(), m[2], `</${m[2]}> closes something else`);
    else stack.push(m[2]);
  }
  assert.deepEqual(stack, []);
  const ids = [...svg.matchAll(/<symbol id="([a-z]+)"/g)].map((m) => m[1]);
  for (const g of ['kluis', 'raadsel', 'logigram', 'schijn', 'patroonraam', 'draaiblok', 'lichtspoor', 'reeksen', 'tegelberg', 'inlegwerk']) assert.ok(ids.includes(g), g);
});
