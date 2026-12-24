// The focus layout (flag 'focus', 'on' since 23 Dec 2026; tests/e2e/focus.spec.mjs) folds the level switch and
// the bar under a game into a menu while it is played. The specs of the games themselves were written for the
// page without it, so withoutFocus() forces the flag off for them (their controls stay on the page); focus.spec.mjs
// tests the layout itself. A spec's own flags (window.__zbTestFlags = {...}, set later) keep it off unless they
// name 'focus' themselves.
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
