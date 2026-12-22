// Legpuzzel with your own photo (flag 'legpuzzel-foto', 'preview': on at localhost): "Eigen foto" offers the
// camera and the gallery; a chosen photo (here a JPEG whose EXIF says "turn 90° clockwise") becomes the
// puzzle, upright, cut to 3:4, kept on the device only (no request leaves the page); a reload goes on with
// it; "Je vorige foto" brings it back; a file that is no picture says so; flag off: no button, and a photo
// puzzle whose photo is gone plays one of our pictures.
import { test, expect } from '@playwright/test';
import { picturesFromDisk } from './pictures.mjs';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => picturesFromDisk(context));
const KEY = 'honeybomb:v1:klassiek:legpuzzel:foto';

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  await page.goto(path);
}
const pictureIn = (page) => expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();

/**
 * A JPEG of 80 × 40 (left half red, right half blue) made by the browser, with an EXIF block that says
 * Orientation 6 (shown turned 90° clockwise: 40 × 80, red on top).
 */
async function rotatedJpeg(page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 80;
    c.height = 40;
    const g = c.getContext('2d');
    g.fillStyle = '#ff0000';
    g.fillRect(0, 0, 40, 40);
    g.fillStyle = '#0000ff';
    g.fillRect(40, 0, 40, 40);
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  });
  const jpeg = Buffer.from(b64, 'base64');
  const tiff = Buffer.from([0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0]);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, body.length + 2]), body]);
  return Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
}

/** The kept photo's colour at a share of its width and height. */
const colourAt = (page, x, y) => page.evaluate(async ([key, x, y]) => {
  const r = JSON.parse(localStorage.getItem(key));
  const img = new Image();
  img.src = r.data;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = r.w;
  c.height = r.h;
  c.getContext('2d').drawImage(img, 0, 0);
  const [R, G, B] = c.getContext('2d').getImageData(Math.floor(x * r.w), Math.floor(y * r.h), 1, 1).data;
  return { R, G, B };
}, [KEY, x, y]);

test('legpuzzel-foto: a photo from the gallery becomes the puzzle, upright, 3:4, kept on the device only; a reload goes on with it', async ({ page }) => {
  const away = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && (u.hostname !== 'localhost' || r.method() !== 'GET')) away.push(`${r.method()} ${r.url()}`);
  });
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=foto0001');
  await pictureIn(page);
  await page.locator('#fotoBtn').click();
  const dlg = page.locator('#fotoDialog');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('De foto blijft op dit apparaat. Hij wordt nergens heen gestuurd.');
  await expect(dlg.locator('#fotoMaken')).toBeVisible();
  await expect(dlg.locator('#fotoGalerij')).toBeVisible();
  await expect(dlg.locator('#fotoVerder')).toHaveCount(0);
  // the camera input asks for the camera, the gallery input does not
  await expect(page.locator('#fotoCamera')).toHaveAttribute('capture', 'environment');
  await expect(page.locator('#fotoKies')).not.toHaveAttribute('capture', /.*/);
  const file = await rotatedJpeg(page);
  await page.locator('#fotoKies').setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: file });
  await expect(page).toHaveURL(/niveau=16&nr=foto[a-z0-9]{8}$/);
  const seed = new URL(page.url()).searchParams.get('nr');
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await expect(page.locator('#count')).toHaveText('0/16');
  // kept: upright (EXIF applied), cut to 3:4, red on top, blue below
  const kept = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  expect(kept.seed).toBe(seed);
  expect(kept.data.startsWith('data:image/jpeg;base64,')).toBe(true);
  expect(kept.h).toBeGreaterThan(kept.w);
  expect(Math.abs(kept.w / kept.h - 3 / 4)).toBeLessThan(0.05);
  const top = await colourAt(page, 0.5, 0.1);
  const bottom = await colourAt(page, 0.5, 0.9);
  expect(top.R).toBeGreaterThan(150);
  expect(top.B).toBeLessThan(100);
  expect(bottom.B).toBeGreaterThan(150);
  expect(bottom.R).toBeLessThan(100);
  // 16 pieces of a tall photo: the board is taller than wide
  const board = await page.locator('#board').boundingBox();
  expect(board.height).toBeGreaterThan(board.width);
  // a reload goes on with the photo
  await page.reload();
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  // a new puzzle of ours, then "Je vorige foto" brings the photo back
  await page.locator('#newPuzzle').click();
  await pictureIn(page);
  await expect(page.locator('#app')).not.toHaveAttribute('data-picture', 'foto');
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoVerder').click();
  await expect(page).toHaveURL(new RegExp(`nr=${seed}$`));
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  // nothing went anywhere but this site's own pages and files
  expect(away).toEqual([]);
});

test('legpuzzel-foto: the camera input works the same; a file that is no picture says so', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=foto0002');
  await pictureIn(page);
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoCamera').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('geen foto') });
  await expect(page.locator('#fotoStatus')).toHaveText('Deze foto kan de puzzel niet lezen. Kies een andere.');
  await page.locator('#fotoCamera').setInputFiles({ name: 'kapot.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a jpeg') });
  await expect(page.locator('#fotoStatus')).toHaveText('Deze foto kan de puzzel niet lezen. Kies een andere.');
  await expect(page.locator('#fotoMaken')).toBeEnabled();
  await page.locator('#fotoCamera').setInputFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: await rotatedJpeg(page) });
  await expect(page).toHaveURL(/nr=foto[a-z0-9]{8}$/);
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
});

test('legpuzzel-foto: flag off, no button; a photo puzzle whose photo is gone plays one of our pictures and says so', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=fotoweg12345', { 'legpuzzel-foto': false });
  await pictureIn(page);
  await expect(page.locator('#newPuzzle')).toBeVisible();
  await expect(page.locator('#fotoBtn')).toHaveCount(0);
  await expect(page.locator('#app')).not.toHaveAttribute('data-picture', 'foto');
  await expect(page.locator('#status')).toHaveText('Die foto staat niet meer op dit apparaat: dit is een plaat van ons.');
});

test('legpuzzel-foto: a see-through picture lies on white; a photo still being read when the card closes is dropped', async ({ page }) => {
  // reading a file takes a moment here (as a big photo does on a phone)
  await page.addInitScript(() => {
    const read = FileReader.prototype.readAsDataURL;
    FileReader.prototype.readAsDataURL = function slow(f) { setTimeout(() => read.call(this, f), 600); };
  });
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=foto0003');
  await pictureIn(page);
  const png = Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 300;
    return c.toDataURL('image/png').split(',')[1];
  }), 'base64');
  // chosen, then the card closed at once: nothing kept, no other puzzle
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoKies').setInputFiles({ name: 'leeg.png', mimeType: 'image/png', buffer: png });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  await expect(page).toHaveURL(/nr=foto0003$/);
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  // chosen and left open: on white
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoKies').setInputFiles({ name: 'leeg.png', mimeType: 'image/png', buffer: png });
  await expect(page).toHaveURL(/nr=foto[a-z0-9]{8}$/);
  await pictureIn(page);
  const c = await colourAt(page, 0.5, 0.5);
  expect(Math.min(c.R, c.G, c.B)).toBeGreaterThan(240);
});
