// The name (Mark, 18 Dec 2026: "Zirabo moet Cortibo gaan heten"): everything a player or a store sees
// says Cortibo, in Dutch and in English. The ids that keep the old name are listed in README.md
// ("The name"); the old name may show in lower case only as such an id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const walk = (dir) => readdirSync(join(ROOT, dir)).flatMap((n) => {
  const p = `${dir}/${n}`;
  return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
});
const TEXT = /\.(html|js|mjs|css|json|webmanifest|txt|svg|md|xml|plist)$|_headers$/;

test('no page, script, style or store text of the app says Zirabo', () => {
  const files = [
    ...walk('public'), ...walk('site'), ...walk('store'),
    'capacitor.config.json', 'android/app/src/main/res/values/strings.xml', 'ios/App/App/Info.plist', 'PRIVACY.md',
  ].filter((p) => TEXT.test(p));
  assert.ok(files.length > 50, `${files.length} files`);
  for (const p of files) assert.doesNotMatch(read(p), /Zirabo|ZIRABO(?!_)/, p); // ZIRABO_* are build variables
});

test('the app\'s name is Cortibo on Android, iOS, the web app and the stores (nl, en)', () => {
  assert.equal(JSON.parse(read('capacitor.config.json')).appName, 'Cortibo');
  assert.equal(JSON.parse(read('capacitor.config.json')).appId, 'work.westerweel.zirabo', 'the package id stays');
  const strings = read('android/app/src/main/res/values/strings.xml');
  assert.match(strings, /<string name="app_name">Cortibo<\/string>/);
  assert.match(strings, /<string name="title_activity_main">Cortibo<\/string>/);
  assert.match(read('ios/App/App/Info.plist'), /<key>CFBundleDisplayName<\/key>\s*<string>Cortibo<\/string>/);
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.name, 'Cortibo');
  assert.equal(manifest.short_name, 'Cortibo');
  for (const lang of ['nl', 'en']) {
    const md = read(`store/listing-${lang}.md`);
    assert.match(md, /^## Title\n\nCortibo: puzz(els & spellen|les & games)\n/m, `listing-${lang}.md title (Mark's in Play Console, 18 Dec 2026)`);
    assert.match(md, /^## Full description\n\nCortibo: /m, `listing-${lang}.md names the app`);
  }
  assert.equal((read('store/app-store.md').match(/^- Name: Cortibo: /gm) ?? []).length, 2, 'App Store name, nl and en');
  const notes = JSON.parse(read('store/release/1.1.0.json'));
  assert.match(notes['nl-NL'], /Cortibo/);
  assert.match(notes['en-US'], /Cortibo/);
});

test('the home, the titles and Instellingen say Cortibo, with their English', () => {
  const home = read('public/puzzels/index.html');
  assert.match(home, /<title>Cortibo · Puzzels<\/title>/);
  assert.match(home, /<h1 class="z-wordmark">Cortibo<\/h1>/);
  assert.match(read('public/puzzels/instellingen/index.html'), /<h2 id="aboutHead">Over Cortibo<\/h2>/);
  const lang = read('public/js/klassiek/lang.js');
  assert.match(lang, /'Over Cortibo': 'About Cortibo'/);
  assert.match(lang, /'Instellingen · Cortibo': 'Settings · Cortibo'/);
  for (const dir of readdirSync(join(ROOT, 'public/klassiek'))) {
    const f = `public/klassiek/${dir}/index.html`;
    try { statSync(join(ROOT, f)); } catch { continue; }
    assert.match(read(f), /<title>[^<]+ · Cortibo<\/title>/, f);
  }
});

test('the ids keep the old name: package, issuer app id, device key', async () => {
  const devices = await import('../../public/js/klassiek/devices.js');
  assert.equal(devices.APP, 'zirabo', 'the issuer counts devices per app id');
  assert.equal(devices.DEVICE_KEY, 'zirabo:v1:device', 'a kept device id stays the same');
  assert.equal(devices.PLAY.package, 'work.westerweel.zirabo');
  assert.match(read('android/app/build.gradle'), /applicationId "work\.westerweel\.zirabo"/);
});
