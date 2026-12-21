// Your own photo in Legpuzzel and Schuifpuzzel (flag 'legpuzzel-foto', 'preview'): the crop (4:3 / 3:4, and
// the square) and the size, the seed, the record kept on the device (one per game), that nothing is sent
// anywhere, the app's permissions, the flag and the wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PHOTO_SEED, isPhotoSeed, MAX_SIDE, KEY, SQUARE_KEY, cropBox, fitSize, photoSeed, validRecord, loadPhoto, savePhoto, forgetPhoto, photoPicture,
} from '../../public/js/klassiek/foto.js';
import { generateLegpuzzel, levelsThatFit, SHAPES } from '../../public/js/klassiek/legpuzzel.js';
import { generateSchuif, pictureSlice } from '../../public/js/klassiek/schuifpuzzel.js';
import { randomSeed } from '../../public/js/klassiek/rng.js';
import { pickPuzzle, flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** A Storage stand-in; `full` refuses every write like a full localStorage. */
function store(full = false) {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: (k) => m.delete(k),
    m,
  };
}
const record = (o = {}) => ({ seed: 'fotoabcd1234', data: 'data:image/jpeg;base64,/9j/AAAA', w: 1200, h: 900, ...o });

test('the crop: 4:3 from a wide photo, 3:4 from a tall one, as big as fits, from the middle', () => {
  assert.deepEqual(cropBox(4000, 3000), { x: 0, y: 0, w: 4000, h: 3000, wide: true });
  assert.deepEqual(cropBox(3000, 4000), { x: 0, y: 0, w: 3000, h: 4000, wide: false });
  // 16:9 (a phone's wide photo): the sides go
  assert.deepEqual(cropBox(1920, 1080), { x: 240, y: 0, w: 1440, h: 1080, wide: true });
  // 9:16 (a phone's tall photo): top and bottom go
  assert.deepEqual(cropBox(1080, 1920), { x: 0, y: 240, w: 1080, h: 1440, wide: false });
  // a square counts as wide
  assert.deepEqual(cropBox(1000, 1000), { x: 0, y: 125, w: 1000, h: 750, wide: true });
  for (const [w, h] of [[4032, 3024], [3024, 4032], [640, 480], [1, 1], [5000, 100], [100, 5000]]) {
    const c = cropBox(w, h);
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= w && c.y + c.h <= h, `${w}×${h} inside`);
    assert.ok(Math.abs(c.w / c.h - (c.wide ? 4 / 3 : 3 / 4)) < 0.5 || Math.min(c.w, c.h) < 4, `${w}×${h} shape`);
  }
});

test('the square (Schuifpuzzel): the shorter side, from the middle', () => {
  assert.deepEqual(cropBox(4000, 3000, 'square'), { x: 500, y: 0, w: 3000, h: 3000, wide: true });
  assert.deepEqual(cropBox(1080, 1920, 'square'), { x: 0, y: 420, w: 1080, h: 1080, wide: false });
  assert.deepEqual(cropBox(800, 800, 'square'), { x: 0, y: 0, w: 800, h: 800, wide: true });
  assert.deepEqual(cropBox(81, 40, 'square'), { x: 20, y: 0, w: 40, h: 40, wide: true });
  assert.deepEqual(fitSize(3000, 3000), { w: 1200, h: 1200 });
});

test('the size: the longest side at most 1200, never made bigger', () => {
  assert.equal(MAX_SIDE, 1200);
  assert.deepEqual(fitSize(4000, 3000), { w: 1200, h: 900 });
  assert.deepEqual(fitSize(3000, 4000), { w: 900, h: 1200 });
  assert.deepEqual(fitSize(800, 600), { w: 800, h: 600 });
  assert.deepEqual(fitSize(1, 1), { w: 1, h: 1 });
});

test('a photo seed: "foto" and eight; never what randomSeed makes; a valid puzzle number', () => {
  const s = photoSeed();
  assert.match(s, PHOTO_SEED);
  assert.equal(isPhotoSeed(s), true);
  assert.equal(photoSeed(() => [0, 0]), 'foto00000000');
  for (let k = 0; k < 200; k++) assert.equal(isPhotoSeed(randomSeed()), false);
  assert.equal(isPhotoSeed('fotoab'), false);
  assert.equal(isPhotoSeed(null), false);
  const pick = pickPuzzle(new URLSearchParams({ nr: s }), '2026-12-18');
  assert.equal(pick.kind, 'extra');
  assert.equal(pick.seed, s);
});

test('the record on the device: one photo, replaced by the next; a broken or foreign one is ignored; a full storage says so', () => {
  const st = store();
  assert.equal(loadPhoto(st), null);
  assert.equal(savePhoto(record(), st), true);
  assert.deepEqual(loadPhoto(st), record());
  assert.equal(savePhoto(record({ seed: 'fotozzzz9999' }), st), true);
  assert.equal(loadPhoto(st).seed, 'fotozzzz9999');
  assert.deepEqual([...st.m.keys()], [KEY]);
  forgetPhoto(st);
  assert.equal(loadPhoto(st), null);
  for (const bad of [record({ seed: 'abc' }), record({ data: 'https://example.com/x.jpg' }), record({ data: 'data:image/png;base64,AA' }),
    record({ w: 0 }), record({ h: 1.5 }), record({ w: 5000 }), null]) {
    st.setItem(KEY, JSON.stringify(bad));
    assert.equal(loadPhoto(st), null, JSON.stringify(bad));
  }
  st.setItem(KEY, '{not json');
  assert.equal(loadPhoto(st), null);
  assert.equal(validRecord(record()), true);
  assert.equal(savePhoto(record(), store(true)), false);
  // a new photo that does not fit: the one before stays
  const small = store();
  const real = small.setItem;
  assert.equal(savePhoto(record(), small), true);
  small.setItem = (k, v) => { if (String(v).length > 200) throw new Error('QuotaExceededError'); real(k, v); };
  assert.equal(savePhoto(record({ seed: 'fotobig00001', data: `data:image/jpeg;base64,${'A'.repeat(500)}` }), small), false);
  assert.equal(loadPhoto(small).seed, 'fotoabcd1234');
});

test('one photo per game: Schuifpuzzel\'s square never replaces Legpuzzel\'s photo, and only a square counts there', () => {
  assert.notEqual(SQUARE_KEY, KEY);
  const st = store();
  assert.equal(savePhoto(record(), st), true);
  assert.equal(savePhoto(record({ seed: 'fotosq000001', w: 1200, h: 1200 }), st, SQUARE_KEY), true);
  assert.equal(loadPhoto(st).seed, 'fotoabcd1234');
  assert.equal(loadPhoto(st, SQUARE_KEY).seed, 'fotosq000001');
  // a 4:3 record under the square key is not a Schuifpuzzel photo
  st.setItem(SQUARE_KEY, JSON.stringify(record()));
  assert.equal(loadPhoto(st, SQUARE_KEY), null);
  assert.equal(validRecord(record({ w: 900, h: 900 }), SQUARE_KEY), true);
  // base64 only: nothing that could break out of a CSS url("…")
  assert.equal(validRecord(record({ data: 'data:image/jpeg;base64,/9j/AA")} body{x:url("' })), false);
  assert.equal(validRecord(record({ data: 'data:image/jpeg;base64,/9j/AA==' })), true);
  assert.equal(validRecord(record(), SQUARE_KEY), false);
  forgetPhoto(st, SQUARE_KEY);
  assert.equal(st.getItem(SQUARE_KEY), null);
  assert.equal(loadPhoto(st).seed, 'fotoabcd1234');
});

test('a photo is a Schuifpuzzel picture: the whole square in n × n tiles', () => {
  const pic = photoPicture(record({ w: 1000, h: 1000 }));
  const pz = generateSchuif('fotoabcd1234', '4', [pic]);
  assert.equal(pz.picture, pic);
  assert.deepEqual(generateSchuif('fotoabcd1234', '4').tiles, pz.tiles, 'the same tiles as with a picture of ours');
  // no part cut away: the first tile is the top left quarter's corner, the picture as big as 4 tiles
  assert.deepEqual(pictureSlice(pic, 4, 1), { size: '400% 400%', position: '0% 0%' });
  assert.deepEqual(pictureSlice(pic, 4, 0), { size: '400% 400%', position: '100% 100%' });
});

test('a photo is a Legpuzzel picture: the generator cuts it like ours, every level that fits the screen', () => {
  const pic = photoPicture(record({ w: 900, h: 1200 }));
  assert.deepEqual({ id: pic.id, w: pic.w, h: pic.h, url: pic.url }, { id: 'foto', w: 900, h: 1200, url: 'data:image/jpeg;base64,/9j/AAAA' });
  const pz = generateLegpuzzel('fotoabcd1234', '32', [pic]);
  assert.equal(pz.picture, pic);
  assert.deepEqual([pz.cols, pz.rows], [4, 8]); // a tall photo: 4 × 8
  assert.deepEqual([generateLegpuzzel('fotoabcd1234', '32', [photoPicture(record())]).cols], [8]);
  // the photo has one of the two shapes the screen check knows
  for (const r of [record(), record({ w: 900, h: 1200 })]) assert.ok(SHAPES.some((a) => Math.abs(a - r.w / r.h) < 1e-9));
  assert.deepEqual(levelsThatFit(664, 665), ['16', '32', '64']);
});

test('the photo goes nowhere: foto.js has no network call, the page keeps it in this device\'s storage', () => {
  const src = read('public/js/klassiek/foto.js');
  for (const net of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'navigator.share', 'http://', 'https://']) {
    assert.ok(!src.includes(net), `foto.js uses ${net}`);
  }
  // the card (one for both games)
  const card = read('public/js/klassiek/foto-kaart.js');
  for (const net of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'navigator.share', 'http://', 'https://']) assert.ok(!card.includes(net), net);
  // a data URL (the policy allows images from data:, not blob:)
  assert.match(src, /readAsDataURL/);
  assert.match(read('public/_headers'), /img-src 'self' data:;/);
});

test("the flag 'legpuzzel-foto' is 'on' since 21 Dec 2026 (Mark, 19 Dec: 'mooi werk, mag maandag live'): the website and the apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['legpuzzel-foto'], 'on');
  for (const h of ['puzzels2.honeybomb.pages.dev', 'localhost', 'cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'legpuzzel-foto', h), true, h);
  assert.equal(appConfig(cfg).platform.flags['legpuzzel-foto'], 'on');
  const preview = structuredClone(cfg);
  preview.platform.flags['legpuzzel-foto'] = 'preview';
  assert.equal(flagOn(preview, 'legpuzzel-foto', 'cortibo.nl'), false, "'preview' never on the public domain");
  assert.equal(appConfig(preview).platform.flags['legpuzzel-foto'], 'off');
});

test('the app\'s permissions: Android declares no CAMERA (Capacitor then uses the camera app) and keeps its FileProvider; iOS asks for the camera only once the flag is on', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.ok(!manifest.includes('android.permission.CAMERA'), 'CAMERA declared: Capacitor would then ask for it first');
  assert.ok(!/READ_MEDIA_IMAGES|READ_EXTERNAL_STORAGE/.test(manifest), 'the picker needs no storage permission');
  assert.match(manifest, /androidx\.core\.content\.FileProvider/);
  // Android 11+: the camera app is visible to Capacitor's resolveActivity only through this query
  assert.match(manifest, /<queries>\s*<intent>\s*<action android:name="android\.media\.action\.IMAGE_CAPTURE" \/>\s*<\/intent>\s*<\/queries>/);
  assert.match(manifest, /\$\{applicationId\}\.fileprovider/);
  const cfg = JSON.parse(read('public/config.json'));
  const plist = read('ios/App/App/Info.plist');
  // an iOS build with the preview flags on (none so far) would show "Foto maken" too
  const iosTestFlags = read('.github/workflows/ios.yml').includes('ZIRABO_TEST_FLAGS');
  if (cfg.platform.flags['legpuzzel-foto'] === 'on' || iosTestFlags) {
    assert.match(plist, /<key>NSCameraUsageDescription<\/key>/, 'the photo is on in the app: iOS needs NSCameraUsageDescription (docs/how-to/ios.md)');
    for (const l of ['en', 'nl']) assert.match(read(`ios/App/App/${l}.lproj/InfoPlist.strings`), /NSCameraUsageDescription/);
  }
});

test('wiring: the button, both inputs (camera and gallery), the photo picture, offline, the privacy page', () => {
  const card = read('public/js/klassiek/foto-kaart.js');
  assert.match(card, /type: 'file', accept: 'image\/\*', capture: 'environment', id: 'fotoCamera'/);
  assert.match(card, /type: 'file', accept: 'image\/\*', id: 'fotoKies'/);
  // one switch for both games; each its own shape and its own kept photo
  const app = read('public/js/klassiek/legpuzzel-app.js');
  assert.match(app, /flagOn\(ctx\.cfg, 'legpuzzel-foto', ctx\.host\)/);
  assert.match(app, /key: KEY, shape: 'jigsaw'/);
  assert.match(app, /pz\.picture\.url \?\? pictureUrl\(pz\.picture\)/);
  const sp = read('public/js/klassiek/schuifpuzzel-app.js');
  assert.match(sp, /flagOn\(ctx\.cfg, 'legpuzzel-foto', ctx\.host\)/);
  assert.match(sp, /key: SQUARE_KEY, shape: 'square'/);
  assert.match(sp, /st\.pz\.picture\.url \?\? pictureUrl\(st\.pz\.picture\)/);
  for (const f of ['foto.js', 'foto-kaart.js']) assert.ok(read('public/sw.js').includes(`'/js/klassiek/${f}'`), f);
  for (const p of ['public/privacy/index.html', 'PRIVACY.md']) {
    const t = read(p);
    assert.match(t, /Die foto\s+blijft\s+op\s+je\s+apparaat:\s+hij\s+wordt\s+niet\s+verstuurd/);
    assert.match(t, /That\s+photo\s+stays\s+on\s+your\s+device:\s+it\s+is\s+not\s+sent\s+anywhere/);
  }
});
