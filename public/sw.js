// Offline support: network first, the cache as fallback. Online the site is always fresh (a new
// deploy shows at once); offline the pages, scripts, word lists and puzzles seen before still
// work, and the Klassiek games (generated on the device) keep working entirely.
// Never touched: the share pages and images (/r/, /og/, made per result) and Cloudflare's own
// paths (/cdn-cgi/, e.g. the Access login). Only plain 200 answers from this site are cached, never
// a redirect (an expired Access session) or an HTML page in place of a script or data file.
const CACHE = 'honeybomb-v36';
const PRECACHE = [
  '/puzzels/',
  '/puzzels/instellingen/',
  '/puzzels/groei/',
  '/klassiek/woordzoeker/',
  '/klassiek/sudoku/',
  '/klassiek/sterren/',
  '/klassiek/trapjes/',
  '/klassiek/groeiwoord/',
  '/klassiek/groeiwoord/nl.json',
  '/klassiek/groeiwoord/en.json',
  '/klassiek/kluis/',
  '/klassiek/schaak/',
  '/klassiek/backgammon/',
  '/klassiek/rekenpuzzel/',
  '/klassiek/logigram/',
  '/klassiek/raadsel/',
  '/klassiek/schijn/',
  '/klassiek/patroonraam/',
  '/klassiek/draaiblok/',
  '/klassiek/lichtspoor/',
  '/klassiek/reeksen/',
  '/klassiek/kruiswoord/',
  '/klassiek/kruiswoord/woorden-nl.json',
  '/klassiek/kruiswoord/woorden-en.json',
  '/klassiek/kruiswoord/woorden-en-v1.json',
  '/klassiek/woordraden/',
  '/klassiek/schenken/',
  '/klassiek/woordraden/nl-4.json',
  '/klassiek/woordraden/nl-5.json',
  '/klassiek/woordraden/nl-6.json',
  '/klassiek/woordraden/en-4.json',
  '/klassiek/woordraden/en-5.json',
  '/klassiek/woordraden/en-6.json',
  '/klassiek/kiezels/',
  '/klassiek/tweeling/',
  '/klassiek/legpuzzel/',
  '/klassiek/schuifpuzzel/',
  '/klassiek/tegelberg/',
  '/klassiek/inlegwerk/',
  '/klassiek/dammen/',
  '/config.json',
  '/manifest.webmanifest',
  '/css/tokens.css',
  '/css/fonts.css',
  '/css/zirabo.css',
  '/css/klassiek.css',
  '/css/groei.css',
  '/css/kiss.css',
  '/css/schijn.css',
  '/css/patroonraam.css',
  '/css/tegelberg.css',
  '/css/inlegwerk.css',
  '/css/draaiblok.css',
  '/css/lichtspoor.css',
  '/css/reeksen.css',
  '/fonts/zirabo-sans.woff2',
  '/fonts/zirabo-serif.woff2',
  '/js/theme.js',
  '/klassiek/woordzoeker/thema-nl.json',
  '/klassiek/woordzoeker/thema-en.json',
  '/js/daily.js',
  '/js/storage.js',
  '/js/difficulty.js',
  '/js/klassiek/rng.js',
  '/js/klassiek/platform.js',
  '/js/klassiek/test-build.js',
  '/js/klassiek/test-unlock.js',
  '/js/klassiek/unlock-code.js',
  '/js/klassiek/revoked.js',
  '/js/klassiek/shell.js',
  '/js/klassiek/howto.js',
  '/js/klassiek/art.js',
  '/js/klassiek/endcard.js',
  '/js/klassiek/lang.js',
  '/js/klassiek/hub.js',
  '/js/klassiek/home.js',
  '/js/klassiek/settings.js',
  '/js/klassiek/wordsearch.js',
  '/js/klassiek/woordzoeker-app.js',
  '/js/klassiek/sudoku.js',
  '/js/klassiek/sudoku-app.js',
  '/js/klassiek/sterren.js',
  '/js/klassiek/sterren-app.js',
  '/js/klassiek/trapjes.js',
  '/js/klassiek/trapjes-app.js',
  '/js/klassiek/groeiwoord.js',
  '/js/klassiek/groeiwoord-app.js',
  '/js/klassiek/kluis.js',
  '/js/klassiek/kluis-app.js',
  '/js/klassiek/schaak.js',
  '/js/klassiek/schaak-ai.js',
  '/js/klassiek/schaak-worker.js',
  '/js/klassiek/schaak-pieces.js',
  '/js/klassiek/schaak-app.js',
  '/js/klassiek/backgammon.js',
  '/js/klassiek/backgammon-ai.js',
  '/js/klassiek/backgammon-worker.js',
  '/js/klassiek/backgammon-app.js',
  '/js/klassiek/rekenpuzzel.js',
  '/js/klassiek/rekenpuzzel-app.js',
  '/js/klassiek/rekenpuzzel-worker.js',
  '/js/klassiek/logigram.js',
  '/js/klassiek/logigram-themes.js',
  '/js/klassiek/logigram-app.js',
  '/js/klassiek/logigram-worker.js',
  '/js/klassiek/raadsel.js',
  '/js/klassiek/raadsel-data.js',
  '/js/klassiek/raadsel-app.js',
  '/js/klassiek/kijken.js',
  '/js/klassiek/groei.js',
  '/js/klassiek/neutral.js',
  '/js/klassiek/groei-app.js',
  '/js/klassiek/schijn.js',
  '/js/klassiek/schijn-app.js',
  '/js/klassiek/patroonraam.js',
  '/js/klassiek/patroonraam-app.js',
  '/js/klassiek/draaiblok.js',
  '/js/klassiek/draaiblok-app.js',
  '/js/klassiek/lichtspoor.js',
  '/js/klassiek/lichtspoor-app.js',
  '/js/klassiek/reeksen.js',
  '/js/klassiek/reeksen-app.js',
  '/js/klassiek/crossword.js',
  '/js/klassiek/kruiswoord-app.js',
  '/js/klassiek/guess.js',
  '/js/klassiek/woordraden-app.js',
  '/js/klassiek/kiezels.js',
  '/js/klassiek/kiezels-app.js',
  '/js/klassiek/tweeling.js',
  '/js/klassiek/tweeling-app.js',
  '/js/klassiek/schenken.js',
  '/js/klassiek/schenken-app.js',
  '/js/klassiek/legpuzzel.js',
  '/js/klassiek/legpuzzel-app.js',
  '/js/klassiek/schuifpuzzel.js',
  '/js/klassiek/schuifpuzzel-app.js',
  '/js/klassiek/tegelberg.js',
  '/js/klassiek/tegelberg-app.js',
  '/js/klassiek/tegelberg-faces.js',
  '/js/klassiek/tegelberg-worker.js',
  '/js/klassiek/inlegwerk.js',
  '/js/klassiek/inlegwerk-app.js',
  '/js/klassiek/dammen.js',
  '/js/klassiek/dammen-ai.js',
  '/js/klassiek/dammen-worker.js',
  '/js/klassiek/dammen-app.js',
  '/js/klassiek/think.js',
  '/js/klassiek/foto.js',
  '/js/klassiek/foto-kaart.js',
  '/img/logo.svg',
  '/img/favicon.svg',
  '/img/zirabo.svg',
  '/img/marks.svg',
];

const isPage = (path) => path.endsWith('/') || path.endsWith('.html');

/** A page is cached under its path without the query (?niveau=, ?datum=, ?nr= all share one copy). */
function cacheKey(url) {
  return isPage(url.pathname) ? `${url.origin}${url.pathname}` : url.href;
}

function cacheable(res, url) {
  if (!res || res.status !== 200 || res.type !== 'basic' || res.redirected) return false;
  const type = res.headers.get('content-type') || '';
  // An HTML answer for a script, style or data file is an error or login page.
  return isPage(url.pathname) || !type.includes('text/html');
}

async function store(url, res) {
  if (!cacheable(res, url)) return;
  const cache = await caches.open(CACHE);
  await cache.put(cacheKey(url), res);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await Promise.allSettled(PRECACHE.map(async (path) => {
      const url = new URL(path, self.location.origin);
      const res = await fetch(url, { cache: 'no-cache', redirect: 'manual' });
      await store(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (p.startsWith('/r/') || p.startsWith('/og/') || p.startsWith('/cdn-cgi/') || p === '/sw.js') return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (cacheable(res, url)) event.waitUntil(store(url, res.clone()).catch(() => {}));
      return res;
    } catch {
      const hit = await caches.match(cacheKey(url));
      return hit || Response.error();
    }
  })());
});
