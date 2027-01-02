#!/usr/bin/env node
// Cortibo's PUBLIC site, https://zirabo.westerweel.work (Cloudflare Pages project "zirabo";
// docs/how-to/public-site.md): the landing page and the privacy policy, nothing else.
//
//   node scripts/build-site.mjs            writes dist/site/ (generated, gitignored)
//
// The puzzles themselves stay on the private acceptance site (Pages project "honeybomb", behind
// Cloudflare Access). So this build copies an ALLOWLIST, never public/ as a whole: the landing
// page's own files from site/, and from public/ only the privacy page and the styles, fonts and
// images it needs. No script reaches the public site: the privacy page's theme script is dropped
// (the colours follow the system), and the build stops if any .js file or <script> is left, or a
// link to the puzzle pages. tests/unit/site.test.mjs checks the same.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = join(ROOT, 'dist', 'site');

/** Everything the public site carries: [source, published path]. Nothing else is copied. */
export const FILES = [
  ['site/index.html', 'index.html'],
  ['site/404.html', '404.html'],
  ['site/robots.txt', 'robots.txt'],
  ['site/_headers', '_headers'],
  ['public/privacy/index.html', 'privacy/index.html'],
  ['public/css/zirabo.css', 'css/zirabo.css'],
  ['public/css/fonts.css', 'css/fonts.css'],
  ['public/css/klassiek.css', 'css/klassiek.css'],
  ['public/fonts/zirabo-sans.woff2', 'fonts/zirabo-sans.woff2'],
  ['public/fonts/zirabo-serif.woff2', 'fonts/zirabo-serif.woff2'],
  ['public/fonts/OFL-Newsreader.txt', 'fonts/OFL-Newsreader.txt'],
  ['public/fonts/OFL-PublicSans.txt', 'fonts/OFL-PublicSans.txt'],
  ['public/fonts/zirabo-sans-cyr.woff2', 'fonts/zirabo-sans-cyr.woff2'],
  ['public/fonts/zirabo-serif-cyr.woff2', 'fonts/zirabo-serif-cyr.woff2'],
  ['public/fonts/OFL-Inter.txt', 'fonts/OFL-Inter.txt'],
  ['public/fonts/OFL-SourceSerif4.txt', 'fonts/OFL-SourceSerif4.txt'],
  ['public/img/zirabo.svg', 'img/zirabo.svg'],
  ['public/img/marks.svg', 'img/marks.svg'],
  ['public/licenses.txt', 'licenses.txt'],
];

/** The privacy page as the public site serves it: no script, and its links to the puzzles go home. */
export function publicPrivacy(html) {
  const swaps = [
    ['  <script src="/js/theme.js"></script>\n', ''],
    ['<a class="kl-back" href="/puzzels/" aria-label="Terug naar de puzzels">', '<a class="kl-back" href="/" aria-label="Naar de voorpagina van Cortibo">'],
    ['· <a href="/puzzels/">Puzzels</a>', '· <a href="/">Cortibo</a>'],
  ];
  for (const [from, to] of swaps) {
    if (html.split(from).length !== 2) throw new Error(`public/privacy/index.html: expected exactly one ${JSON.stringify(from)}`);
    html = html.replace(from, to);
  }
  return html;
}

/** Why a built site may not go out, or [] when it may. */
export function problems(dir) {
  const out = [];
  const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
  const allowed = new Set(FILES.map(([, to]) => to));
  for (const f of walk(dir)) {
    const p = relative(dir, f);
    if (!allowed.has(p)) out.push(`${p}: not on the allowlist`);
    if (/\.m?js$/.test(p)) out.push(`${p}: a script file`);
    if (p.endsWith('.html')) {
      const html = readFileSync(f, 'utf8');
      if (/<script/i.test(html)) out.push(`${p}: <script>`);
      if (/href="\/(puzzels|klassiek|embed|r|og|about)\b|href="\/\?/.test(html)) out.push(`${p}: links to a puzzle page`);
    }
  }
  return out;
}

export function buildSite(out = OUT) {
  rmSync(out, { recursive: true, force: true });
  for (const [from, to] of FILES) {
    const dest = join(out, to);
    mkdirSync(dirname(dest), { recursive: true });
    if (to === 'privacy/index.html') writeFileSync(dest, publicPrivacy(readFileSync(join(ROOT, from), 'utf8')));
    else copyFileSync(join(ROOT, from), dest);
  }
  const bad = problems(out);
  if (bad.length) throw new Error(`the public site may not go out:\n  ${bad.join('\n  ')}`);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = buildSite();
  console.log(`public site: ${FILES.length} files in ${relative(ROOT, out)}/`);
}
