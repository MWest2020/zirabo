# Cortibo in Play Console: Mark's steps and the form answers

The app: **Cortibo**, package `work.westerweel.zirabo` (Mark made it in Play Console on 15 Dec 2026).
These answers match what the app does: no ads, no account, no tracking, nothing sent over the
internet by the app, one non-consumable purchase (`full_unlock`) through Google Play (no adult question
since 21 Dec 2026: Cortibo is for grown-ups, not for children), a code the player already has checked on the device. If the app changes, check these again.
The Console's wording changes now and then; the answers below are the facts to map onto it.

What the Play API can fill (`scripts/play-listing.py`, `scripts/play-internal.py`) once the service
account has access: the store listing texts (nl-NL, en-US), the contact e-mail, the icon, feature
graphics and screenshots, the website, and uploads to the internal testing track. Everything under "App content"
below is Console-only (Data safety has an API, but it takes the CSV that Play Console exports; the
answer is a single "No", so the Console is quicker).

## The steps, in order

1. **API access.** Users and permissions › `bazibo-release@bazibo-release.iam.gserviceaccount.com`
   › App permissions › Add app › `Cortibo` › tick:
   - `View app information (read-only)`
   - `Manage store presence`
   - `Release apps to testing tracks`
   - `Manage testing tracks and edit tester lists`

   Apply, Save. Then the agent fills the store listing and graphics by API, and tries the first upload
   by API (step 2).
2. **First upload** (only if the agent reports the API could not do it). Test and release › Testing ›
   Internal testing › Create new release › upload `zirabo-1.0.0-1.aab` (draft release `android-1.0.0`
   in MWest2020/zirabo, "Cortibo Android 1.0.0") › Release name `1.0.0` › Next › Save. Play App
   Signing: accept "Google manages the app signing key".
3. **Product.** Monetise with Play › Products › One-time products › Create one-time product:
   - Product ID: `full_unlock`
   - Name: `Volledige versie`
   - Description: `Alle dagen uit het archief en onbeperkt nieuwe puzzels, in elk spel en op elk niveau.`
   - Purchase option: `Buy`, backwards compatible
   - Price: `EUR 1,00` (let Play convert the other countries)
   - Activate.
4. **Testers.** Internal testing › Testers › Create email list `Cortibo testers` with your own Google
   account › Save. Settings (of the developer account) › License testing: the same account (test
   purchases, no money moves). Then Internal testing › the 1.0.0 release › Roll out to internal testing.
5. **On the phone**, from the testing link: buy, restart (also offline), `Aankoop herstellen` after a
   reinstall, a Bazibo code through `Al een code?`, the Sudoku and Woordzoeker archive open.
6. **Privacy policy.** Policy › App content › Privacy policy › URL:
   `https://cortibo.nl/privacy/` (until 18 Dec 2026 `https://zirabo.westerweel.work/privacy/`, which keeps working)
   (Cortibo's public site, live since 16 Dec 2026: the page `public/privacy/`, Dutch and English;
   docs/how-to/public-site.md). If you already entered the GitHub address, replace it with this one:
   Play asks for a plain, non-editable page, and a GitHub file view is not always accepted by review.
7. **App access.** App content › App access › `All functionality in my app is available without any access restrictions`.
   (No login. The full version is a Google Play purchase that a reviewer can make like any player;
   Bazibo is approved with the same answer.)
8. **Ads.** App content › Ads › `No, my app does not contain ads`.
9. **Content rating.** App content › Content rating › Start questionnaire:
   - E-mail: `mark@westerweel.work`
   - Category: `Game` (puzzle and word game)
   - Violence, blood, fear, sexuality, nudity, bad language, controlled substances, crude humour:
     `No` to every one. (Honeybomb's cartoon bomb goes off when the fuse burns out; nobody and nothing
     is hurt, it is a timer, not violence.)
   - Gambling, simulated gambling, real-money gambling: `No`.
   - Users can interact or exchange content with each other: `No` (sharing a score through Android's
     share sheet is the player's own message, not an exchange in the app).
   - Shares the user's current physical location: `No`.
   - Lets users buy digital goods: `Yes`.
   - Web browser or search engine: `No`. Unrestricted internet access: `No`.
   - Expected result: PEGI 3 / ESRB Everyone / USK 0, with "In-app purchases".
10. **Target audience and content.** App content › Target audience:
    - Age groups: `13-15`, `16-17`, `18 and over` (not under 13)
    - Could the store listing unintentionally appeal to children: `No`
11. **Data safety.** App content › Data safety:
    - Does your app collect or share any of the required user data types? `No`
    - That ends the form (no account, so no deletion URL). Why `No`: progress, settings and the
      purchase state stay on the device (localStorage in the app's WebView); Android's own backup to
      the user's Google account is not collection by us; Google Play Billing's payment is Google's;
      a code is checked on the device and never sent.
    - **Before the code flags go live in the app** (`platform.flags` in `public/config.json`:
      `code-tellen`, `code-ophalen`, `apparaten-vergeten` set to `"on"`, or a build made with
      `ZIRABO_TEST_FLAGS=1` promoted to production): the answer above is no longer true. Change the form
      first, then switch the flags. Since 16 Dec 2026 the app can send, only when those flags are on: the
      code and a random device id made by the app (counting and forgetting devices), and Google Play's
      purchase token (to show a Play buyer their own code). Purpose: unlock the full version; not linked
      to a person. The answers then:
      1. Does your app collect or share any of the required user data types? `Yes`
      2. Is all of the user data collected by your app encrypted in transit? `Yes`
      3. Which of the following methods of account creation does your app support? `My app does not allow users to create an account`
      4. Data types: **Device or other IDs** › `Device or other IDs` (the random device id) and
         **Financial info** › `Purchase history` (the Google Play purchase token).
      5. For both: Collected `Yes`, Shared `No`; Processed ephemerally `No`; Required or optional
         `Users can choose whether this data is collected` (only when a code is entered or the code is
         asked for); Why collected: `App functionality` and `Fraud prevention, security, and compliance`.
      6. Data deletion: users remove their devices themselves in the app ("Dit apparaat vergeten",
         "Andere apparaten vergeten"); other requests by mail to `mark@westerweel.work`.
      The privacy page (`/privacy/`, `PRIVACY.md`) describes this under "Een code op meer apparaten";
      when the flags go live, drop its "(nu alleen in testversies)" and the test-version sentences in the
      same PR.
12. **Other declarations** (App content):
    - Advertising ID: `No` (the app does not use it; no AD_ID permission)
    - Government app: `No`
    - Financial features: `My app doesn't provide any financial features`
    - Health: `My app does not have any health features`
    - News app: `No`
13. **Store settings.** Grow users › Store presence › Store settings:
    - App or game: `Game`; Category: `Word`
    - Tags: `Puzzle`, `Word`, `Sudoku` (as far as Play offers them)
    - E-mail: `mark@westerweel.work`; Website: `https://cortibo.nl/` (`scripts/play-listing.py`
      sets it too)
14. **Store listing** (only if the agent reports the API could not do it): the texts in
    `store/listing-nl.md` (Dutch, default) and `store/listing-en.md` (English); graphics:
    `store/play-icon-512.png`, `store/feature-graphic-1024x500.png` (Dutch),
    `store/feature-graphic-en-1024x500.png` (English); screenshots per language in
    `store/screenshots/<nl|en>/phone/` (phone) and `store/screenshots/<nl|en>/tablet/` (7-inch and
    10-inch tablets), eight each: `1-puzzels.png` … `8-schenken.png` (the list: `SHOTS` in scripts/store-screenshots.mjs).
15. **Production** (your word of 17 Dec 2026, issue #46): `scripts/play-release.py` puts a version code
    that is already on Google Play on the production track with the release notes. Trader status (EU
    DSA) is set for the developer account (as for Bazibo: trader).

## Checked again for Legpuzzel, Schuifpuzzel and the own photo (21 Dec 2026)

`legpuzzel`, `schuifpuzzel`, `legpuzzel-foto` and `honeybomb-woorden` went `"on"`. The own photo is taken
with the camera app or picked from the gallery, made smaller on the device and kept in the app's local
storage; it is never uploaded (no request, CSP `connect-src 'self'`). Android declares no `CAMERA`
permission. So **Data safety** stays `No` (data processed only on the device is not "collected"),
**content rating** is unchanged (pictures of our own, or the player's own photo that only they see:
no sharing, no user interaction), and App Privacy on iOS stays "Data Not Collected".

## Checked again for the first production version (18 Dec 2026)

The nine platform flags went `"on"` (home in sections, how-to cards, English, Sterren, Kruiswoord,
Woordraden, Schenken, Verdubbel, Kiezels). None of them sends anything or asks for a permission: they
are pages and rules on the device (CSP `connect-src 'self'`). So no answer above changes:

- **Content rating** (step 9): still puzzle and word games with no violence, fear, gambling or user
  interaction; Kiezels' falling pebbles and Verdubbel's numbers add nothing. The word lists keep
  offensive words out as before. Expected result unchanged (PEGI 3 / Everyone, "In-app purchases").
- **Data safety** (step 11): still `No`. Progress, best scores and the language choice stay in the
  app's local storage. The code flags (`code-tellen`, `code-ophalen`, `apparaten-vergeten`) are still
  `"preview"`, so the app built from main sends nothing; the change to the form stays a step before
  those flags go on.
- **Store settings** (step 13): category `Word` still fits; the tags may add `Logic` or `Casual` if
  Play offers them.
- **Target audience** (step 10): unchanged, 13 and over.
