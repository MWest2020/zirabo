// The focus layout (flag 'focus', 'preview': on at localhost; tests/e2e/focus.spec.mjs) folds the level switch
// and the bar under a game into a menu while it is played. The specs of the games themselves test the page as
// cortibo.nl and the apps show it until Mark says live: with the flag off. A spec's own flags (window.__zbTestFlags
// = {...}, set later) keep it off unless they name 'focus' themselves.
export function withoutFocus(test) {
  test.beforeEach(({ context }) => context.addInitScript(() => {
    let flags = { focus: false };
    Object.defineProperty(window, '__zbTestFlags', {
      configurable: true,
      get: () => flags,
      set: (v) => { flags = { focus: false, ...(v ?? {}) }; },
    });
  }));
}
