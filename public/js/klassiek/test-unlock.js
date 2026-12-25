// The test build (docs/how-to/test-build.md; Mark, 17 Dec 2026: "can you do a full unlock on the
// zirabo preview page?"): on a branch preview of the Pages project every level, the archive and every
// game are open as if the full version were bought, with a small "Testversie" badge. Two locks, both
// needed:
//   1. the build: test-build.js is null in everything that ships (scripts/check-no-test-build.mjs);
//      only the preview copy (scripts/stage-preview.sh) carries scripts/test-build.on.js;
//   2. the host: only <name>.honeybomb.pages.dev (a branch alias or a deployment's own address),
//      never honeybomb.pages.dev itself, honeybomb.westerweel.work, localhost or the app.
// Nothing here reads the address's query or fragment, storage or a setting: no URL or setting can
// turn it on.

/** A branch preview of the Pages project "honeybomb": exactly one label before honeybomb.pages.dev. */
export const TEST_HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.honeybomb\.pages\.dev$/;

/** Hostname as the rule reads it: lower case, without the one trailing dot of a fully qualified name. */
const norm = (h) => (typeof h === 'string' ? h.toLowerCase().replace(/\.$/, '') : '');

/** True only for a branch preview's host (see TEST_HOST). */
export const isTestHost = (host) => TEST_HOST.test(norm(host));

/**
 * Is the full version open by the test build here? Only when the build says so (`flag.unlocked ===
 * true`, from scripts/test-build.on.js), never in the app (`native`), and only on a branch preview.
 */
export function testUnlockOn(flag, { host = '', native = false } = {}) {
  return !!flag && typeof flag === 'object' && flag.unlocked === true && native === false && isTestHost(host);
}

/** The badge's text in the page's language ('nl' or 'en'). */
export const testText = (flag, key, lang = 'nl') => flag?.strings?.[lang]?.[key] ?? flag?.strings?.nl?.[key] ?? '';

/** The page's language as its <html lang> says ('nl…' or none is Dutch; English for every other language). */
const pageLang = (doc) => { const l = String(doc?.documentElement?.lang ?? '').toLowerCase(); return !l || l.startsWith('nl') ? 'nl' : 'en'; };

/**
 * The small "Testversie" badge, fixed at the top of every page (styled here, so no stylesheet of the
 * site carries it; the policy allows styles set from a script). Once per page; pointer-events none,
 * so it never takes a tap. Its words follow <html lang>, also when the page sets it later. Returns
 * the badge, or null without a body.
 */
export function showTestBadge(flag, doc = globalThis.document) {
  if (!doc?.body) return null;
  const had = doc.getElementById('zbTestBadge');
  if (had) return had;
  const el = doc.createElement('div');
  el.id = 'zbTestBadge';
  el.setAttribute('role', 'note');
  el.dataset.testBuild = flag.marker;
  const words = () => {
    const l = pageLang(doc);
    el.textContent = testText(flag, 'badge', l);
    el.title = testText(flag, 'title', l);
  };
  words();
  Object.assign(el.style, {
    position: 'fixed', top: '0', left: '50%', transform: 'translateX(-50%)', zIndex: '2147483000',
    padding: '2px 10px', font: '600 12px/1.4 system-ui, sans-serif', letterSpacing: '0.02em',
    color: '#5a3b00', background: '#ffe9a8', border: '1px dashed #8a5a00', borderTop: '0',
    borderRadius: '0 0 8px 8px', pointerEvents: 'none', opacity: '0.95',
  });
  doc.body.append(el);
  const Observer = doc.defaultView?.MutationObserver ?? globalThis.MutationObserver;
  if (Observer && doc.documentElement) new Observer(words).observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
  return el;
}
