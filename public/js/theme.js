// Light or dark, as chosen under Instellingen on the puzzle home (platform.js savePref('theme')):
// "licht" or "donker" sets data-theme on <html>; "auto" (or nothing kept) follows the system.
// A plain script, loaded in <head> before the styles paint, so a page never flashes the other theme.
(function () {
  var theme = 'auto';
  try {
    theme = JSON.parse(window.localStorage.getItem('honeybomb:v1:klassiek:pref:theme')) || 'auto';
  } catch (e) { /* storage blocked: follow the system */ }
  var root = document.documentElement;
  if (theme === 'licht') root.setAttribute('data-theme', 'light');
  else if (theme === 'donker') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
}());
