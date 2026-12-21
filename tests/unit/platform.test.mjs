import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  klassiekOpen, unlockMode, addDays, isDate, archiveDates, pickPuzzle, needsUnlock, freeLevel, lastExtra, rememberExtra, forgetExtra, formatTime, today,
} from '../../public/js/klassiek/platform.js';

const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));

test('Klassiek is public since 21 Dec 2026 (cortibo.nl is the platform); with klassiekPublic false only previews show it', () => {
  assert.equal(cfg.platform.klassiekPublic, true, 'Mark, 20 Dec 2026: the platform on cortibo.nl');
  for (const h of ['cortibo.nl', 'www.cortibo.nl', 'localhost', 'feat-klassiek.honeybomb.pages.dev']) assert.ok(klassiekOpen(cfg, h), h);
  const closed = { ...cfg, platform: { ...cfg.platform, klassiekPublic: false } };
  assert.ok(klassiekOpen(closed, 'localhost'));
  assert.ok(klassiekOpen(closed, 'feat-klassiek.honeybomb.pages.dev'));
  assert.ok(!klassiekOpen(closed, 'cortibo.nl'));
  // Fails closed: any other public name, odd spellings, an empty host.
  for (const h of ['CORTIBO.nl.', 'www.cortibo.nl', 'example.com', '']) assert.ok(!klassiekOpen(closed, h), h);
  assert.ok(klassiekOpen(closed, '127.0.0.1'));
});

test('the code unlock: on previews, and on the public domain since codePublic (21 Dec 2026); the stub never on the public domain', () => {
  assert.equal(cfg.platform.unlock.mode, 'code');
  assert.equal(cfg.platform.unlock.codePublic, true, 'Mark, 20 Dec 2026: the paywall on the web as in the app');
  assert.match(cfg.platform.unlock.payUrl, /^https:\/\/buy\.stripe\.com\/(?!test_)[A-Za-z0-9]+$/, 'the live link, never a test-mode one');
  assert.equal(unlockMode(cfg, 'localhost'), 'code');
  assert.equal(unlockMode(cfg, 'feat-een-code.honeybomb.pages.dev'), 'code');
  assert.equal(unlockMode(cfg, 'cortibo.nl'), 'code');
  const priv = { ...cfg, platform: { ...cfg.platform, unlock: { ...cfg.platform.unlock, codePublic: false } } };
  for (const h of ['cortibo.nl', 'cortibo.nl.', 'www.cortibo.nl', 'westerweel.work', '']) assert.equal(unlockMode(priv, h), 'off', h);
  assert.equal(unlockMode(priv, 'localhost'), 'code');
  const stub = { ...cfg, platform: { ...cfg.platform, unlock: { mode: 'stub', codePublic: true } } };
  assert.equal(unlockMode(stub, 'localhost'), 'stub');
  assert.equal(unlockMode(stub, 'cortibo.nl'), 'off', 'codePublic never opens the stub');
  assert.equal(unlockMode({ ...cfg, platform: { ...cfg.platform, unlock: { mode: 'nope' } } }, 'localhost'), 'off');
});

test('dates', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.ok(isDate('2026-12-14'));
  assert.ok(!isDate('2026-02-30'));
  assert.ok(!isDate('14-12-2026'));
  assert.deepEqual(archiveDates('2026-12-14', 3), ['2026-12-13', '2026-12-12', '2026-12-11']);
  assert.equal(today(cfg, Date.parse('2026-12-14T23:30:00Z')), '2026-12-15'); // Amsterdam is ahead
  assert.equal(formatTime(65_000), '1:05');
  assert.equal(formatTime(3_725_000), '1:02:05');
  assert.equal(formatTime(NaN), '0:00');
});

test('which puzzle: today is free at every level, new puzzles at the easiest level; the rest needs the full version', () => {
  const p = (q) => pickPuzzle(new URLSearchParams(q), '2026-12-14');
  assert.deepEqual(p(''), { kind: 'daily', date: '2026-12-14', seed: '2026-12-14', id: '2026-12-14' });
  assert.equal(p('datum=2026-12-10').kind, 'archive');
  assert.equal(p('datum=2026-11-14').kind, 'archive', '30 days back is the oldest');
  assert.equal(p('datum=2026-11-13').kind, 'daily', 'older than the archive');
  assert.equal(p('datum=1969-12-31').kind, 'daily');
  assert.equal(p('datum=2026-12-20').kind, 'daily', 'no future puzzles');
  assert.equal(p('datum=2026-12-14').kind, 'daily');
  assert.equal(p('datum=rubbish').kind, 'daily');
  assert.equal(p('nr=abc12345').kind, 'extra');
  assert.equal(p('nr=<script>').kind, 'daily');
  const L = ['makkelijk', 'normaal', 'moeilijk'];
  for (const l of L) assert.ok(!needsUnlock(p(''), l, L), `today at ${l}`);
  for (const l of L) assert.ok(needsUnlock(p('datum=2026-12-10'), l, L), `archive at ${l}`);
  assert.ok(!needsUnlock(p('nr=abc12345'), 'makkelijk', L), 'a new puzzle at the easiest level is free');
  assert.ok(needsUnlock(p('nr=abc12345'), 'normaal', L));
  assert.ok(needsUnlock(p('nr=abc12345'), 'moeilijk', L));
  assert.equal(freeLevel(['klein', 'middel', 'groot']), 'klein');
});

test('new puzzles: the unfinished one is remembered, the others\' progress does not pile up', () => {
  const data = new Map();
  const store = {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
  const before = globalThis.window;
  globalThis.window = { localStorage: store };
  try {
    const P = 'honeybomb:v1:klassiek:';
    store.setItem(`${P}p:sudoku:makkelijk:x-old1`, '{}');
    store.setItem(`${P}p:sudoku:normaal:x-old2`, '{}');
    store.setItem(`${P}p:sudoku:makkelijk:2026-12-14`, '{}'); // a day's puzzle stays
    store.setItem(`${P}p:woordzoeker:klein:x-other`, '{}'); // another game stays
    store.setItem(`${P}p:sudoku:makkelijk:x-new123`, '{}');
    assert.equal(lastExtra('sudoku'), null);
    rememberExtra('sudoku', 'makkelijk', 'new123', store);
    assert.deepEqual(lastExtra('sudoku'), { level: 'makkelijk', seed: 'new123' });
    assert.deepEqual([...data.keys()].filter((k) => k.includes(':p:')).sort(), [
      `${P}p:sudoku:makkelijk:2026-12-14`, `${P}p:sudoku:makkelijk:x-new123`, `${P}p:woordzoeker:klein:x-other`,
    ]);
    forgetExtra('sudoku');
    assert.equal(lastExtra('sudoku'), null);
    store.setItem(`${P}pref:extra:sudoku`, JSON.stringify({ level: 'makkelijk', seed: '<script>' }));
    assert.equal(lastExtra('sudoku'), null, 'a broken seed is ignored');
  } finally {
    globalThis.window = before;
  }
});
