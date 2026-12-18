#!/usr/bin/env node
// Cortibo's Android app on an emulator (CI, the workflow android; docs/how-to/android.md). Needs
// `adb` with one emulator attached. Node 22, no other dependency.
//
//   node scripts/android-emulator.mjs --apk <apk>
//
// Installs and starts the app, then reads the screen through uiautomator (the WebView's text, by
// --force-renderer-accessibility on the emulator's debuggable system image) and taps:
//   - the app starts on the puzzle home (the tiles); the gear opens Instellingen with the full version
//     as the app sells it (Google Play and "Al een code?"), never the website's code card or payment
//     link; the back button returns to the home;
//   - a tap on the Sudoku tile opens a new sudoku (/klassiek/sudoku/?nieuw=1, a folder page:
//     MainActivity maps it to its index.html), not the Honeybomb game that Capacitor would serve for
//     a path without a file name;
//   - the back button returns to the home; the app is still running and did not crash.
// The app shows Dutch or English (flag taal-en, on since 18 Dec 2026: the device's language decides) and
// a how-to card before a game's first play (flag kiss), so every check accepts both languages and the
// card.
// The emulator image has no Google Play, so the store answers "not reachable": that is expected here.
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const APK = args.includes('--apk') ? args[args.indexOf('--apk') + 1] : '';
const PKG = 'work.westerweel.zirabo';
if (!APK) {
  console.error('usage: node scripts/android-emulator.mjs --apk <apk>');
  process.exit(2);
}
const T0 = Date.now();
const say = (...a) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1)} s]`, ...a);
const problems = [];
setTimeout(() => {
  console.error('the app check took more than 15 minutes');
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}, 15 * 60 * 1000).unref();
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 90000 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pid = () => {
  try {
    return adb('shell', 'pidof', PKG).trim();
  } catch {
    return '';
  }
};

const unxml = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function parseUi(xml) {
  const nodes = [];
  for (const m of String(xml).matchAll(/<node\b([^>]*?)\/?>/g)) {
    const attr = (name) => unxml((new RegExp(`\\s${name}="([^"]*)"`).exec(m[1]) || [])[1] || '');
    const b = /^\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]$/.exec(attr('bounds'));
    nodes.push({ text: attr('text'), desc: attr('content-desc'), clickable: attr('clickable') === 'true', bounds: b ? b.slice(1).map(Number) : null });
  }
  return nodes;
}
const centre = (n) => [Math.round((n.bounds[0] + n.bounds[2]) / 2), Math.round((n.bounds[1] + n.bounds[3]) / 2)];
const words = (nodes) => nodes.flatMap((n) => [n.text, n.desc]).filter(Boolean);

async function screen() {
  for (let i = 0; i < 20; i++) {
    try {
      adb('shell', 'uiautomator', 'dump', '/sdcard/hb-ui.xml');
      const nodes = parseUi(adb('shell', 'cat', '/sdcard/hb-ui.xml'));
      if (words(nodes).length > 3) return nodes;
    } catch {
      /* the dump fails now and then while the screen changes */
    }
    await sleep(2000);
  }
  throw new Error('the screen has no words for uiautomator: the WebView gives no accessibility tree');
}

/** Waits until `re` is on the screen (swiping down at most `swipes` times); resolves its node or null. */
async function seek(re, swipes = 6) {
  const size = /(\d+)x(\d+)\s*$/m.exec(adb('shell', 'wm', 'size'));
  const [W, H] = size ? [Number(size[1]), Number(size[2])] : [1080, 2400];
  for (let i = 0; ; i++) {
    const nodes = await screen();
    // only what is on the screen: the WebView also reports nodes below the fold (the home in sections
    // has Sudoku there), and a tap on those lands nowhere
    // (judged by the node's centre, where the tap lands: inside the screen, clear of the status bar
    // and the navigation bar)
    const seen = (n) => {
      if (!n.bounds || n.bounds[2] <= n.bounds[0] || n.bounds[3] <= n.bounds[1]) return false;
      const [cx, cy] = centre(n);
      return cx >= 0 && cx <= W && cy >= H * 0.05 && cy <= H * 0.93;
    };
    const hits = nodes.filter((n) => seen(n) && (re.test(n.text) || re.test(n.desc)));
    const n = hits.find((x) => x.clickable) || hits[0];
    if (n || i === swipes) return n || null;
    adb('shell', 'input', 'swipe', String(W >> 1), String(Math.round(H * 0.75)), String(W >> 1), String(Math.round(H * 0.3)), '400');
    await sleep(1200);
  }
}

try {
  adb('uninstall', PKG);
} catch {
  /* not installed yet */
}
adb('install', '-r', APK);
if (adb('shell', 'getprop', 'ro.build.version.sdk').trim() && adb('shell', 'getprop', 'ro.debuggable').trim() === '1') {
  adb('shell', 'echo "_ --force-renderer-accessibility" > /data/local/tmp/webview-command-line && chmod 644 /data/local/tmp/webview-command-line');
}
adb('logcat', '-c');
adb('shell', 'am', 'start', '-W', '-n', `${PKG}/.MainActivity`);
let started = '';
for (let i = 0; i < 30 && !started; i++) {
  await sleep(1000);
  started = pid();
}
if (!started) problems.push('the app did not start');

async function check() {
  // 1. the puzzle home, as the app has it: the tiles
  const home = await seek(/Woordzoeker|Word Search/, 0);
  if (!home) throw new Error('the app did not start on the puzzle home (no "Woordzoeker" or "Word Search")');
  say(`home: ${words(await screen()).join(' | ').slice(0, 300)}`);
  // 2. the gear: Instellingen with the full version as the app sells it
  const gear = await seek(/^(Instellingen|Settings)$/, 0);
  if (!gear) throw new Error('no gear (Instellingen) on the home');
  adb('shell', 'input', 'tap', ...centre(gear).map(String));
  await sleep(4000);
  const full = await seek(/Al een code\? Vul hem hier in|Have a code\? Enter it here/);
  if (!full) problems.push('Instellingen has no "Al een code? Vul hem hier in" / "Have a code? Enter it here" (the app\'s full version card)');
  const seen = words(await screen()).join(' | ');
  say(`instellingen: ${seen.slice(0, 300)}`);
  for (const w of [/Ik heb al een code/, /I have a code/, /Naar betalen/, /Stripe/, /website/i, /preview/i, /Testversie/]) {
    if (w.test(seen)) problems.push(`Instellingen shows ${w} (website-only)`);
  }
  adb('shell', 'input', 'keyevent', '4');
  await sleep(3000);
  // 3. a folder page: the Sudoku tile opens a new sudoku
  const sudoku = await seek(/^Sudoku$/);
  if (!sudoku) throw new Error('no Sudoku tile on the home');
  adb('shell', 'input', 'tap', ...centre(sudoku).map(String));
  await sleep(4000);
  // the page itself, or the how-to card that comes before the first play (flag kiss)
  const page = await seek(/Nieuwe puzzel|New puzzle|Vul elk vakje met 1 tot 9|Fill every square with 1 to 9/, 2);
  if (!page) problems.push(`a tap on Sudoku did not open a new sudoku: ${words(await screen()).slice(0, 20).join(' | ')}`);
  else say('sudoku page open');
  // 4. back to the home (a first back closes the how-to card, if it is open)
  const HOME = /^(Woordzoeker|Word Search|Logica|Logic)$/;
  adb('shell', 'input', 'keyevent', '4');
  await sleep(3000);
  if (!(await seek(HOME, 0))) {
    adb('shell', 'input', 'keyevent', '4');
    await sleep(3000);
  }
  if (!(await seek(HOME, 2))) problems.push('the back button did not return to the home');
}

if (started) await check().catch((e) => problems.push(`the check stopped: ${String(e.message || e).split('\n')[0]}`));

const alive = pid();
if (started && alive !== started) problems.push(`the app stopped (pid ${started}, now ${alive || 'none'})`);
let log = '';
try {
  log = adb('logcat', '-d', '-v', 'brief');
} catch (e) {
  problems.push(`no log (${String(e.message || e).split('\n')[0]})`);
}
const fatal = log.split('\n').filter((l) => /FATAL EXCEPTION|AndroidRuntime: Process: work\.westerweel\.zirabo/.test(l));
if (fatal.length) problems.push(`a crash in the log: ${fatal.slice(0, 3).join(' / ')}`);
const pageErrors = log.split('\n').filter((l) => /^E\/Capacitor\/Console/.test(l));
for (const l of pageErrors.slice(0, 10)) say(`page error: ${l}`);

if (problems.length) {
  console.error('The app on the emulator is not OK:');
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}
say('the app on the emulator is OK');
process.exit(0);
