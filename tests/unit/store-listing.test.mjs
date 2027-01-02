// The store listing check (docs/how-to/android.md, "Every release"; Mark, 23 Dec 2026: "Store vermelding
// Cortibo moet ook up to date. (Altijd een check bij de store en builds.)"): the texts and screenshots in
// store/ describe the games the build shows. The number of games, the short description (Mark, 30 Dec 2026: no list of games, but the page with all of them),
// Play's and Apple's limits, and the screenshot sets (names, count, sizes). A new game, or a game's flag
// turned on, fails here until the listing says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from '../../public/js/klassiek/lang.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const cfg = JSON.parse(read('public/config.json'));
// STORE_LISTING_FLAGS=<file>: the listing checked against the build these flags would make (a JSON object of
// flags laid over config.json's platform.flags), so a listing for the next release can be written and checked
// before the flags go 'on'; e.g. tests/fixtures/flags-kluis-backgammon.json. Never set in CI: there the listing
// matches the config as it is.
if (process.env.STORE_LISTING_FLAGS) {
  const over = JSON.parse(readFileSync(process.env.STORE_LISTING_FLAGS, 'utf8'));
  Object.assign(cfg.platform.flags, over);
}

/** The sections of a store/*.md file (`## heading` -> body), a paragraph's wrapped lines joined. */
function sections(md, { join = true } = {}) {
  const parts = md.split(/^## (.+)$/m);
  const out = {};
  for (let i = 1; i < parts.length; i += 2) {
    const body = parts[i + 1].trim();
    out[parts[i].trim()] = join ? body.split('\n\n').map((p) => p.replace(/\n(?!• )/g, ' ')).join('\n\n') : body;
  }
  return out;
}

/** The games of the home (public/puzzels/index.html) that the build shows: no flag, or the flag 'on'. */
function games() {
  const html = read('public/puzzels/index.html');
  const tiles = html.split('<div class="z-tile"').slice(1);
  return tiles
    .map((t) => ({ flag: /^[^>]*data-flag="([^"]+)"/.exec(t)?.[1], name: /<span class="z-name">([^<]+)<\/span>/.exec(t)?.[1] }))
    .filter((g) => !g.flag || cfg.platform.flags[g.flag] === 'on')
    .map((g) => g.name);
}

const NUMBER = {
  nl: ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig', 'eenentwintig', 'tweeëntwintig', 'drieëntwintig', 'vierentwintig', 'vijfentwintig', 'zesentwintig', 'zevenentwintig', 'achtentwintig'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight'],
};
const LISTING = { nl: sections(read('store/listing-nl.md')), en: sections(read('store/listing-en.md')) };
const APPLE = sections(read('store/app-store.md'), { join: false });
const field = (sec, key) => {
  const v = new RegExp(`^- ${key}: (.+)$`, 'm').exec(sec)?.[1];
  assert.ok(v, `store/app-store.md: no ${key}`);
  return v;
};

test('the listing counts the games the build shows, in both languages and in the App Store texts', () => {
  const n = games().length;
  assert.ok(n >= 10 && n < NUMBER.nl.length, `${n} games`);
  for (const lang of ['nl', 'en']) {
    const word = NUMBER[lang][n];
    const L = LISTING[lang];
    assert.match(L['Short description'], new RegExp(`^${word}\\b`, 'i'), `listing-${lang}.md short description: "${word}"`);
    assert.match(L['Full description'].split('\n\n')[0], new RegExp(`\\b${word}\\b`, 'i'), `listing-${lang}.md first line: "${word}"`);
    const promo = field(APPLE[lang === 'nl' ? 'nl-NL' : 'en-US'], 'Promotional text');
    assert.match(promo, new RegExp(`^${word}\\b`, 'i'), `app-store.md ${lang} promotional text: "${word}"`);
  }
});

/** The description is short: every section of the home on a line of its own, no game listed, the page with all games. */
function shortText(text, tr, label) {
  assert.ok(text.length >= 600 && text.length <= 900, `${label}: ${text.length} characters`);
  const secs = [...read('public/puzzels/index.html').matchAll(/class="z-section-title"[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.ok(secs.length >= 6);
  for (const s of secs) assert.match(text, new RegExp(`^• ${tr(s)}\\s?: `, 'm'), `${label}: section ${tr(s)}`);
  for (const g of games()) assert.ok(!new RegExp(`${tr(g)}\\s?: `).test(text), `${label}: lists ${tr(g)}`);
  assert.ok(text.includes(tr('Groei')), `${label}: Groei`);
  assert.match(text, /: cortibo\.nl\/puzzels$/, `${label}: ends with the page of all games`);
}

test('the full description is short, names the sections and points to the page with every game; the review notes name every game', () => {
  shortText(LISTING.nl['Full description'], (s) => s, 'listing-nl.md');
  shortText(LISTING.en['Full description'], (s) => EN[s] ?? s, 'listing-en.md');
  for (const name of games()) {
    const en = EN[name] ?? name;
    assert.ok(read('store/app-store.md').includes(en), `app-store.md review notes: ${en}`);
  }
});

test('the texts keep within Play\'s and Apple\'s limits and name no other store', () => {
  for (const lang of ['nl', 'en']) {
    const L = LISTING[lang];
    assert.ok(L.Title.length <= 30, `${lang} title`);
    assert.ok(L['Short description'].length <= 80, `${lang} short description ${L['Short description'].length}`);
    assert.ok(L['Full description'].length <= 4000, `${lang} full description`);
    assert.doesNotMatch(L['Full description'], /Google|Android|Play Store|App Store|iPhone/, `${lang}: the description is shared by both stores`);
  }
  for (const loc of ['nl-NL', 'en-US']) {
    assert.ok(field(APPLE[loc], 'Keywords').length <= 100, `${loc} keywords`);
    assert.ok(field(APPLE[loc], 'Promotional text').length <= 170, `${loc} promotional text`);
  }
});

/** A PNG's width and height (its IHDR). */
function size(p) {
  const b = readFileSync(join(ROOT, p));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', p);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test('the screenshot sets: the same shots for every language and device, the sizes the stores take', () => {
  const sets = {
    'screenshots/nl/phone': [1080, 1920], 'screenshots/en/phone': [1080, 1920],
    'screenshots/nl/tablet': [1920, 1200], 'screenshots/en/tablet': [1920, 1200],
    'app-store/nl/iphone': [1320, 2868], 'app-store/en/iphone': [1320, 2868],
    'app-store/nl/ipad': [2064, 2752], 'app-store/en/ipad': [2064, 2752],
  };
  const names = readdirSync(join(ROOT, 'store/screenshots/nl/phone')).filter((f) => f.endsWith('.png')).sort();
  assert.ok(names.length >= 2 && names.length <= 8, `Play takes 2 to 8 screenshots, not ${names.length}`);
  for (const [dir, [w, h]] of Object.entries(sets)) {
    const here = readdirSync(join(ROOT, 'store', dir)).filter((f) => f.endsWith('.png')).sort();
    assert.deepEqual(here, names, `store/${dir}`);
    for (const f of here) assert.deepEqual(size(`store/${dir}/${f}`), [w, h], `store/${dir}/${f}`);
  }
  // each shot of a game shows a game of the build
  const shown = new Set(games().map((g) => g.toLowerCase()));
  for (const f of names) {
    const game = f.replace(/^\d+-|\.png$/g, '');
    assert.ok(game === 'puzzels' || shown.has(game), `${f}: not a game the build shows`);
  }
});

// German, French and Spanish (store/talen/README.md; in both stores since 1.6.0). They count the games each language plays (lang.js GAME_LANGS: the games of words wait).
test('the texts in German, French and Spanish count the games those languages play', async () => {
  const { GAME_LANGS, gameInLang } = await import('../../public/js/klassiek/lang.js');
  const html = read('public/puzzels/index.html');
  const tiles = html.split('<div class="z-tile"').slice(1).map((t) => ({
    game: /^[^>]*data-game="([^"]+)"/.exec(t)?.[1], flag: /^[^>]*data-flag="([^"]+)"/.exec(t)?.[1], name: /<span class="z-name">([^<]+)<\/span>/.exec(t)?.[1],
  })).filter((g) => !g.flag || cfg.platform.flags[g.flag] === 'on');
  assert.ok(Object.keys(GAME_LANGS).length);
  const WORDS = { de: ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig', 'vierundzwanzig', 'fünfundzwanzig', 'sechsundzwanzig'],
    fr: ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et un', 'vingt-deux', 'vingt-trois', 'vingt-quatre', 'vingt-cinq', 'vingt-six'],
    es: ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis'] };
  const notes = JSON.parse(read('store/talen/release-notes.json'));
  for (const l of ['de', 'fr', 'es']) {
    const T = (await import(`../../public/js/klassiek/lang-${l}.js`)).default;
    const mine = tiles.filter((g) => gameInLang(g.game, l));
    const word = WORDS[l][mine.length];
    const L = sections(read(`store/talen/listing-${l}.md`));
    assert.match(L['Short description'], new RegExp(`^${word}\\b`, 'i'), `listing-${l}.md short description: "${word}"`);
    assert.match(L['Full description'].split('\n\n')[0], new RegExp(`\\b${word}\\b`, 'i'), `listing-${l}.md first line`);
    shortText(L['Full description'], (s) => T[s] ?? s, `listing-${l}.md`);
    assert.ok(L.Title.length <= 30 && L['Short description'].length <= 80 && L['Full description'].length <= 4000, l);
    assert.doesNotMatch(L['Full description'], /Google|Android|Play Store|App Store|iPhone/, `${l}: the description is shared by both stores`);
    const apple = sections(read(`store/talen/listing-${l}.md`), { join: false })['App Store'];
    for (const [k, max] of [['Name', 30], ['Subtitle', 30], ['Keywords', 100], ['Promotional text', 170]]) assert.ok(field(apple, k).length <= max, `${l} ${k}`);
    assert.match(field(apple, 'Promotional text'), new RegExp(`^${word}\\b`, 'i'), `${l} promotional text`);
    const loc = { de: 'de-DE', fr: 'fr-FR', es: 'es-ES' }[l];
    assert.ok(notes[loc] && notes[loc].length <= 500, `release-notes ${loc}`);
  }
});

// British English on Google Play (en-GB, 2 Jan 2027; westerweelworks-marketing cortibo/vs-vk.md sections 3 and 5): the
// same count and sections as en-US, Play's limits, British spelling and words in the texts (the games stay neutral),
// no brain-training claim, and scripts/play-listing.py sends it.
test('the en-GB listing: the same games and sections as en-US, British spelling, Play\'s limits, sent by play-listing.py', () => {
  const GB = sections(read('store/listing-en-gb.md'));
  const word = NUMBER.en[games().length];
  assert.match(GB['Short description'], new RegExp(`^${word}\\b`, 'i'), 'short description');
  assert.match(GB['Full description'].split('\n\n')[0], new RegExp(`\\b${word}\\b`, 'i'), 'first line');
  shortText(GB['Full description'], (s) => EN[s] ?? s, 'listing-en-gb.md');
  assert.ok(GB.Title.length <= 30 && GB['Short description'].length <= 80 && GB['Full description'].length <= 4000);
  const all = `${GB.Title}\n${GB['Short description']}\n${GB['Full description']}`;
  assert.doesNotMatch(all, /Google|Android|Play Store|App Store|iPhone/);
  assert.doesNotMatch(all, /\b(colors?|favorite|center|checkers|gray|vacation|one-time|turn it on)\b/i, 'American words');
  assert.match(all, /\bdraughts\b/);
  assert.doesNotMatch(all, /brain|\bIQ\b|memory boost|dementia|cognitive/i, 'no brain-training claims (FTC, CMA)');
  assert.match(read('scripts/play-listing.py'), /"en-GB": "listing-en-gb\.md"/);
});
