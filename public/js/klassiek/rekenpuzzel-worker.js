// Makes a Rekenpuzzel off the page (rekenpuzzel.js generateRekenpuzzel), so the screen never freezes while
// the generator works on a big grid. One job: { seed, level, shape } -> { ok, puzzle } or { ok: false, error }.
import { generateRekenpuzzel } from './rekenpuzzel.js';

self.onmessage = (e) => {
  const { seed, level, shape } = e.data || {};
  try {
    self.postMessage({ ok: true, puzzle: generateRekenpuzzel(String(seed), String(level), shape) });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err?.message || err) });
  }
};
