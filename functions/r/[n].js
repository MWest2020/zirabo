// GET /r/<n>?s=<result>[&d=<level>][&l=nl]: the teaser page for a shared result. Rendered on the server so
// link previews (LinkedIn, WhatsApp, Slack: none of them run JavaScript) see the Open Graph tags.
// It shows only what the link itself carries: counts, an average time, per-word colours.
import { decodeResult, decodeLevel, emojiRow, formatAvg } from '../../public/js/share.js';
import { difficultyLabel } from '../../public/js/difficulty.js';
import { SECURITY_HEADERS } from '../_lib/headers.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function parsePuzzleNumber(raw) {
  if (!/^[1-9]\d{0,4}$/.test(raw || '')) return null;
  return Number(raw);
}

/** The query of a result link in canonical order: s, d, l (only the parts that are valid). */
export function resultQuery(result, level, lang, { withLang = true } = {}) {
  const parts = [];
  const d = decodeLevel(level);
  if (result) parts.push(`s=${result.found}-${result.total}-${result.avgTenths}-${result.statuses}`);
  if (d) parts.push(`d=${d}`);
  if (withLang && lang === 'nl') parts.push('l=nl');
  return parts.length ? `?${parts.join('&')}` : '';
}

export function teaserHtml({ origin, n, result, lang: rawLang = 'en', level: rawLevel = null }) {
  const lang = rawLang === 'nl' ? 'nl' : 'en';
  const level = decodeLevel(rawLevel);
  const pageUrl = `${origin}/r/${n}${resultQuery(result, level, lang)}`;
  // The image shows the level name in the link's language, so l is part of its URL too.
  const imageUrl = `${origin}/og/${n}.png${resultQuery(result, level, lang, { withLang: !!level })}`;
  const avg = result && result.found ? ` in ${formatAvg(result.avgMs)} avg` : '';
  const label = level ? difficultyLabel(lang, level) : '';
  const head = `Honeybomb #${n}${label ? ` · ${label}` : ''}`;
  const title = result
    ? `${head}: ${result.found}/${result.total}${avg}. Can you beat it?`
    : `${head}: can you beat it?`;
  const description = 'A daily honeycomb word game. Sniff out the words before it blows.';
  const playQuery = [lang !== 'en' ? `lang=${lang}` : '', level ? `d=${level}` : ''].filter(Boolean).join('&');
  const playHref = playQuery ? `/honeybomb/?${playQuery}` : '/honeybomb/';
  const card = result
    ? `<p class="big">${result.found}/${result.total}</p>
        <p>${result.found ? `${esc(formatAvg(result.avgMs))} average per word` : 'No words this time'}</p>
        <p class="emoji-row" role="img" aria-label="${result.statuses.split('').map((c) => ({ g: 'fast', y: 'slower', x: 'missed' }[c])).join(', ')}">${esc(emojiRow(result.statuses))}</p>
        <p class="challenge">A friend found ${result.found} of ${result.total} words${esc(avg)}. Can you beat it?</p>`
    : '<p class="challenge">Can you beat today’s Honeybomb?</p>';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(pageUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Honeybomb">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(pageUrl)}">
  <meta property="og:image" content="${esc(imageUrl)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="627">
  <meta property="og:image:alt" content="${esc(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(imageUrl)}">
  <link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/style.css">
</head>
<body>
  <main class="page teaser">
    <p><a class="brand" href="/honeybomb/"><img src="/img/logo.svg" alt="" width="44" height="44"> <span class="wordmark">Honeybomb</span></a></p>
    <h1>${esc(head)}</h1>
    <div class="tile-card">
      ${card}
    </div>
    <a class="btn-play" href="${esc(playHref)}">Play today’s Honeybomb</a>
    <p class="maker">Honeybomb is a daily word game by <a href="https://westerweel.work">Westerweel Works</a>. New puzzle every day, no account, no tracking.</p>
  </main>
</body>
</html>
`;
}

export async function onRequestHead(ctx) {
  const res = await onRequestGet(ctx);
  return new Response(null, { status: res.status, headers: res.headers });
}

export async function onRequestGet({ request, params }) {
  const url = new URL(request.url);
  const n = parsePuzzleNumber(params.n);
  if (!n) return Response.redirect(new URL('/', url).toString(), 302);
  const result = decodeResult(url.searchParams.get('s'));
  const lang = url.searchParams.get('l') === 'nl' ? 'nl' : 'en';
  const level = decodeLevel(url.searchParams.get('d'));
  const html = teaserHtml({ origin: url.origin, n, result, lang, level });
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      ...SECURITY_HEADERS,
    },
  });
}
