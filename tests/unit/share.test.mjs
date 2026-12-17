import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeResult, decodeResult, decodeLevel, shareText, shareUrl, emojiRow } from '../../public/js/share.js';
import { inShareText } from '../../generator/lib.mjs';

test('encode and decode round-trip', () => {
  const r = { found: 6, total: 8, avgMs: 3790, statuses: 'ggygggxx' };
  const s = encodeResult(r);
  assert.equal(s, '6-8-38-ggygggxx');
  const d = decodeResult(s);
  assert.equal(d.found, 6);
  assert.equal(d.total, 8);
  assert.equal(d.avgMs, 3800);
  assert.equal(d.statuses, 'ggygggxx');
});

test('decode rejects malformed or inconsistent input', () => {
  for (const bad of [null, '', 'abc', '6-8-38', '6-8-38-ggygggx', '7-8-38-ggygggxx', '6-8-38-xxggyggg',
    '9-8-38-gggggggg', '0-8-12-xxxxxxxx', '6-8-38-ggygggxx<script>', '6-0-0-', '6-8-1000-ggygggxx', '9-9-30-ggggggggg',
    '6-8-38-GGYGGGXX', '1-13-10-gxxxxxxxxxxxx']) {
    assert.equal(decodeResult(bad), null, String(bad));
  }
});

test('share text and URL carry no letters of the solution', () => {
  const words = ['comb', 'fuse', 'blossom', 'nectar'];
  const r = { found: 3, total: 4, avgMs: 2500, statuses: 'gygx' };
  const text = shareText(12, r, 'en', 'normal');
  const url = shareUrl('https://honeybomb.westerweel.work', 12, r, 'en', 'normal');
  assert.equal(text, '💣 Honeybomb #12 · Normal · 3/4 · 2.5s avg\n🟩🟨🟩⬛');
  assert.equal(url, 'https://honeybomb.westerweel.work/r/12?s=3-4-25-gygx&d=normal');
  const s = new URL(url).searchParams.get('s');
  assert.match(s, /^\d+-\d+-\d+-[gyx]+$/);
  for (const w of words) {
    assert.ok(!text.toLowerCase().includes(w));
    assert.ok(!url.toLowerCase().includes(w));
  }
});

test('Dutch results are labelled, name the level in Dutch and link with l=nl', () => {
  const r = { found: 0, total: 5, avgMs: 0, statuses: 'xxxxx' };
  assert.equal(shareText(3, r, 'nl', 'easy'), '💣 Honeybomb NL #3 · Makkelijk · 0/5\n⬛⬛⬛⬛⬛');
  assert.equal(shareText(3, r, 'nl', 'hard').split('\n')[0], '💣 Honeybomb NL #3 · Moeilijk · 0/5');
  assert.ok(shareUrl('https://x.test', 3, r, 'nl', 'easy').endsWith('/r/3?s=0-5-0-xxxxx&d=easy&l=nl'));
  assert.equal(emojiRow('gyx'), '🟩🟨⬛');
});

test('an unknown level is left out of the text and the link', () => {
  const r = { found: 1, total: 4, avgMs: 2000, statuses: 'gxxx' };
  assert.equal(shareText(3, r, 'en', 'insane').split('\n')[0], '💣 Honeybomb #3 · 1/4 · 2.0s avg');
  assert.ok(!shareUrl('https://x.test', 3, r, 'en', 'insane').includes('d='));
  assert.equal(decodeLevel('hard'), 'hard');
  assert.equal(decodeLevel('<b>'), null);
  assert.equal(decodeLevel(null), null);
});

test('level names are share-text words, so they are never hidden', () => {
  for (const w of ['easy', 'normal', 'hard', 'makkelijk', 'normaal', 'moeilijk', 'lijk']) assert.ok(inShareText(w), w);
});

test('the configured maximum words per puzzle fits the share image (every level)', async () => {
  const { MAX_WORDS } = await import('../../public/js/share.js');
  const { readFileSync } = await import('node:fs');
  const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));
  for (const level of Object.values(cfg.difficulties.levels)) assert.ok(level.wordsPerPuzzle[1] <= MAX_WORDS);
});

test('a very slow average (the open clock) reads the same in the text and the link', () => {
  const r = { found: 1, total: 6, avgMs: 120_000, statuses: 'yxxxxx' };
  assert.equal(shareText(5, r, 'en', 'normal').split('\n')[0], '💣 Honeybomb #5 · Normal · 1/6 · 99.9s avg');
  assert.equal(new URL(shareUrl('https://x.test', 5, r, 'en', 'normal')).searchParams.get('s'), '1-6-999-yxxxxx');
  const ok = { found: 1, total: 6, avgMs: 3850, statuses: 'gxxxxx' };
  assert.match(shareText(5, ok, 'en', 'normal'), / · 3\.9s avg\n/);
});
