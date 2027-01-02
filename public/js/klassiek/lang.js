// The platform's language. Flag 'taal-en' (Mark, 17 Dec 2026, after Chrome had machine-translated a
// Dutch page into "Notes / Knowledge / Undone"): Dutch or English for every Cortibo page. Flag
// 'taal-defres' (Mark, 25 Dec 2026: "I think we need Cortibo to also work with German, French and
// Spanish"): German, French and Spanish as well. Flag 'taal-uk' (Mark, 2 Jan 2027: "kun je cortibo en
// bazibo oekraiens als taal toevoegen?"): Ukrainian as well, 'preview' until Mark says it may go live. The
// pages pick the player's choice (Instellingen › Taal), else Honeybomb's EN/NL switch, else the
// browser's first language Cortibo speaks; Dutch when none. Both flags off: Dutch, as before.
//
// How: the pages are written in Dutch, and every language has one message table keyed by that Dutch
// text: EN below, DE/FR/ES/UK in lang-de.js, lang-fr.js, lang-es.js and lang-uk.js (loaded only for that language).
//   - the page's fixed words (HTML, the shell's labels) are swapped through the table by one
//     MutationObserver on the body, so a line set later (a status, a dialog) is swapped before it paints;
//   - a sentence made in code is msg('Dutch {name} text', { name }): the table's line for that Dutch
//     template, its {name} filled in (numbers in the language's own way, Intl), {n|one|other} the
//     word for n by the language's plural rules (Intl.PluralRules);
//   - tx(nl, en), the old pair: the Dutch, the English, and in another language the table's line for
//     the Dutch (a word from a game's data, a name), else the English. Kept for code not yet moved to msg().
// Every key of EN is in DE, FR, ES and UK, with the same {placeholders} (tests/unit/lang.test.mjs). Ukrainian
// has three plural forms (1 / 2-4 / 5+), which {n|one|other} cannot give: its lines say a count with a
// label ('Слів: {n}') and never inflect a placeholder.

import { addHowTo } from './howto.js';

const PREF = 'honeybomb:v1:klassiek:pref:taal'; // 'nl' | 'en' | 'de' | 'fr' | 'es' | 'uk' (absent: automatic)
const HB_PREF = 'honeybomb:v1:lang'; // Honeybomb's EN/NL choice (js/storage.js)
/** The languages of the flag taal-en. */
export const LANGS = ['nl', 'en'];
/** The languages the flag taal-defres adds. */
export const MORE = ['de', 'fr', 'es'];
/** The language the flag taal-uk adds: Ukrainian. */
export const UKR = ['uk'];
/** Every language of the flags taal-en and taal-defres (the games of words play in these). */
export const ALL = [...LANGS, ...MORE];
/** The languages with a table to load (lang-<l>.js). */
export const TABLED = [...MORE, ...UKR];
/** The locale for dates and numbers. */
export const LOCALES = Object.freeze({ nl: 'nl-NL', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', uk: 'uk-UA' });
/** Each language's own name (Instellingen › Taal). */
export const NAMES = Object.freeze({ nl: 'Nederlands', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', uk: 'Українська' });

let current = 'nl';
let table = null; // the current language's table (null for Dutch)

/** The page's language: 'nl', 'en', 'de', 'fr', 'es' or 'uk'. */
export const lang = () => current;
/** The page's locale ('nl-NL', 'en-GB', ...). */
export const locale = () => LOCALES[current] ?? LOCALES.nl;

/**
 * The Dutch, the English, or the line for the Dutch in the page's other language (else the English).
 * The old pair; new code says msg().
 */
export const tx = (nl, en) => (current === 'nl' ? nl : current === 'en' ? en : table?.[nl] ?? en);

/** `obj[lang]` for data with a text per language ({ nl, en, de? ... }): the page's, else English, else Dutch. */
export const pick = (obj) => obj?.[current] ?? (current === 'nl' ? undefined : obj?.en) ?? obj?.nl;

const numFmts = new Map();
/**
 * A number the language's way: in German, French, Spanish and Ukrainian a thousands mark from 10 000 on (a year or a
 * tile of 2048 keeps none); Dutch and English as they always were, plain. useGrouping is a plain true or
 * false, so an older WebView that does not know 'min2' cannot group from 1 000.
 */
export function num(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return String(n);
  if (current === 'nl' || current === 'en' || Math.abs(n) < 10000) return String(n);
  const loc = locale();
  if (!numFmts.has(loc)) {
    try { numFmts.set(loc, new Intl.NumberFormat(loc, { useGrouping: true, maximumFractionDigits: 2 })); } catch { numFmts.set(loc, null); }
  }
  try { return numFmts.get(loc)?.format(n) ?? String(n); } catch { return String(n); }
}

const plurals = new Map();
/** The plural category of n by the page's language: 'one', 'few', 'many' or 'other' (Intl.PluralRules). */
function category(n) {
  const loc = locale();
  if (!plurals.has(loc)) {
    try { plurals.set(loc, new Intl.PluralRules(loc)); } catch { plurals.set(loc, null); }
  }
  const rules = plurals.get(loc);
  if (!rules) return n === 1 ? 'one' : 'other';
  return rules.select(n);
}

/** Ukrainian's three forms without Intl: 1, 21, 31 ...; 2-4, 22-24 ...; the rest (5-20, 25-30 ...). */
function slavic(n) {
  const i = Math.abs(Math.trunc(n));
  if (i !== Math.abs(n)) return 'few'; // a fraction (1,5) takes the 2-4 form
  if (i % 10 === 1 && i % 100 !== 11) return 'one';
  if (i % 10 >= 2 && i % 10 <= 4 && (i % 100 < 12 || i % 100 > 14)) return 'few';
  return 'many';
}

/**
 * A template's {name}, {name|one|other} and {name|one|few|many} filled in from `vars`. The three forms are
 * for Ukrainian (1 / 2-4 / 5+), where a number is drawn apart from its word and no label can take its place.
 */
export function fill(s, vars = {}) {
  return s.replace(/\{(\w+)(?:\|([^|{}]*)\|([^|{}]*)(?:\|([^|{}]*))?)?\}/g, (all, name, one, other, many) => {
    if (!(name in vars)) return all;
    const v = vars[name];
    if (many !== undefined) {
      const n = Number(v);
      const c = !Number.isFinite(n) ? 'many' : category(n) && plurals.get(locale()) === null ? slavic(n) : category(n);
      return c === 'one' ? one : c === 'few' || c === 'other' ? other : many;
    }
    if (one !== undefined) return category(Number(v)) === 'one' ? one : other;
    return typeof v === 'number' ? num(v) : String(v ?? '');
  });
}

/** The table's line for a Dutch text, or null (Dutch, or no line). */
const lookup = (key) => (table ? table[key] ?? null : null);

/**
 * A sentence or word in the page's language: the line for the Dutch template `key`, with `vars`
 * filled in. A key a language misses shows its English, never the Dutch, outside Dutch.
 */
export function msg(key, vars) {
  const s = current === 'nl' ? key : lookup(key) ?? EN[key] ?? key;
  return vars ? fill(s, vars) : s;
}

/** The languages the flags allow: taal-en's, with taal-defres's (`more`) and taal-uk's (`uk`). */
export const knownLangs = (more = false, uk = false) => [...LANGS, ...(more ? MORE : []), ...(uk ? UKR : [])];

const read = (k) => {
  try { return JSON.parse(globalThis.localStorage?.getItem(k) ?? 'null'); } catch { return null; }
};

/**
 * The language to use: the player's choice in Instellingen, else Honeybomb's EN/NL choice, else the
 * browser's first language that Cortibo speaks (Dutch when none). `on`: the flag taal-en; `more`:
 * the flag taal-defres (German, French and Spanish too); `uk`: the flag taal-uk (Ukrainian too).
 */
export function chooseLang({ on = true, more = false, uk = false, chosen = read(PREF), honeybomb = read(HB_PREF), languages = globalThis.navigator?.languages ?? [] } = {}) {
  if (!on) return 'nl';
  const known = knownLangs(more, uk);
  if (known.includes(chosen)) return chosen;
  if (LANGS.includes(honeybomb)) return honeybomb;
  for (const l of languages) {
    const b = String(l).toLowerCase().slice(0, 2);
    if (known.includes(b)) return b;
  }
  return 'nl';
}

// ---------- the page's fixed words, Dutch -> English ----------

export const EN = {
  // home and Instellingen
  'Cortibo · Puzzels': 'Cortibo · Puzzles',
  'Rustige puzzels zonder reclame': 'Calm puzzles, no ads',
  'Puzzels': 'Puzzles',
  'Woorden': 'Words',
  'Logica': 'Logic',
  'Klassiekers': 'Classics',
  'Bordspellen': 'Board games',
  'Trapjes': 'Steps',
  'Trapjes · Cortibo': 'Steps · Cortibo',
  'Trapjes heeft JavaScript nodig.': 'Steps needs JavaScript.',
  'Elk cijfer één keer per rij en kolom, en de trapjes tussen de vakjes kloppen.': 'Each digit once per row and column, and the steps between squares are right.',
  'Elk cijfer één keer per rij en kolom. Het trapje wijst naar het kleinste cijfer.': 'Each digit once per row and column. The step points to the smaller digit.',
  '! Fouten tonen': '! Show mistakes',
  'Fouten tonen': 'Show mistakes',
  'Dagpuzzel Trapjes': 'Daily Steps',
  'Groeiwoord': 'Growing Words',
  'Groeiwoord · Cortibo': 'Growing Words · Cortibo',
  'Groeiwoord heeft JavaScript nodig.': 'Growing Words needs JavaScript.',
  'Een woord dat groeit: elke trede dezelfde letters plus één nieuwe.': 'A word that grows: the same letters each step, plus a new one.',
  'Elke trede: alle letters van het woord erboven plus één nieuwe, door elkaar.': 'Each step: all the letters above plus a new one, shuffled.',
  'Niveau: het aantal letters': 'Level: number of letters',
  'De ladder': 'Ladder',
  'De letters van deze trede': 'Letters for this step',
  'nieuwe letter': 'new letter',
  'Hussel': 'Shuffle',
  '4 tot 7': '4 to 7',
  '4 tot 8': '4 to 8',
  '5 tot 9': '5 to 9',
  'Dagpuzzel Groeiwoord': 'Daily Growing Words',
  'Kluis': 'Vault',
  'Kluis · Cortibo': 'Vault · Cortibo',
  'Kluis heeft JavaScript nodig.': 'Vault needs JavaScript.',
  'Kraak de code: na elke poging zie je bij elk symbool of het goed staat, elders hoort of er niet in zit.': 'Crack the code: after each try, every symbol shows whether it is in the right place, belongs elsewhere or is not in the code.',
  'Kraak de code. Elk symbool krijgt een teken: een stip op de goede plek, een ring als het elders in de code zit, vaag als het er niet in zit.': 'Crack the code. Each symbol gets a mark: a dot means the right place, a ring means elsewhere in the code, and faded means not in the code.',
  'elders in de code': 'elsewhere in the code',
  'niet in de code': 'not in the code',
  'Herhaling in de code': 'Repeats in the code',
  'De pogingen': 'Your tries',
  'andere plek': 'wrong place',
  'Symbolen': 'Symbols',
  'Probeer': 'Try',
  '4 uit 6': '4 from 6',
  '5 uit 7': '5 from 7',
  '6 uit 8': '6 from 8',
  'Dagpuzzel Kluis': 'Daily Vault',
  'Schaak': 'Chess',
  'Schaak · Cortibo': 'Chess · Cortibo',
  'Schaak heeft JavaScript nodig.': 'Chess needs JavaScript.',
  'Schaak tegen de computer.': 'Chess against the computer.',
  'Schaakbord. Pijltjes kiezen een veld, Enter of spatie pakt een stuk of zet het neer, Escape laat los.': 'Chessboard. Arrow keys select a square, Enter or space picks up a piece or puts it down, Escape releases it.',
  'Speel als': 'Play as',
  'Wit': 'White',
  'Zwart': 'Black',
  'Draai bord': 'Flip the board',
  'Kies een stuk': 'Choose a piece',
  'Backgammon': 'Backgammon',
  'Backgammon · Cortibo': 'Backgammon · Cortibo',
  'pips': 'pips',
  'Backgammon heeft JavaScript nodig.': 'Backgammon needs JavaScript.',
  'Backgammon tegen de computer.': 'Backgammon against the computer.',
  'Backgammonbord. Pijltjes kiezen een punt, Enter of spatie pakt een steen of zet hem neer, Escape laat los.': 'Backgammon board. Arrow keys move between points, Enter or Space picks up a checker or puts it down, Escape lets go.',
  'Partij': 'Match',
  'Eén spel': 'One game',
  'Tot 5 punten': 'To 5 points',
  'Gooi': 'Roll',
  'Verdubbelen': 'Double',
  'Verdubbeling': 'Double',
  'Aannemen': 'Take',
  'Weigeren': 'Drop',
  'Raadsel': 'Riddle',
  'Raadsel · Cortibo': 'Riddle · Cortibo',
  'Raadsel heeft JavaScript nodig.': 'Riddle needs JavaScript.',
  'Een kort verhaal met een addertje: hoe kan dat, wie was het, wat ben ik? Lees goed en vind de truc.': 'A short story with a catch: how can that be, who was it, what am I? Read carefully and find the trick.',
  'Dagpuzzel Raadsel': 'Daily Riddle',
  'Volgend raadsel': 'Next riddle',
  'Kies': 'Choose',
  'Lees het raadsel en kies een antwoord.': 'Read the riddle and pick an answer.',
  'het goede antwoord': 'the right answer',
  'jouw antwoord': 'your answer',
  'valt af': 'ruled out',
  'Kies {l}': 'Choose {l}',
  'Hint: {text}': 'Hint: {text}',
  'Hint: {l} valt af.': 'Hint: {l} is ruled out.',
  'Hint: lees regel {n} nog eens goed.': 'Hint: read line {n} again carefully.',
  'Tik {l} nog eens, of Kies {l}.': 'Tap {l} again, or Choose {l}.',
  'Goed!': 'Right!',
  'Net niet. Het goede antwoord is {l}.': 'Not quite. The right answer is {l}.',
  'Goed: {right} van {all} · gespeeld op dit niveau: {played} van {total}.': 'Right: {right} of {all} · played at this level: {played} of {total}.',
  'Logigram': 'Logic Grid',
  'Logigram · Cortibo': 'Logic Grid · Cortibo',
  'Logigram heeft JavaScript nodig.': 'Logic Grid needs JavaScript.',
  'Wie heeft wat? Lees de aanwijzingen en zet kruisjes en vinkjes tot alles klopt.': 'Who has what? Read the clues and place crosses and ticks until everything fits.',
  'Dagpuzzel Logigram': 'Daily Logic Grid',
  'Aanwijzingen': 'Clues',
  'Auto-kruisjes': 'Auto-crosses',
  'Rekenpuzzel': 'Sum Grid',
  'Rekenpuzzel · Cortibo': 'Sum Grid · Cortibo',
  'Rekenpuzzel heeft JavaScript nodig.': 'Sum Grid needs JavaScript.',
  'Een kruiswoord van sommen: vul 1 tot 9 in, elke rij en kolom maakt haar som, geen cijfer dubbel.': 'A crossword of sums: use 1 to 9 so each run adds up to its sum, no repeats.',
  'Vul 1 tot 9 in. Elke rij en kolom telt op tot de som ervoor, geen cijfer dubbel.': 'Use 1 to 9. Each run adds up to the sum before it, no repeats.',
  'Somhulp': 'Sum helper',
  'Dagpuzzel Rekenpuzzel': 'Daily Sum Grid',
  'Dammen': 'Draughts',
  'Dammen · Cortibo': 'Draughts · Cortibo',
  'Computer': 'Computer',
  'Jij': 'You',
  'Dammen heeft JavaScript nodig.': 'Draughts needs JavaScript.',
  'Dammen tegen de computer, op 8 × 8.': 'Draughts against the computer, on 8 × 8.',
  'Sterk': 'Strong',
  'Ongedaan maken': 'Undo',
  'Opgeven': 'Resign',
  'Remise': 'Draw',
  'aan zet': 'your move',
  'denkt na': 'thinking',
  'Damboord. Pijltjes kiezen een veld, Enter of spatie pakt een schijf of zet hem neer, Escape laat los.': 'Draughts board. Arrows pick a square, Enter or space picks up a man or puts it down, Escape lets go.',
  'Bordspellen': 'Board games',
  'Woordzoeker': 'Word Search',
  // Woordzoeker's solution (flag 'woordzoeker-oplossing'): the letters left over spell it
  'Oplossing': 'Solution',
  'Laat zien': 'Reveal',
  'Lees de lichte letters, rij voor rij.': 'Read the highlighted letters, row by row.',
  'Kruiswoord': 'Crossword',
  'Woordraden': 'Word Guess',
  'Sterren': 'Stars',
  'Schenken': 'Pour',
  'Kiezels': 'Pebbles',
  'Verdubbel': 'Double Up',
  'Legpuzzel': 'Jigsaw',
  'Schuifpuzzel': 'Sliding puzzle',
  'Instellingen': 'Settings',
  'Instellingen · Cortibo': 'Settings · Cortibo',
  'Weergave': 'Appearance',
  'Automatisch': 'Automatic',
  'Licht': 'Light',
  'Donker': 'Dark',
  'Taal': 'Language',
  'Automatisch volgt je telefoon of computer. Geldt voor alle puzzels op dit apparaat.': 'Automatic follows your phone or computer. Applies to every puzzle on this device.',
  'Volgt je telefoon of computer': 'Follows your phone or computer',
  'Over Cortibo': 'About Cortibo',
  'Puzzels van': 'Puzzles by',
  '. Geen reclame, geen account: je voortgang blijft op dit apparaat.': '. No ads, no account: your progress stays on this device.',
  'Over Honeybomb': 'About Honeybomb',
  'Licenties': 'Licences',
  'Terug naar de puzzels': 'Back to the puzzles',
  'Dagpuzzel': 'Daily',
  'Dagpuzzel Honeybomb': 'Daily Honeybomb',
  'Dagpuzzel Woordzoeker': 'Daily Word Search',
  'Dagpuzzel Kruiswoord': 'Daily Crossword',
  'Dagpuzzel Woordraden': 'Daily Word Guess',
  'Dagpuzzel Sudoku': 'Daily Sudoku',
  'Dagpuzzel Sterren': 'Daily Stars',
  'Cortibo: rustige puzzels zonder reclame. Honeybomb, woordzoeker, sudoku en meer.': 'Cortibo: calm puzzles, no ads. Honeybomb, word search, sudoku and more.',
  '0 zetten': '0 moves',
  '(klaar)': '(done)',
  '(volledige versie)': '(full version)',
  'Na het betalen zie je je code meteen op het scherm. Je krijgt hem ook per mail.': 'After paying, you see your code on the screen straight away. You also get it by email.',
  'Kopieer de code (of de link uit de mail) en plak hem hieronder.': 'Copy the code (or the link from the email) and paste it below.',
  'Nieuwe puzzels op dit niveau horen bij de volledige versie. Op het makkelijkste niveau zijn ze gratis.': 'New puzzles at this level come with the full version. At the easiest level they are free.',
  'Volledige versie': 'Full version',
  'De puzzels hebben JavaScript nodig.': 'The puzzles need JavaScript.',
  'De instellingen hebben JavaScript nodig.': 'Settings need JavaScript.',

  // every game page
  'Tijd': 'Time',
  'Niveau': 'Level',
  'Formaat': 'Size',
  'Lengte': 'Length',
  'Tempo': 'Pace',
  'Aantal kleuren': 'Number of colours',
  'Meer puzzels': 'More puzzles',
  'Meer spellen': 'More games',
  'Nieuwe puzzel': 'New puzzle',
  'Nieuw spel': 'New game',
  'Nieuwe puzzel (gratis)': 'New puzzle (free)',
  'Puzzel van vandaag': "Today's puzzle",
  'Archief: kies een dag': 'Archive: pick a day',
  'Archief (volledige versie): kies een dag': 'Archive (full version): pick a day',
  'Ongedaan': 'Undo',
  '↶ Ongedaan': '↶ Undo',
  'Opnieuw': 'Start over',
  '⟲ Opnieuw': '⟲ Start over',
  'Hint': 'Hint',
  'Toetsenbord': 'Keyboard',
  'Makkelijk': 'Easy',
  'Normaal': 'Normal',
  'Moeilijk': 'Hard',
  'Klein': 'Small',
  'Middel': 'Medium',
  'Groot': 'Large',
  'Rustig': 'Calm',
  'Gewoon': 'Steady',
  'Vlot': 'Brisk',
  '4 kleuren': '4 colours',
  // Woordzoeker
  'Woordzoeker · Cortibo': 'Word Search · Cortibo',
  'Te vinden woorden': 'Words to find',
  'De woordzoeker heeft JavaScript nodig.': 'Word Search needs JavaScript.',
  'Elke dag een woordzoeker per thema, in drie formaten.': 'A themed word search, in three sizes.',
  // Sudoku
  'Sudoku · Cortibo': 'Sudoku · Cortibo',
  '✎ Notities': '✎ Notes',
  'Notities': 'Notes',
  'Wissen': 'Erase',
  'Cijfers': 'Digits',
  'Sudoku, 9 bij 9. Pijltjes verplaatsen, cijfers vullen in, N wisselt notities.': 'Sudoku, 9 by 9. Arrows move, digits fill in, N toggles notes.',
  'De sudoku heeft JavaScript nodig.': 'Sudoku needs JavaScript.',
  'Elke dag een sudoku op drie niveaus, met één oplossing.': 'Sudoku at three levels, each with one solution.',
  'Alles is ingevuld, maar er zit nog een fout in.': 'Everything is filled in, but something is still wrong.',
  // Sterren
  'Sterren · Cortibo': 'Stars · Cortibo',
  '× Hulpkruisjes': '× Helper crosses',
  'Hulpkruisjes': 'Helper crosses',
  'Leeg': 'Clear',
  'Alles leeg': 'Clear all',
  'Even een puzzel maken…': 'Making a puzzle…',
  'Eén ster in elke rij, elke kolom en elke kleur. Sterren raken elkaar nooit, ook niet schuin. Tik: kruisje, nog eens: ster.': 'One star in every row, every column and every colour. Stars never touch, not even diagonally. Tap: a cross, again: a star.',
  'Sterren. Pijltjes verplaatsen, spatie wisselt leeg, kruisje en ster.': 'Stars. Arrows move, space cycles through empty, cross and star.',
  'Sterren heeft JavaScript nodig.': 'Stars needs JavaScript.',
  'Elke dag een sterrenpuzzel: één ster per rij, kolom en kleur, en sterren raken elkaar nooit.': 'A star puzzle: one star per row, column and colour, and stars never touch.',
  'Het bord is leeg. Ongedaan zet alles terug.': 'The board is empty. Undo brings it all back.',
  'Twee sterren zitten elkaar in de weg (rood).': 'Two stars are in each other\'s way (red).',
  // Kruiswoord
  'Kruiswoord · Cortibo': 'Crossword · Cortibo',
  'Controleer': 'Check',
  'Hint: letter': 'Hint: letter',
  'Hint: een letter': 'Hint: one letter',
  'Taal van de puzzel': "The puzzle's language",
  'Kruiswoordpuzzel. Pijltjes verplaatsen, letters vullen in, spatie wisselt horizontaal en verticaal.': 'Crossword. Arrows move, letters fill in, space switches between across and down.',
  'Vorige omschrijving': 'Previous clue',
  'Volgende omschrijving': 'Next clue',
  'Omschrijvingen': 'Clues',
  'Alle omschrijvingen': 'All clues',
  'Horizontaal': 'Across',
  'Verticaal': 'Down',
  'Kruiswoord heeft JavaScript nodig.': 'Crossword needs JavaScript.',
  'Elke dag een kruiswoordpuzzel met eigen omschrijvingen, in het Nederlands of het Engels.': 'A crossword with our own clues, in Dutch or English.',
  'Alles wat er staat, klopt.': 'Everything filled in so far is right.',
  'Dit woord klopt al.': 'This word is right already.',
  'Alles is ingevuld, maar er zit nog een fout in. Controleer helpt.': 'Everything is filled in, but something is still wrong. Try Check.',
  'De woordenlijst kon niet laden. Herlaad de pagina.': 'The word list did not load. Reload the page.',
  // Woordraden
  'Woordraden · Cortibo': 'Word Guess · Cortibo',
  'Taal van het woord': "The word's language",
  'Uitleg': 'Key',
  'Je pogingen': 'Your guesses',
  'goede plek': 'right place',
  '(vierkant)': '(square)',
  'zit erin, andere plek': 'in the word, elsewhere',
  '(rond)': '(round)',
  'zit er niet in': 'not in the word',
  '(streep)': '(struck through)',
  'Raad': 'Go', // the key is narrow on a phone: "Guess" spilled out at 360px
  'Woordraden heeft JavaScript nodig.': 'Word Guess needs JavaScript.',
  'Elke dag een woord om te raden in zes beurten, in het Nederlands of het Engels.': 'A word to guess in six tries, in Dutch or English.',
  // Schenken
  'Schenken · Cortibo': 'Pour · Cortibo',
  'Tik een buis en dan een andere: de bovenste laagjes van één kleur gaan erheen, op een lege buis of op dezelfde kleur. Klaar als elke buis één kleur heeft.': 'Tap a tube, then another: the top layers of one colour pour over, into an empty tube or onto the same colour. Done when every tube holds one colour.',
  'Buizen. Pijltjes kiezen een buis, Enter of spatie pakt of giet, cijfers kiezen buis 1 tot 10.': 'Tubes. Arrows pick a tube, Enter or space picks up or pours, digits pick tubes 1 to 10.',
  'Schenken heeft JavaScript nodig.': 'Pour needs JavaScript.',
  'Schenken: giet de laagjes over tot elke buis één kleur heeft.': 'Pour: pour the layers until every tube holds one colour.',
  'Die buis is leeg.': 'That tube is empty.',
  'Dat past daar niet.': "That doesn't fit there.",
  'Opnieuw begonnen. Ongedaan zet het terug.': 'Started over. Undo brings it back.',
  'Vast: geen giet meer mogelijk. Maak een zet ongedaan of begin opnieuw.': 'Stuck: no pours left. Undo a move or start over.',
  // Legpuzzel
  'Legpuzzel · Cortibo': 'Jigsaw · Cortibo',
  'Legpuzzel: leg de stukjes van een rustige plaat op hun plek.': 'Jigsaw: put the pieces of a calm picture in their places.',
  'Legpuzzel heeft JavaScript nodig.': 'Jigsaw needs JavaScript.',
  'Aantal stukjes': 'Number of pieces',
  '16 stukjes': '16 pieces',
  'Sleep elk stukje naar zijn plek; dichtbij klikt het vast. Of kies een stukje en tik zijn plek. Toetsen: pijltjes kiezen een stukje, Enter pakt het, pijltjes kiezen een plek, Enter legt het neer.': 'Drag each piece to its place; close by, it clicks in. Or pick a piece and tap its place. Keys: the arrows choose a piece, Enter picks it up, the arrows choose a place, Enter lays it down.',
  'De tafel met de plaat en de losse stukjes. Pijltjes kiezen een stukje, Enter of spatie pakt het; dan kiezen de pijltjes een plek op de plaat en legt Enter het neer. Escape legt het terug.': 'The table with the picture and the loose pieces. The arrows choose a piece, Enter or space picks it up; then the arrows choose a place on the picture and Enter lays it down. Escape puts it back.',
  'Plaat bekijken': 'See the picture',
  'Alleen randstukjes': 'Edge pieces only',
  'Meer stukjes': 'More pieces',
  'Voorbeeld op de plaat': 'Faint picture on the board',
  // Schuifpuzzel
  'Schuifpuzzel · Cortibo': 'Sliding puzzle · Cortibo',
  'Schuifpuzzel: schuif de tegels in de goede volgorde.': 'Sliding puzzle: slide the tiles into the right order.',
  'Schuifpuzzel heeft JavaScript nodig.': 'Sliding puzzle needs JavaScript.',
  'Tik een tegel naast het lege vakje, of sleep hem erheen; een tegel verder in dezelfde rij of kolom neemt de tegels ertussen mee. Pijltjes schuiven ook. Klaar als alles op volgorde staat, het lege vakje rechtsonder.': 'Tap a tile next to the empty place, or drag it there; a tile further along the same row or column takes the tiles in between with it. The arrow keys slide too. Done when everything is in order, the empty place bottom right.',
  'Schuifpuzzel. Tik een tegel naast het lege vakje om hem te schuiven, of gebruik de pijltjes.': 'Sliding puzzle. Tap a tile next to the empty place to slide it, or use the arrow keys.',
  'Voorbeeld bekijken': 'See the picture',
  'Cijfers': 'Numbers',
  // Verdubbel (the game's id stays 'tweeling')
  'Verdubbel · Cortibo': 'Double Up · Cortibo',
  'Punten': 'Points',
  'Rijen': 'Rows',
  'Zetten': 'Moves',
  'Opgelost': 'Solved',
  'Beste': 'Best',
  'Geen zet meer': 'No moves left',
  'Geen zet meer.': 'No moves left.',
  'Grootste tegel': 'Biggest tile',
  'Eén zet terug.': 'One move back.',
  'Verdubbel heeft JavaScript nodig.': 'Double Up needs JavaScript.',
  'Verdubbel: schuif de tegels, twee gelijke worden er één. Zo lang als je wilt.': 'Double Up: slide the tiles, two matching ones become one. As long as you like.',
  'Verdubbel. Veeg, of gebruik de pijltjes of W A S D, om alle tegels te schuiven.': 'Double Up. Swipe, or use the arrows or W A S D, to slide all tiles.',
  // Kiezels
  'Kiezels · Cortibo': 'Pebbles · Cortibo',
  'Punten:': 'Points:',
  'Hierna': 'Next',
  'Het bakje is vol': 'The tray is full',
  '◀ Links': '◀ Left',
  '⟳ Draaien': '⟳ Turn',
  '▶ Rechts': '▶ Right',
  '⤓ Vallen': '⤓ Drop',
  'Ⅱ Pauze': 'Ⅱ Pause',
  'Naar links': 'Move left',
  'Draaien': 'Turn',
  'Naar rechts': 'Move right',
  'Laten vallen': 'Drop',
  'Pauze': 'Pause',
  'Laat de kiezels vallen.': 'Let the pebbles fall.',
  'Pauze. Tik op het bakje of druk op P om verder te gaan.': 'Paused. Tap the tray or press P to continue.',
  'Je beste tot nu toe.': 'Your best so far.',
  'Je eerste score op dit tempo.': 'Your first score at this pace.',
  'Kiezels heeft JavaScript nodig.': 'Pebbles needs JavaScript.',
  'Kiezels: laat groepjes van vier kiezels vallen, maak rijen vol. In je eigen tempo.': 'Pebbles: drop groups of four pebbles, fill rows. At your own pace.',
  'Groepjes van vier kiezels vallen. Een volle rij verdwijnt; meer rijen tegelijk tellen meer. Tik: draaien, sleep: opzij, veeg omlaag: laten vallen.': 'Groups of four pebbles fall. A full row clears; more rows at once score more. Tap: turn, drag: move, swipe down: drop.',
  'Het bakje met kiezels, 11 breed en 18 hoog. Pijltjes links en rechts: opzij, pijltje omhoog of X: draaien, Z: andersom draaien, pijltje omlaag: een rij omlaag, spatie: laten vallen, P: pauze.': 'The tray of pebbles, 11 wide and 18 high. Left and right arrows: move, up arrow or X: turn, Z: turn the other way, down arrow: one row down, space: drop, P: pause.',
  // the unlock card, the code (shell.js, settings.js)
  'Later': 'Later',
  'Sluiten': 'Close',
  'Verder': 'Continue',
  'Annuleren': 'Cancel',
  'Kopen of code invullen': 'Buy or enter a code',
  'Kopen via Google Play': 'Buy through Google Play',
  'Kopen via de App Store': 'Buy through the App Store',
  'De betaling wacht nog op de App Store. Zodra die rond is, gaat alles vanzelf open.': "The payment is still waiting for the App Store. As soon as it's done, everything unlocks by itself.",
  'Er is geen aankoop gevonden bij dit Apple Account.': 'No purchase was found for this Apple Account.',
  'Kopen via de App Store lukte nu niet. Probeer het later nog eens.': "Buying through the App Store didn't work. Try again later.",
  'Herstellen via de App Store lukte nu niet. Probeer het later nog eens.': "Restoring through the App Store didn't work. Try again later.",
  'De App Store is nu niet bereikbaar. Kijk of je internet hebt en probeer het later nog eens.': "The App Store can't be reached now. Check your internet connection and try again later.",
  'Alles is open op dit apparaat, gekocht via de App Store.': 'Everything is open on this device, bought through the App Store.',
  'Werk je iPhone of iPad bij naar iOS 17 of nieuwer om een code te gebruiken.': 'Update your iPhone or iPad to iOS 17 or later to use a code.',
  'Aankoop herstellen': 'Restore purchase',
  'Al een code? Vul hem hier in': 'Have a code? Enter it here',
  'Code invullen': 'Enter a code',
  'Je code': 'Your code',
  'Je code of de link uit de mail': 'Your code or the link from the email',
  'Ontgrendel': 'Unlock',
  'Even controleren…': 'Checking…',
  'Even geduld…': 'One moment…',
  'Even bezig…': 'Working on it…',
  'Even ophalen…': 'Fetching…',
  'Een Bazibo-code werkt ook.': 'A Bazibo code works too.',
  'Een code van onze andere apps werkt ook.': 'A code from our other apps works too.',
  'Eén code voor meerdere apps: de code opent de puzzels en ook onze andere apps. Een code die je al hebt van een van onze apps, werkt hier ook.': 'One code for several apps: the code opens the puzzles and our other apps too. A code you already have from one of our apps works here too.',
  'Eén code voor meerdere apps: heb je al een code van een van onze apps, dan opent die ook de puzzels.': 'One code for several apps: if you already have a code from one of our apps, it opens the puzzles too.',
  'Plak hem hieronder.': 'Paste it below.',
  'Je code staat op het scherm en in je mail.': 'Your code is on the screen and in your email.',
  'Heb je al een code voor de volledige versie? Vul hem hier in.': 'Already have a code for the full version? Enter it here.',
  'Eén code voor alles: de code opent de puzzels en Bazibo. Een Bazibo-code die je al hebt, werkt hier ook.': 'One code for everything: the code opens the puzzles and Bazibo. A Bazibo code you already have works here too.',
  'Eén code voor alles: dezelfde code opent ook de volledige versie van Bazibo, en een Bazibo-code die je al hebt, opent ook de puzzels.': 'One code for everything: the same code also opens the full version of Bazibo, and a Bazibo code you already have opens the puzzles too.',
  'Eén code voor alles: heb je Bazibo met een code gekocht, dan opent die code ook de puzzels.': 'One code for everything: if you bought Bazibo with a code, that code opens the puzzles too.',
  'Binnenkort te koop.': 'Available to buy soon.',
  'Open alles (preview)': 'Open everything (preview)',
  'Preview: betalen is nog niet ingebouwd. Deze knop opent alles op dit apparaat, zonder te betalen.': "Preview: paying isn't built in yet. This button opens everything on this device, without paying.",
  'Je browser blokkeert opslag hier, dus openen kan niet onthouden worden.': "Your browser blocks storage here, so unlocking can't be remembered.",
  'Je hebt de volledige versie al op dit apparaat.': 'You already have the full version on this device.',
  'Gelukt: alle puzzels zijn open op dit apparaat. Dezelfde code opent ook Bazibo.': 'Done: every puzzle is open on this device. The same code opens Bazibo too.',
  'Gelukt: alle puzzels zijn open op dit apparaat. Deze code werkt in meerdere apps van ons.': 'Done: every puzzle is open on this device. This code works in several of our apps.',
  'Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps.': 'One code for several apps: the code for the full version also unlocks our other apps.',
  'Gelukt: alle puzzels zijn open op dit apparaat.': 'Done: every puzzle is open on this device.',
  'Een code invullen kan hier nog niet.': "Entering a code isn't possible here yet.",
  'Deze code staat al op het hoogste aantal apparaten met Cortibo.': 'This code is already on the maximum number of devices allowed with Cortibo.',
  'Deze code wordt nu niet geaccepteerd. Probeer het later nog eens.': "This code isn't accepted right now. Try again later.",
  'Deze code is ingetrokken. Klopt dat niet? Mail mark@westerweel.work.': 'This code has been revoked. Not right? Email mark@westerweel.work.',
  'Deze browser is te oud voor codes; probeer Chrome, Firefox of Safari (bijgewerkt).': 'This browser is too old for codes; try an up-to-date Chrome, Firefox or Safari.',
  'Je browser blokkeert opslag hier, dus de code kan niet onthouden worden.': "Your browser blocks storage here, so the code can't be remembered.",
  'Deze versie van Android System WebView is te oud voor codes. Werk "Android System WebView" bij via Google Play.': 'This version of Android System WebView is too old for codes. Update "Android System WebView" through Google Play.',
  'De app kan de code nu niet bewaren. Probeer het nog eens.': "The app can't save the code right now. Try again.",
  'Dit is geen geldige code. Kijk of je hem helemaal hebt gekopieerd.': "This isn't a valid code. Check that you copied all of it.",
  'Je kunt oude apparaten zelf weghalen.': 'You can remove old devices yourself.',
  'Dit apparaat telde nog niet mee voor deze code.': "This device wasn't counted towards this code yet.",
  'Dat kan hier nog niet.': "That isn't possible here yet.",
  'Dit apparaat is vergeten; de code is van dit apparaat gehaald.': 'This device has been forgotten; the code has been removed from this device.',
  '1 ander apparaat is vergeten.': '1 other device has been forgotten.',
  'Dit apparaat telde nog niet mee; de code is van dit apparaat gehaald.': "This device wasn't counted yet; the code has been removed from this device.",
  'Dat lukt nu niet. Probeer het later nog eens.': "That isn't working right now. Try again later.",
  'Gebruik je de code niet meer op een ander apparaat? Vergeet de andere apparaten; dit apparaat gaat dan open.': "Not using the code on another device any more? Forget the other devices and this device will unlock.",
  'Andere apparaten vergeten': 'Forget other devices',
  'Dit apparaat vergeten': 'Forget this device',
  'De betaling wacht nog op Google Play. Zodra die rond is, gaat alles vanzelf open.': "The payment is still waiting for Google Play. As soon as it's done, everything unlocks by itself.",
  'Er is geen aankoop gevonden bij dit Google-account. Heb je al een code? Vul hem hier in.': 'No purchase was found for this Google account. Already have a code? Enter it here.',
  'Kopen via Google Play lukte nu niet. Probeer het later nog eens.': "Buying through Google Play didn't work. Try again later.",
  'Google Play is nu niet bereikbaar op dit apparaat (geen internet, of een profiel zonder Google Play). Heb je al een code? Die kun je hier invullen.': "Google Play can't be reached on this device now (no internet, or a profile without Google Play). Already have a code? You can enter it here.",
  'De puzzel kon niet laden. Herlaad de pagina.': "The puzzle didn't load. Reload the page.",
  'Klassiek is nog niet open. Speel zolang Honeybomb.': "These puzzles aren't open yet. Play Honeybomb in the meantime.",
  'Naar Honeybomb': 'Go to Honeybomb',
  // Instellingen
  'Kon niet laden. Herlaad de pagina.': "Couldn't load. Reload the page.",
  'Gratis: elke dag de dagpuzzel van elk spel, en zo vaak je wilt een nieuwe puzzel op het makkelijkste niveau.': "Free: every game's puzzle of the day, and as many new puzzles as you like at the easiest level.",
  'Je code is van dit apparaat gehaald: hij stond al op het hoogste aantal apparaten met Cortibo.': 'Your code was removed from this device: it was already on the maximum number of devices allowed with Cortibo.',
  'Je code is van dit apparaat gehaald: hij is ingetrokken.': 'Your code was removed from this device: it has been revoked.',
  'Mijn code voor andere apparaten': 'My code for other devices',
  'Dit is de code bij je aankoop. Vul hem in op een ander apparaat.': 'This is the code for your purchase. Enter it on another device.',
  'Kopieer': 'Copy',
  'Gekopieerd.': 'Copied.',
  'Selecteer de code en kopieer hem.': 'Select the code and copy it.',
  'Google Play heeft de aankoop nog niet helemaal afgerond. Probeer het over een minuut nog eens.': "Google Play hasn't quite finished the purchase. Try again in a minute.",
  'Deze aankoop is terugbetaald; er hoort geen code meer bij.': 'This purchase was refunded; it has no code any more.',
  'Deze aankoop kon niet worden gecontroleerd. Probeer "Aankoop herstellen" en daarna nog eens.': 'This purchase couldn\'t be checked. Try "Restore purchase" and then try again.',
  'Google Play is nu niet bereikbaar. Probeer het later nog eens.': "Google Play can't be reached now. Try again later.",
  'Alles is open op dit apparaat, gekocht via Google Play.': 'Everything is open on this device, bought through Google Play.',
  'Code van dit apparaat verwijderen': 'Remove the code from this device',
  'Alles is open op dit apparaat, met je code. Dezelfde code opent ook Bazibo.': 'Everything is open on this device, with your code. The same code opens Bazibo too.',
  'Alles is open op dit apparaat, met je code. Deze code werkt in meerdere apps van ons.': 'Everything is open on this device, with your code. This code works in several of our apps.',
  'Preview: weer op slot': 'Preview: lock again',
  'Alles is open op dit apparaat (preview, zonder betaling).': 'Everything is open on this device (preview, without paying).',
  'Alles open': 'Open everything',
  'Ik heb al een code': 'I have a code',
  'Ook een Bazibo-code': 'A Bazibo code too',
  'Ook een code van onze andere apps': 'A code from our other apps too',
  'Nederlands': 'Nederlands',
  'English': 'English',

  // sentences and words made in code (msg(); until 25 Dec 2026 tx(nl, en) pairs where they were made)
  'Tik Gooi om te beginnen.': 'Tap Roll to start.',
  ', {shownScore} van {target} punten': ', {shownScore} of {target} points',
  ', Crawford-spel zonder kubus': ', Crawford game, no cube',
  'Jij: nog {pips} pips': 'You: {pips} pips to go',
  'Computer: nog {pips} pips': 'Computer: {pips} pips to go',
  'Klaar': 'Done',
  'Volgend spel': 'Next game',
  'Verdubbelen naar {v}': 'Double to {v}',
  '; kubus in het midden op {v}': '; cube in the middle at {v}',
  '; kubus op {v}, van jou': '; cube at {v}, yours',
  '; kubus op {v}, van de computer': '; cube at {v}, the computer\'s',
  'Bar: {mine} van jou, {theirs} van de computer': 'Bar: you {mine}, computer {theirs}',
  'Afgespeeld: {v} van jou, {v2} van de computer': 'Borne off: you {v}, computer {v2}',
  '{mine} van jou': '{mine} of yours',
  '{theirs} van de computer': '{theirs} of the computer\'s',
  'leeg': 'empty',
  'Punt {p}: {what}': 'Point {p}: {what}',
  ', gekozen': ', selected',
  ', kan lopen': ', can move',
  ', hierheen en slaan': ', move here and hit',
  ', hierheen': ', move here',
  '1 punt': '1 point',
  '{n} punten': '{n} points',
  'Gooi, of verdubbel.': 'Roll, or double.',
  'Jouw beurt: gooi.': 'Your turn: roll.',
  'dubbel {v}': 'double {v}s',
  '{v} en {v2}': '{v} and {v2}',
  'Geen zet met {rollWords}. Tik Klaar.': 'No move with {rollWords}. Tap Done.',
  'Tik Klaar, of maak ongedaan.': 'Tap Done, or undo.',
  'Eerst van de bar.': 'Come in from the bar first.',
  'Jij gooit {rollWords}.': 'You rolled {rollWords}.',
  'Eerst je steen van de bar.': 'Bring your checker in from the bar first.',
  'Deze steen kan nu niet.': 'This checker cannot move.',
  ', geslagen': ', hit',
  'Jij {a}, computer {b}: jij begint.': 'You {a}, computer {b}: you start.',
  'Jij {a}, computer {b}: de computer begint.': 'You {a}, computer {b}: the computer starts.',
  'verder om {next}': 'play on at {next}×',
  'verlies {pts}': 'lose {pts}',
  'Computer verdubbelt naar {next}.': 'The computer doubles to {next}.',
  'Aannemen: je speelt door om {next} keer de inzet en de kubus is van jou. Weigeren: je verliest dit spel, {pts}.': 'Take: play on for {next} times the stake; the cube is yours. Drop: you lose this game, {pts}.',
  'Aangenomen: de kubus staat op {value} en is van jou.': 'Taken: the cube is on {value} and it is yours.',
  'Jij verdubbelt naar {next}…': 'You double to {next}…',
  'Aangenomen. Gooi.': 'Taken. Roll.',
  'De computer neemt aan: de kubus staat op {value} en is van de computer. Gooi.': 'The computer takes and now owns the cube at {value}. Roll.',
  'Computer gooit {rollWords}.': 'The computer rolled {rollWords}.',
  'Computer kan niet met {rollWords}. Jij gooit.': 'The computer cannot move with {rollWords}. Your roll.',
  'Geslagen! Gooi.': 'You were hit! Roll.',
  ', jij bent geslagen': ', you were hit',
  'Spel gewonnen': 'Game won',
  'Spel verloren': 'Game lost',
  'Stand': 'Score',
  'Tot': 'Playing to',
  'Crawford, zonder kubus': 'Crawford, no cube',
  'De computer weigerde je verdubbeling.': 'The computer dropped your double.',
  'Je weigerde de verdubbeling.': 'You dropped the double.',
  'Backgammon: de computer had nog niets afgespeeld en nog een steen in jouw thuisvak of op de bar. Dat telt drie keer.': 'Backgammon: the computer had not borne off any checkers and still had a checker in your home board or on the bar. It counts triple.',
  'Backgammon: jij had nog niets afgespeeld en nog een steen in het thuisvak van de computer of op de bar. Dat telt drie keer.': 'Backgammon: you had not borne off any checkers and still had a checker in the computer\'s home board or on the bar. It counts triple.',
  'Gammon: de computer had nog niets afgespeeld. Dat telt dubbel.': 'Gammon: the computer had not borne off any checkers. It counts double.',
  'Gammon: jij had nog niets afgespeeld. Dat telt dubbel.': 'Gammon: you had not borne off any checkers. It counts double.',
  ' Kubus op {cube}.': ' Cube on {cube}.',
  'Het spel is {pts} waard.': 'The game is worth {pts}.',
  'Crawford-spel: een speler staat één punt van de winst, dus zonder kubus. Tik Gooi.': 'Crawford game: a player is one point from winning, so no cube. Tap Roll.',
  'Nieuw spel: tik Gooi.': 'New game: tap Roll.',
  'Even kijken…': 'Thinking…',
  'Tik nog eens op de vlag om op te geven.': 'Tap the flag again to resign.',
  'Gewonnen': 'You won',
  'Verloren': 'You lost',
  'Je hebt opgegeven.': 'You resigned.',
  'Hints': 'Hints',
  'Worpen': 'Rolls',
  'Ogen: jij {v}, computer {v2}. Dubbel: jij {v3}, computer {v4}.': 'Pips rolled: you {v}, computer {v2}. Doubles: you {v3}, computer {v4}.',
  'Spel': 'Game',
  ' (begin)': ' (opening)',
  'Jij: ': 'You: ',
  '{you} {you|schijf|schijven}': '{you} {you|man|men}',
  '{them} {them|schijf|schijven}': '{them} {them|man|men}',
  'Slaan is verplicht.': 'You must capture.',
  'Slaan is verplicht: je slaat {most} schijven.': 'You must capture: you take {most} men.',
  '{where}, leeg, hierheen': '{where}, empty, move here',
  '{where}, leeg': '{where}, empty',
  'jouw': 'your',
  'computer:': 'computer\'s',
  'dam': 'king',
  'schijf': 'man',
  ', kan zetten': ', can move',
  'Maak de slag af: tik het volgende veld.': 'Finish the capture: tap the next square.',
  'Tik waar hij slaat.': 'Tap where it captures.',
  'Tik de sprongen een voor een ({most} schijven).': 'Tap the jumps one by one ({most} men).',
  'Slaan is verplicht: kies een van de oplichtende schijven.': 'You must capture: pick one of the lit men.',
  'Deze schijf kan nu niet zetten.': 'This man cannot move now.',
  'Je schijf is een dam.': 'Your man is crowned.',
  'De computer heeft een dam.': 'The computer has a king.',
  'Hint: {squareName} naar {squareName2}.': 'Hint: {squareName} to {squareName2}.',
  'Dezelfde stand voor de derde keer.': 'The same position for the third time.',
  '{v} zetten met alleen dammen, niets geslagen.': '{v} moves with kings only, nothing taken.',
  'De computer kan niet meer zetten.': 'The computer cannot move.',
  'Je kunt niet meer zetten.': 'You cannot move.',
  'Niveau en meer': 'Level and more',
  'Bord bekijken': 'View the board',
  'Eigen foto': 'Your own photo',
  'Foto maken': 'Take a photo',
  'Uit galerij kiezen': 'Choose from gallery',
  'Je vorige foto': 'Your last photo',
  'Er is op dit apparaat geen plek om de foto te bewaren.': 'There is no room on this device to keep the photo.',
  'Deze foto kan de puzzel niet lezen. Kies een andere.': 'The puzzle cannot read this photo. Choose another one.',
  'De foto blijft op dit apparaat. Hij wordt nergens heen gestuurd.': 'The photo stays on this device. It is never sent anywhere.',
  'Hint: plek {v} is een {v2}.': 'Hint: slot {v} is {v2}.',
  '{v}: goed! {rungLine}': '{v}: well done! {rungLine}',
  '{v} kennen we niet als woord. Tik een letter terug of wis.': '{v} is not a word we know. Tap a letter back or clear.',
  'Trede {rung} van {total}.': 'Step {rung} of {total}.',
  '{v}, de nieuwe letter was de {v2}': '{v}, the new letter was {v2}',
  '{v}, het beginwoord': '{v}, the starting word',
  'Trede {i}: {n} letters': 'Step {i}: {n} letters',
  'plek {v}: {v2}': 'slot {v}: {v2}',
  'plek {v}: leeg': 'slot {v}: empty',
  'Trede {i}: {n} letters, nog te doen': 'Step {i}: {n} letters, still to solve',
  '{v}, al gelegd': '{v}, already laid',
  '{v}, de nieuwe letter': '{v}, the new letter',
  'Opgelost in {time}{hints}.': 'Solved in {time}{hints}.',
  'Opgelost in {time} ({hints} {hints|hint|hints}).': 'Solved in {time} ({hints} {hints|hint|hints}).',
  'Laatste woord': 'Last word',
  'Verder waar je was.': 'Picking up where you left off.',
  'Rijen: {rows}.': 'Rows: {rows}.',
  'Een symbool mag vaker in de code': 'A symbol may repeat in the code',
  'Elk symbool hoogstens één keer in de code': 'Each symbol at most once in the code',
  '{symName} weggestreept als niet in de code.': '{symName} marked as not in the code.',
  '{symName} weer in het spel.': '{symName} back in play.',
  '{symName} staat al in deze rij: elk symbool één keer.': '{symName} is already in this row: use each symbol once.',
  'Hint: deze rij past bij elk antwoord tot nu toe. Probeer maar.': 'Hint: this row fits every clue so far. Give it a try.',
  'Vul eerst alle {len} plekken (nog {empty}).': 'Fill all {len} slots first ({empty} left).',
  '{exact} op de goede plek, {near} elders in de code': '{exact} in the right place, {near} elsewhere in the code',
  'zit elders in de code': 'elsewhere in the code',
  'Kraak de code in {n} pogingen. Elk symbool krijgt een teken: een stip op de goede plek, een ring als het elders in de code zit, vaag als het er niet in zit.': 'Crack the code in {n} tries. Each symbol gets a mark: a dot means the right place, a ring means elsewhere in the code, and faded means not in the code.',
  'Nog {left} {left|poging|pogingen}.': '{left} {left|try|tries} left.',
  'Poging {n} van {max}: klaar om te proberen.': 'Try {n} of {max}: ready to submit.',
  'Poging {n} van {max}.': 'Try {n} of {max}.',
  'Poging {v}': 'Try {v}',
  'Poging {v}, nu aan de beurt': 'Try {v}, current',
  'plek': 'slot',
  'De pogingen: {n} van de {max} gebruikt.': 'Your tries: {n} of {max} used.',
  '{symName}, weggestreept': '{symName}, crossed out',
  'Gekraakt in {n} {n|poging|pogingen}, in {time}.': 'Cracked in {n} {n|try|tries} ({time}).',
  'De kluis blijft dicht. De code was:': 'The vault stays shut. The code was:',
  'Gekraakt': 'Cracked',
  'Pogingen': 'Tries',
  'Niet gekraakt': 'Not cracked',
  'De code': 'The code',
  '{n} woorden. Tik een vakje en typ.': '{n} words. Tap a square and type.',
  '{size} {size|letter klopt|letters kloppen} niet (rood doorgestreept).': '{size} {size|letter is|letters are} wrong (struck through in red).',
  ', klopt niet': ', wrong',
  '{was} stukjes worden te klein op dit scherm: deze plaat in {level}.': '{was} pieces get too small on this screen: this picture in {level}.',
  'De plaat kon niet laden. Herlaad de pagina.': 'The picture could not load. Reload the page.',
  'Die foto staat niet meer op dit apparaat: dit is een plaat van ons.': 'That photo is no longer on this device: this is one of our pictures.',
  '{size} van {n} stukjes gelegd': '{size} of {n} pieces placed',
  'Tik zijn plek op de plaat.': 'Tap its place on the picture.',
  'Gepakt. Rij {v}, kolom {v2}. Pijltjes kiezen een plek, Enter legt het neer, Escape legt het terug.': 'Picked up. Row {v}, column {v2}. The arrows choose a place, Enter lays it there, Escape puts it back.',
  'Daar hoort dit stukje niet.': 'This piece does not go there.',
  'Op zijn plek. Nog {left}.': 'In place. {left} to go.',
  'Alle randstukjes liggen.': 'Every edge piece is in place.',
  'Alle randstukjes liggen al.': 'Every edge piece is already in place.',
  'Stukjes {v} van {pages}.': 'Pieces {v} of {pages}.',
  'Klaar: {n} stukjes in {time}.': 'Done: {n} pieces in {time}.',
  'Stukjes': 'Pieces',
  'De puzzel wordt gemaakt…': 'Building the puzzle…',
  'rij {r}, kolom {c}': 'row {r}, column {c}',
  'Rekenpuzzel, {cols} breed en {rows} hoog. Pijltjes verplaatsen, cijfers vullen in, N wisselt het potlood, spatie wisselt tussen rij en kolom.': 'Sum Grid, {cols} wide and {rows} high. Arrows move, digits fill in, N toggles the pencil, space switches between row and column.',
  'omlaag {d}': 'down {d}',
  'opzij {a}': 'across {a}',
  'Hint: op {where} hoort geen {was}.': 'Hint: {was} does not belong in {where}.',
  'Hint: op {where} staat een {to}.': 'Hint: {to} goes in {where}.',
  'Een cijfer staat twee keer in een rij of kolom (rood).': 'A digit is repeated in a row or column (red).',
  'Een rij is al {total}, meer dan {sum}.': 'A row already adds up to {total}, more than {sum}.',
  'Een kolom is al {total}, meer dan {sum}.': 'A column already adds up to {total}, more than {sum}.',
  'Een rij telt op tot {total}, niet {sum}.': 'A row adds up to {total}, not {sum}.',
  'Een kolom telt op tot {total}, niet {sum}.': 'A column adds up to {total}, not {sum}.',
  'opzij': 'across',
  'omlaag': 'down',
  'in {len}': 'in {len}',
  'kan niet met deze cijfers': 'impossible with these digits',
  'potlood': 'pencil',
  'Nog {left} {left|vakje|vakjes}.': '{left} {left|square|squares} to go.',
  'Schaak! Zet je koning veilig.': 'Check! Get your king to safety.',
  '{where}, {what}, slaan': '{where}, {what}, capture',
  '{n} genomen': '{n} captured',
  'Je staat schaak: dit stuk helpt niet.': 'You are in check: this piece has no legal moves.',
  'Dit stuk kan nu niet zetten.': 'This piece has no legal moves.',
  'Terug': 'Back',
  'Je pion is aan de overkant: kies een stuk.': 'Your pawn has reached the last rank: choose a piece to promote to.',
  'Schaakmat: de computer kan niets meer.': 'Checkmate: the computer has no way out.',
  'Schaakmat: je koning kan nergens heen.': 'Checkmate: your king has no way out.',
  'Pat: wie aan zet is kan niet zetten, maar staat niet schaak.': 'Stalemate: the side to move has no legal moves, but is not in check.',
  'Te weinig stukken om nog mat te zetten.': 'Insufficient material to checkmate.',
  '{v} zetten zonder slaan of pionzet.': '{v} moves without a capture or a pawn move.',
  'Buis {v} gekozen.': 'Tube {v} picked.',
  'Ongedaan.': 'Undone.',
  '{moves} {moves|zet|zetten}': '{moves} {moves|move|moves}',
  'Opgelost in {moves} {moves|zet|zetten}, {time}.': 'Solved in {moves} {moves|move|moves}, {time}.',
  'De plaat kon niet laden. Kies Cijfers of herlaad de pagina.': 'The picture could not load. Choose Numbers or reload the page.',
  'Die tegel staat niet in lijn met het lege vakje.': 'That tile is not in line with the empty place.',
  'Alles open voor {price}': 'Open everything for {price}',
  'Zie welke apps': 'See which apps',
  '{forgotten} andere apparaten zijn vergeten.': '{forgotten} other devices have been forgotten.',
  'De andere apparaten zijn vergeten.': 'The other devices have been forgotten.',
  'Deze code staat al op {limit} apparaten met Cortibo.': 'This code is already on {limit} devices with Cortibo.',
  'Betaal {price} bij Stripe.': 'Pay {price} via Stripe.',
  'Naar betalen ({price})': 'Go to payment ({price})',
  'Tik op "Naar betalen ({price})": je gaat naar Stripe.': 'Tap "Go to payment ({price})": this takes you to Stripe.',
  'Betaal {price} (bijvoorbeeld iDEAL of kaart) en vul je e-mailadres in.': 'Pay {price} (for example by card) and fill in your email address.',
  'Archief': 'Archive',
  'Meer': 'More',
  'Menu: niveau en nieuwe puzzel': 'Menu: level and new puzzle',
  'Menu': 'Menu',
  'Menu sluiten': 'Close the menu',
  'Gratis: zo vaak je wilt op {easy}. De andere niveaus horen bij de volledige versie.': 'Free: as often as you like at {easy}. The other levels come with the full version.',
  'Gratis: zo vaak je wilt een nieuwe puzzel op {easy}. Elk niveau en het archief horen bij de volledige versie.': 'Free: as many new puzzles as you like at {easy}. Every level and the archive come with the full version.',
  'Gratis: elke dag de puzzel van vandaag, en zo vaak je wilt een nieuwe puzzel op {easy}. Andere niveaus en het archief horen bij de volledige versie.': 'Free: today\'s puzzle every day, and as many new puzzles as you like at {easy}. Other levels and the archive come with the full version.',
  '{puzzleTitle} hoort bij de volledige versie.': '{puzzleTitle} comes with the full version.',
  '{n} sterren te plaatsen.': '{n} stars to place.',
  'rij {v}, kolom {v2}': 'row {v}, column {v2}',
  'Hint: op {where} hoort geen ster.': 'Hint: no star belongs at {where}.',
  'Hint: op {where} hoort geen kruisje.': 'Hint: no cross belongs at {where}.',
  'Hint: op {where} staat een ster.': 'Hint: a star goes at {where}.',
  'Nog {left} {left|ster|sterren}.': '{left} {left|star|stars} to go.',
  'ster': 'star',
  'kruisje': 'cross',
  'leeg, kan geen ster': 'empty, no star possible',
  'Nog {v} vakjes.': '{v} squares to go.',
  '{givens} cijfers gegeven. Tik een vakje en kies een cijfer.': '{givens} digits given. Tap a square and pick a digit.',
  'Dit cijfer staat vast. Kies een leeg vakje.': 'This digit is fixed. Pick an empty square.',
  'rij {rowOf}, kolom {colOf}': 'row {rowOf}, column {colOf}',
  'notities': 'notes',
  ', gegeven': ', given',
  ', botst': ', clashes',
  'Opgelost in {time}.': 'Solved in {time}.',
  'Trapjes, {n} bij {n}. Pijltjes verplaatsen, cijfers vullen in, N wisselt het potlood.': 'Steps, {n} by {n}. Arrows move, digits fill in, N toggles the pencil.',
  'kleiner dan': 'less than',
  'groter dan': 'greater than',
  'boven kleiner dan onder': 'top less than bottom',
  'boven groter dan onder': 'top greater than bottom',
  '{a} is niet kleiner dan {b}.': '{a} is not less than {b}.',
  '{a} is niet groter dan {b}.': '{a} is not greater than {b}.',
  'Raad het woord van {n} letters in {TRIES} beurten.': 'Guess the {n}-letter word in {TRIES} tries.',
  '{g} staat niet in de woordenlijst.': '{g} is not in the word list.',
  'Een woord van {n} letters, graag.': 'A {n}-letter word, please.',
  '{g}: {right} op de goede plek, {elsewhere} op een andere plek. Nog {left} {left|poging|pogingen}.': '{g}: {right} in the right place, {elsewhere} elsewhere. {left} {left|try|tries} left.',
  'Geraden in {n} {n|poging|pogingen}, in {time}.': 'Guessed in {n} {n|try|tries}, in {time}.',
  'Helaas: het woord was {answer}.': 'Bad luck: the word was {answer}.',
  'Geraden': 'Guessed',
  'Niet geraden': 'Not guessed',
  'Het woord': 'The word',
  'Thema': 'Theme (Dutch words)',
  '{size} van {size2} woorden gevonden.': '{size} of {size2} words found.',
  'Letterrooster van {rows} rijen en {cols} kolommen. Sleep van de eerste naar de laatste letter van een woord, of tik op beide. Met het toetsenbord: pijltjes, Enter op de eerste en op de laatste letter.': 'Letter grid, {rows} rows by {cols} columns. Drag from the first to the last letter of a word, or tap both. With the keyboard: arrows, Enter on the first and on the last letter.',
  '{v}, rij {v2}, kolom {v3}': '{v}, row {v2}, column {v3}',
  ' (gevonden)': ' (found)',
  'Begin bij {v}. Ga naar de laatste letter en druk weer op Enter.': 'Starting at {v}. Go to the last letter and press Enter again.',
  'Geen woord uit de lijst.': 'Not a word from the list.',
  '{v} had je al.': 'You already have {v}.',
  '{v}: {size} van {total} gevonden.': '{v}: {size} of {total} found.',
  'Opgelost in {time}. De oplossing: {v}.': 'Solved in {time}. Solution: {v}.',
  'Alle {n} woorden gevonden in {time}.': 'All {n} words found in {time}.',
  'Oplossing (getoond)': 'Solution (revealed)',
  'Alles gevonden': 'All found',
  'Alle woorden gevonden. De letters die over zijn vormen de oplossing.': 'All words found. The letters left over spell the solution.',
  'Dat is het nog niet. Lees de lichte letters van links naar rechts, rij voor rij.': 'Not quite. Read the highlighted letters left to right, row by row.',
  // the games of words in German, French and Spanish (26 Dec 2026)
  '{was} past niet op een telefoon: deze puzzel in {level}.': '{was} does not fit a phone: this puzzle in {level}.',
  'Oplossing, {n} letters, {w} {w|woord|woorden}': 'Solution, {n} letters, {w} {w|word|words}',
  'Poging {n}': 'Guess {n}',
  'Dit apparaat is 1 van {devices} (max {limit}).': 'This device is 1 of {devices} (max {limit}).',
  'Dit apparaat is 1 van {devices}.': 'This device is 1 of {devices}.',
  'Hint: {play}': 'Hint: {play}',
  'Een rij weg: +{points}.': 'Row cleared: +{points}.',
  '{rows} rijen tegelijk weg: +{points}.': '{rows} rows at once: +{points}.',
  'Hierna: vier kiezels, {mark}': 'Next: four pebbles, {mark}',
  'Stukje {n} van {total}, rand': 'Piece {n} of {total}, edge',
  'Stukje {n} van {total}': 'Piece {n} of {total}',
  'Rij {row}, kolom {col}, bezet': 'Row {row}, column {col}, taken',
  'Rij {row}, kolom {col}': 'Row {row}, column {col}',
  '{dir}: {sum} in {len} vakjes: {sets}': '{dir}: {sum} in {len} squares: {sets}',
  'of': 'or',
  'Hint: {move}, van {from} naar {to}.': 'Hint: {move}, from {from} to {to}.',
  'Eén laagje {what} naar buis {tube}.': 'One layer of {what} to tube {tube}.',
  '{n} laagjes {what} naar buis {tube}.': '{n} layers of {what} to tube {tube}.',
  'van onder naar boven {list}': 'bottom to top {list}',
  'Buis {tube}: {what}, klaar': 'Tube {tube}: {what}, done',
  'Buis {tube}: {what}': 'Tube {tube}: {what}',
  'Tegel {tile}, rij {row}, kolom {col}, schuift {dir}': 'Tile {tile}, row {row}, column {col}, slides {dir}',
  'Tegel {tile}, rij {row}, kolom {col}': 'Tile {tile}, row {row}, column {col}',
  'Tegel {tile} en {others} {others|andere|andere} {dir}.': 'Tile {tile} and {others} {others|other|others} {dir}.',
  'Tegel {tile} {dir}.': 'Tile {tile} {dir}.',
  'Eén keer {price}: elk niveau en het archief, in elk spel.': '{price} once: every level and the archive, in every game.',
  'Eén keer betalen: elk niveau en het archief, in elk spel.': 'Pay once: every level and the archive, in every game.',
  'Eén keer {price} opent onbeperkt nieuwe puzzels op elk niveau en het archief.': 'Paying {price} once unlocks unlimited new puzzles at every level and the archive.',
  'Eén keer betalen opent onbeperkt nieuwe puzzels op elk niveau en het archief.': 'Paying once unlocks unlimited new puzzles at every level and the archive.',
  'Eén keer {price}, voor altijd: onbeperkt nieuwe puzzels op elk niveau en alle dagen uit het archief, in elk spel. Geen account, geen reclame.': '{price} once, for good: unlimited new puzzles at every level and every day of the archive, in every game. No account, no ads.',
  'Eén keer betalen, voor altijd: onbeperkt nieuwe puzzels op elk niveau en alle dagen uit het archief, in elk spel. Geen account, geen reclame.': 'Pay once, for good: unlimited new puzzles at every level and every day of the archive, in every game. No account, no ads.',
  '{n} {n|ster|sterren} te veel.': '{n} {n|star|stars} too many.',
  'rij {row}, kolom {col}, kleur {colour}: {what}': 'row {row}, column {col}, colour {colour}: {what}',
  'Naar {dir} schuift niets.': 'Nothing slides {dir}.',
  'rij {row}, kolom {col}: {v}': 'row {row}, column {col}: {v}',
  // ---------- Kijken (flags schijn, patroonraam, draaiblok; Mark, mail 29 Dec 2026) ----------
  'Kijken': 'Seeing',
  'Klok': 'Clock',
  'Klok aan': 'Clock on',
  'Klok uit': 'Clock off',
  'Voortgang': 'Progress',
  'Voortgang aan (alleen op dit toestel)': 'Progress on (this device only)',
  'Voortgang uit': 'Progress off',
  // ---- schijn (schijn-app.js, klassiek/schijn/) ----
  'Schijn': 'Illusion',
  'Schijn · Cortibo': 'Illusion · Cortibo',
  'Schijn heeft JavaScript nodig.': 'Illusion needs JavaScript.',
  'Klassieke gezichtsbedrog-figuren: welke lijn is langer, welke cirkel groter? Kijk, kies, en zie hoe het echt zit.': 'Classic optical illusions: which line is longer, which circle bigger? Look, choose, and see how it really is.',
  'Soort ronde': 'Kind of round',
  'Schuif': 'Slide',
  'Pas aan tot ze gelijk lijken': 'Adjust until they look equal',
  'Kies: kijk en kies een antwoord': 'Choose: look and pick an answer',
  'Schuif: zet ze gelijk zoals jij ze ziet': 'Slide: make them equal as you see them',
  'Welke lijn is langer?': 'Which line is longer?',
  'Welke middelste cirkel is groter?': 'Which middle circle is bigger?',
  'Welk grijs vlakje is lichter?': 'Which grey patch is lighter?',
  'Lopen de grijze voegen evenwijdig?': 'Do the grey lines run parallel?',
  'Schuif tot de onderste lijn even lang lijkt.': 'Slide until the lower line looks just as long.',
  'Schuif tot de rechter cirkel even groot lijkt.': 'Slide until the right circle looks just as big.',
  'Schuif tot het rechter vlakje even licht lijkt.': 'Slide until the right patch looks just as light.',
  'De bovenste': 'The top one',
  'De onderste': 'The bottom one',
  'De linker': 'The left one',
  'De rechter': 'The right one',
  'Ja, evenwijdig': 'Yes, parallel',
  'Nee, scheef': 'No, slanted',
  'Ja': 'Yes',
  'Nee': 'No',
  'Even groot': 'Same size',
  'Even licht': 'Equally light',
  'Even lang': 'Same length',
  'Twee liggende lijnen onder elkaar: de bovenste met open vorkjes aan de uiteinden, de onderste met pijlpunten aan de uiteinden.': 'Two horizontal lines, one above the other: the top one with open forks at its ends, the bottom one with arrowheads at its ends.',
  'Twee liggende lijnen onder elkaar: de bovenste met pijlpunten aan de uiteinden, de onderste met open vorkjes aan de uiteinden.': 'Two horizontal lines, one above the other: the top one with arrowheads at its ends, the bottom one with open forks at its ends.',
  'Twee schuine lijnen lopen naar boven naar elkaar toe, als rails. Daartussen twee liggende lijnen: een hoog, een laag.': 'Two slanted lines run towards each other at the top, like rails. Between them two horizontal lines: one high, one low.',
  'Twee cirkels naast elkaar: de linker in een kring van grote cirkels, de rechter in een kring van kleine.': 'Two circles side by side: the left one in a ring of large circles, the right one in a ring of small ones.',
  'Twee cirkels naast elkaar: de linker in een kring van kleine cirkels, de rechter in een kring van grote.': 'Two circles side by side: the left one in a ring of small circles, the right one in a ring of large ones.',
  'Twee grijze vlakjes naast elkaar: het linker op een donkere achtergrond, het rechter op een lichte.': 'Two grey patches side by side: the left one on a dark background, the right one on a light one.',
  'Twee grijze vlakjes naast elkaar: het linker op een lichte achtergrond, het rechter op een donkere.': 'Two grey patches side by side: the left one on a light background, the right one on a dark one.',
  'Een muur van donkere en lichte stenen in rijen, elke rij een stukje verschoven, met grijze voegen ertussen.': 'A wall of dark and light bricks in rows, each row shifted a little, with grey lines of mortar between them.',
  'Nu zonder de omgeving, naast elkaar.': 'Now without their surroundings, side by side.',
  'De Müller-Lyer-illusie (1889): pijlpunten laten een lijn korter lijken, open vorkjes langer.': 'The Müller-Lyer illusion (1889): arrowheads make a line look shorter, open forks make it look longer.',
  'De Ponzo-illusie (1911): tussen lijnen die naar elkaar toe lopen, lijkt de lijn dicht bij waar ze samenkomen langer.': 'The Ponzo illusion (1911): between lines that run towards each other, the line near where they meet looks longer.',
  'De Ebbinghaus-illusie: tussen grote cirkels lijkt een cirkel kleiner, tussen kleine cirkels groter.': 'The Ebbinghaus illusion: among large circles a circle looks smaller, among small circles larger.',
  'Gelijktijdig contrast: op een donkere achtergrond lijkt grijs lichter, op een lichte achtergrond donkerder.': 'Simultaneous contrast: on a dark background grey looks lighter, on a light background darker.',
  'De cafémuur-illusie (Gregory en Heard, 1979): verschoven stenen laten rechte voegen scheef lijken.': 'The café wall illusion (Gregory and Heard, 1979): shifted bricks make straight mortar lines look slanted.',
  'De voegen liepen precies evenwijdig.': 'The lines ran exactly parallel.',
  'De voegen liepen echt scheef: de schuinste {a} graden.': 'The lines really were slanted: the steepest by {a} degrees.',
  'Ze waren precies even groot.': 'They were exactly the same size.',
  'Ze waren precies even licht.': 'They were exactly as light as each other.',
  'Ze waren precies even lang.': 'They were exactly the same length.',
  'De linker cirkel was {p}% groter in doorsnede.': 'The left circle was {p}% bigger across.',
  'De rechter cirkel was {p}% groter in doorsnede.': 'The right circle was {p}% bigger across.',
  'Het linker vlakje was {p} punten lichter, op een schaal van zwart (0) tot wit (100).': 'The left patch was {p} points lighter, on a scale from black (0) to white (100).',
  'Het rechter vlakje was {p} punten lichter, op een schaal van zwart (0) tot wit (100).': 'The right patch was {p} points lighter, on a scale from black (0) to white (100).',
  'De bovenste lijn was {p}% langer.': 'The top line was {p}% longer.',
  'De onderste lijn was {p}% langer.': 'The bottom line was {p}% longer.',
  'Jij zette ze precies gelijk: de illusie hield jou niet voor de gek.': 'You set them exactly equal: the illusion did not fool you.',
  'Jij zette de rechter cirkel {p}% groter in doorsnede.': 'You set the right circle {p}% bigger across.',
  'Jij zette de rechter cirkel {p}% kleiner in doorsnede.': 'You set the right circle {p}% smaller across.',
  'Jij zette het rechter vlakje {p} punten lichter (van 0 tot 100).': 'You set the right patch {p} points lighter (on 0 to 100).',
  'Jij zette het rechter vlakje {p} punten donkerder (van 0 tot 100).': 'You set the right patch {p} points darker (on 0 to 100).',
  'Jij zette de onderste lijn {p}% langer.': 'You set the bottom line {p}% longer.',
  'Jij zette de onderste lijn {p}% korter.': 'You set the bottom line {p}% shorter.',
  'Zo sterk werkte de illusie bij jou.': 'That is how strongly the illusion worked on you.',
  'Dat is de andere kant op dan de illusie werkt.': 'That is the opposite way to how the illusion works.',
  '{p} punten': '{p} points',
  'Vorige keer: {p} punten.': 'Last time: {p} points.',
  'Contrast': 'Contrast',
  'Cafémuur': 'Café wall',
  'Vraag {n} van {all}': 'Question {n} of {all}',
  'Kleiner': 'Smaller',
  'Groter': 'Bigger',
  'Donkerder': 'Darker',
  'Lichter': 'Lighter',
  'Korter': 'Shorter',
  'Langer': 'Longer',
  'Zo zag jij het.': 'This is how you saw it.',
  'Vorige keer: {p}%.': 'Last time: {p}%.',
  '{right} van {all}': '{right} of {all}',
  'Op dit niveau': 'At this level',
  'Jouw instellingen': 'Your settings',
  'precies gelijk': 'exactly equal',
  'Hoe ver jij van gelijk zat, gemiddeld per figuur: + met de illusie mee, − ertegenin. Alleen op dit toestel bewaard.': 'How far you were from equal, on average per figure: + with the illusion, − against it. Kept on this device only.',
  'Schuif eerst tot ze voor jou gelijk lijken, dan Klaar.': 'First slide until they look equal to you, then Done.',
  'Nu zijn de stenen vervaagd en liggen rechte lijnen op de voegen.': 'Now the bricks are faded and straight lines lie on the mortar.',
  'Klok en voortgang': 'Clock and progress',
  'Klassieke figuren uit het onderzoek naar waarneming: Müller-Lyer (1889), Ponzo (1911), Ebbinghaus (Titchener, 1901), de cafémuur (Gregory en Heard, 1979) en gelijktijdig contrast. Eigen tekeningen.': 'Classic figures from research on perception: Müller-Lyer (1889), Ponzo (1911), Ebbinghaus (Titchener, 1901), the café wall (Gregory and Heard, 1979) and simultaneous contrast. Our own drawings.',
  // ---- end schijn ----
  // ---- patroonraam (patroonraam-app.js, klassiek/patroonraam/) ----
  'Patroonraam': 'Patterns',
  'Patroonraam · Cortibo': 'Patterns · Cortibo',
  'Patroonraam heeft JavaScript nodig.': 'Patterns needs JavaScript.',
  'Een raam van negen vakken: elke rij volgt dezelfde regels. Welk vak hoort op het vraagteken?': 'A window of nine squares: every row follows the same rules. Which square belongs where the question mark is?',
  'Het raam: drie rijen van drie vakken': 'The window: three rows of three squares',
  'Welk vak hoort op het vraagteken?': 'Which square belongs at the question mark?',
  'Zoek de regels per rij en kies het vak dat past.': 'Find the rules in each row and pick the square that fits.',
  'Volgende puzzel': 'Next puzzle',
  '{n} {n|cirkel|cirkels}': '{n} {n|circle|circles}',
  '{n} {n|vierkant|vierkanten}': '{n} {n|square|squares}',
  '{n} {n|driehoek|driehoeken}': '{n} {n|triangle|triangles}',
  '{n} {n|ster|sterren}': '{n} {n|star|stars}',
  '{n} {n|kruis|kruisen}': '{n} {n|cross|crosses}',
  '{n} {n|pijl|pijlen}': '{n} {n|arrow|arrows}',
  '{n} {n|druppel|druppels}': '{n} {n|drop|drops}',
  '{n} {n|halve cirkel|halve cirkels}': '{n} {n|half circle|half circles}',
  'een cirkel': 'a circle',
  'een vierkant': 'a square',
  'een driehoek': 'a triangle',
  'een ster': 'a star',
  'een kruis': 'a cross',
  'een pijl': 'an arrow',
  'een druppel': 'a drop',
  'een halve cirkel': 'a half circle',
  'geel': 'yellow',
  'oranje': 'orange',
  'blauw': 'blue',
  '{n|wijst|wijzen} omhoog': '{n|points|point} up',
  '{n|wijst|wijzen} naar rechts': '{n|points|point} right',
  '{n|wijst|wijzen} omlaag': '{n|points|point} down',
  '{n|wijst|wijzen} naar links': '{n|points|point} left',
  'omhoog': 'up',
  'naar rechts': 'right',
  'naar links': 'left',
  '{what}, {colour}': '{what}, {colour}',
  '{what}, {colour}, {dir}': '{what}, {colour}, {dir}',
  '{a}, {b} en {c}': '{a}, {b} and {c}',
  'rij {r}, vak {c}: {what}': 'row {r}, square {c}: {what}',
  'rij 3, vak 3: leeg, het vraagteken': 'row 3, square 3: empty, the question mark',
  '{l}: {what}': '{l}: {what}',
  'Vorm: in elke rij één vorm, per rij een andere.': 'Shape: one shape in each row, a different one in every row.',
  'Vorm: elke rij heeft {list}, elk één keer.': 'Shape: every row has {list}, each once.',
  'Kleur: in elke rij één kleur, per rij een andere.': 'Colour: one colour in each row, a different one in every row.',
  'Kleur: elke rij heeft {list}, elk één keer.': 'Colour: every row has {list}, each once.',
  'Aantal: in elke rij hetzelfde aantal, per rij een ander.': 'Number: the same number in each row, a different one in every row.',
  'Aantal: elke rij heeft {list}, elk één keer.': 'Number: every row has {list}, each once.',
  'Aantal: in elke rij komt er telkens één bij.': 'Number: in every row, one more each time.',
  'Aantal: in elke rij gaat er telkens één af.': 'Number: in every row, one fewer each time.',
  'Richting: in elke rij wijst alles dezelfde kant op, per rij een andere.': 'Direction: everything in a row points the same way, a different way in every row.',
  'Richting: in elke rij wijst één vak {a}, één {b} en één {c}.': 'Direction: in every row one square points {a}, one {b} and one {c}.',
  'Richting: in elke rij draait elk vak een kwartslag verder, met de klok mee.': 'Direction: in every row each square turns a quarter further, clockwise.',
  'Richting: in elke rij draait elk vak een kwartslag verder, tegen de klok in.': 'Direction: in every row each square turns a quarter further, anticlockwise.',
  'Druk op Enter om {l} te kiezen.': 'Press Enter to choose {l}.',
  'Klik {l} nog eens, of druk op Enter.': 'Click {l} again, or press Enter.',
  'Al het andere blijft overal gelijk.': 'Everything else stays the same everywhere.',
  'Deze puzzel had één regel.': 'This puzzle had one rule.',
  'Deze puzzel had {n} regels tegelijk.': 'This puzzle had {n} rules at once.',
  'Hint: kijk naar de vorm.': 'Hint: look at the shape.',
  'Hint: kijk naar het aantal.': 'Hint: look at the number.',
  'Hint: kijk naar de richting.': 'Hint: look at the direction.',
  'Hint: kijk naar de kleur.': 'Hint: look at the colour.',
  'Klok en voortgang': 'Clock and progress',
  'Matrixpuzzels met rijregels, zoals in het onderzoek naar redeneren (de regels volgens Carpenter, Just en Shell, 1990). Eigen generator, geen bestaande opgaven.': 'Matrix puzzles with row rules, as in research on reasoning (the rules after Carpenter, Just and Shell, 1990). Our own generator, no existing items.',
  'Op dit niveau: {right} van {all} goed · langste reeks {best}.': 'At this level: {right} of {all} right · longest run {best}.',
  // ---- end patroonraam ----
  // ---- draaiblok (draaiblok-app.js, klassiek/draaiblok/) ----
  'Draaiblok': 'Turnblock',
  'Draaiblok · Cortibo': 'Turnblock · Cortibo',
  'Draaiblok heeft JavaScript nodig.': 'Turnblock needs JavaScript.',
  'Twee figuren van blokjes: is de tweede dezelfde, alleen gedraaid, of zijn spiegelbeeld?': 'Two figures made of blocks: is the second the same, just turned, or its mirror image?',
  'Twee figuren van blokjes. Is de tweede dezelfde figuur, alleen gedraaid, of is hij gespiegeld?': 'Two figures made of blocks. Is the second the same figure, just turned, or is it mirrored?',
  'draaibare figuur': 'figure you can turn',
  'Mentale rotatie, zoals in het onderzoek van Shepard en Metzler (1971). Eigen figuren.': 'Mental rotation, as in the research of Shepard and Metzler (1971). Our own figures.',
  'Het voorbeeld': 'The example',
  'Voorbeeld': 'Example',
  'De gedraaide figuur': 'The turned figure',
  'Gedraaid': 'Turned',
  'Dezelfde figuur, alleen gedraaid? Of gespiegeld?': 'The same figure, just turned? Or mirrored?',
  'Zelfde': 'Same',
  'Gespiegeld': 'Mirrored',
  'Terugzetten': 'Reset',
  'Volgende': 'Next',
  'Uitslag': 'Result',
  'Dezelfde': 'The same',
  'Spiegelbeeld': 'Mirror image',
  'Het voorbeeld: een figuur van {n} blokjes.': 'The example: a figure of {n} blocks.',
  'Figuur {i} van {n}': 'Figure {i} of {n}',
  'Sleep de tweede figuur, of gebruik de pijltjes, om hem zelf te draaien.': 'Drag the second figure, or use the arrow keys, to turn it yourself.',
  'Figuren bekijken': 'Look at the figures',
  'Figuren in deze reeks': 'Figures in this series',
  '{what}. Sleep de figuur, of gebruik de pijltjes, om hem zelf te draaien.': '{what}. Drag the figure, or use the arrow keys, to turn it yourself.',
  'Dezelfde figuur': 'The same figure',
  'Het spiegelbeeld': 'The mirror image',
  'Een figuur van {n} blokjes, gedraaid. Is het dezelfde als het voorbeeld, of het spiegelbeeld?': 'A figure of {n} blocks, turned. Is it the same as the example, or its mirror image?',
  '{i}: goed': '{i}: right',
  '{i}: fout': '{i}: wrong',
  '{i}: nu': '{i}: now',
  'Het was dezelfde figuur, {deg}° gedraaid.': 'It was the same figure, turned {deg}°.',
  'Het was het spiegelbeeld, {deg}° gedraaid: geen draaiing maakt er het voorbeeld van.': 'It was the mirror image, turned {deg}°: no turn makes it the example.',
  'Net niet.': 'Not quite.',
  'Alles goed, ook de grootste draaiing: {deg}°.': 'All right, even the biggest turn: {deg}°.',
  'Gemist bij {wrong}.': 'Missed at {wrong}.',
  'Goed bij {right}; gemist bij {wrong}.': 'Right at {right}; missed at {wrong}.',
  'Goed': 'Right',
  '{n} van {all}': '{n} of {all}',
  'Reeks klaar': 'Series done',
  'Op dit niveau (dit toestel): {right} van {all} goed.': 'At this level (this device): {right} of {all} right.',
  // ---- end draaiblok ----
  // ---------- Onthouden and Reeksen (flags lichtspoor, reeksen; Mark, mail 29 Dec 2026, the second slice) ----------
  'Onthouden': 'Memory',
  // ---- lichtspoor (lichtspoor-app.js, klassiek/lichtspoor/) ----
  'Lichtspoor': 'Light Trail',
  'Lichtspoor · Cortibo': 'Light Trail · Cortibo',
  'Lichtspoor heeft JavaScript nodig.': 'Light Trail needs JavaScript.',
  'Vakjes lichten rustig één voor één op. Tik ze na in dezelfde volgorde, of achterstevoren.': 'Tiles light up calmly one by one. Tap them again in the same order, or backwards.',
  'Volgorde': 'Order',
  'Vooruit': 'Forwards',
  'Achterstevoren': 'Backwards',
  'Het bord': 'The board',
  'Wis': 'Undo',
  'Start': 'Start',
  'Kijk…': 'Watch…',
  'Kijk goed…': 'Watch closely…',
  'Vooruit: tik in dezelfde volgorde': 'Forwards: tap in the same order',
  'Achterstevoren: tik van de laatste naar de eerste': 'Backwards: tap from the last to the first',
  'vooruit': 'forwards',
  'achterstevoren': 'backwards',
  'vakje {n}': 'tile {n}',
  'vakje {n}, getikt als {k}': 'tile {n}, tapped as {k}',
  'vakje {n}: nummer {k} in de goede volgorde': 'tile {n}: number {k} in the right order',
  'vakje {n}: hoorde niet bij het spoor': 'tile {n}: not part of the trail',
  '{n} vakjes · {order}': '{n} tiles · {order}',
  '{n} vakjes · {order} · tweede kans': '{n} tiles · {order} · second try',
  '{n} vakjes lichten één voor één op. Druk op Start en kijk goed.': '{n} tiles light up one by one. Press Start and watch closely.',
  'Nog een kans met {n} vakjes. Druk op Start en kijk goed.': 'One more try with {n} tiles. Press Start and watch closely.',
  'Het spoor werd onderbroken. Druk op Start om het opnieuw te zien.': 'The trail was interrupted. Press Start to see it again.',
  'Tik de {n} vakjes na, in dezelfde volgorde.': 'Tap the {n} tiles in the same order.',
  'Tik de {n} vakjes achterstevoren na: de laatste eerst.': 'Tap the {n} tiles backwards: the last one first.',
  'Elk vakje komt maar één keer voor. Wis haalt de laatste tik weg.': 'Each tile comes only once. Undo takes the last tap back.',
  '{k} van {n} getikt.': '{k} of {n} tapped.',
  'Alle {n} getikt. Druk op Klaar, of Wis.': 'All {n} tapped. Press Done, or Undo.',
  'Goed! Nu {n} vakjes.': 'Right! Now {n} tiles.',
  'Goed! Dat was het langste spoor: {n} vakjes.': 'Right! That was the longest trail: {n} tiles.',
  'Net niet. De nummers tonen de goede volgorde. Nog een kans met {n} vakjes.': 'Not quite. The numbers show the right order. One more try with {n} tiles.',
  'Net niet. De nummers tonen de goede volgorde. De ronde is klaar.': 'Not quite. The numbers show the right order. The round is over.',
  'Ronde klaar': 'Round over',
  'Langste spoor': 'Longest trail',
  'Langste op dit toestel': 'Longest on this device',
  '{n} {n|vakje|vakjes}': '{n} {n|tile|tiles}',
  'Pogingen goed': 'Tries right',
  'Je tikte een spoor van {n} vakjes na.': 'You tapped back a trail of {n} tiles.',
  'Je tikte een spoor van {n} vakjes achterstevoren na.': 'You tapped back a trail of {n} tiles backwards.',
  'Alles goed, tot het langste spoor van {n} vakjes.': 'All right, up to the longest trail of {n} tiles.',
  'Deze ronde nog geen spoor goed. De volgende begint weer kort.': 'No trail right this round. The next one starts short again.',
  'Je langste spoor op dit niveau, vooruit (dit toestel): {n}.': 'Your longest trail at this level, forwards (this device): {n}.',
  'Je langste spoor op dit niveau, achterstevoren (dit toestel): {n}.': 'Your longest trail at this level, backwards (this device): {n}.',
  'Blokjes nawijzen, naar de Corsi-taak (Corsi, 1972; Kessels e.a., 2000); achterstevoren naar Kessels e.a. (2008). Eigen borden.': 'Tapping blocks back, after the Corsi task (Corsi, 1972; Kessels et al., 2000); backwards after Kessels et al. (2008). Our own boards.',
  // ---- end lichtspoor ----
  // ---- reeksen (reeksen-app.js, klassiek/reeksen/) ----
  'Reeksen': 'Sequences',
  'Reeksen · Cortibo': 'Sequences · Cortibo',
  'Reeksen heeft JavaScript nodig.': 'Sequences needs JavaScript.',
  'Een reeks getallen of figuren volgt één regel. Wat komt er hierna?': 'A series of numbers or figures follows one rule. What comes next?',
  'De reeks': 'The series',
  'Wat komt er op het vraagteken?': 'What goes where the question mark is?',
  'Volgende reeks': 'Next series',
  'Reeksen aanvullen, zoals in het onderzoek naar regels in reeksen (Simon en Kotovsky, 1963; Holzman, Pellegrino en Glaser, 1983). Eigen generator, geen bestaande opgaven.': 'Completing series, as in the research on rules in series (Simon and Kotovsky, 1963; Holzman, Pellegrino and Glaser, 1983). Our own generator, no existing items.',
  'naar rechtsboven': 'up and to the right',
  'naar rechtsonder': 'down and to the right',
  'naar linksonder': 'down and to the left',
  'naar linksboven': 'up and to the left',
  'pijl {dir}, {n} {n|stip|stippen}': 'arrow {dir}, {n} {n|dot|dots}',
  'een achtste slag met de klok mee': 'an eighth turn clockwise',
  'een kwartslag met de klok mee': 'a quarter turn clockwise',
  'drie achtste slag met de klok mee': 'three eighths of a turn clockwise',
  'een achtste slag tegen de klok in': 'an eighth turn anticlockwise',
  'een kwartslag tegen de klok in': 'a quarter turn anticlockwise',
  'drie achtste slag tegen de klok in': 'three eighths of a turn anticlockwise',
  'Telkens {op}.': 'Each time {op}.',
  'Telkens gedeeld door {k}.': 'Each time divided by {k}.',
  'Om en om {a} en {b}.': 'In turn {a} and {b}.',
  'Het verschil wordt telkens {dd} groter: {list}, …': 'The step grows by {dd} each time: {list}, …',
  'telkens {op}': 'each time {op}',
  'Twee reeksen door elkaar: op plek 1, 3, 5 … {a}; op plek 2, 4, 6 … {b}.': 'Two series woven together: in places 1, 3, 5 … {a}; in places 2, 4, 6 … {b}.',
  'De pijl wijst steeds dezelfde kant op.': 'The arrow always points the same way.',
  'De pijl draait telkens {turn}.': 'The arrow turns {turn} each time.',
  'De pijl draait om en om {a} en {b}.': 'The arrow turns in turn {a} and {b}.',
  'wijst de pijl steeds dezelfde kant op': 'the arrow always points the same way',
  'draait de pijl telkens {turn}': 'the arrow turns {turn} each time',
  'Het aantal stippen blijft gelijk.': 'The number of dots stays the same.',
  'Telkens één stip erbij.': 'One dot more each time.',
  'Telkens één stip eraf.': 'One dot fewer each time.',
  'De stippen: om en om {a} en {b}.': 'The dots: in turn {a} and {b}.',
  '{a} × {b} = {c}': '{a} × {b} = {c}',
  '{a} : {b} = {c}': '{a} ÷ {b} = {c}',
  '{a} − {b} = {c}': '{a} − {b} = {c}',
  '{a} + {b} = {c}': '{a} + {b} = {c}',
  'Twee plekken terug stond {from}: {sum}': 'Two places back was {from}: {sum}',
  'Deze reeks had twee regels door elkaar.': 'This series had two rules woven together.',
  'Deze reeks had twee stappen om en om.': 'This series had two steps in turn.',
  'Deze reeks had één regel.': 'This series had one rule.',
  'Pijl en stippen hadden elk hun eigen regel.': 'The arrow and the dots each had a rule of their own.',
  'Zoek de regel en kies het getal dat hierna komt.': 'Find the rule and choose the number that comes next.',
  'Zoek de regel en kies de figuur die hierna komt.': 'Find the rule and choose the figure that comes next.',
  'plek {i}: {what}': 'place {i}: {what}',
  '{l}: het getal {what}': '{l}: the number {what}',
  'plek {i}: het vraagteken': 'place {i}: the question mark',
  'Stappen: {list}': 'Steps: {list}',
  'Hint: kijk naar de pijl.': 'Hint: look at the arrow.',
  'Hint: kijk naar de stippen.': 'Hint: look at the dots.',
  'Op dit niveau: {right} van {all} goed · het vaakst op rij goed: {best}.': 'At this level: {right} of {all} right · most right in a row: {best}.',
  'De pijl volgde twee regels door elkaar, de stippen nog een derde.': 'The arrow followed two rules woven together, the dots a third.',
  'De pijl draaide twee stappen om en om, de stippen hadden een eigen regel.': 'The arrow turned two steps in turn, the dots had a rule of their own.',
  'Hint: kijk naar elk tweede getal (plek 1, 3, 5 … en plek 2, 4, 6 …).': 'Hint: look at every second number (places 1, 3, 5 … and places 2, 4, 6 …).',
  'Hint: kijk naar de stappen ertussen.': 'Hint: look at the steps in between.',
  'Hint: kijk naar de pijl én naar de stippen, elk apart.': 'Hint: look at the arrow and at the dots, each on its own.',
  // ---- end reeksen ----
  // ---- tegelberg, shown as Mahjong (tegelberg-app.js, klassiek/tegelberg/) ----
  'Mahjong': 'Mahjong',
  'Mahjong · Cortibo': 'Mahjong · Cortibo',
  'Mahjong heeft JavaScript nodig.': 'Mahjong needs JavaScript.',
  'Een berg stenen in lagen: haal steeds twee gelijke vrije stenen weg tot de berg leeg is.': 'A pile of tiles in layers: keep taking away two matching free tiles until the pile is gone.',
  'De berg stenen. Alleen vrije stenen kun je kiezen; de pijltjes gaan naar de volgende vrije steen.': 'The pile of tiles. Only free tiles can be picked; the arrow keys go to the next free tile.',
  'Schud': 'Shuffle',
  'Tik twee gelijke vrije stenen.': 'Tap two matching free tiles.',
  '{n} {n|steen|stenen}': '{n} {n|tile|tiles}',
  '{n|steen|stenen}': '{n|tile|tiles}',
  '{n} {n|stip|stippen}': '{n} {n|dot|dots}',
  '{n} {n|stokje|stokjes}': '{n} {n|stick|sticks}',
  'cijfer {n}': 'numeral {n}',
  'pijl naar het noorden': 'arrow to the north',
  'pijl naar het oosten': 'arrow to the east',
  'pijl naar het zuiden': 'arrow to the south',
  'pijl naar het westen': 'arrow to the west',
  'zon': 'sun',
  'blad': 'leaf',
  'raam': 'frame',
  'maan': 'moon',
  'Die steen ligt nog vast: er ligt iets op, of hij zit links en rechts klem.': 'That tile is still held: something lies on it, or it is shut in on both sides.',
  'Die twee zijn niet gelijk. Nu gekozen: {face}.': 'Those two do not match. Now picked: {face}.',
  'Gekozen: {face}.': 'Picked: {face}.',
  'Weg: twee keer {face}.': 'Gone: two of {face}.',
  'Geen vrij paar meer. Schud de stenen, of maak een zet ongedaan.': 'No free pair left. Shuffle the tiles, or undo a move.',
  'Geschud: zo kan de berg weer leeg.': 'Shuffled: now the pile can be cleared again.',
  '{n} {n|paar|paren} teruggelegd en geschud: zo kan de berg weer leeg.': '{n} {n|pair|pairs} put back and shuffled: now the pile can be cleared again.',
  'Schudden lukt hier niet. Maak een zet ongedaan.': 'Shuffling cannot help here. Undo a move.',
  'Hint: twee keer {face}.': 'Hint: two of {face}.',
  'Dit paar mag weg, maar zo wordt de berg niet leeg. Schud, of maak zetten ongedaan.': 'This pair may go, but this way the pile will not clear. Shuffle, or undo moves.',
  'Opgelost: de berg is leeg.': 'Solved: the pile is gone.',
  'Op dit niveau: {all} opgelost, {right} zonder hint of schudden.': 'At this level: {all} solved, {right} without a hint or a shuffle.',
  'Paren': 'Pairs',
  'Geschud': 'Shuffled',
  '{face}, vrij, rij {r}, kolom {c}': '{face}, free, row {r}, column {c}',
  '{face}, ligt vast, rij {r}, kolom {c}': '{face}, held, row {r}, column {c}',
  'Hint: twee keer {face} (niet verder doorgerekend).': 'Hint: two of {face} (not worked out further).',
  ', laag {z}': ', layer {z}',
  // ---- end tegelberg ----
  // ---- groei (flag groei, issue #130) ----
  'Uit': 'Off',
  'Aan': 'On',
  'Bekijk je groei': 'See your growth',
  'Groei': 'Growth',
  'Groei · Cortibo': 'Growth · Cortibo',
  'Terug naar Instellingen': 'Back to Settings',
  'Over Groei': 'About Growth',
  'Je eigen verloop per spel, dag na dag: hoeveel goed, hoe snel (alleen met de klok aan) en op welk niveau.': 'Your own course per game, day by day: how many right, how fast (only with the clock on) and at which level.',
  'Alleen op dit toestel, nooit verstuurd. Geen score, geen norm en geen vergelijking met anderen: alleen jij, door de tijd. Beter worden in een puzzel zegt iets over die puzzel.': 'On this device only, never sent. No score, no norm and no comparison with others: only you, over time. Getting better at a puzzle says something about that puzzle.',
  'Voortgang staat uit': 'Progress is off',
  'Zet Voortgang aan in Instellingen. Daarna houden de spellen hier je eigen verloop bij.': 'Turn Progress on in Settings. From then on the games keep your own course here.',
  'Naar Instellingen': 'To Settings',
  'Wis mijn voortgang': 'Clear my progress',
  'Wist op dit toestel alles wat de spellen voor Voortgang bewaren: de tellingen, je langste sporen, je laatste instellingen bij Schijn en dit verloop. Voortgang blijft aan.': 'Clears everything the games keep for Progress on this device: the tallies, your longest trails, your last settings in Illusion and this course. Progress stays on.',
  'Alles wissen? Dit kan niet terug.': 'Clear everything? This cannot be undone.',
  'Ja, wis alles': 'Yes, clear everything',
  'Groei heeft JavaScript nodig.': 'Growth needs JavaScript.',
  '{level}, achterstevoren': '{level}, backwards',
  'Langste spoor: {n} {n|vakje|vakjes} · {r} van {all} pogingen goed': 'Longest trail: {n} {n|tile|tiles} · {r} of {all} tries right',
  '{r} van {all} zonder hulp opgelost': '{r} of {all} solved without help',
  '{r} van {all} goed': '{r} of {all} right',
  '{n} {n|speeldag|speeldagen} op dit niveau.': '{n} {n|day|days} played at this level.',
  '{day}: {what}.': '{day}: {what}.',
  'Eerste dag ({day}): {what}.': 'First day ({day}): {what}.',
  'Laatste dag ({day}): {what}.': 'Last day ({day}): {what}.',
  'Met de klok aan: {t} per antwoord.': 'With the clock on: {t} per answer.',
  'Met de klok aan: eerst {a}, laatst {b} per antwoord.': 'With the clock on: first {a}, last {b} per answer.',
  'Nog niets bewaard. Speel {game} terwijl Voortgang aan staat.': 'Nothing kept yet. Play {game} while Progress is on.',
  'Speel {game}': 'Play {game}',
  'De laatste {n} speeldagen.': 'The last {n} days played.',
  'Langste spoor per speeldag': 'Longest trail per day played',
  'Zonder hulp opgelost, per speeldag': 'Solved without help, per day played',
  'Goed per speeldag': 'Right per day played',
  'Tijd per antwoord, alleen met de klok aan': 'Time per answer, only with the clock on',
  'Nog geen tijd: die telt alleen met de klok aan.': 'No time yet: it only counts with the clock on.',
  'Dag': 'Day',
  'Zonder hulp': 'Without help',
  'Tijd per antwoord': 'Time per answer',
  'Als tabel': 'As a table',
  'klok uit': 'clock off',
  '{t} per antwoord': '{t} per answer',
  'Gewist. Voortgang staat nog aan; vanaf nu telt alles opnieuw.': 'Cleared. Progress is still on; from now on everything counts afresh.',
  'Met de klok aan: {t} per puzzel.': 'With the clock on: {t} per puzzle.',
  'Met de klok aan: eerst {a}, laatst {b} per puzzel.': 'With the clock on: first {a}, last {b} per puzzle.',
  'Tijd per puzzel, alleen met de klok aan': 'Time per puzzle, only with the clock on',
  'Tijd per puzzel': 'Time per puzzle',
  '{t} per puzzel': '{t} per puzzle',
  'Alleen op dit toestel, nooit verstuurd. Uit wist wat er bewaard is.': 'On this device only, never sent. Off clears what was kept.',
  'Voortgang uitzetten wist alles wat bewaard is, ook je groei. Dit kan niet terug.': 'Turning Progress off clears everything that was kept, your growth too. This cannot be undone.',
  'Zet uit en wis': 'Turn off and clear',
  '{n} speeldagen op dit niveau; hier de laatste {shown}.': '{n} days played at this level; here the last {shown}.',
  'Eerste getoonde dag ({day}): {what}.': 'First day shown ({day}): {what}.',
  // ---- end groei ----
  // ---- inlegwerk (inlegwerk-app.js, klassiek/inlegwerk/) ----
  'Inlegwerk': 'Inlay',
  'Inlegwerk · Cortibo': 'Inlay · Cortibo',
  'Inlegwerk heeft JavaScript nodig.': 'Inlay needs JavaScript.',
  'Een bord van zeshoeken: leg alle gekleurde stukken in tot het bord vol is.': 'A board of hexagons: lay in every coloured piece until the board is full.',
  'Het bord en de losse stukken. Pijltjes kiezen een stuk, Enter pakt het; dan kiezen de pijltjes de plek, draait R het stuk en legt Enter het neer. Escape legt het terug.': 'The board and the loose pieces. The arrows choose a piece, Enter picks it up; then the arrows choose the place, R turns the piece and Enter lays it down. Escape puts it back.',
  'Leg alle stukken in tot het bord vol is.': 'Lay in every piece until the board is full.',
  'Tik nog eens om te draaien, of tik een vakje op het bord.': 'Tap again to turn it, or tap a cell on the board.',
  'Tik een vakje op het bord.': 'Tap a cell on the board.',
  'Daar past dit stuk zo niet. Draai het, of kies een andere plek.': 'This piece does not fit there like that. Turn it, or choose another place.',
  'Dit stuk ligt vast.': 'This piece stays where it is.',
  '{n|stuk|stukken}': '{n|piece|pieces}',
  'Nog {n} {n|stuk|stukken}': '{n} {n|piece|pieces} left',
  '{name}, {n} vakjes, los': '{name}, {n} cells, loose',
  '{name}, {n} vakjes, op het bord: rij {r}, plek {c}': '{name}, {n} cells, on the board: row {r}, place {c}',
  '{name} gelegd. Nog {n} {n|stuk|stukken}.': '{name} placed. {n} {n|piece|pieces} left.',
  '{name} gepakt. Pijltjes: de plek, R: draaien, Enter: neerleggen, Escape: terug.': '{name} picked up. Arrows: the place, R: turn, Enter: lay down, Escape: back.',
  '{name} terug bij de losse stukken.': '{name} back with the loose pieces.',
  'Rij {r}, plek {c}: past.': 'Row {r}, place {c}: fits.',
  'Rij {r}, plek {c}: past niet.': 'Row {r}, place {c}: does not fit.',
  'Gedraaid.': 'Turned.',
  'Hint: dit stuk hoort op de gestippelde plek.': 'Hint: this piece goes in the dashed place.',
  'Hint: dit stuk ligt niet goed. Haal het van het bord.': 'Hint: this piece is in the wrong place. Take it off the board.',
  '{name}: rij {r}, plek {c}. Enter legt het neer.': '{name}: row {r}, place {c}. Enter lays it down.',
  'Opgelost: het bord is vol.': 'Solved: the board is full.',
  'Op dit niveau: {all} opgelost, {right} zonder hint.': 'At this level: {all} solved, {right} without a hint.',
  'Stukken': 'Pieces',
  'Paar': 'Pair',
  'Korte staaf': 'Short bar',
  'Knik': 'Bend',
  'Klaver': 'Clover',
  'Lange staaf': 'Long bar',
  'Ruit': 'Diamond',
  'Schaal': 'Bowl',
  'Driepoot': 'Tripod',
  'Schip': 'Boat',
  'Hoefijzer': 'Horseshoe',
  'Winkelhaak': 'Chevron',
  'Steel': 'Stem',
  // ---- end inlegwerk ----
};

// ---------- the other languages' tables (lang-de.js, lang-fr.js, lang-es.js, lang-uk.js) ----------

const packs = { en: { default: EN } };

/** Loads a language's table (and its how-to cards); EN is here already. */
export async function loadPack(l, { waitMs = PACK_WAIT_MS } = {}) {
  if (!packs[l]) {
    const load = l === 'de' ? import('./lang-de.js') : l === 'fr' ? import('./lang-fr.js') : l === 'es' ? import('./lang-es.js')
      : l === 'uk' ? import('./lang-uk.js') : null;
    if (!load) return null;
    // a table that does not come (offline on a first visit, a stalled network) never holds the page: English
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`lang-${l}.js: no answer`)), waitMs); });
    try { packs[l] = await Promise.race([load, late]); } finally { clearTimeout(timer); }
  }
  return packs[l] ?? null;
}
const PACK_WAIT_MS = 3000;

/** Makes `l` the language of msg(), tx() and word() without a page (tests, a worker); loads its table. */
export async function useLang(l) {
  const pack = l === 'nl' ? null : await loadPack(l);
  current = l === 'nl' || pack ? l : 'nl';
  table = pack?.default ?? null;
  if (pack?.HOWTO) addHowTo(l, pack.HOWTO, pack.HOWTO_UI);
  return current;
}

// ---------- swapping the page's words ----------

const ATTRS = ['aria-label', 'title', 'placeholder', 'data-tip', 'data-label', 'alt', 'content'];

/** A Dutch text in `tab`'s language, keeping its outer spaces; null when there is none. */
function swapped(text, tab) {
  if (typeof text !== 'string' || !tab) return null;
  const core = text.trim();
  if (!core) return null;
  const out = tab[core];
  if (out === undefined || out === core) return null;
  return text.replace(core, out);
}

/** The English for a Dutch text, keeping its outer spaces; null when there is none. */
export const english = (text) => swapped(text, EN);
/** A Dutch text in the page's language, keeping its outer spaces; null when there is none (or Dutch). */
export const translated = (text) => swapped(text, table);

const KEEP = '[data-no-swap], [lang="nl"]:not(html)'; // the puzzle's own Dutch words

function swapNode(node) {
  if ((node.nodeType === 3 ? node.parentElement : node)?.closest?.(KEEP)) return;
  if (node.nodeType === 3) {
    const out = translated(node.data);
    if (out !== null) node.data = out;
    return;
  }
  if (node.nodeType !== 1) return;
  for (const a of ATTRS) {
    if (!node.hasAttribute(a)) continue;
    const out = translated(node.getAttribute(a));
    if (out !== null) node.setAttribute(a, out);
  }
  for (const child of node.childNodes) swapNode(child);
}

/** Swaps the fixed Dutch words of everything under `root` for the page's language. */
export function swapTree(root) {
  if (root) swapNode(root);
}

let observer = null;
let pageshowBound = false;
const FLAG = 'honeybomb:v1:klassiek:taal-en';
const FLAG_MORE = 'honeybomb:v1:klassiek:taal-defres';
const FLAG_UK = 'honeybomb:v1:klassiek:taal-uk';

/**
 * Starts the page's language: sets <html lang>, and outside Dutch swaps the page's words now and
 * every time something changes. `on` is the flag 'taal-en', `more` the flag 'taal-defres', `uk` the flag
 * 'taal-uk'. Returns (a promise of) the language; German, French, Spanish and Ukrainian first load their
 * table. Should that fail (offline, never cached), the page shows in English.
 */
export async function startLang(on, { more = false, uk = false, doc = globalThis.document } = {}) {
  let want = chooseLang({ on, more: on && more, uk: on && uk });
  if (TABLED.includes(want)) {
    try { await useLang(want); } catch { want = 'en'; }
  }
  if (!TABLED.includes(want)) await useLangNow(want);
  const root = doc?.documentElement;
  if (!root) return current;
  root.lang = current;
  if (on) root.dataset.zbLang = current;
  // js/theme.js holds a page in another language unpainted only where the flags were on at the last visit
  try {
    globalThis.localStorage?.setItem(FLAG, on ? '1' : '0');
    globalThis.localStorage?.setItem(FLAG_MORE, on && more ? '1' : '0');
    globalThis.localStorage?.setItem(FLAG_UK, on && uk ? '1' : '0');
  } catch { /* storage blocked */ }
  // back from Instellingen through the back/forward cache: a language changed meanwhile reloads
  if (on && !pageshowBound) {
    pageshowBound = true;
    globalThis.addEventListener?.('pageshow', (e) => { if (e.persisted && chooseLang({ on: true, more, uk }) !== current) location.reload(); });
  }
  if (current !== 'nl') {
    doc.title = translated(doc.title) ?? doc.title;
    swapTree(doc.head.querySelector('meta[name="description"]'));
    swapTree(doc.body);
    if (!observer && typeof MutationObserver === 'function') {
      observer = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === 'characterData') swapNode(m.target);
          else if (m.type === 'attributes') swapAttr(m.target, m.attributeName);
          else for (const n of m.addedNodes) swapNode(n);
        }
      });
      observer.observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
  }
  root.removeAttribute('data-lang-wait');
  return current;
}

/** Dutch or English: nothing to load, so no wait (useLang without the await). */
function useLangNow(l) {
  current = l === 'en' ? 'en' : 'nl';
  table = current === 'en' ? EN : null;
}

function swapAttr(el, a) {
  if (el.closest?.(KEEP)) return;
  const out = translated(el.getAttribute(a));
  if (out !== null) el.setAttribute(a, out);
}

/** Keeps the choice: a language or 'auto' (Instellingen › Taal); Honeybomb follows a firm Dutch or English. */
export function saveLang(choice) {
  try {
    if (choice === 'auto') {
      // automatic: the browser decides again, for Honeybomb too
      globalThis.localStorage.removeItem(PREF);
      globalThis.localStorage.removeItem(HB_PREF);
    }
    else {
      globalThis.localStorage.setItem(PREF, JSON.stringify(choice));
      // Honeybomb speaks Dutch and English only: another language leaves its own choice alone
      if (LANGS.includes(choice)) globalThis.localStorage.setItem(HB_PREF, JSON.stringify(choice));
    }
    return true;
  } catch {
    return false;
  }
}

/** The kept choice: a language or 'auto'; German, French or Spanish only under the flag taal-defres (`more`), Ukrainian under taal-uk (`uk`). */
export const keptLang = (more = false, uk = false) => (knownLangs(more, uk).includes(read(PREF)) ? read(PREF) : 'auto');

/** A fixed Dutch word or line in the page's language (a level's name inside a sentence). */
export const word = (nl) => (current === 'nl' ? nl : translated(nl) ?? (current === 'en' ? nl : english(nl) ?? nl));

// ---------- which games a language has (flag taal-defres) ----------

/**
 * The games whose content is words or text written per language: only in the languages listed
 * here. Phase 2 (the word lists for German, French and Spanish) adds a language to a game once its
 * lists are in. Every other game plays in every language. Ukrainian (flag taal-uk) is in none of them:
 * no checked Ukrainian word lists, clues or riddles yet (2 Jan 2027), so its games of words stay hidden.
 */
export const GAME_LANGS = Object.freeze({
  honeybomb: ['nl', 'en'],
  // their own word lists, clues and themes in every language since 26 Dec 2026 (generator/wordlists-more.mjs,
  // data/kruiswoord/<lang>.txt, data/woordzoeker/<lang>.txt)
  woordzoeker: ALL,
  kruiswoord: ALL,
  woordraden: ALL,
  groeiwoord: ALL,
  // the logic grid's clues are written in Dutch and English
  logigram: ['nl', 'en'],
  // the riddles in every language since 28 Dec 2026 (raadsel-data.js; first drafts by agy, reviewed)
  raadsel: ALL,
});

/** Whether `game` plays in `l` (the page's language). */
export const gameInLang = (game, l = current) => !GAME_LANGS[game] || GAME_LANGS[game].includes(l);
