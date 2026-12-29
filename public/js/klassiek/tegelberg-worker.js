// Tegelberg's hint, off the page (tegelberg.js hint), so a big pile never stalls the screen while the search
// works. One job: { id, layout, on, faces, budget } -> { id, ok, hint } or { id, ok: false, error } (the page drops an
// answer whose id is not its latest question).
import { hint, places, geometry, layoutById } from './tegelberg.js';

const cache = new Map();

self.onmessage = (e) => {
  const { id, layout, on, faces, budget } = e.data || {};
  try {
    if (!cache.has(layout)) cache.set(layout, geometry(places(layoutById(layout))));
    self.postMessage({ id, ok: true, hint: hint(on, faces, cache.get(layout), budget) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
