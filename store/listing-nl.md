# Play store listing: Dutch (nl-NL, the default language)

Cortibo, package `work.westerweel.zirabo`. Limits: title 30, short description 80, full description
4000 characters; ours is short since 30 Dec 2026 (Mark: "te veel is de omschrijving", 600 to 900 characters, no list
of games but the page with all of them, https://cortibo.nl/puzzels/). A line starting with "• " stays a line of its own. English: [listing-en.md](listing-en.md). The forms: [forms.md](forms.md).

## Title

Cortibo: puzzels & spellen

## Short description

Zevenentwintig puzzels en spellen in vijf talen. Geen reclame, geen account.

## Full description

Cortibo: zevenentwintig rustige puzzels en spellen in één app, voor even tussendoor of een hele avond.

• Woorden: zoek, raad en veeg, met elke dag een nieuwe honingraat.
• Logica: puzzels met cijfers, vormen en aanwijzingen.
• Kijken: gezichtsbedrog en figuren die draaien.
• Onthouden: tik een spoor van licht na.
• Klassiekers: vertrouwde spellen in een rustig jasje.
• Bordspellen: speel tegen de computer, op drie niveaus.

Nieuw: Inlegwerk, een legpuzzel op een bord van zeshoeken. Met Groei zie je bij een aantal spellen je eigen voortgang, zonder score. Alleen als je dat aanzet.

Gratis: in elk spel steeds nieuwe puzzels op het makkelijkste niveau. De volledige versie is één aankoop, geen abonnement: alle niveaus en het archief.

Geen reclame, geen account, geen tracking. Je voortgang blijft op je toestel en alles werkt offline.

Alle spellen op een rij: cortibo.nl/puzzels

## Graphics

- App icon: `store/play-icon-512.png`
- Feature graphic: `store/feature-graphic-1024x500.png` (`node scripts/app-icons.mjs --feature`)
- Screenshots, Dutch (`node scripts/store-screenshots.mjs` with `npm run dev` running; the app with the
  full version, every how-to card seen, light, focus on; since 30 Dec 2026 for 1.5.0: Mahjong (the full pile
  of 144, eight pairs taken), Schijn, Lichtspoor (a trail being tapped back) and Reeksen in slots 3 to 6, Schaak and
  Legpuzzel close the set; Draaiblok, Patroonraam and Kluis out): phone 1080×1920 (the page as on a Galaxy S23,
  360×780, on Play's 9:16) `store/screenshots/nl/phone/1-puzzels.png`, `2-honeybomb`, `3-mahjong`, `4-schijn`,
  `5-lichtspoor`, `6-reeksen`, `7-schaak`, `8-legpuzzel`; tablet 1920×1200 `store/screenshots/nl/tablet/` (the same eight,
  for 7-inch and 10-inch tablets)

## Store settings

- App category: Games › Word. Tags: Puzzle, Word, Sudoku (up to five; pick what Play offers).
- Contact e-mail: mark@westerweel.work. Website: `https://cortibo.nl/`.
- Privacy policy URL: `https://cortibo.nl/privacy/` (the page `public/privacy/` on Cortibo's
  public site, see [forms.md](forms.md)).
