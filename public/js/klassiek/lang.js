// The platform's language (flag 'taal-en'; Mark, 17 Dec 2026, after Chrome had machine-translated a
// Dutch page into "Notes / Knowledge / Undone"): Dutch or English for every Cortibo page. Behind the
// flag the pages pick English unless the player chose Dutch (Instellingen › Taal), Honeybomb's EN/NL
// switch said Dutch, or the browser asks for Dutch. Flag off: Dutch, as before.
//
// How: the pages are written in Dutch. In English, the page's fixed words (HTML and the shell's
// labels) are swapped through EN below, by one MutationObserver on the body, so a line set later
// (a status, a dialog) is swapped before it paints. A sentence with a number or a name in it is
// written in both languages where it is made: tx(nl, en).

const PREF = 'honeybomb:v1:klassiek:pref:taal'; // 'nl' | 'en' (absent: automatic)
const HB_PREF = 'honeybomb:v1:lang'; // Honeybomb's EN/NL choice (js/storage.js)
export const LANGS = ['nl', 'en'];

let current = 'nl';

/** The page's language: 'nl' or 'en'. */
export const lang = () => current;
/** The Dutch or the English text, for the page's language. */
export const tx = (nl, en) => (current === 'en' ? en : nl);

const read = (k) => {
  try { return JSON.parse(globalThis.localStorage?.getItem(k) ?? 'null'); } catch { return null; }
};

/**
 * The language to use: the player's choice in Instellingen, else Honeybomb's EN/NL choice, else the
 * browser's first language that is Dutch or English (Dutch when none is either).
 */
export function chooseLang({ on = true, chosen = read(PREF), honeybomb = read(HB_PREF), languages = globalThis.navigator?.languages ?? [] } = {}) {
  if (!on) return 'nl';
  if (LANGS.includes(chosen)) return chosen;
  if (LANGS.includes(honeybomb)) return honeybomb;
  for (const l of languages) {
    const b = String(l).toLowerCase().slice(0, 2);
    if (LANGS.includes(b)) return b;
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
  'Een kort verhaal, één vraag: wat ontbreekt, wat klopt er niet, wie liegt er, hoe kan dat?': 'A short story, one question: what is missing, what does not add up, who is lying, how can that be?',
  'Dagpuzzel Raadsel': 'Daily Riddle',
  'Volgend raadsel': 'Next riddle',
  'Kies een antwoord': 'Pick an answer',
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
};

// ---------- swapping the page's words ----------

const ATTRS = ['aria-label', 'title', 'placeholder', 'data-tip', 'data-label', 'alt', 'content'];

/** The English for a Dutch text, keeping its outer spaces; null when there is none. */
export function english(text) {
  if (typeof text !== 'string') return null;
  const core = text.trim();
  if (!core) return null;
  const en = EN[core];
  if (en === undefined || en === core) return null;
  return text.replace(core, en);
}

const KEEP = '[data-no-swap], [lang="nl"]:not(html)'; // the puzzle's own Dutch words

function swapNode(node) {
  if ((node.nodeType === 3 ? node.parentElement : node)?.closest?.(KEEP)) return;
  if (node.nodeType === 3) {
    const en = english(node.data);
    if (en !== null) node.data = en;
    return;
  }
  if (node.nodeType !== 1) return;
  for (const a of ATTRS) {
    if (!node.hasAttribute(a)) continue;
    const en = english(node.getAttribute(a));
    if (en !== null) node.setAttribute(a, en);
  }
  for (const child of node.childNodes) swapNode(child);
}

/** Swaps the fixed Dutch words of everything under `root` for English. */
export function swapTree(root) {
  if (root) swapNode(root);
}

let observer = null;
let pageshowBound = false;
const FLAG = 'honeybomb:v1:klassiek:taal-en';

/**
 * Starts the page's language: sets <html lang>, and in English swaps the page's words now and every
 * time something changes. `on` is the flag 'taal-en'. Returns the language.
 */
export function startLang(on, doc = globalThis.document) {
  current = chooseLang({ on });
  const root = doc?.documentElement;
  if (!root) return current;
  root.lang = current;
  if (on) root.dataset.zbLang = current;
  // js/theme.js holds an English page unpainted only where the flag was on at the last visit
  try { globalThis.localStorage?.setItem(FLAG, on ? '1' : '0'); } catch { /* storage blocked */ }
  // back from Instellingen through the back/forward cache: a language changed meanwhile reloads
  if (on && !pageshowBound) {
    pageshowBound = true;
    globalThis.addEventListener?.('pageshow', (e) => { if (e.persisted && chooseLang({ on: true }) !== current) location.reload(); });
  }
  if (current === 'en') {
    doc.title = english(doc.title) ?? doc.title;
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

function swapAttr(el, a) {
  if (el.closest?.(KEEP)) return;
  const en = english(el.getAttribute(a));
  if (en !== null) el.setAttribute(a, en);
}

/** Keeps the choice: 'nl', 'en' or 'auto' (Instellingen › Taal); Honeybomb follows a firm choice. */
export function saveLang(choice) {
  try {
    if (choice === 'auto') {
      // automatic: the browser decides again, for Honeybomb too
      globalThis.localStorage.removeItem(PREF);
      globalThis.localStorage.removeItem(HB_PREF);
    }
    else {
      globalThis.localStorage.setItem(PREF, JSON.stringify(choice));
      globalThis.localStorage.setItem(HB_PREF, JSON.stringify(choice));
    }
    return true;
  } catch {
    return false;
  }
}

/** The kept choice: 'nl', 'en' or 'auto'. */
export const keptLang = () => (LANGS.includes(read(PREF)) ? read(PREF) : 'auto');

/** A fixed Dutch word or line in the page's language (a level's name inside a sentence). */
export const word = (nl) => (current === 'en' ? english(nl) ?? nl : nl);
