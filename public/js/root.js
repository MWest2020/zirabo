// The address itself (https://cortibo.nl/) is Cortibo's home, as in the apps (Mark, 20 Dec 2026: "De
// Cortibo uit de store moet op cortibo.nl, net als bazibo"): this page sends the visitor on to /puzzels/
// at once. Honeybomb lives at /honeybomb/ since then; an old link to / that carries Honeybomb's own
// query (lang, d, nieuw: the daily game, a level, Vrij spel, a shared result's Play button) still opens
// Honeybomb. A hash (#unlock=<code>) goes along. Without JavaScript: the <noscript> refresh to /puzzels/.
(function () {
  var q = location.search;
  var p = new URLSearchParams(q);
  var honeybomb = p.has('lang') || p.has('d') || p.has('nieuw');
  var to = honeybomb ? '/honeybomb/' : '/puzzels/';
  // never onto itself (a server or an app that ever answered /puzzels/ with this page would loop)
  if (location.pathname === to || location.pathname === to + 'index.html') return;
  location.replace(to + q + location.hash);
})();
