// The test build (docs/how-to/test-build.md): scripts/stage-preview.sh copies this file over
// public/js/klassiek/test-build.js in the copy it makes for a branch preview, never in public/ itself.
// public/js/klassiek/test-unlock.js opens everything with it only on <branch>.honeybomb.pages.dev.
// scripts/check-no-test-build.mjs looks for the marker and the texts below in every build that ships.
export const TEST_BUILD = {
  unlocked: true,
  marker: 'zirabo-test-build-3f9c2a',
  strings: {
    nl: {
      badge: 'Testversie',
      title: 'Testversie: alles is open, zonder aankoop of code. Alleen op deze testpagina.',
      settings: 'Testversie: alles is open op deze testpagina, zonder aankoop of code. De echte site en de app hebben dit niet.',
    },
    en: {
      badge: 'Testversie',
      title: 'Test build: everything is open, without a purchase or a code. Only on this test page.',
      settings: 'Test build: everything is open on this test page, without a purchase or a code. The real site and the app do not have this.',
    },
  },
};
