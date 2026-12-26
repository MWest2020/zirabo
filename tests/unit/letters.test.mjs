// The letters of the games of words per language (public/js/klassiek/letters.js; Mark, 26 Dec 2026, issue #115)
// and the Spanish dictionary's affix expansion (generator/wordlists-more.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, isGameWord, alphabet, keyLetter, loose, KEYBOARDS, EXTRA } from '../../public/js/klassiek/letters.js';
import { parseAff, expandEntry } from '../../generator/wordlists-more.mjs';

test('fold: each language keeps its own letters and folds the rest', () => {
  assert.equal(fold('Straße', 'de'), 'strasse');
  assert.equal(fold('ÄPFEL', 'de'), 'äpfel');
  assert.equal(fold('a\u0308pfel', 'de'), 'äpfel', 'a decomposed ä (macOS, a paste) stays one letter');
  assert.equal(fold('Café', 'de'), 'cafe');
  assert.equal(fold('Œuvre', 'fr'), 'oeuvre');
  assert.equal(fold('élève', 'fr'), 'eleve');
  assert.equal(fold('Noël', 'fr'), 'noel');
  assert.equal(fold('Niño', 'es'), 'niño');
  assert.equal(fold('canción', 'es'), 'cancion');
  assert.equal(fold('pingüino', 'es'), 'pinguino');
  assert.equal(fold('über', 'nl'), 'uber');
  assert.equal(fold('ñandú', 'fr'), 'nandu');
});

test('isGameWord: the alphabet per language', () => {
  assert.ok(isGameWord('äpfel', 'de') && !isGameWord('äpfel', 'nl') && !isGameWord('äpfel', 'fr'));
  assert.ok(isGameWord('niño', 'es') && !isGameWord('niño', 'de'));
  assert.ok(!isGameWord('élève', 'fr') && isGameWord('eleve', 'fr'));
  assert.ok(!isGameWord('half-way', 'en') && !isGameWord('ß', 'de') && !isGameWord('', 'nl'));
  for (const l of ['nl', 'en', 'de', 'fr', 'es']) assert.equal(alphabet(l), `abcdefghijklmnopqrstuvwxyz${EXTRA[l]}`);
});

test('keyboards: every letter of the alphabet once, the language\'s own layout', () => {
  for (const [l, rows] of Object.entries(KEYBOARDS)) {
    const keys = rows.join('');
    assert.equal(keys.length, alphabet(l).length, l);
    assert.deepEqual([...keys].sort(), [...alphabet(l).toUpperCase()].sort(), l);
  }
  assert.match(KEYBOARDS.de[0], /^QWERTZ/);
  assert.match(KEYBOARDS.fr[0], /^AZERTY/);
  assert.ok(KEYBOARDS.es[1].includes('Ñ'));
});

test('keyLetter: a typed key as a letter of the language', () => {
  assert.equal(keyLetter('a', 'nl'), 'A');
  assert.equal(keyLetter('ä', 'de'), 'Ä');
  assert.equal(keyLetter('a\u0308', 'de'), 'Ä');
  assert.equal(keyLetter('ä', 'fr'), 'A');
  assert.equal(keyLetter('é', 'fr'), 'E');
  assert.equal(keyLetter('ñ', 'es'), 'Ñ');
  for (const k of ['Enter', 'Dead', 'Unidentified', ' ', '1', '']) assert.equal(keyLetter(k, 'de'), '', k);
  // German ß types SS, the way the games write it (it typed nothing before, 26 Dec 2026)
  assert.equal(keyLetter('ß', 'de'), 'SS');
  assert.equal(keyLetter('ẞ', 'de'), 'SS');
  assert.equal(keyLetter('ß', 'nl'), 'SS');
});

test('loose: what a player may type for a solution without the language\'s own letters', () => {
  assert.equal(loose('GRÜSSE', 'de'), 'GRUESSE');
  assert.equal(loose('ESPAÑA', 'es'), 'ESPANA');
  assert.equal(loose('ÉTÉ', 'fr'), 'ÉTÉ');
});

const AFF = `SET UTF-8
FLAG UTF-8
SFX S Y 2
SFX S 0 s [aeiou]
SFX S 0 es [^aeiou]
SFX R Y 2
SFX R ar o ar
SFX R ar ación/S ar
PFX D Y 1
PFX D 0 des .
PFX N N 1
PFX N 0 in .
`;

test('the Spanish affix expansion: suffixes, their own flags, prefixes with and without the cross product', () => {
  const a = parseAff(AFF);
  assert.deepEqual([...expandEntry('libro', ['S'], a)].sort(), ['libro', 'libros']);
  assert.deepEqual([...expandEntry('flor', ['S'], a)].sort(), ['flor', 'flores']);
  // ación/S: the suffixed form takes S itself (one level deep)
  assert.deepEqual([...expandEntry('cantar', ['R'], a)].sort(), ['cantación', 'cantaciónes', 'cantar', 'canto']);
  // D crosses with R (both Y); N does not cross
  const crossed = expandEntry('montar', ['R', 'D'], a);
  assert.ok(crossed.has('desmontar') && crossed.has('desmonto'));
  const plain = expandEntry('montar', ['R', 'N'], a);
  assert.ok(plain.has('inmontar') && !plain.has('inmonto'));
});
