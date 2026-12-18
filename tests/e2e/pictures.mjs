// Legpuzzel's pictures (300 KB JPEGs) answered from disk in the e2e tests. Late in a long run the dev
// server (wrangler pages dev, workerd) went down while it served one to iPhone WebKit ("Connection
// terminated unexpectedly", then nothing answered any more); the pictures are plain static files, so
// the tests take them from public/ themselves and the server only serves the pages and scripts.
import { fileURLToPath } from 'node:url';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));

/** Answers /klassiek/legpuzzel/img/*.jpg from public/ for a page or a browser context. */
export async function picturesFromDisk(target) {
  await target.route(/\/klassiek\/legpuzzel\/img\/[a-z]+\.jpg(\?.*)?$/, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({ path: `${PUBLIC}${path}`, contentType: 'image/jpeg', headers: { 'cache-control': 'max-age=3600' } }).catch(() => {});
  });
}
