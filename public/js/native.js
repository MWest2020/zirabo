// The Android app's own behaviour on every page. Only the app's copy of the pages loads this file
// (scripts/build-app.mjs adds it to each page); the website never does.
//
// The back button (Capacitor's App plugin): an open dialog closes first, then the WebView goes back
// a page, and on the first page the app closes. Without a listener Capacitor would go back but never
// close the app.
import { isNativeApp } from './klassiek/platform.js';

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
