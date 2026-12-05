// GET /og/<n>.png?s=<result>[&d=<level>][&l=nl]: the share image (1200x627 PNG) for a result.
// Deterministic per URL, so it is cached hard. Draws only the number, the level name, counts,
// average and colours.
import { decodeResult, decodeLevel } from '../../public/js/share.js';
import { renderOg } from '../_lib/og-render.js';
import { parsePuzzleNumber, resultQuery } from '../r/[n].js';

// Bump when the picture changes (scripts/build-og-assets.mjs), so the Cache API does not keep
// serving images drawn with the old layout for the same URL.
const RENDER_VERSION = 2;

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
  const level = decodeLevel(url.searchParams.get('d'));
  const lang = url.searchParams.get('l') === 'nl' ? 'nl' : 'en';
  // Normalise the cache key: only valid parameters matter, in their canonical form.
  const query = resultQuery(result, level, lang, { withLang: !!level });
  const key = new URL(`/og/${n}.png${query}${query ? '&' : '?'}v=${RENDER_VERSION}`, url).toString();
  let cache = null;
  try { cache = caches.default; } catch { /* not available (local tests) */ }
  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  const png = await renderOg(n, result, level, lang);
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
