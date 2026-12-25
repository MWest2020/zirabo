// Makes a Logigram off the page (logigram.js generateLogigram), so the screen never freezes while the
// generator works on a big grid. One job: { seed, level } -> { ok, puzzle } or { ok: false, error }.
import { generateLogigram } from './logigram.js';

self.onmessage = (e) => {
  const { seed, level } = e.data || {};
  try {
    self.postMessage({ ok: true, puzzle: generateLogigram(String(seed), String(level)) });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err?.message || err) });
  }
};
