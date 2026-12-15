// UI strings in English and Dutch. Puzzles are separate per language.

export const STRINGS = {
  en: {
    tagline: 'Sniff out the words before it blows.',
    play: 'Play',
    howTo: 'Swipe across touching tiles, or type, to find the hidden words. Each word resets the fuse.',
    ready: 'Ready…',
    set: 'Set…',
    go: 'Go!',
    waitForGo: 'Wait for Go!',
    falseStart: 'False start! −{s}s on your first fuse',
    found: '+{p}',
    bonus: 'Bonus word +{p}',
    again: 'Already found',
    miss: 'Not a word',
    tooShort: 'Words have at least {n} letters',
    boom: 'Boom!',
    cleared: 'All words found!',
    words: 'words',
    avg: 'avg per word',
    score: 'points',
    missed: 'Missed words',
    bonusFound: 'Bonus words',
    share: 'Share result',
    copied: 'Copied! Paste it anywhere.',
    copyFailed: 'Copy this:',
    next: 'Next Honeybomb in',
    streak: 'Streak',
    best: 'Best',
    played: 'You played today’s Honeybomb.',
    noStorage: 'Your browser blocks storage here, so no streak is kept. The game works fine.',
    about: 'About',
    madeBy: 'Made by',
    puzzle: 'Puzzle',
    language: 'Language',
    loadError: 'Could not load today’s puzzle. Please reload.',
    wordSlots: 'Hidden words: {n}',
    fuse: 'Fuse',
    typeHint: 'Type a word, Enter to try it, Esc to clear',
    gridLabel: 'Letter grid: swipe across touching tiles or type a word',
    level: 'Level',
    levelInfo: '{tiles} tiles · {words} words · {s} s per word',
    levelPlayed: 'Played today',
    otherLevels: 'Each level has its own puzzle today:',
    morePuzzles: 'More puzzles',
    backToPuzzles: 'Back to the puzzles',
  },
  nl: {
    tagline: 'Snuffel de woorden op voor hij ontploft.',
    play: 'Spelen',
    howTo: 'Veeg over tegels die elkaar raken, of typ, om de verborgen woorden te vinden. Elk woord zet de lont terug.',
    ready: 'Klaar…',
    set: 'Af…',
    go: 'Go!',
    waitForGo: 'Wacht op Go!',
    falseStart: 'Valse start! −{s}s van je eerste lont',
    found: '+{p}',
    bonus: 'Bonuswoord +{p}',
    again: 'Al gevonden',
    miss: 'Geen woord',
    tooShort: 'Woorden hebben minstens {n} letters',
    boom: 'Boem!',
    cleared: 'Alle woorden gevonden!',
    words: 'woorden',
    avg: 'gem. per woord',
    score: 'punten',
    missed: 'Gemiste woorden',
    bonusFound: 'Bonuswoorden',
    share: 'Deel je score',
    copied: 'Gekopieerd! Plak het waar je wilt.',
    copyFailed: 'Kopieer dit:',
    next: 'Volgende Honeybomb over',
    streak: 'Reeks',
    best: 'Beste',
    played: 'Je hebt de Honeybomb van vandaag gespeeld.',
    noStorage: 'Je browser blokkeert opslag hier, dus er wordt geen reeks bijgehouden. Het spel werkt gewoon.',
    about: 'Over',
    madeBy: 'Gemaakt door',
    puzzle: 'Puzzel',
    language: 'Taal',
    loadError: 'De puzzel van vandaag kon niet laden. Herlaad de pagina.',
    wordSlots: 'Verborgen woorden: {n}',
    fuse: 'Lont',
    typeHint: 'Typ een woord, Enter om te proberen, Esc om te wissen',
    gridLabel: 'Letterraster: veeg over tegels die elkaar raken of typ een woord',
    level: 'Niveau',
    levelInfo: '{tiles} tegels · {words} woorden · {s} s per woord',
    levelPlayed: 'Vandaag gespeeld',
    otherLevels: 'Elk niveau heeft vandaag een eigen puzzel:',
    morePuzzles: 'Meer puzzels',
    backToPuzzles: 'Terug naar de puzzels',
  },
};

export function t(lang, key, vars = {}) {
  const s = (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

/** ?lang= beats a saved choice, which beats the browser's languages. */
export function pickLanguage({ param, saved, browser, supported, fallback }) {
  if (param && supported.includes(param)) return param;
  if (saved && supported.includes(saved)) return saved;
  for (const l of browser || []) {
    const base = String(l).toLowerCase().split('-')[0];
    if (supported.includes(base)) return base;
  }
  return fallback;
}
