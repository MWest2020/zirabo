// Focus (flag 'focus', Mark 22 Dec 2026: "met de game bezig zijn moet enkel de game tonen"): 'preview' until
// Mark says live; every game page goes through the shell that adds the menu (tests/e2e/focus.spec.mjs plays it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test("the flag 'focus' is 'preview': previews and localhost, never cortibo.nl or the apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.focus, 'preview');
  assert.equal(flagOn(cfg, 'focus', 'feat-focus-mode.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'focus', 'localhost'), true);
  for (const h of ['cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'focus', h), false, h);
  assert.equal(appConfig(cfg).platform.flags.focus, 'off');
});

test('every game page starts through the shell (so it gets the menu) and has the parts the menu holds', () => {
  const games = readdirSync(new URL('public/klassiek/', root), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(games.length >= 11);
  for (const g of games) {
    const html = read(`public/klassiek/${g}/index.html`);
    const src = /<script type="module" src="\/js\/klassiek\/([a-z-]+\.js)">/.exec(html)?.[1];
    assert.ok(src, `${g}: its script`);
    const js = read(`public/js/klassiek/${src}`);
    assert.match(js, /startPage\(/, `${g}: startPage`);
    assert.match(html, /<header class="kl-top">/, `${g}: the header the menu button goes in`);
    assert.match(html, /id="levels"/, `${g}: a level switch`);
    assert.match(html, /<section class="kl-more" id="more"/, `${g}: the bar under the game`);
  }
});
