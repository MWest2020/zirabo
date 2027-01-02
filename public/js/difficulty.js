// The three difficulty levels. Their numbers (grid, words, word length, fuse, false-start
// penalty) live in public/config.json under `difficulties`; this module holds the ids, the
// labels and the helpers that the game, the generator, the validator and the Pages Functions
// share. Each level has its own daily puzzle per language: the same puzzle number (by date),
// a separate backlog file (public/puzzles/<lang>-<level>.json).

/** Level ids, easiest first. config.json must list exactly these (a unit test checks it). */
export const DIFFICULTIES = ['easy', 'normal', 'hard'];
export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTY_LABELS = {
  en: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
  nl: { easy: 'Makkelijk', normal: 'Normaal', hard: 'Moeilijk' },
};

export const isDifficulty = (d) => DIFFICULTIES.includes(d);

export function difficultyLabel(lang, d) {
  if (!isDifficulty(d)) return '';
  return (Object.hasOwn(DIFFICULTY_LABELS, lang) ? DIFFICULTY_LABELS[lang] : DIFFICULTY_LABELS.en)[d];
}

/** ?d= beats a saved choice, which beats the configured default. */
export function pickDifficulty({ param, saved, fallback = DEFAULT_DIFFICULTY }) {
  if (isDifficulty(param)) return param;
  if (isDifficulty(saved)) return saved;
  return isDifficulty(fallback) ? fallback : DEFAULT_DIFFICULTY;
}

/** The config of level `d` (falls back to the configured default level). */
export function levelOf(cfg, d) {
  const levels = cfg.difficulties.levels;
  const pick = (k) => (isDifficulty(k) && Object.hasOwn(levels, k) ? levels[k] : undefined);
  return pick(d) ?? pick(cfg.difficulties.default) ?? levels[DEFAULT_DIFFICULTY];
}

/** Round settings for level `d`: the shared game timings plus the level's fuse and penalty. */
export function gameConfig(cfg, d) {
  const level = levelOf(cfg, d);
  return { ...cfg.game, perWordTimerMs: level.perWordTimerMs, falseStartPenaltyMs: level.falseStartPenaltyMs };
}

/**
 * Puzzle rules for level `d`, in the shape the generator and the validator use: hidden words
 * of `minWordLength`-`maxWordLength` letters; bonus words and input use the global
 * `traceMinLength`-`traceMaxLength` (config `puzzle`).
 */
export function puzzleRules(cfg, d) {
  const level = levelOf(cfg, d);
  const [lo, hi] = level.wordLength;
  return {
    gridRings: level.gridRings,
    wordsPerPuzzle: level.wordsPerPuzzle,
    minWordLength: Math.max(lo, cfg.puzzle.minWordLength),
    maxWordLength: Math.min(hi, cfg.puzzle.maxWordLength),
    minLongestWordLength: level.minLongestWordLength,
    traceMinLength: cfg.puzzle.minWordLength,
    traceMaxLength: cfg.puzzle.maxWordLength,
    // Per language: a level may override one language and keep the global cap for the other.
    maxBonusWords: { ...cfg.generator.maxBonusWords, ...level.maxBonusWords },
  };
}

/** Site path of the puzzle file for a language and level. */
export function puzzleFileName(lang, d) {
  return `${lang}-${d}.json`;
}

/**
 * Site path of the English replacements (flag en-neutraal, 2 Jan 2027): the puzzles from daily.enNeutralFrom on
 * that hid a US-only or UK-only word (data/en/regional.txt), made again without one (generator/generate.mjs --neutral).
 */
export function neutralFileName(lang, d) {
  return `${lang}-${d}-neutral.json`;
}
