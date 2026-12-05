import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DIFFICULTIES, DEFAULT_DIFFICULTY, difficultyLabel, pickDifficulty, gameConfig, puzzleRules, levelOf, puzzleFileName,
} from '../../public/js/difficulty.js';

const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));

test('config lists exactly the known levels, easiest first, default Normal', () => {
  assert.deepEqual(Object.keys(cfg.difficulties.levels), DIFFICULTIES);
  assert.equal(cfg.difficulties.default, DEFAULT_DIFFICULTY);
  assert.equal(DEFAULT_DIFFICULTY, 'normal');
});

test('every level has every setting, within the global word bounds', () => {
  for (const d of DIFFICULTIES) {
    const lv = levelOf(cfg, d);
    for (const k of ['gridRings', 'wordsPerPuzzle', 'wordLength', 'minLongestWordLength', 'perWordTimerMs', 'falseStartPenaltyMs']) {
      assert.ok(lv[k] !== undefined, `${d}.${k}`);
    }
    assert.ok(lv.gridRings.every((r) => r === 2 || r === 3), d);
    assert.ok(lv.wordLength[0] >= cfg.puzzle.minWordLength && lv.wordLength[1] <= cfg.puzzle.maxWordLength, d);
    assert.ok(lv.minLongestWordLength <= lv.wordLength[1], d);
    assert.ok(lv.falseStartPenaltyMs < lv.perWordTimerMs, d);
  }
});

test('levels get harder: less time, bigger grids, more words', () => {
  const [e, n, h] = DIFFICULTIES.map((d) => levelOf(cfg, d));
  assert.ok(e.perWordTimerMs > n.perWordTimerMs && n.perWordTimerMs > h.perWordTimerMs);
  assert.ok(Math.max(...e.gridRings) <= Math.min(...h.gridRings));
  assert.ok(e.wordsPerPuzzle[1] <= h.wordsPerPuzzle[0]);
});

test('gameConfig takes the fuse and penalty from the level', () => {
  for (const d of DIFFICULTIES) {
    const g = gameConfig(cfg, d);
    assert.equal(g.perWordTimerMs, cfg.difficulties.levels[d].perWordTimerMs);
    assert.equal(g.falseStartPenaltyMs, cfg.difficulties.levels[d].falseStartPenaltyMs);
    assert.equal(g.previewReadyMs, cfg.game.previewReadyMs);
  }
  assert.equal(gameConfig(cfg, 'nonsense').perWordTimerMs, cfg.difficulties.levels.normal.perWordTimerMs);
});

test('puzzle rules: hidden words use the level range, bonus words the global one', () => {
  const r = puzzleRules(cfg, 'hard');
  assert.equal(r.minWordLength, cfg.difficulties.levels.hard.wordLength[0]);
  assert.equal(r.traceMinLength, cfg.puzzle.minWordLength);
});

test('picking a level: ?d= beats the saved choice, which beats the default', () => {
  assert.equal(pickDifficulty({ param: 'hard', saved: 'easy' }), 'hard');
  assert.equal(pickDifficulty({ param: 'x', saved: 'easy' }), 'easy');
  assert.equal(pickDifficulty({ param: null, saved: 42 }), 'normal');
  assert.equal(pickDifficulty({ param: null, saved: null, fallback: 'easy' }), 'easy');
});

test('Object.prototype keys are not levels', () => {
  for (const k of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
    assert.equal(difficultyLabel('en', k), '');
    assert.equal(gameConfig(cfg, k).perWordTimerMs, cfg.difficulties.levels.normal.perWordTimerMs);
  }
  assert.equal(difficultyLabel('toString', 'easy'), 'Easy');
});

test('a level that overrides the bonus cap for one language keeps the global cap for the other', () => {
  const c = structuredClone(cfg);
  c.difficulties.levels.easy.maxBonusWords = { nl: 3 };
  const r = puzzleRules(c, 'easy');
  assert.equal(r.maxBonusWords.nl, 3);
  assert.equal(r.maxBonusWords.en, cfg.generator.maxBonusWords.en);
});

test('labels in both languages and the puzzle file names', () => {
  assert.equal(difficultyLabel('nl', 'normal'), 'Normaal');
  assert.equal(difficultyLabel('en', 'hard'), 'Hard');
  assert.equal(difficultyLabel('de', 'easy'), 'Easy');
  assert.equal(puzzleFileName('nl', 'easy'), 'nl-easy.json');
});
