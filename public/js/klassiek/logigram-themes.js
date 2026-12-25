// Logigram's worlds: a street, a doctor's waiting room, a market, a choir's concert. Every word and
// every sentence part is ours. A category gives, per language, the parts a clue is built from:
//   s(it)   the person by this thing, as a subject ("de dokter", "wie de krant leest")
//   p(it)   the positive predicate ("is de dokter", "heeft de kat")
//   n(it)   the negative predicate ("is niet de dokter", "heeft geen kat")
//   o(it)   the person by this thing after a preposition or "dan" ("de dokter", "het groene huis")
//   alt(xs) the predicate "one of these" ("heeft de kat of de hond")
//   clause  true when s is a clause: Dutch puts a comma after it ("Wie de krant leest, heeft ...")
// `rank` (the subject's priority, low first): a name is the best subject, the ordered thing the worst.
// One category per world is ordered (houses left to right, the times, the prices, the order of
// singing): its items keep their order and the world's `order` gives the comparisons.

const joinOr = (xs, or) => (xs.length <= 2 ? xs.join(` ${or} `) : `${xs.slice(0, -1).join(', ')} ${or} ${xs[xs.length - 1]}`);
const nlOr = (xs) => joinOr(xs, 'of');
const enOr = (xs) => joinOr(xs, 'or');

/** A category from per-item word objects and two phrase makers. */
function cat(id, rank, label, items, nl, en, extra = {}) {
  return { id, rank, label, items, nl, en, ...extra };
}

// ---------- shared: the people's names (the same in both languages) ----------
const NAMES = ['Anna', 'Bram', 'Eva', 'Finn', 'Iris', 'Jesse', 'Lotte', 'Max', 'Noor', 'Ruben', 'Sara', 'Tom']
  .map((w) => ({ label: { nl: w, en: w }, w }));
const naam = cat('naam', 0, { nl: 'Naam', en: 'Name', noun: { nl: 'naam', en: 'name' } }, NAMES, {
  s: (it) => it.w, p: (it) => `heet ${it.w}`, n: (it) => `heet niet ${it.w}`, o: (it) => it.w,
  alt: (xs) => `heet ${nlOr(xs.map((it) => it.w))}`,
}, {
  s: (it) => it.w, p: (it) => `is ${it.w}`, n: (it) => `is not ${it.w}`, o: (it) => it.w,
  alt: (xs) => `is ${enOr(xs.map((it) => it.w))}`,
});

// ---------- the street ----------
const huis = cat('huis', 9, { nl: 'Huis', en: 'House', noun: { nl: 'huis', en: 'house' } },
  [1, 2, 3, 4, 5].map((r) => ({ label: { nl: String(r), en: String(r) }, r })), {
    s: (it) => `de bewoner van huis ${it.r}`, p: (it) => `woont in huis ${it.r}`, n: (it) => `woont niet in huis ${it.r}`,
    o: (it) => `huis ${it.r}`, alt: (xs) => `woont in huis ${nlOr(xs.map((it) => it.r))}`,
  }, {
    s: (it) => `the resident of house ${it.r}`, p: (it) => `lives in house ${it.r}`, n: (it) => `does not live in house ${it.r}`,
    o: (it) => `house ${it.r}`, alt: (xs) => `lives in house ${enOr(xs.map((it) => it.r))}`,
  }, { ordered: true });

const JOBS = [
  ['dokter', 'doctor'], ['bakker', 'baker'], ['leraar', 'teacher'], ['kapper', 'barber'], ['schilder', 'painter'],
  ['piloot', 'pilot'], ['kok', 'chef'], ['tuinman', 'gardener'], ['slager', 'butcher'], ['visser', 'fisherman'],
].map(([nl, en]) => ({ label: { nl, en }, nl, en }));
const beroep = cat('beroep', 1, { nl: 'Beroep', en: 'Job', noun: { nl: 'beroep', en: 'job' } }, JOBS, {
  s: (it) => `de ${it.nl}`, p: (it) => `is de ${it.nl}`, n: (it) => `is niet de ${it.nl}`, o: (it) => `de ${it.nl}`,
  alt: (xs) => `is ${nlOr(xs.map((it) => `de ${it.nl}`))}`,
}, {
  s: (it) => `the ${it.en}`, p: (it) => `is the ${it.en}`, n: (it) => `is not the ${it.en}`, o: (it) => `the ${it.en}`,
  alt: (xs) => `is ${enOr(xs.map((it) => `the ${it.en}`))}`,
});

const PETS = [
  ['de', 'kat', 'cat'], ['de', 'hond', 'dog'], ['het', 'konijn', 'rabbit'], ['de', 'papegaai', 'parrot'],
  ['de', 'goudvis', 'goldfish'], ['de', 'schildpad', 'tortoise'], ['de', 'hamster', 'hamster'], ['de', 'kanarie', 'canary'],
].map(([art, nl, en]) => ({ label: { nl, en }, art, nl, en }));
const huisdier = cat('huisdier', 2, { nl: 'Huisdier', en: 'Pet', noun: { nl: 'huisdier', en: 'pet' } }, PETS, {
  s: (it) => `de eigenaar van ${it.art} ${it.nl}`, p: (it) => `heeft ${it.art} ${it.nl}`, n: (it) => `heeft geen ${it.nl}`,
  o: (it) => `de eigenaar van ${it.art} ${it.nl}`, alt: (xs) => `heeft ${nlOr(xs.map((it) => `${it.art} ${it.nl}`))}`,
}, {
  s: (it) => `the ${it.en}'s owner`, p: (it) => `has the ${it.en}`, n: (it) => `does not have the ${it.en}`,
  o: (it) => `the ${it.en}'s owner`, alt: (xs) => `has ${enOr(xs.map((it) => `the ${it.en}`))}`,
});

const HOUSE_COLOURS = [
  ['rood', 'rode', 'red'], ['groen', 'groene', 'green'], ['blauw', 'blauwe', 'blue'], ['geel', 'gele', 'yellow'],
  ['wit', 'witte', 'white'], ['grijs', 'grijze', 'grey'],
].map(([nl, adj, en]) => ({ label: { nl, en }, adj, en }));
const kleur = cat('kleur', 4, { nl: 'Kleur', en: 'Colour', noun: { nl: 'huiskleur', en: 'house colour' } }, HOUSE_COLOURS, {
  s: (it) => `de bewoner van het ${it.adj} huis`, p: (it) => `woont in het ${it.adj} huis`, n: (it) => `woont niet in het ${it.adj} huis`,
  o: (it) => `het ${it.adj} huis`, alt: (xs) => `woont in het ${nlOr(xs.map((it) => it.adj))} huis`,
}, {
  s: (it) => `the resident of the ${it.en} house`, p: (it) => `lives in the ${it.en} house`, n: (it) => `does not live in the ${it.en} house`,
  o: (it) => `the ${it.en} house`, alt: (xs) => `lives in the ${enOr(xs.map((it) => it.en))} house`,
});

// ---------- the waiting room ----------
const tijd = cat('tijd', 9, { nl: 'Tijd', en: 'Time', noun: { nl: 'tijd', en: 'time' } },
  ['9:00', '9:30', '10:00', '10:30', '11:00'].map((t) => ({ label: { nl: t, en: t }, t })), {
    s: (it) => `de patiënt van ${it.t}`, p: (it) => `is om ${it.t} aan de beurt`, n: (it) => `is niet om ${it.t} aan de beurt`,
    o: (it) => `de patiënt van ${it.t}`, alt: (xs) => `is om ${nlOr(xs.map((it) => it.t))} aan de beurt`,
  }, {
    s: (it) => `the ${it.t} patient`, p: (it) => `is seen at ${it.t}`, n: (it) => `is not seen at ${it.t}`,
    o: (it) => `the ${it.t} patient`, alt: (xs) => `is seen at ${enOr(xs.map((it) => it.t))}`,
  }, { ordered: true });

const COMPLAINTS = [
  { label: { nl: 'hoofdpijn', en: 'headache' }, nl: 'hoofdpijn', nlNo: 'geen hoofdpijn', en: 'a headache', enS: 'the headache' },
  { label: { nl: 'rugpijn', en: 'back pain' }, nl: 'rugpijn', nlNo: 'geen rugpijn', en: 'back pain', enS: 'back pain' },
  { label: { nl: 'keelpijn', en: 'throat' }, nl: 'keelpijn', nlNo: 'geen keelpijn', en: 'a sore throat', enS: 'the sore throat' },
  { label: { nl: 'oorpijn', en: 'earache' }, nl: 'oorpijn', nlNo: 'geen oorpijn', en: 'an earache', enS: 'the earache' },
  { label: { nl: 'hoest', en: 'cough' }, nl: 'een hoest', nlNo: 'geen hoest', nlS: 'de hoest', en: 'a cough', enS: 'the cough' },
  { label: { nl: 'knie', en: 'knee' }, nl: 'een zere knie', nlNo: 'geen zere knie', nlS: 'de zere knie', en: 'a sore knee', enS: 'the sore knee' },
  { label: { nl: 'buikpijn', en: 'stomach' }, nl: 'buikpijn', nlNo: 'geen buikpijn', en: 'a stomach ache', enS: 'the stomach ache' },
];
const klacht = cat('klacht', 2, { nl: 'Klacht', en: 'Complaint', noun: { nl: 'klacht', en: 'complaint' } }, COMPLAINTS, {
  s: (it) => `de patiënt met ${it.nlS ?? it.nl}`, p: (it) => `heeft ${it.nl}`, n: (it) => `heeft ${it.nlNo}`,
  o: (it) => `de patiënt met ${it.nlS ?? it.nl}`, alt: (xs) => `heeft ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => `the patient with ${it.en}`, p: (it) => `has ${it.en}`, n: (it) => `does not have ${it.en}`,
  o: (it) => `the patient with ${it.en}`, alt: (xs) => `has ${enOr(xs.map((it) => it.en))}`,
});

const READS = [
  { label: { nl: 'krant', en: 'paper' }, nl: 'de krant', nlNo: 'geen krant', en: 'the newspaper' },
  { label: { nl: 'roman', en: 'novel' }, nl: 'een roman', nlNo: 'geen roman', en: 'a novel' },
  { label: { nl: 'strip', en: 'comic' }, nl: 'een strip', nlNo: 'geen strip', en: 'a comic' },
  { label: { nl: 'kookboek', en: 'cookbook' }, nl: 'een kookboek', nlNo: 'geen kookboek', nlThe: 'het kookboek', en: 'a cookbook' },
  { label: { nl: 'reisgids', en: 'guide' }, nl: 'een reisgids', nlNo: 'geen reisgids', en: 'a travel guide' },
  { label: { nl: 'gedichten', en: 'poetry' }, nl: 'gedichten', nlNo: 'geen gedichten', en: 'poetry' },
];
const lectuur = cat('lectuur', 5, { nl: 'Lectuur', en: 'Reading', noun: { nl: 'lectuur', en: 'thing to read' } }, READS, {
  s: (it) => `wie ${it.nl} leest`, p: (it) => `leest ${it.nl}`, n: (it) => `leest ${it.nlNo}`,
  o: (it) => `de lezer van ${it.nlThe ?? it.nl.replace(/^een /, 'de ')}`, alt: (xs) => `leest ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => `the person reading ${it.en}`, p: (it) => `is reading ${it.en}`, n: (it) => `is not reading ${it.en}`,
  o: (it) => `the person reading ${it.en}`, alt: (xs) => `is reading ${enOr(xs.map((it) => it.en))}`,
}, { clause: { nl: true } });

const DRINKS = [
  ['koffie', 'coffee'], ['thee', 'tea'], ['water', 'water'], ['sap', 'juice'], ['cacao', 'cocoa'], ['melk', 'milk'],
].map(([nl, en]) => ({ label: { nl, en }, nl, en }));
const drankje = cat('drankje', 6, { nl: 'Drankje', en: 'Drink', noun: { nl: 'drankje', en: 'drink' } }, DRINKS, {
  s: (it) => `wie ${it.nl} drinkt`, p: (it) => `drinkt ${it.nl}`, n: (it) => `drinkt geen ${it.nl}`,
  o: (it) => `de ${it.nl}drinker`, alt: (xs) => `drinkt ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => `the person drinking ${it.en}`, p: (it) => `is drinking ${it.en}`, n: (it) => `is not drinking ${it.en}`,
  o: (it) => `the person drinking ${it.en}`, alt: (xs) => `is drinking ${enOr(xs.map((it) => it.en))}`,
}, { clause: { nl: true } });

// ---------- the market ----------
const prijs = cat('prijs', 9, { nl: 'Prijs', en: 'Price', noun: { nl: 'prijs', en: 'price' } },
  [2, 3, 4, 5, 6].map((e) => ({ label: { nl: `€${e}`, en: `€${e}` }, e })), {
    s: (it) => `de verkoper die €${it.e} vraagt`, p: (it) => `vraagt €${it.e}`, n: (it) => `vraagt geen €${it.e}`,
    o: (it) => `de verkoper die €${it.e} vraagt`, alt: (xs) => `vraagt ${nlOr(xs.map((it) => `€${it.e}`))}`,
  }, {
    s: (it) => `the seller charging €${it.e}`, p: (it) => `charges €${it.e}`, n: (it) => `does not charge €${it.e}`,
    o: (it) => `the seller charging €${it.e}`, alt: (xs) => `charges ${enOr(xs.map((it) => `€${it.e}`))}`,
  }, { ordered: true, clause: { nl: true } });

const GOODS = [
  ['kaas', 'cheese', 'the cheese seller'], ['appels', 'apples', 'the apple seller'], ['bloemen', 'flowers', 'the flower seller'],
  ['brood', 'bread', 'the bread seller'], ['honing', 'honey', 'the honey seller'], ['vis', 'fish', 'the fish seller'],
  ['eieren', 'eggs', 'the egg seller'], ['olijven', 'olives', 'the olive seller'],
].map(([nl, en, enS]) => ({ label: { nl, en }, nl, en, enS }));
const product = cat('product', 5, { nl: 'Product', en: 'Goods', noun: { nl: 'product', en: 'product' } }, GOODS, {
  s: (it) => `wie ${it.nl} verkoopt`, p: (it) => `verkoopt ${it.nl}`, n: (it) => `verkoopt geen ${it.nl}`,
  o: (it) => `de verkoper van ${it.nl}`, alt: (xs) => `verkoopt ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => it.enS, p: (it) => `sells ${it.en}`, n: (it) => `does not sell ${it.en}`,
  o: (it) => it.enS, alt: (xs) => `sells ${enOr(xs.map((it) => it.en))}`,
}, { clause: { nl: true } });

const TOWNS = ['Gouda', 'Delft', 'Zwolle', 'Breda', 'Assen', 'Hoorn', 'Leiden', 'Venlo']
  .map((w) => ({ label: { nl: w, en: w }, w }));
const herkomst = cat('herkomst', 2, { nl: 'Woonplaats', en: 'Home town', noun: { nl: 'woonplaats', en: 'home town' } }, TOWNS, {
  s: (it) => `de verkoper uit ${it.w}`, p: (it) => `komt uit ${it.w}`, n: (it) => `komt niet uit ${it.w}`,
  o: (it) => `de verkoper uit ${it.w}`, alt: (xs) => `komt uit ${nlOr(xs.map((it) => it.w))}`,
}, {
  s: (it) => `the seller from ${it.w}`, p: (it) => `comes from ${it.w}`, n: (it) => `does not come from ${it.w}`,
  o: (it) => `the seller from ${it.w}`, alt: (xs) => `comes from ${enOr(xs.map((it) => it.w))}`,
});

const AWNINGS = [
  ['rood', 'rode', 'red'], ['groen', 'groene', 'green'], ['blauw', 'blauwe', 'blue'], ['geel', 'gele', 'yellow'],
  ['wit', 'witte', 'white'], ['oranje', 'oranje', 'orange'],
].map(([nl, adj, en]) => ({ label: { nl, en }, adj, en }));
const luifel = cat('luifel', 3, { nl: 'Luifel', en: 'Awning', noun: { nl: 'luifelkleur', en: 'awning colour' } }, AWNINGS, {
  s: (it) => `de verkoper met de ${it.adj} luifel`, p: (it) => `heeft een ${it.adj} luifel`, n: (it) => `heeft geen ${it.adj} luifel`,
  o: (it) => `de verkoper met de ${it.adj} luifel`, alt: (xs) => `heeft een ${nlOr(xs.map((it) => it.adj))} luifel`,
}, {
  s: (it) => `the seller with the ${it.en} awning`, p: (it) => `has ${it.en === 'orange' ? 'an' : 'a'} ${it.en} awning`,
  n: (it) => `does not have ${it.en === 'orange' ? 'an' : 'a'} ${it.en} awning`,
  o: (it) => `the seller with the ${it.en} awning`,
  alt: (xs) => `has ${xs[0].en === 'orange' ? 'an' : 'a'} ${enOr(xs.map((it) => it.en))} awning`,
});

// ---------- the choir's concert ----------
const beurt = cat('beurt', 9, { nl: 'Beurt', en: 'Turn', noun: { nl: 'beurt', en: 'turn' } },
  [['als eerste', 'first', '1e', '1st'], ['als tweede', 'second', '2e', '2nd'], ['als derde', 'third', '3e', '3rd'],
    ['als vierde', 'fourth', '4e', '4th'], ['als vijfde', 'fifth', '5e', '5th']]
    .map(([nl, en, ln, le]) => ({ label: { nl: ln, en: le }, nl, en })), {
    s: (it) => `wie ${it.nl} zingt`, p: (it) => `zingt ${it.nl}`, n: (it) => `zingt niet ${it.nl}`,
    o: (it) => `wie ${it.nl} zingt`, alt: (xs) => `zingt ${nlOr(xs.map((it) => it.nl))}`,
  }, {
    s: (it) => `the ${it.en} singer`, p: (it) => `sings ${it.en}`, n: (it) => `does not sing ${it.en}`,
    o: (it) => `the ${it.en} singer`, alt: (xs) => `sings ${enOr(xs.map((it) => it.en))}`,
  }, { ordered: true, clause: { nl: true } });

const SONGS = [
  ['een wiegelied', 'wiegelied', 'a lullaby', 'lullaby'], ['een kerstlied', 'kerstlied', 'a carol', 'carol'],
  ['een shanty', 'shanty', 'a shanty', 'shanty'], ['een ballade', 'ballade', 'a ballad', 'ballad'],
  ['een psalm', 'psalm', 'a psalm', 'psalm'], ['een canon', 'canon', 'a canon', 'canon'],
].map(([nl, ln, en, le]) => ({ label: { nl: ln, en: le }, nl, ln, en, art: ['wiegelied', 'kerstlied'].includes(ln) ? 'het' : 'de' }));
const lied = cat('lied', 5, { nl: 'Lied', en: 'Song', noun: { nl: 'lied', en: 'song' } }, SONGS, {
  s: (it) => `wie ${it.nl} zingt`, p: (it) => `zingt ${it.nl}`, n: (it) => `zingt geen ${it.ln}`,
  o: (it) => `de zanger van ${it.nl.replace(/^een /, it.art === 'het' ? 'het ' : 'de ')}`, alt: (xs) => `zingt ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => `the soloist singing ${it.en.replace(/^an? /, 'the ')}`, p: (it) => `sings ${it.en.replace(/^an? /, 'the ')}`, n: (it) => `does not sing ${it.en.replace(/^an? /, 'the ')}`,
  o: (it) => `the soloist singing ${it.en.replace(/^an? /, 'the ')}`, alt: (xs) => `sings ${enOr(xs.map((it) => it.en.replace(/^an? /, 'the ')))}`,
}, { clause: { nl: true } });

const VOICES = [
  ['sopraan', 'soprano'], ['alt', 'alto'], ['tenor', 'tenor'], ['bariton', 'baritone'], ['bas', 'bass'],
].map(([nl, en]) => ({ label: { nl, en }, nl, en }));
const stem = cat('stem', 1, { nl: 'Stem', en: 'Voice', noun: { nl: 'stem', en: 'voice' } }, VOICES, {
  s: (it) => `de ${it.nl}`, p: (it) => `is de ${it.nl}`, n: (it) => `is niet de ${it.nl}`, o: (it) => `de ${it.nl}`,
  alt: (xs) => `is ${nlOr(xs.map((it) => `de ${it.nl}`))}`,
}, {
  s: (it) => `the ${it.en}`, p: (it) => `is the ${it.en}`, n: (it) => `is not the ${it.en}`, o: (it) => `the ${it.en}`,
  alt: (xs) => `is ${enOr(xs.map((it) => `the ${it.en}`))}`,
});

const FLOWERS = [
  ['een roos', 'roos', 'a rose', 'rose', 'the rose'], ['een tulp', 'tulp', 'a tulip', 'tulip', 'the tulip'],
  ['een lelie', 'lelie', 'a lily', 'lily', 'the lily'], ['een zonnebloem', 'zonnebloem', 'a sunflower', 'sunflower', 'the sunflower'],
  ['een anjer', 'anjer', 'a carnation', 'carnation', 'the carnation'], ['een dahlia', 'dahlia', 'a dahlia', 'dahlia', 'the dahlia'],
].map(([nl, ln, en, le, enS]) => ({ label: { nl: ln, en: le }, nl, ln, en, enS }));
const bloem = cat('bloem', 3, { nl: 'Bloem', en: 'Flower', noun: { nl: 'bloem', en: 'flower' } }, FLOWERS, {
  s: (it) => `de zanger met ${it.nl.replace('een ', 'de ')}`, p: (it) => `krijgt ${it.nl}`, n: (it) => `krijgt geen ${it.ln}`,
  o: (it) => `de zanger met ${it.nl.replace('een ', 'de ')}`, alt: (xs) => `krijgt ${nlOr(xs.map((it) => it.nl))}`,
}, {
  s: (it) => `the singer with ${it.enS}`, p: (it) => `gets ${it.en}`, n: (it) => `does not get ${it.en}`,
  o: (it) => `the singer with ${it.enS}`, alt: (xs) => `gets ${enOr(xs.map((it) => it.en))}`,
});

/**
 * The worlds. `order` builds the comparison sentences from a subject S and an object O (already
 * phrased): lt (S before O), gt (S after O), lt1/gt1 (directly before/after), adj (next to).
 * `intro(n, hasOrder)` sets the scene in one or two sentences.
 */
export const THEMES = [
  {
    id: 'straat',
    cats: [naam, huis, beroep, huisdier, kleur],
    nl: {
      title: 'De straat',
      people: 'bewoners',
      intro: (n, ord) => (ord ? `${NUM.nl[n]} huizen staan naast elkaar, van links naar rechts genummerd 1 tot en met ${n}. In elk huis woont één persoon.`
        : `${NUM.nl[n]} buren wonen in dezelfde straat.`),
      note: '‘Links van’ is ergens links; ‘direct links van’ is het huis er direct links naast.',
      order: {
        lt: (S, O) => `${S} woont links van ${O}`, gt: (S, O) => `${S} woont rechts van ${O}`,
        lt1: (S, O) => `${S} woont direct links van ${O}`, gt1: (S, O) => `${S} woont direct rechts van ${O}`,
        adj: (S, O) => `${S} woont naast ${O}`,
        nadj: (S, O) => `${S} woont niet naast ${O}`,
      },
    },
    en: {
      title: 'The street',
      people: 'residents',
      intro: (n, ord) => (ord ? `${NUM.en[n]} houses stand in a row, numbered 1 to ${n} from left to right. One person lives in each house.`
        : `${NUM.en[n]} neighbours live on the same street.`),
      note: '‘To the left of’ means anywhere to the left; ‘directly to the left of’ means the house immediately to the left.',
      order: {
        lt: (S, O) => `${S} lives to the left of ${O}`, gt: (S, O) => `${S} lives to the right of ${O}`,
        lt1: (S, O) => `${S} lives directly to the left of ${O}`, gt1: (S, O) => `${S} lives directly to the right of ${O}`,
        adj: (S, O) => `${S} lives next door to ${O}`,
        nadj: (S, O) => `${S} does not live next door to ${O}`,
      },
    },
    // the colour and the number are both the house's: say it of the house
    pair: {
      'kleur|huis': {
        nl: (a, b, yes) => `het ${a.adj} huis is ${yes ? '' : 'niet '}huis ${b.r}`,
        en: (a, b, yes) => `the ${a.en} house is ${yes ? '' : 'not '}house ${b.r}`,
      },
    },
  },
  {
    id: 'wachtkamer',
    cats: [naam, tijd, klacht, lectuur, drankje],
    nl: {
      title: 'De wachtkamer',
      people: 'patiënten',
      intro: (n, ord) => (ord ? `${NUM.nl[n]} patiënten wachten bij de dokter. Om 9:00 is de eerste aan de beurt, daarna elk half uur de volgende.`
        : `${NUM.nl[n]} patiënten zitten in de wachtkamer van de dokter.`),
      note: '‘Eerder dan’ is op elk tijdstip ervoor; ‘direct na’ is een half uur later.',
      order: {
        lt: (S, O) => `${S} is eerder aan de beurt dan ${O}`, gt: (S, O) => `${S} is later aan de beurt dan ${O}`,
        lt1: (S, O) => `${S} is direct vóór ${O} aan de beurt`, gt1: (S, O) => `${S} is direct na ${O} aan de beurt`,
        adj: (S, O) => `${S} is direct vóór of direct na ${O} aan de beurt`,
        nadj: (S, O) => `${S} is niet direct vóór en ook niet direct na ${O} aan de beurt`,
      },
    },
    en: {
      title: 'The waiting room',
      people: 'patients',
      intro: (n, ord) => (ord ? `${NUM.en[n]} patients are waiting to see the doctor. The first is seen at 9:00, and then one every half hour.`
        : `${NUM.en[n]} patients are sitting in the doctor's waiting room.`),
      note: '‘Earlier than’ means at any time before; ‘right after’ means half an hour later.',
      order: {
        lt: (S, O) => `${S} is seen earlier than ${O}`, gt: (S, O) => `${S} is seen later than ${O}`,
        lt1: (S, O) => `${S} is seen right before ${O}`, gt1: (S, O) => `${S} is seen right after ${O}`,
        adj: (S, O) => `${S} is seen right before or right after ${O}`,
        nadj: (S, O) => `${S} is not seen right before or right after ${O}`,
      },
    },
  },
  {
    id: 'markt',
    cats: [naam, prijs, product, herkomst, luifel],
    nl: {
      title: 'De markt',
      people: 'verkopers',
      intro: (n, ord) => (ord ? `Op de markt staan ${NUM.nlLow[n]} kramen. Elke verkoper vraagt een andere prijs: ${nlOr(PRICES.slice(0, n))}.`
        : `Op de markt staan ${NUM.nlLow[n]} kramen, elk met een eigen verkoper.`),
      note: '‘Minder dan’ is elke lagere prijs; ‘precies één euro meer’ is de prijs erboven.',
      order: {
        lt: (S, O) => `${S} vraagt minder dan ${O}`, gt: (S, O) => `${S} vraagt meer dan ${O}`,
        lt1: (S, O) => `${S} vraagt precies één euro minder dan ${O}`, gt1: (S, O) => `${S} vraagt precies één euro meer dan ${O}`,
        adj: (S, O) => `${S} vraagt één euro meer of één euro minder dan ${O}`,
        nadj: (S, O) => `${S} vraagt niet één euro meer en ook niet één euro minder dan ${O}`,
      },
    },
    en: {
      title: 'The market',
      people: 'sellers',
      intro: (n, ord) => (ord ? `There are ${NUM.enLow[n]} stalls at the market. Each seller charges a different price: ${enOr(PRICES.slice(0, n))}.`
        : `There are ${NUM.enLow[n]} stalls at the market, each with its own seller.`),
      note: '‘Less than’ means any lower price; ‘exactly one euro more’ means the next price up.',
      order: {
        lt: (S, O) => `${S} charges less than ${O}`, gt: (S, O) => `${S} charges more than ${O}`,
        lt1: (S, O) => `${S} charges exactly one euro less than ${O}`, gt1: (S, O) => `${S} charges exactly one euro more than ${O}`,
        adj: (S, O) => `${S} charges one euro more or one euro less than ${O}`,
        nadj: (S, O) => `${S} does not charge one euro more or one euro less than ${O}`,
      },
    },
  },
  {
    id: 'koor',
    cats: [naam, beurt, lied, stem, bloem],
    scene: { bloem: { nl: 'Na afloop krijgt ieder een bloem.', en: 'Afterwards, each of them is given a flower.' } },
    nl: {
      title: 'Het concert',
      people: 'zangers',
      intro: (n, ord) => (ord ? `Op het kerstconcert van het koor zingen ${NUM.nlLow[n]} leden een solo, één voor één.`
        : `Op het kerstconcert van het koor zingen ${NUM.nlLow[n]} leden een solo.`),
      note: '‘Eerder dan’ is ergens vóór; ‘direct vóór’ is de solo er vlak voor.',
      order: {
        lt: (S, O) => `${S} zingt eerder dan ${O}`, gt: (S, O) => `${S} zingt later dan ${O}`,
        lt1: (S, O) => `${S} zingt direct vóór ${O}`, gt1: (S, O) => `${S} zingt direct na ${O}`,
        adj: (S, O) => `${S} zingt direct vóór of direct na ${O}`,
        nadj: (S, O) => `${S} zingt niet direct vóór en ook niet direct na ${O}`,
      },
    },
    en: {
      title: 'The concert',
      people: 'singers',
      intro: (n, ord) => (ord ? `At the choir's Christmas concert, ${NUM.enLow[n]} members sing a solo, one after another.`
        : `At the choir's Christmas concert, ${NUM.enLow[n]} members sing a solo.`),
      note: '‘Before’ means at any point before; ‘right before’ means the solo just before.',
      order: {
        lt: (S, O) => `${S} sings before ${O}`, gt: (S, O) => `${S} sings after ${O}`,
        lt1: (S, O) => `${S} sings right before ${O}`, gt1: (S, O) => `${S} sings right after ${O}`,
        adj: (S, O) => `${S} sings right before or right after ${O}`,
        nadj: (S, O) => `${S} does not sing right before or right after ${O}`,
      },
    },
  },
];

const PRICES = ['€2', '€3', '€4', '€5', '€6'];
const NUM = {
  nl: { 3: 'Drie', 4: 'Vier', 5: 'Vijf' },
  nlLow: { 3: 'drie', 4: 'vier', 5: 'vijf' },
  en: { 3: 'Three', 4: 'Four', 5: 'Five' },
  enLow: { 3: 'three', 4: 'four', 5: 'five' },
};

export const themeById = (id) => THEMES.find((t) => t.id === id);
