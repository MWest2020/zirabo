// The rules of one round, without any DOM: phases, the fuse, the false start, scoring.
// Every method takes `now` (milliseconds) so tests can drive time.
//
// Phases: idle -> ready -> set -> go -> over
//   ready: grid visible, input ignored
//   set:   grid visible, any input is a false start (once): the first fuse is shorter
//   go:    the fuse burns; a hidden word resets it; when it runs out the round is over
//   over:  reason 'cleared' (all words) or 'boom' (fuse ran out)

export class Round {
  constructor(puzzle, game) {
    this.puzzle = puzzle;
    this.cfg = game;
    this.targets = puzzle.words.map((w) => w.word);
    // Listed bonus words (common) and every other real word on the grid (`extra`) count alike.
    this.bonusWords = new Set([...(puzzle.bonus || []), ...(puzzle.extra || [])]);
    this.phase = 'idle';
    this.found = []; // { word, ms, points, fast }
    this.bonusFound = [];
    this.falseStart = false;
    this.score = 0;
    this.reason = null;
  }

  start(now) {
    this.phase = 'ready';
    this.readyAt = now;
    this.setAt = now + this.cfg.previewReadyMs;
    this.goAt = this.setAt + this.cfg.previewSetMs;
  }

  /** Advances phases to `now`. Returns the list of phase changes that happened. */
  update(now) {
    const changes = [];
    if (this.phase === 'ready' && now >= this.setAt) {
      this.phase = 'set';
      changes.push('set');
    }
    if (this.phase === 'set' && now >= this.goAt) {
      this.phase = 'go';
      this.fuseStart = this.goAt;
      this.lastFindAt = this.goAt;
      const penalty = this.falseStart ? this.cfg.falseStartPenaltyMs : 0;
      this.fuseMs = Math.max(0, this.cfg.perWordTimerMs - penalty);
      changes.push('go');
    }
    if (this.phase === 'go' && now >= this.fuseStart + this.fuseMs) {
      this.end('boom', this.fuseStart + this.fuseMs);
      changes.push('over');
    }
    return changes;
  }

  /** The player started an input (touched a tile, pressed a letter). */
  attempt(now) {
    this.update(now);
    if (this.phase === 'set') {
      if (this.falseStart) return { type: 'falseStartAgain' };
      this.falseStart = true;
      return { type: 'falseStart', penaltyMs: this.cfg.falseStartPenaltyMs };
    }
    if (this.phase === 'ready') return { type: 'tooEarly' };
    if (this.phase === 'go') return { type: 'ok' };
    return { type: 'closed' };
  }

  /** The player finished a word (released a swipe, typed a word). */
  submit(word, now) {
    const a = this.attempt(now);
    if (a.type !== 'ok') return a;
    word = word.toLowerCase();
    if (this.found.some((f) => f.word === word) || this.bonusFound.includes(word)) return { type: 'again', word };
    if (this.targets.includes(word)) {
      const ms = now - this.lastFindAt;
      const left = Math.max(0, this.fuseStart + this.fuseMs - now);
      const speed = this.fuseMs > 0 ? left / this.fuseMs : 0;
      const points = word.length * this.cfg.pointsPerLetter + Math.round(this.cfg.speedBonusMax * speed);
      const fast = ms < this.cfg.fastWordMs;
      this.found.push({ word, ms, points, fast });
      this.score += points;
      this.lastFindAt = now;
      this.fuseStart = now;
      this.fuseMs = this.cfg.perWordTimerMs;
      if (this.found.length === this.targets.length) this.end('cleared', now);
      return { type: 'found', word, ms, points, fast, done: this.phase === 'over' };
    }
    if (this.bonusWords.has(word)) {
      this.bonusFound.push(word);
      this.score += this.cfg.bonusWordPoints;
      if (this.cfg.bonusWordsResetFuse) {
        this.fuseStart = now;
        this.fuseMs = this.cfg.perWordTimerMs;
      }
      return { type: 'bonus', word, points: this.cfg.bonusWordPoints };
    }
    return { type: 'miss', word };
  }

  end(reason, at) {
    this.phase = 'over';
    this.reason = reason;
    this.endedAt = at;
  }

  fuseLeft(now) {
    if (this.phase !== 'go') return this.phase === 'over' ? 0 : this.cfg.perWordTimerMs;
    return Math.max(0, this.fuseStart + this.fuseMs - now);
  }

  /** Burn fraction of the fuse relative to a full fuse: 1 = full, 0 = blown. */
  fuseFraction(now) {
    return this.fuseLeft(now) / this.cfg.perWordTimerMs;
  }

  result() {
    const total = this.targets.length;
    const found = this.found.length;
    const avgMs = found ? this.found.reduce((a, f) => a + f.ms, 0) / found : 0;
    const statuses = this.found.map((f) => (f.fast ? 'g' : 'y')).join('') + 'x'.repeat(total - found);
    const foundSet = new Set(this.found.map((f) => f.word));
    return {
      found,
      total,
      avgMs,
      statuses,
      score: this.score,
      reason: this.reason,
      falseStart: this.falseStart,
      missed: this.targets.filter((w) => !foundSet.has(w)),
      bonus: [...this.bonusFound],
    };
  }
}
