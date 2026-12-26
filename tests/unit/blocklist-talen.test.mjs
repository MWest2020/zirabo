// The German, French and Spanish blocklists (generator/blocklist/<lang>.txt) and name filter (flag taal-defres).
// A root (*root) blocks every word containing it, and a name filter can take a noun for a name: the Opus review
// of 26 Dec 2026 found ordinary words missing (Spanish disputas and ampollas under *putas and *pollas, French
// ébranler under *branl, German Tischlampe under *schlampe, weiß under the name Weiss, bord and mathe taken
// for names). These ordinary words must count when a player types them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

const CANARIES = {
  de: ['tischlampe', 'geschwulst', 'lesbar', 'ablesbar', 'tapisserie', 'schuren', 'weiss', 'strauss', 'bord', 'mathe', 'ordnung', 'deutsch', 'verzeihung', 'erden', 'strömen', 'haus'],
  fr: ['ebranler', 'branlant', 'meurtri', 'meurtrir', 'sauvagine', 'baragouine', 'secretine', 'calcul', 'raconter', 'technique', 'dispute', 'habite', 'situer', 'violet', 'fichier'],
  es: ['disputas', 'computas', 'ampollas', 'empollas', 'cebollera', 'desmamonar', 'retrasado', 'articulo', 'martillo', 'concha', 'asno', 'rematar'],
};

for (const [lang, words] of Object.entries(CANARIES)) {
  test(`${lang}: ordinary words the blocklist roots or the name filter once took still count`, () => {
    const dict = new Set(read(`data/${lang}/dictionary.txt`).split('\n'));
    assert.deepEqual(words.filter((w) => !dict.has(w)), []);
  });
}

test('the rivers the German name filter keeps are never an answer', () => {
  const targets = new Set(read('data/de/targets.txt').split('\n'));
  assert.deepEqual(['rhein', 'donau', 'elbe'].filter((w) => targets.has(w)), []);
});
