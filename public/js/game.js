// The rules of one round, without any DOM: phases, the fuse, the false start, scoring.
// Every method takes `now` (milliseconds) so tests can drive time.
//
// Phases: idle -> ready -> set -> go -> over
//   ready: grid visible, input ignored
//   set:   grid visible, any input is a false start (once): the first fuse is shorter
//   go:    the fuse burns; a hidden word resets it; when it runs out the round is over
//   over:  reason 'cleared' (all words) or 'boom' (fuse ran out)
//
// The open clock (`{ openClock: true }`, flag kiss; Mark, 17 Dec 2026: "de tijd maar openhouden, dus
// score op snel oplossen in plaats van sluiten"): no fuse ends the round. A clock counts up from Go
// (a false start puts its penalty on the clock), each hidden word scores its letters plus a speed
// bonus that shrinks with the time since the previous word, and the round ends when every hidden
// word is found ('cleared') or the player stops ('stopped').

/** The open clock's speed bonus for a word found `ms` after the previous one (or Go): full at
 *  once, nothing from the level's old fuse length (`perWordTimerMs`) on, never negative. */
export function speedBonus(ms, cfg) {
  const span = cfg.perWordTimerMs;
  if (!(span > 0)) return 0;
  const left = Math.min(1, Math.max(0, 1 - Math.max(0, ms) / span));
  return Math.round(cfg.speedBonusMax * left);
}

/** Elapsed time as m:ss (whole seconds, rounded down); minutes go on past 59. */
export function formatClock(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class Round {
  constructor(puzzle, game, { openClock = false } = {}) {
    this.puzzle = puzzle;
    this.cfg = game;
    this.openClock = !!openClock;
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
    if (this.pausedAt !== undefined) return changes; // the how-to card is open: time stands still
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
      if (this.openClock) {
        // no fuse: the penalty goes on the clock (and on the first word's time)
        this.clockStart = this.goAt - penalty;
        this.lastFindAt = this.clockStart;
      }
      changes.push('go');
    }
    if (this.phase === 'go' && !this.openClock && now >= this.fuseStart + this.fuseMs) {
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
      let points;
      if (this.openClock) {
        points = word.length * this.cfg.pointsPerLetter + speedBonus(ms, this.cfg);
      } else {
        const left = Math.max(0, this.fuseStart + this.fuseMs - now);
        const speed = this.fuseMs > 0 ? left / this.fuseMs : 0;
        points = word.length * this.cfg.pointsPerLetter + Math.round(this.cfg.speedBonusMax * speed);
      }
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

  /** The open clock: the player stops the round (any time before it is over). Returns true when it ended. */
  stop(now) {
    if (!this.openClock || !['ready', 'set', 'go'].includes(this.phase)) return false;
    this.resume(now);
    this.update(now);
    if (this.phase === 'over') return false;
    this.end('stopped', now);
    return true;
  }

  /**
   * The open clock: the round waits (the "?" opened the how-to card mid-round; Mark, 21 Dec 2026). Nothing
   * moves until resume(): not the countdown, not the clock, not a word's speed. Returns true when it paused.
   */
  pause(now) {
    if (!this.openClock || this.pausedAt !== undefined || !['ready', 'set', 'go'].includes(this.phase)) return false;
    this.update(now);
    this.pausedAt = now;
    return true;
  }

  /** Ends a pause: every moment of the round moves on by the time it waited. */
  resume(now) {
    if (this.pausedAt === undefined) return;
    const waited = Math.max(0, now - this.pausedAt);
    this.pausedAt = undefined;
    for (const k of ['readyAt', 'setAt', 'goAt', 'fuseStart', 'lastFindAt', 'clockStart']) {
      if (this[k] !== undefined) this[k] += waited;
    }
  }

  /** The open clock: time since Go (plus a false start's penalty); 0 before Go, fixed once over. */
  elapsed(now) {
    if (this.clockStart === undefined) return 0;
    const to = this.phase === 'over' ? this.endedAt : (this.pausedAt ?? now);
    return Math.max(0, to - this.clockStart);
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
      ...(this.openClock ? { timeMs: Math.floor(this.elapsed(this.endedAt ?? 0)) } : {}),
    };
  }
}
