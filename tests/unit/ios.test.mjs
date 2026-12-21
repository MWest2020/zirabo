// The iOS app's native files (docs/how-to/ios.md): what App Review and the privacy label rely on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opaqueRgb } from '../../scripts/ios-icons.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const plist = read('ios/App/App/Info.plist');
const manifest = read('ios/App/App/PrivacyInfo.xcprivacy');
const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
const key = (xml, k) => new RegExp(`<key>${k}</key>\\s*(<array>[\\s\\S]*?</array>|<[a-z]+/>|<([a-z]+)>[^<]*</\\2>)`).exec(xml)?.[1];

test('Info.plist: Cortibo, Dutch and English, no encryption to declare, no tracking, only the camera for the own photo', () => {
  assert.equal(key(plist, 'CFBundleDisplayName'), '<string>Cortibo</string>');
  const langs = [...key(plist, 'CFBundleLocalizations').matchAll(/<string>([^<]+)<\/string>/g)].map((m) => m[1]);
  assert.deepEqual(langs.sort(), ['en', 'nl']);
  assert.equal(key(plist, 'ITSAppUsesNonExemptEncryption'), '<false/>');
  // the camera only for Legpuzzel's and Schuifpuzzel's own photo (flag legpuzzel-foto, on since 21 Dec 2026; tests/unit/foto.test.mjs)
  assert.match(key(plist, 'NSCameraUsageDescription'), /<string>Take a photo to do it as a jigsaw\. The photo stays on your device\.<\/string>/);
  for (const k of ['NSUserTrackingUsageDescription', 'SKAdNetworkItems', 'NSMicrophoneUsageDescription',
    'NSLocationWhenInUseUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSContactsUsageDescription']) {
    assert.ok(!plist.includes(`<key>${k}</key>`), `Info.plist asks for ${k}`);
  }
  assert.match(key(plist, 'UIRequiredDeviceCapabilities'), /<string>arm64<\/string>/);
});

test('the privacy manifest: no tracking, no collected data, while the code flags are off in store builds', () => {
  assert.equal(key(manifest, 'NSPrivacyTracking'), '<false/>');
  assert.match(key(manifest, 'NSPrivacyTrackingDomains'), /^<array>\s*<\/array>$|^<array\/>$/);
  assert.match(key(manifest, 'NSPrivacyCollectedDataTypes'), /^<array>\s*<\/array>$|^<array\/>$/);
  // "Data Not Collected" holds only while no store build calls the issuer: a flag 'on' needs this
  // manifest (and App Privacy in App Store Connect) changed first
  const cfg = JSON.parse(read('public/config.json'));
  for (const f of ['code-tellen', 'code-ophalen', 'apparaten-vergeten']) {
    assert.notEqual(cfg.platform.flags[f], 'on', `${f} is on: declare what it sends in PrivacyInfo.xcprivacy and App Privacy first`);
  }
});

test('the Xcode project: the manifest and the router in the app, Release signed for the App Store', () => {
  assert.match(pbx, /PrivacyInfo\.xcprivacy in Resources \*\/,/);
  assert.match(pbx, /ZiraboViewController\.swift in Sources \*\/,/);
  assert.match(pbx, /CODE_SIGN_IDENTITY = "Apple Distribution";/);
  assert.match(pbx, /CODE_SIGN_STYLE = Manual;/);
  assert.match(pbx, /PROVISIONING_PROFILE_SPECIFIER = "Zirabo App Store";/);
  assert.equal(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = work\.westerweel\.zirabo;/g)?.length, 2);
  assert.equal(pbx.match(/DEVELOPMENT_TEAM = 3FWK4VPKK8;/g)?.length, 2);
  // the launch storyboard and the scene both start Cortibo's controller (folder pages, swipe back)
  assert.match(read('ios/App/App/SceneDelegate.swift'), /rootViewController = ZiraboViewController\(\)/);
  assert.match(read('ios/App/App/Base.lproj/Main.storyboard'), /customClass="ZiraboViewController" customModule="App"/);
});

test('the app icon has no alpha channel (App Store Connect refuses one)', () => {
  const png = readFileSync(new URL('../../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 1024);
  assert.equal(png.readUInt32BE(20), 1024);
  assert.equal(png[25], 2, 'colour type 2 (RGB)');
  assert.equal(opaqueRgb(png), png);
});

test('the iOS workflow: TestFlight by hand from main with the environment, never a review', () => {
  const wf = read('.github/workflows/ios.yml');
  assert.match(wf, /testflight:\n\s+if: github\.event_name == 'workflow_dispatch'/);
  assert.match(wf, /environment: ios/);
  assert.match(wf, /merge-base --is-ancestor HEAD origin\/main/);
  assert.match(wf, /check-no-test-build\.mjs app\/www ios\/App\/App\/public/);
  // the pull-request job never sees a secret
  const compile = wf.slice(wf.indexOf('  compile:'), wf.indexOf('  testflight:'));
  assert.ok(!compile.includes('secrets.'), 'the compile job uses a secret');
  for (const w of ['submit', 'review', 'distribute_external']) assert.ok(!new RegExp(`--${w}|${w}_for_review`, 'i').test(wf));
});

test('the privacy page: every Google or Android line is marked for the Android app, and the iOS app drops it', async () => {
  const html = read('public/privacy/index.html');
  const rest = html.replace(/<(span|p) data-store="android">[\s\S]*?<\/\1>/g, '');
  assert.ok(!/Google|Android/.test(rest), 'a Google or Android line the iOS app would show');
  assert.match(html, /<p data-store="ios">In de iPhone- en iPad-app koop je de volledige versie via de App Store\./);
  const { hideOtherStore } = await import('../../public/js/native.js');
  const els = ['android', 'ios', 'android'].map((s) => ({ s, gone: false, getAttribute: () => s, remove() { this.gone = true; } }));
  const win = (platform) => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => platform }, document: { querySelectorAll: () => els } });
  assert.equal(hideOtherStore(win('ios')), 2);
  assert.deepEqual(els.map((e) => e.gone), [true, false, true]);
  assert.equal(hideOtherStore({ document: { querySelectorAll: () => els } }), 0, 'the website keeps both');
});
