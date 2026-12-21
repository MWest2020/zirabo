import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync, crc32 as zcrc } from 'node:zlib';
import { renderOg } from '../../functions/_lib/og-render.js';
import { deflateRle } from '../../functions/_lib/png.js';
import { decodeResult } from '../../public/js/share.js';
import { teaserHtml, parsePuzzleNumber, resultQuery, onRequestGet as teaserGet } from '../../functions/r/[n].js';
import { onRequestGet as ogGet } from '../../functions/og/[file].js';

function chunks(png) {
  const out = [];
  let i = 8;
  while (i < png.length) {
    const n = png.readUInt32BE(i);
    const type = png.subarray(i + 4, i + 8).toString('latin1');
    const body = png.subarray(i + 8, i + 8 + n);
    out.push({ type, body, crc: png.readUInt32BE(i + 8 + n), crcOk: zcrc(png.subarray(i + 4, i + 8 + n)) === png.readUInt32BE(i + 8 + n) });
    i += 12 + n;
  }
  return out;
}

test('deflateRle output is valid zlib that inflates back', () => {
  const data = new Uint8Array(5000);
  for (let i = 0; i < data.length; i++) data[i] = i % 97 < 60 ? 7 : i % 5;
  assert.deepEqual(new Uint8Array(inflateSync(deflateRle(data))), data);
  const empty = new Uint8Array(0);
  assert.equal(inflateSync(deflateRle(empty)).length, 0);
});

test('the OG image is a valid 1200x627 PNG with correct CRCs', async () => {
  const png = Buffer.from(await renderOg(123, decodeResult('6-8-38-ggygggxx')));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const cs = chunks(png);
  assert.deepEqual(cs.map((c) => c.type), ['IHDR', 'PLTE', 'IDAT', 'IEND']);
  assert.ok(cs.every((c) => c.crcOk));
  assert.equal(cs[0].body.readUInt32BE(0), 1200);
  assert.equal(cs[0].body.readUInt32BE(4), 627);
  const raw = inflateSync(cs[2].body);
  assert.equal(raw.length, (1200 + 1) * 627);
  assert.ok(png.length < 300 * 1024, `small enough for WhatsApp previews (${png.length} bytes)`);
});

test('the OG image depends only on the number and the result (no puzzle data)', async () => {
  const a = Buffer.from(await renderOg(5, decodeResult('3-5-20-gyxxx'.replace('gyxxx', 'ggyxx'))));
  const b = Buffer.from(await renderOg(5, decodeResult('3-5-20-ggyxx')));
  assert.ok(a.equals(b));
  const c = Buffer.from(await renderOg(5, null));
  assert.ok(!a.equals(c));
});

test('the OG image shows the level, in the language of the link', async () => {
  const r = decodeResult('3-5-20-ggyxx');
  const plain = Buffer.from(await renderOg(5, r));
  const en = Buffer.from(await renderOg(5, r, 'normal', 'en'));
  const nl = Buffer.from(await renderOg(5, r, 'normal', 'nl'));
  const hard = Buffer.from(await renderOg(5, r, 'hard', 'en'));
  assert.ok(!plain.equals(en));
  assert.ok(!en.equals(nl));
  assert.ok(!en.equals(hard));
  assert.ok(plain.equals(Buffer.from(await renderOg(5, r, 'bogus', 'en'))), 'an unknown level draws no badge');
});

test('teaser page names the level and links to it', () => {
  const html = teaserHtml({ origin: 'https://h.example', n: 12, result: decodeResult('6-8-38-ggygggxx'), lang: 'nl', level: 'hard' });
  assert.match(html, /<h1>Honeybomb #12 · Moeilijk<\/h1>/);
  assert.match(html, /og:title" content="Honeybomb #12 · Moeilijk: 6\/8 in 3.8s avg. Can you beat it\?"/);
  assert.match(html, /og:image" content="https:\/\/h.example\/og\/12.png\?s=6-8-38-ggygggxx&amp;d=hard&amp;l=nl"/);
  assert.match(html, /og:url" content="https:\/\/h.example\/r\/12\?s=6-8-38-ggygggxx&amp;d=hard&amp;l=nl"/);
  assert.match(html, /href="\/honeybomb\/\?lang=nl&amp;d=hard"/);
});

test('teaser page has OG tags in the HTML and escapes everything', () => {
  const html = teaserHtml({ origin: 'https://honeybomb.example', n: 12, result: decodeResult('6-8-38-ggygggxx'), lang: 'en' });
  assert.match(html, /<meta property="og:image" content="https:\/\/honeybomb.example\/og\/12.png\?s=6-8-38-ggygggxx">/);
  assert.match(html, /<meta property="og:title" content="Honeybomb #12: 6\/8 in 3.8s avg. Can you beat it\?">/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  assert.match(html, /Play today’s Honeybomb/);
  const none = teaserHtml({ origin: 'https://h.example', n: 3, result: null, lang: 'nl' });
  assert.match(none, /og\/3.png"/);
  assert.match(none, /href="\/honeybomb\/\?lang=nl"/);
  assert.equal(parsePuzzleNumber('0'), null);
  assert.equal(parsePuzzleNumber('12a'), null);
  assert.equal(parsePuzzleNumber('123456'), null);
  assert.equal(parsePuzzleNumber('42'), 42);
});

test('resultQuery and teaserHtml keep only valid level and language values', () => {
  const r = decodeResult('1-4-20-gxxx');
  assert.equal(resultQuery(r, 'bogus', undefined), '?s=1-4-20-gxxx');
  assert.equal(resultQuery(null, 'easy', 'nl'), '?d=easy&l=nl');
  const html = teaserHtml({ origin: 'https://h.example', n: 2, result: r, level: '<x>' });
  assert.doesNotMatch(html, /lang=undefined|l=undefined|d=&lt;x/);
  assert.match(html, /href="\/honeybomb\/"/);
});

test('teaser function: missing or unknown d leaves the level out; d and l=nl name it in Dutch', async () => {
  const get = async (q) => (await teaserGet({ request: new Request(`https://h.example/r/7${q}`), params: { n: '7' } })).text();
  assert.match(await get('?s=1-4-20-gxxx'), /<h1>Honeybomb #7<\/h1>/);
  assert.match(await get('?s=1-4-20-gxxx&d=nope'), /<h1>Honeybomb #7<\/h1>/);
  assert.match(await get('?s=1-4-20-gxxx&d=easy&l=nl'), /<h1>Honeybomb #7 · Makkelijk<\/h1>/);
});

test('OG function: the cache key is canonical (valid parts only) and versioned', async () => {
  const keys = [];
  globalThis.caches = { default: { match: async () => undefined, put: async (k) => { keys.push(k); } } };
  try {
    const call = (q) => ogGet({ request: new Request(`https://h.example/og/7.png${q}`), params: { file: '7.png' }, waitUntil: (p) => p });
    const a = await call('?s=1-4-20-gxxx&d=easy&l=nl&junk=1');
    assert.equal(a.headers.get('content-type'), 'image/png');
    await call('?s=1-4-20-gxxx&d=nope&l=nl');
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(keys, [
      'https://h.example/og/7.png?s=1-4-20-gxxx&d=easy&l=nl&v=2',
      'https://h.example/og/7.png?s=1-4-20-gxxx&v=2',
    ]);
  } finally {
    delete globalThis.caches;
  }
});
