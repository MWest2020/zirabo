// One code for everything: Bazibo's signed web code opens the puzzles (public/js/klassiek/unlock-code.js,
// the code part of platform.js, the adult question in gate.js). Every code here is signed with a key
// made in this test or a published test seed; the real private key is never near this repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CODE_CHARS, MAX_INPUT, UNLOCK_PUBLIC_KEY, PUZZLE_PRODUCTS, b64urlEncode, b64urlDecode, extractCode, parseCode, verifyCode,
  takeUnlockParam,
} from '../../public/js/klassiek/unlock-code.js';
import { REVOKED } from '../../public/js/klassiek/revoked.js';
import { makeQuestion, isAnswer, MAX_TRIES } from '../../public/js/klassiek/gate.js';

const subtle = globalThis.crypto.subtle;
const ED = { name: 'Ed25519' };
const CONTEXT = new TextEncoder().encode('bazibo-unlock-v1');

const keys = await subtle.generateKey(ED, true, ['sign', 'verify']);
const PUB = b64urlEncode(new Uint8Array(await subtle.exportKey('raw', keys.publicKey)));
const other = await subtle.generateKey(ED, true, ['sign', 'verify']);

function payloadBytes({ version = 1, product = 1, day = 20437, id = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } = {}) {
  const p = new Uint8Array(16);
  p[0] = version;
  p[1] = product;
  p[2] = (day >>> 24) & 0xff;
  p[3] = (day >>> 16) & 0xff;
  p[4] = (day >>> 8) & 0xff;
  p[5] = day & 0xff;
  p.set(id, 6);
  return p;
}

async function sign(payload, key = keys.privateKey) {
  const data = new Uint8Array(CONTEXT.length + payload.length);
  data.set(CONTEXT);
  data.set(payload, CONTEXT.length);
  const sig = new Uint8Array(await subtle.sign(ED, key, data));
  return `BZB1.${b64urlEncode(payload)}.${b64urlEncode(sig)}`;
}

const opts = { publicKey: PUB };

test('the same public key as Bazibo (one code for everything)', () => {
  // bazibo web/js/unlock-code.js UNLOCK_PUBLIC_KEY; a rotation there needs both keys here too.
  assert.equal(UNLOCK_PUBLIC_KEY, 'Dpnm6nFTwx1A-kFUf7IMoz4SVUF-O_biI-edjvzpP_4');
  assert.ok(b64urlDecode(UNLOCK_PUBLIC_KEY, 32));
  assert.deepEqual([...PUZZLE_PRODUCTS], [1], 'product 1 = the full version, the code every buyer has');
});

test('a code made by the issuer (internetnl-cli netnl.bazibo.mint) verifies here', async () => {
  // Minted with internetnl-cli's own mint() from the public test seed bytes(range(32)), day 20437,
  // code id 0123456789abcdef0011: the issuer and this verifier agree on the format byte for byte.
  const pub = 'A6EHv_POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg';
  const code = 'BZB1.AQEAAE_VASNFZ4mrze8AEQ.Qzck2pUNctmDl99TiRqWeyaQWFHxortlhfYYqAeOlU5JZgkTQXNbETn27nfR2blZ4T-R-Op9YIo7c1qjtEJ-DQ';
  assert.equal(code.length, CODE_CHARS);
  assert.deepEqual(await verifyCode(code, { publicKey: pub }), { ok: true, code, id: '0123456789abcdef0011', day: 20437 });
  assert.deepEqual(await verifyCode(`https://bazibo.nl/#unlock=${code}`, { publicKey: pub }), { ok: true, code, id: '0123456789abcdef0011', day: 20437 });
  assert.equal((await verifyCode(code)).reason, 'signature', 'not signed by the real key');
});

test('valid, forged, tampered, revoked and foreign codes', async () => {
  const code = await sign(payloadBytes());
  const good = await verifyCode(code, opts);
  assert.equal(good.ok, true);
  assert.equal(good.id, '0102030405060708090a');
  assert.equal(good.day, 20437);
  assert.equal((await verifyCode(await sign(payloadBytes(), other.privateKey), opts)).reason, 'signature');
  // one character changed in the payload or the signature
  const flip = (s, i) => s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1);
  assert.equal((await verifyCode(flip(code, 8), opts)).ok, false);
  assert.equal((await verifyCode(flip(code, 60), opts)).ok, false);
  assert.equal((await verifyCode(code, { ...opts, revoked: ['0102030405060708090A'] })).reason, 'revoked');
  assert.equal((await verifyCode(await sign(payloadBytes({ product: 2 })), opts)).reason, 'product');
  assert.equal((await verifyCode(await sign(payloadBytes({ version: 2 })), opts)).reason, 'version');
  for (const bad of ['', 'BZB1.', 'hello', null, undefined, 42, `${code}x`, code.replace('BZB1.', 'BZB2.'), 'x'.repeat(MAX_INPUT + 1)]) {
    assert.equal((await verifyCode(bad, opts)).ok, false, String(bad).slice(0, 20));
  }
  assert.equal((await verifyCode(code, { ...opts, subtle: null })).reason, 'unsupported');
});

test('pasted text: a wrapped mail line, a link with #unlock= or ?unlock=', async () => {
  const code = await sign(payloadBytes());
  assert.equal(extractCode(`  ${code.slice(0, 40)}\n${code.slice(40)}​ `), code);
  assert.equal(extractCode(`https://bazibo.nl/#unlock=${code}`), code);
  assert.equal(extractCode(`https://honeybomb.pages.dev/puzzels/?unlock=${code}`), code);
  assert.equal(extractCode('https://example.com/#unlock=nope'), null);
  assert.equal(parseCode(code).ok, true);
});

test('the deep link is taken from the address and the address cleaned', () => {
  const calls = [];
  const win = (href) => ({ location: { href }, history: { state: null, replaceState: (s, t, u) => calls.push(u) } });
  assert.equal(takeUnlockParam(win('https://x.pages.dev/puzzels/')), null);
  assert.equal(takeUnlockParam(win('https://x.pages.dev/klassiek/sudoku/?niveau=moeilijk#unlock=BZB1.abc')), 'BZB1.abc');
  assert.equal(calls.at(-1), '/klassiek/sudoku/?niveau=moeilijk');
  assert.equal(takeUnlockParam(win('https://x.pages.dev/puzzels/?unlock=BZB1.q&a=1')), 'BZB1.q');
  assert.equal(calls.at(-1), '/puzzels/?a=1');
  assert.equal(takeUnlockParam(win('https://x.pages.dev/puzzels/#unlock=')), '');
});

test('the revocation list is empty or well-formed', () => {
  for (const id of REVOKED) assert.match(id, /^[0-9a-f]{20}$/);
});

test('the adult question: a multiplication in Dutch words, typed in digits', () => {
  const q = makeQuestion(() => 0.5);
  assert.equal(q.text, 'Hoeveel is negen keer zes?');
  assert.equal(q.answer, 54);
  assert.ok(isAnswer(q, ' 54 '));
  assert.ok(!isAnswer(q, '55'));
  assert.ok(!isAnswer(q, '54abc'));
  assert.ok(!isAnswer(q, ''));
  for (let i = 0; i < 200; i++) {
    const r = makeQuestion();
    assert.ok(r.answer >= 18 && r.answer <= 108);
  }
  assert.equal(MAX_TRIES, 3);
});

test('the code mode never shows a test key outside localhost, and no payment link but Stripe', () => {
  const src = readFileSync(new URL('../../public/js/klassiek/platform.js', import.meta.url), 'utf8');
  assert.match(src, /isLocalHost\(hostname\) && typeof w\.__hbUnlockTestKey === 'string'/);
  const shell = readFileSync(new URL('../../public/js/klassiek/shell.js', import.meta.url), 'utf8');
  assert.ok(shell.includes(String.raw`/^https:\/\/buy\.stripe\.com\/(?!test_)/.test(unlock.payUrl)`), 'only live Stripe links are shown');
});

test('platform: redeem keeps the code, every start checks it again, a bad kept code is removed', async () => {
  const { loadUnlock, redeemCode, isUnlocked, previewLock } = await import('../../public/js/klassiek/platform.js');
  const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));
  const store = new Map();
  const ls = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  // the offline check only: the code's calls to the issuer are tested in devices.test.mjs
  globalThis.window = { localStorage: ls, __hbUnlockTestKey: PUB, __zbTestFlags: { 'code-tellen': false, 'apparaten-vergeten': false, 'code-ophalen': false } };
  const KEY = 'honeybomb:v1:klassiek:unlock';
  try {
    const code = await sign(payloadBytes());
    assert.deepEqual(await loadUnlock(cfg, 'localhost'), { owned: false });
    assert.equal(isUnlocked(cfg, 'localhost'), false);
    assert.equal((await redeemCode(cfg, 'localhost', 'BZB1.nope')).reason, 'format');
    assert.equal(store.has(KEY), false);
    assert.deepEqual(await redeemCode(cfg, 'localhost', `https://bazibo.nl/#unlock=${code}`), { ok: true });
    assert.equal(JSON.parse(store.get(KEY)).code, code);
    assert.equal(isUnlocked(cfg, 'localhost'), true);
    assert.deepEqual(await redeemCode(cfg, 'localhost', await sign(payloadBytes({ id: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9] }))), { ok: true, already: true });
    assert.equal(JSON.parse(store.get(KEY)).code, code, 'a second code never replaces the first');
    assert.deepEqual(await loadUnlock(cfg, 'localhost'), { owned: true });
    // The test key is for localhost only: on a preview host the real key decides.
    assert.deepEqual(await loadUnlock(cfg, 'x.honeybomb.pages.dev'), { owned: false, reason: 'signature' });
    assert.equal(store.has(KEY), false, 'a kept code that does not verify is removed');
    assert.equal(isUnlocked(cfg, 'x.honeybomb.pages.dev'), false);
    // Revoked after it was kept.
    await redeemCode(cfg, 'localhost', code);
    globalThis.window.__hbUnlockTestRevoked = ['0102030405060708090a'];
    assert.deepEqual(await loadUnlock(cfg, 'localhost'), { owned: false, reason: 'revoked' });
    assert.equal(store.has(KEY), false);
    delete globalThis.window.__hbUnlockTestRevoked;
    // Off on the public domain while codePublic is false (true since 21 Dec 2026): nothing is checked or kept.
    const priv = { ...cfg, platform: { ...cfg.platform, unlock: { ...cfg.platform.unlock, codePublic: false } } };
    assert.equal((await redeemCode(priv, 'cortibo.nl', code)).reason, 'off');
    assert.equal(store.has(KEY), false);
    // The stub's flag never counts in code mode.
    store.set(KEY, JSON.stringify({ kind: 'preview' }));
    assert.deepEqual(await loadUnlock(cfg, 'localhost'), { owned: false });
    assert.equal(isUnlocked(cfg, 'localhost'), false);
    await redeemCode(cfg, 'localhost', code);
    previewLock();
    assert.equal(isUnlocked(cfg, 'localhost'), false);
    assert.equal(store.has(KEY), false);
  } finally {
    delete globalThis.window;
  }
});
