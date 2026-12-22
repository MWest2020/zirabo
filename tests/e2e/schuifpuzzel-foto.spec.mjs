// Schuifpuzzel with your own photo (flag 'legpuzzel-foto', one switch with Legpuzzel; 'preview': on at
// localhost; Mark, 18 Dec 2026: "de foto-optie moest ook bij de schuifpuzzel"). "Eigen foto" opens the same
// card as Legpuzzel's; a chosen photo (a JPEG whose EXIF says "turn 90° clockwise") becomes the puzzle,
// upright, cut to a square, kept on the device only under its own key (a jigsaw photo stays as it was), no
// request leaves the page; the picture shows even when Cijfers was chosen before; a reload goes on with it;
// solved: the end card names the photo; "Je vorige foto" brings it back; flag off: no button, and a photo
// puzzle whose photo is gone plays one of our pictures and says so.
import { test, expect } from '@playwright/test';
import { picturesFromDisk } from './pictures.mjs';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => picturesFromDisk(context));
const KEY = 'honeybomb:v1:klassiek:schuifpuzzel:foto';
const JIGSAW_KEY = 'honeybomb:v1:klassiek:legpuzzel:foto';

async function open(page, path, { flags, before } = {}) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  if (before) {
    await page.addInitScript((b) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(b)) localStorage.setItem(k, v);
    }, before);
  }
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

test('schuifpuzzel-foto: a photo from the gallery becomes the slider, upright and square, kept on the device only; solved, a reload, the last photo back', async ({ page }) => {
  const away = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol !== 'data:' && (u.hostname !== 'localhost' || r.method() !== 'GET')) away.push(`${r.method()} ${r.url()}`);
  });
  // a jigsaw photo kept before, and the numbers chosen as the look
  const jigsaw = JSON.stringify({ seed: 'fotolegp0001', data: 'data:image/jpeg;base64,/9j/AAAA', w: 1200, h: 900 });
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=schuif01', {
    before: { [JIGSAW_KEY]: jigsaw, 'honeybomb:v1:klassiek:pref:schuifpuzzel:mode': '"cijfers"' },
  });
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'cijfers');
  await page.locator('#fotoBtn').click();
  const dlg = page.locator('#fotoDialog');
  await expect(dlg).toBeVisible();
  await expect(dlg).toContainText('en schuif hem als puzzel');
  await expect(dlg).toContainText('De foto blijft op dit apparaat. Hij wordt nergens heen gestuurd.');
  await expect(dlg.locator('#fotoMaken')).toBeVisible();
  await expect(dlg.locator('#fotoGalerij')).toBeVisible();
  // the jigsaw's photo is not this game's last photo
  await expect(dlg.locator('#fotoVerder')).toHaveCount(0);
  await expect(page.locator('#fotoCamera')).toHaveAttribute('capture', 'environment');
  await expect(page.locator('#fotoKies')).not.toHaveAttribute('capture', /.*/);
  await page.locator('#fotoKies').setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: await rotatedJpeg(page) });
  await expect(page).toHaveURL(/niveau=3&nr=foto[a-z0-9]{8}$/);
  const seed = new URL(page.url()).searchParams.get('nr');
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  // the photo shows, not the numbers (they stay one tap away)
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'plaat');
  expect(await page.locator('#board').evaluate((b) => b.style.getPropertyValue('--sp-pic'))).toMatch(/^url\("data:image\/jpeg;base64,/);
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  // kept: upright (EXIF applied), a square from the middle of the 40 × 80, red on top, blue below
  const kept = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  expect(kept.seed).toBe(seed);
  expect(kept.data.startsWith('data:image/jpeg;base64,')).toBe(true);
  // the middle square of the upright 40 × 80, never made bigger
  expect([kept.w, kept.h]).toEqual([40, 40]);
  const top = await colourAt(page, 0.5, 0.1);
  const bottom = await colourAt(page, 0.5, 0.9);
  expect(top.R).toBeGreaterThan(150);
  expect(top.B).toBeLessThan(100);
  expect(bottom.B).toBeGreaterThan(150);
  expect(bottom.R).toBeLessThan(100);
  // the jigsaw's photo is untouched
  expect(await page.evaluate((k) => localStorage.getItem(k), JIGSAW_KEY)).toBe(jigsaw);
  // one move from solved (1 2 3 / 4 5 6 / 7 _ 8), after a reload: the end card names the photo
  // (set as the new page starts: the page keeps its own board when it is left)
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('nearly')) return;
    sessionStorage.setItem('nearly', '1');
    localStorage.setItem(k, JSON.stringify({ tiles: [1, 2, 3, 4, 5, 6, 7, 0, 8], moves: 9, ms: 0 }));
  }, `honeybomb:v1:klassiek:p:schuifpuzzel:3:x-${seed}`);
  await page.reload();
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  await expect(page.locator('#moves')).toHaveText('9 zetten');
  await page.locator('.sp-tile[data-t="8"]').click();
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Je eigen foto');
  await expect(page.locator('.sp-last')).toBeVisible();
  // a new puzzle of ours, then "Je vorige foto" brings the photo back
  await card.locator('#endNew').click();
  await expect(page).not.toHaveURL(new RegExp(`nr=${seed}$`));
  await expect(page.locator('#app')).toHaveAttribute('data-picture', /^(?!foto$)/);
  // the numbers chosen before stay the look of our own pictures
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'cijfers');
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoVerder').click();
  await expect(page).toHaveURL(new RegExp(`nr=${seed}$`));
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', 'foto');
  // nothing went anywhere but this site's own pages and files
  expect(away).toEqual([]);
});

test('schuifpuzzel-foto: a file that is no picture says so', async ({ page }) => {
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=schuif02');
  await pictureIn(page);
  await page.locator('#fotoBtn').click();
  await page.locator('#fotoCamera').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('geen foto') });
  await expect(page.locator('#fotoStatus')).toHaveText('Deze foto kan de puzzel niet lezen. Kies een andere.');
  await expect(page.locator('#fotoMaken')).toBeEnabled();
  await expect(page).toHaveURL(/nr=schuif02$/);
});

test('schuifpuzzel-foto: flag off, no button; a photo puzzle whose photo is gone plays one of our pictures and says so', async ({ page }) => {
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=fotoweg12345', { flags: { 'legpuzzel-foto': false } });
  await pictureIn(page);
  await expect(page.locator('#newPuzzle')).toBeVisible();
  await expect(page.locator('#fotoBtn')).toHaveCount(0);
  await expect(page.locator('#app')).not.toHaveAttribute('data-picture', 'foto');
  await expect(page.locator('#status')).toHaveText('Die foto staat niet meer op dit apparaat: dit is een plaat van ons.');
});

test('schuifpuzzel-foto: a photo puzzle whose photo a newer one replaced plays one of our pictures, as a picture, and says so (in English too)', async ({ page }) => {
  const newer = JSON.stringify({ seed: 'fotonieuw001', data: 'data:image/jpeg;base64,/9j/AAAA', w: 900, h: 900 });
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=fotooud00001', {
    before: { [KEY]: newer, 'honeybomb:v1:klassiek:pref:schuifpuzzel:mode': '"cijfers"' },
  });
  await pictureIn(page);
  await expect(page.locator('#app')).not.toHaveAttribute('data-picture', 'foto');
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'plaat');
  await expect(page.locator('#status')).toHaveText('Die foto staat niet meer op dit apparaat: dit is een plaat van ons.');
  // the newer photo is this game's last photo
  await page.locator('#fotoBtn').click();
  await expect(page.locator('#fotoVerder')).toBeVisible();
  await page.keyboard.press('Escape');
  // English
  await page.evaluate(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  await page.reload();
  await expect(page.locator('#status')).toHaveText('That photo is no longer on this device: this is one of our pictures.');
  await page.locator('#fotoBtn').click();
  await expect(page.locator('#fotoDialog')).toContainText('Take a photo or choose one from your gallery, and slide it back together.');
});
