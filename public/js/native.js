// The apps' own behaviour on every page. Only the app's copy of the pages loads this file
// (scripts/build-app.mjs adds it to each page); the website never does.
//
// The other store's lines: a page with text for one app only (data-store="android" or "ios", the
// privacy page) shows the website both, and each app only its own (the iOS app never names Google
// Play, App Store Review Guideline 2.3.10).
//
// The back button (Capacitor's App plugin): an open dialog closes first, then the WebView goes back
// a page, and on the first page the app closes. Without a listener Capacitor would go back but never
// close the app.
import { isNativeApp, appPlatform } from './klassiek/platform.js';

/** Removes the lines meant for the other app; returns how many went. */
export function hideOtherStore(win = globalThis.window) {
  const mine = appPlatform(win);
  if (!mine || !win?.document) return 0;
  const other = [...win.document.querySelectorAll('[data-store]')].filter((el) => el.getAttribute('data-store') !== mine);
  for (const el of other) el.remove();
  return other.length;
}

/** What the back button does: 'close-dialog', 'back' or 'exit'. */
export function backAction({ dialogOpen, canGoBack }) {
  if (dialogOpen) return 'close-dialog';
  return canGoBack ? 'back' : 'exit';
}

export function installBack(win = globalThis.window) {
  const App = win?.Capacitor?.Plugins?.App;
  if (!isNativeApp(win) || !App?.addListener) return false;
  App.addListener('backButton', ({ canGoBack }) => {
    const open = win.document.querySelector('dialog[open]');
    const action = backAction({ dialogOpen: !!open, canGoBack });
    if (action === 'close-dialog') {
      if (typeof open.close === 'function') open.close(); else open.removeAttribute('open');
    } else if (action === 'back') win.history.back();
    else App.exitApp?.();
  });
  return true;
}

installBack();
hideOtherStore();
