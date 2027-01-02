// Ukrainian (flag taal-uk, 'preview'; Mark, chat 2 Jan 2027: "kun je cortibo en bazibo oekraiens als taal
// toevoegen?"): the table is whole and Ukrainian, not Russian; counts hold for every number; the games of
// words stay hidden; the flag stays 'preview'; Cyrillic has a font. The checks every language shares (every
// key of EN, the same placeholders, no swap clash, a how-to card per game) are in lang.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EN, ALL, MORE, UKR, LANGS, NAMES, LOCALES, GAME_LANGS, chooseLang, knownLangs, gameInLang, useLang, msg, fill, lang,
} from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';
import { san, fromFen, START_FEN, legalMoves, squareName, PIECE_LETTERS } from '../../public/js/klassiek/schaak.js';
import { playText, PLAY_WORDS, OFF } from '../../public/js/klassiek/backgammon.js';
import UK, { HOWTO as UK_HOWTO, HOWTO_UI } from '../../public/js/klassiek/lang-uk.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
/** Every Ukrainian text: the table, the how-to cards and their words. */
const texts = () => [
  ...Object.values(UK),
  ...Object.values(UK_HOWTO).flat().map((x) => (Array.isArray(x) ? x[1] : x)),
  ...Object.values(HOWTO_UI),
];

test('uk: every key of EN, nothing empty', () => {
  const missing = Object.keys(EN).filter((k) => !(typeof UK[k] === 'string' && UK[k].trim()));
  assert.deepEqual(missing, []);
  assert.ok(Object.keys(UK).length >= Object.keys(EN).length);
});

test('uk is Ukrainian, not Russian: no ы, э, ё or ъ anywhere, and the apostrophe is ʼ', () => {
  const russian = texts().filter((s) => /[ыэёъЫЭЁЪ]/.test(s));
  assert.deepEqual(russian, []);
  // мʼяч, памʼять: the modifier letter apostrophe, never a straight quote between letters
  const straight = texts().filter((s) => /[а-яіїєґ]['’][а-яіїєґ]/i.test(s));
  assert.deepEqual(straight, []);
  // a few Russian words that slip into machine Ukrainian
  const words = /(?<![а-яіїєґʼ])(что|это|нет|если|когда|сейчас|можно|игра|нажми|только|поиск|ошибка|уровень|подсказка|ничья|пешка|ладья|конь)(?![а-яіїєґʼ])/i;
  assert.deepEqual(texts().filter((s) => words.test(s)), []);
  // the Ukrainian letters are there
  assert.ok(texts().some((s) => /[іїєґ]/.test(s)));
});

test('uk: a count is a label or the three forms (1 / 2-4 / 5+), never the two-form {n|one|other}', () => {
  const twoForm = Object.entries(UK).filter(([, v]) => /\{\w+\|[^|{}]*\|[^|{}]*\}/.test(v)).map(([k, v]) => `${k} -> ${v}`);
  assert.deepEqual(twoForm, []);
});

test('uk: the three forms for 1, 2-4 and 5+, the teens and the twenties', async () => {
  await useLang('uk');
  assert.equal(lang(), 'uk');
  const word = (n) => msg('{n|steen|stenen}', { n });
  assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 20, 21, 22, 25, 101, 111].map(word),
    ['плитка', 'плитки', 'плитки', 'плиток', 'плиток', 'плиток', 'плиток', 'плиток', 'плитка', 'плитки', 'плиток', 'плитка', 'плиток']);
  assert.equal(fill('{n|a|b|c}', { n: 3 }), 'b');
  // a label holds for every number
  assert.equal(msg('{n} {n|ster|sterren} te veel.', { n: 3 }), UK['{n} {n|ster|sterren} te veel.'].replace('{n}', '3'));
  // a number the Ukrainian way: a space from 10 000 on
  assert.match(msg('{n} punten', { n: 12345 }), /12\s345/);
  await useLang('nl');
  // the other languages never see a third form
  assert.equal(fill('{n} {n|ster|sterren}', { n: 5 }), '5 sterren');
});

test('uk: the flag taal-uk, the choice and the browser language', () => {
  assert.deepEqual(UKR, ['uk']);
  assert.equal(NAMES.uk, 'Українська');
  assert.equal(LOCALES.uk, 'uk-UA');
  // the games of words play in these; Ukrainian is not one of them
  assert.deepEqual(ALL, [...LANGS, ...MORE]);
  assert.deepEqual(knownLangs(true, true), ['nl', 'en', 'de', 'fr', 'es', 'uk']);
  assert.deepEqual(knownLangs(false, true), ['nl', 'en', 'uk']);
  assert.equal(chooseLang({ uk: true, chosen: null, honeybomb: null, languages: ['uk-UA', 'en'] }), 'uk');
  assert.equal(chooseLang({ uk: true, chosen: 'uk', honeybomb: 'en', languages: ['en'] }), 'uk');
  // flag off: not offered, not kept, not from the browser
  assert.equal(chooseLang({ more: true, chosen: 'uk', honeybomb: null, languages: [] }), 'nl');
  assert.equal(chooseLang({ more: true, chosen: null, honeybomb: null, languages: ['uk', 'de'] }), 'de');
  // taal-en off: Dutch, whatever taal-uk says
  assert.equal(chooseLang({ on: false, uk: true, chosen: 'uk', languages: ['uk'] }), 'nl');
  // a Russian browser never gets Ukrainian (nor the other way round)
  assert.equal(chooseLang({ uk: true, chosen: null, honeybomb: null, languages: ['ru-RU'] }), 'nl');
});

test("uk: the flag stays 'preview' (previews and localhost only, never the apps) until Mark says live", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['taal-uk'], 'preview');
  assert.match(cfg.platform.flags._comment, /taal-uk \(Mark, chat 2 Jan 2027/);
  const settings = read('public/js/klassiek/settings.js');
  assert.match(settings, /if \(uk && box && !box\.querySelector\('\[data-choice="uk"\]'\)\)/);
  assert.match(read('public/js/theme.js'), /if \(read\('honeybomb:v1:klassiek:taal-uk'\) === 1\) known\.push\('uk'\);/);
  assert.match(read('public/js/klassiek/lang.js'), /l === 'uk' \? import\('\.\/lang-uk\.js'\)/);
});

test('uk: the games of words and texts stay hidden (no checked Ukrainian word lists)', () => {
  for (const g of ['honeybomb', 'woordzoeker', 'kruiswoord', 'woordraden', 'groeiwoord', 'logigram', 'raadsel']) {
    assert.ok(GAME_LANGS[g], g);
    assert.ok(!gameInLang(g, 'uk'), `${g} in uk`);
  }
  for (const g of ['sudoku', 'schaak', 'backgammon', 'dammen', 'tegelberg', 'inlegwerk', 'schijn', 'patroonraam', 'draaiblok', 'lichtspoor', 'reeksen', 'kluis', 'rekenpuzzel', 'sterren', 'trapjes', 'schenken', 'kiezels', 'tweeling', 'legpuzzel', 'schuifpuzzel']) {
    assert.ok(gameInLang(g, 'uk'), `${g} in uk`);
    assert.ok(UK_HOWTO[g], `how-to card ${g}`);
  }
  for (const [game, cards] of Object.entries(UK_HOWTO)) assert.equal(cards.length, HOWTO[game].en.length, game);
});

test('uk: chess in Ukrainian piece letters, backgammon in its own words', () => {
  const pos = fromFen(START_FEN);
  const nf3 = legalMoves(pos).find((m) => squareName(m.from) === 'g1' && squareName(m.to) === 'f3');
  assert.equal(san(pos, nf3, 'uk'), 'Кf3');
  assert.deepEqual(PIECE_LETTERS.uk, { K: 'Кр', Q: 'Ф', R: 'Т', B: 'С', N: 'К' });
  assert.deepEqual(PLAY_WORDS.uk, ['бар', 'вихід']);
  assert.equal(playText([{ from: 6, to: OFF }], 'uk'), '6/вихід');
});

test('uk: Cyrillic has a font of its own under the same names, loaded only for Cyrillic text', () => {
  const css = read('public/css/fonts.css');
  for (const [family, file] of [['Cortibo Serif', 'zirabo-serif-cyr.woff2'], ['Cortibo Sans', 'zirabo-sans-cyr.woff2']]) {
    const face = new RegExp(`font-family: "${family}";\\s+src: url\\("\\.\\./fonts/${file.replace('.', '\\.')}"\\)[^}]*unicode-range: U\\+0400-045F, U\\+0490-0491, U\\+2116;`);
    assert.match(css, face, family);
    const bytes = readFileSync(new URL(`../../public/fonts/${file}`, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'wOF2', file);
  }
  for (const f of ['OFL-Inter.txt', 'OFL-SourceSerif4.txt']) assert.match(read(`public/fonts/${f}`), /SIL Open Font License/);
  const lic = read('public/licenses.txt');
  assert.match(lic, /Source Serif 4/);
  assert.match(lic, /Inter/);
});
