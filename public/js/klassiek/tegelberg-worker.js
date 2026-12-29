// Tegelberg's hint, off the page (tegelberg.js hint), so a big pile never stalls the screen while the search
// works. One job: { on, faces, n, budget, geo places } -> { ok, hint } or { ok: false, error }.
import { hint, places, geometry, layoutById } from './tegelberg.js';

const cache = new Map();

self.onmessage = (e) => {
  const { layout, on, faces, budget } = e.data || {};
  try {
    if (!cache.has(layout)) cache.set(layout, geometry(places(layoutById(layout))));
    self.postMessage({ ok: true, hint: hint(on, faces, cache.get(layout), budget) });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err?.message || err) });
  }
};
