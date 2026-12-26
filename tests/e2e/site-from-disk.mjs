// The whole static site answered from public/ in a spec that loads many pages (tests/e2e/talen.spec.mjs:
// every page in five languages, twice the sizes). The dev server (wrangler pages dev, workerd) runs out of
// memory after several hundred page loads in one run (seen in CI and locally: "Reached heap limit", then
// every later page "Connection refused"); a page, its scripts and its data are plain files (the only
// Functions are /r/ and /og/, which these pages never call), so the spec reads them itself.
// A page route (page.route) still comes first, e.g. a test that changes config.json.
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

/** Answers every request to the test server from public/ (a folder: its index.html), else 404. */
export async function siteFromDisk(context) {
  await context.route((url) => url.hostname === 'localhost', (route) => {
    const { pathname } = new URL(route.request().url());
    let file = normalize(join(PUBLIC, decodeURIComponent(pathname)));
    if (!file.startsWith(PUBLIC)) return route.fulfill({ status: 403, body: '' });
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ path: file, contentType: TYPES[extname(file)] ?? 'application/octet-stream', headers: { 'cache-control': 'no-cache' } });
  });
}
