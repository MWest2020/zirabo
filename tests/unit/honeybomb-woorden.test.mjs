// Honeybomb: the round's words in the result card (flag honeybomb-woorden, 'preview'; Mark, 18 Dec 2026:
// "honeybomb ook na afloop de woorden laten zien"): the flag stays off where Honeybomb is live, the strings
// in both languages, the wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { STRINGS } from '../../public/js/i18n.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test("the flag 'honeybomb-woorden' is 'preview': previews and localhost, never the public domain or the app", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['honeybomb-woorden'], 'preview');
  assert.equal(flagOn(cfg, 'honeybomb-woorden', 'puzzels2.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'honeybomb-woorden', 'localhost'), true);
  assert.equal(flagOn(cfg, 'honeybomb-woorden', 'honeybomb.westerweel.work'), false);
  assert.equal(flagOn(cfg, 'honeybomb-woorden', 'cortibo.nl'), false);
  assert.equal(appConfig(cfg).platform.flags['honeybomb-woorden'], 'off');
});

test('the strings: the groups in English and Dutch', () => {
  assert.equal(STRINGS.en.foundWords, 'Found words');
  assert.equal(STRINGS.nl.foundWords, 'Gevonden woorden');
  assert.equal(STRINGS.en.missed, 'Missed words');
  assert.equal(STRINGS.nl.missed, 'Gemiste woorden');
  assert.equal(STRINGS.en.theWords, 'The words');
  assert.equal(STRINGS.nl.theWords, 'De woorden');
  assert.equal(STRINGS.en.showWord, '{w}: show it on the comb');
  assert.equal(STRINGS.nl.showWord, '{w}: toon het op de raat');
});

test('wiring: the flag, the card\'s groups, the pill row steps aside', () => {
  const app = read('public/js/app.js');
  assert.match(app, /state\.endWords = flagOn\(state\.cfg, 'honeybomb-woorden', location\.hostname\)/);
  assert.match(app, /box\.appendChild\(endWords\(entry\)\)/);
  assert.match(app, /if \(state\.endWords\) \{/);
  // the old lines step aside for the card's words
  assert.match(app, /if \(!state\.endWords && entry\.missed\?\.length\)/);
  assert.match(app, /if \(!state\.endWords && entry\.bonus\?\.length\)/);
  for (const g of ["group('found'", "group('missed'", "group('bonus'"]) assert.ok(app.includes(g), g);
  const css = read('public/css/style.css');
  assert.match(css, /\.app\[data-end-words\]:has\(> \.result:not\(\[hidden\]\)\) > \.slots \{ display: none; \}/);
});
