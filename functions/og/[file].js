// GET /og/<n>.png?s=<result>: the share image (1200x627 PNG) for a result. Deterministic per
// URL, so it is cached hard. Draws only the number, counts, average and colours.
import { decodeResult } from '../../public/js/share.js';
import { renderOg } from '../_lib/og-render.js';
import { parsePuzzleNumber } from '../r/[n].js';

export async function onRequestHead(ctx) {
  const res = await onRequestGet(ctx);
  return new Response(null, { status: res.status, headers: res.headers });
}

export async function onRequestGet({ request, params, waitUntil }) {
  const m = /^(\d+)\.png$/.exec(params.file || '');
  const n = m && parsePuzzleNumber(m[1]);
  const url = new URL(request.url);
  if (!n) return Response.redirect(new URL('/img/og-default.png', url).toString(), 302);
  const result = decodeResult(url.searchParams.get('s'));
  // Normalise the cache key: only a valid s matters, in its canonical form.
  const canonical = result ? `${result.found}-${result.total}-${result.avgTenths}-${result.statuses}` : '';
  const key = new URL(`/og/${n}.png${canonical ? `?s=${canonical}` : ''}`, url).toString();
  let cache = null;
  try { cache = caches.default; } catch { /* not available (local tests) */ }
  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  const png = await renderOg(n, result);
  const res = new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
  if (cache) waitUntil(cache.put(key, res.clone()));
  return res;
}
