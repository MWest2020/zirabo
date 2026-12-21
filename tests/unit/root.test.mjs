// The address itself is Cortibo's home (Mark, 20 Dec 2026: "De Cortibo uit de store moet op cortibo.nl,
// net als bazibo"): / goes on to /puzzels/, Honeybomb lives at /honeybomb/, an old Honeybomb link to /
// still opens Honeybomb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

function forward(search, hash = '', pathname = '/') {
  let to = null;
  const location = { pathname, search, hash, replace(u) { to = u; } };
  runInNewContext(read('public/js/root.js'), { location, URLSearchParams });
  return to;
}

test('the root page: the forwarder script, and /puzzels/ without JavaScript', () => {
  const html = read('public/index.html');
  assert.match(html, /<script src="\/js\/root\.js"><\/script>/);
  assert.match(html, /<noscript><meta http-equiv="refresh" content="0; url=\/puzzels\/"><\/noscript>/);
  assert.match(html, /<a href="\/puzzels\/">/);
  assert.ok(existsSync(new URL('../../public/honeybomb/index.html', import.meta.url)), 'Honeybomb at /honeybomb/');
  assert.match(read('public/honeybomb/index.html'), /<script type="module" src="\/js\/app\.js"><\/script>/);
});

test('/ goes to the home; a link with Honeybomb\'s own query goes to Honeybomb, query and hash kept', () => {
  assert.equal(forward(''), '/puzzels/');
  assert.equal(forward('', '#unlock=BZB1.x'), '/puzzels/#unlock=BZB1.x');
  assert.equal(forward('?lang=nl'), '/honeybomb/?lang=nl');
  assert.equal(forward('?lang=nl&d=hard'), '/honeybomb/?lang=nl&d=hard');
  assert.equal(forward('?d=easy'), '/honeybomb/?d=easy');
  assert.equal(forward('?lang=en&nieuw=1'), '/honeybomb/?lang=en&nieuw=1');
  assert.equal(forward('?utm=x'), '/puzzels/?utm=x');
  // an unknown path in the app (Capacitor answers it with this page) goes home too
  assert.equal(forward('', '', '/nergens/'), '/puzzels/');
  // never onto itself
  assert.equal(forward('', '', '/puzzels/'), null);
  assert.equal(forward('?lang=nl', '', '/honeybomb/index.html'), null);
});

test('no link of the site still means Honeybomb by "/" or "/?…"', () => {
  for (const p of ['public/puzzels/index.html', 'public/about/index.html', 'public/embed/index.html', 'public/honeybomb/index.html',
    'public/js/app.js', 'public/js/klassiek/home.js', 'public/js/klassiek/hub.js', 'public/js/klassiek/settings.js', 'public/js/klassiek/shell.js', 'functions/r/[n].js']) {
    const text = read(p);
    assert.doesNotMatch(text, /href="\/(\?[^"]*)?"/, p);
    assert.doesNotMatch(text, /[`'"]\/\?(lang|d|nieuw)=/, p);
    assert.doesNotMatch(text, /location\.replace\('\/'\)/, p);
  }
});
