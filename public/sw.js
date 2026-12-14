// Offline support: network first, the cache as fallback. Online the site is always fresh (a new
// deploy shows at once); offline the pages, scripts, word lists and puzzles seen before still
// work, and the Klassiek games (generated on the device) keep working entirely.
// The share pages and images (/r/, /og/) are never cached: they are made per result.
const CACHE = 'honeybomb-v1';
const PRECACHE = [
  '/puzzels/',
  '/klassiek/woordzoeker/',
  '/klassiek/sudoku/',
  '/config.json',
  '/css/tokens.css',
  '/css/klassiek.css',
  '/klassiek/woordzoeker/thema-nl.json',
  '/js/daily.js',
  '/js/storage.js',
  '/js/difficulty.js',
  '/js/klassiek/rng.js',
  '/js/klassiek/platform.js',
  '/js/klassiek/shell.js',
  '/js/klassiek/hub.js',
  '/js/klassiek/wordsearch.js',
  '/js/klassiek/woordzoeker-app.js',
  '/js/klassiek/sudoku.js',
  '/js/klassiek/sudoku-app.js',
  '/img/logo.svg',
  '/img/favicon.svg',
  '/img/woordzoeker.svg',
  '/img/sudoku.svg',
  '/img/kruiswoord.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => {}).then(() => self.skipWaiting()));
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
  if (url.pathname.startsWith('/r/') || url.pathname.startsWith('/og/') || url.pathname === '/sw.js') return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        // Only plain successful answers from our own site (not an Access login redirect).
        if (res.ok && res.type === 'basic' && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: url.pathname.endsWith('/') }).then((hit) => hit || Response.error())),
  );
});
