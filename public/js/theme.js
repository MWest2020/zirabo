// Light or dark, as chosen under Instellingen on the puzzle home (platform.js savePref('theme')):
// "licht" or "donker" sets data-theme on <html>; "auto" (or nothing kept) follows the system.
// A plain script, loaded in <head> before the styles paint, so a page never flashes the other theme.
// Also: the browser bar's colour (<meta name="theme-color">) follows a chosen theme; a page brought
// back from the back/forward cache takes a theme changed meanwhile; window.ziraboTheme(choice)
// applies a new choice at once (the home's Instellingen).
(function () {
  var KEY = 'honeybomb:v1:klassiek:pref:theme';
  var BAR = { light: '#f4f1ea', dark: '#13161d' };

  function kept() {
    try {
      return JSON.parse(window.localStorage.getItem(KEY)) || 'auto';
    } catch (e) {
      return 'auto'; // storage blocked: follow the system
    }
  }

  function apply(choice) {
    var root = document.documentElement;
    var forced = choice === 'licht' ? 'light' : choice === 'donker' ? 'dark' : null;
    if (root.getAttribute('data-theme') === forced) return;
    if (forced) root.setAttribute('data-theme', forced);
    else root.removeAttribute('data-theme');
    // Cortibo's pages have a light and a dark bar colour (media); Honeybomb keeps its honey bar
    var metas = document.querySelectorAll('meta[name="theme-color"][media]');
    for (var i = 0; i < metas.length; i++) {
      var m = metas[i];
      if (!m.hasAttribute('data-content')) m.setAttribute('data-content', m.getAttribute('content') || '');
      if (forced) m.setAttribute('content', BAR[forced]);
      else m.setAttribute('content', m.getAttribute('data-content'));
    }
    // WebKit may keep the old colours in <use> copies of the marks until they are drawn again
    var uses = document.querySelectorAll('use[href]');
    for (var j = 0; j < uses.length; j++) {
      var href = uses[j].getAttribute('href');
      uses[j].removeAttribute('href'); // setting the same value again would be a no-op
      uses[j].setAttribute('href', href);
    }
  }

  apply(kept());
  // Honeybomb in Cortibo's family (flag kiss, js/app.js keeps the mark): its paper and ink before the first paint
  try {
    if (window.localStorage.getItem('honeybomb:v1:family')) document.documentElement.setAttribute('data-family', '');
  } catch (e) { /* storage blocked: app.js sets it after the config is read */ }
  window.ziraboTheme = apply;
  window.addEventListener('pageshow', function (e) { if (e.persisted) apply(kept()); });
}());

// The platform's language (flags 'taal-en', 'taal-defres' and 'taal-uk', js/klassiek/lang.js): a Cortibo page that will show in
// another language than Dutch waits, unpainted, until lang.js has swapped its Dutch words, so it never flashes Dutch.
// The same choice as lang.js chooseLang; lang.js lets the page show (at most 1.5 s later in any case).
(function () {
  var p = location.pathname;
  if (!/^\/(puzzels|klassiek)\//.test(p)) return;
  function read(k) { try { return JSON.parse(window.localStorage.getItem(k)); } catch (e) { return null; } }
  // only where the flag taal-en was on at the last visit (lang.js keeps it): flag off, nothing waits
  if (read('honeybomb:v1:klassiek:taal-en') !== 1) return;
  // German, French and Spanish only where the flag taal-defres was on at the last visit too
  var known = read('honeybomb:v1:klassiek:taal-defres') === 1 ? ['nl', 'en', 'de', 'fr', 'es'] : ['nl', 'en'];
  // Ukrainian only where the flag taal-uk was on at the last visit too
  if (read('honeybomb:v1:klassiek:taal-uk') === 1) known.push('uk');
  var chosen = read('honeybomb:v1:klassiek:pref:taal');
  var hb = read('honeybomb:v1:lang');
  var want = known.indexOf(chosen) >= 0 ? chosen : (hb === 'nl' || hb === 'en') ? hb : null;
  if (!want) {
    var ls = navigator.languages || [navigator.language || ''];
    want = 'nl';
    for (var i = 0; i < ls.length; i++) {
      var b = String(ls[i]).toLowerCase().slice(0, 2);
      if (known.indexOf(b) >= 0) { want = b; break; }
    }
  }
  if (want === 'nl') return;
  var root = document.documentElement;
  root.setAttribute('data-lang-wait', '');
  setTimeout(function () { root.removeAttribute('data-lang-wait'); }, 1500);
}());
