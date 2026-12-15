# The Android app: build and release

Honeybomb's puzzle platform as an Android app (Mark, 15 Dec 2026: "dan richting een app gaan, en kan
ik die bij de store gaan aanmelden"). Package `work.westerweel.honeybomb`, name "Honeybomb". Built
the way Bazibo builds its app (MWest2020/bazibo `docs/release.md`): Capacitor around the same pages,
Google Play Billing through `cordova-plugin-purchase`, a code entry for a code the player already has.

## What the app is

- **The same pages as the website**, from inside the app (`https://localhost`, no server): the puzzle
  home `/puzzels/` (the app starts there), Honeybomb `/`, Klassiek (`/klassiek/woordzoeker/`,
  `/klassiek/sudoku/`) and `/about`. Offline from the first start; no tracking, no ads, no account,
  nothing sent anywhere (CSP `connect-src 'self'`; Google Play's own billing library talks to Play).
- **Klassiek is always open in the app** (`klassiekOpen`): the app is the platform. Publishing the app
  to production is Mark's decision (open question 19).
- **`scripts/build-app.mjs`** writes the app's copy of the site to `app/www/` (gitignored), which
  Capacitor packs. It leaves out `_headers`, `_routes.json`, `/embed/` and the service worker; adds the
  site's Content-Security-Policy as a `<meta>` and `/js/native.js` (the back button) to every page; and
  removes the website's payment link and the comments from `config.json`. It stops if
  `buy.stripe.com` is left anywhere.
- **Folder pages.** Capacitor's server answers every path without a file name with the root
  `index.html` (the Honeybomb game). `MainActivity` maps a folder path of the app's own host that has
  an `index.html` (`/klassiek/sudoku/`, `/about`) to that file; the address stays the same, so the
  pages work as on the website. The first page is `server.appStartPath` (`/puzzels/index.html`).
- **The back button** (`public/js/native.js`, Capacitor's App plugin): an open dialog closes, then the
  page before, then the app closes.
- **Sharing a Honeybomb result** uses Android's share sheet (`@capacitor/share`); the link points to
  `site.canonicalOrigin` (`https://honeybomb.westerweel.work`), which only works once the site is live.

## The full version in the app

`platform.unlock.app` in `public/config.json` is `"store"` (or `"off"`): in the app, `unlockMode` is
`store` on every host, never the website's `code` card or the preview `stub`.

- **Google Play.** One non-consumable in-app product, **`full_unlock`** (`billing-native.js`, the
  adapter Bazibo uses, Android only). "Owned" only comes from Play; the last answer is kept in
  localStorage (`honeybomb:v1:klassiek:store`) so it stays open offline; a "not owned" answer (refund,
  a restore that finds nothing) clears it. The purchase is acknowledged on the device (`finish()`); no
  receipt server.
- **A code the player already has** (Bazibo's `BZB1.` code, one code for everything) opens it too,
  checked offline exactly as on the site. A code never relocks a purchase and Play never relocks a code.
- **Where:** the home's full-version card ("Alles open voor <Play's price>", "Aankoop herstellen",
  "Al een code? Vul hem hier in") and a locked part ("Kopen via Google Play", "Aankoop herstellen",
  "Al een code?"). Buying, restoring and entering a code sit behind the adult question (`gate.js`).
- **Without Google Play** (offline, a profile without Play) a buy or restore says so and offers the
  code field; a cancelled purchase just closes; a pending payment says it waits for Play.

### Google Play's Payments policy (checked as Bazibo applies it)

Bazibo's Android app takes the same code since 1.17 (Bazibo `docs/reference/full-version.md`, "The
code in the Android app", checked 3 Dec 2026). The same reading here:

- Section 2 requires Play Billing for payments *accepted in the app*. Entering a code bought elsewhere
  is not a payment in the app. The Payments policy FAQ allows apps where users "access content paid for
  somewhere else" and does not require parity across platforms.
- Section 4 forbids leading users to another payment method "via … In-app webviews, buttons, links,
  messaging, advertisements, or other calls to action". So the app never shows a price for the code, a
  payment link, Stripe, iDEAL or the word "website": only "Al een code? Vul hem hier in" and, after a
  restore that finds nothing, "Heb je al een code? Vul hem hier in." The build removes the payment
  link from the app's config; `tests/e2e/app.spec.mjs` checks that none of those words show in the app,
  and the emulator check looks for them on the real screen.

## Build

Tools on the agent host: `. ~/.local/opt/android-env.sh` (Node 22, JDK 21, Android SDK 36).

```sh
npm ci
npm run app:sync                       # app/www/ + npx cap sync android
cd android && ./gradlew bundleRelease -PhbVersionCode=<n> -PhbVersionName=<x.y.z>
# android/app/build/outputs/bundle/release/app-release.aab
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab | grep SHA256
```

The SHA-256 must be the upload certificate below. `npm run app:icons` renders the launcher icons,
launch screens, `store/play-icon-512.png` and `store/feature-graphic-1024x500.png` from
`design/app/*.svg` (Honeybomb's own mark).

**CI:** the workflow `android` builds the AAB on every pull request (unsigned: a pull request's code
never sees the upload key) and the signed AAB on every push to main that touches the app (artifact
`honeybomb-aab`, private, 14 days; signature and upload certificate checked), and starts the debug APK on an emulator
(`scripts/android-emulator.mjs`: the home, a tap on Sudoku opens its page, back returns, no crash, none
of the website's selling words). Run it by hand for a release (from main only):

```sh
gh workflow run android.yml -R MWest2020/honeybomb -f version_code=<n> -f version_name=<x.y.z> [-f upload=true]
```

## The upload key

Play App Signing: Google keeps the app signing key; we hold only the upload key (made 15 Dec 2026).

- keystore `~/.config/honeybomb/upload-keystore.jks` (PKCS12, alias `upload`, RSA 4096, valid to 2054)
  and `~/.config/honeybomb/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`,
  `keyPassword`), both 0600; `android/app/build.gradle` reads `$HONEYBOMB_KEYSTORE_PROPERTIES`, else
  that file; without either the release is unsigned.
- repository secrets `HONEYBOMB_UPLOAD_KEYSTORE_B64` and `HONEYBOMB_UPLOAD_KEYSTORE_PASSWORD` (the
  workflow `android`).
- backup: OpenBao KV v2 `kv/honeybomb/play-upload` (fields `keystore_b64`, `store_password`,
  `key_alias`, `key_password`, `cert_sha256`), as Bazibo's `kv/bubbels/play-upload`.
- upload certificate SHA-256:
  `71:79:D0:E7:FB:37:C3:EF:06:CC:E0:96:D3:4D:D1:41:78:D2:21:DE:34:A0:A1:7D:03:85:ED:18:FF:1C:F5:AE`

Lost or leaked: Play Console › Test and release › App integrity › Upload key reset, with a new key's
certificate. Never commit a keystore (`*.jks`, `keystore.properties` are ignored).

## Release to internal testing

`scripts/play-internal.py` writes only the **internal** track, as a draft release; never another
track, never a review. The key: `$HONEYBOMB_PLAY_KEY`, else `~/.config/honeybomb/play-service-account.json`,
else Bazibo's service account (`~/.config/bubbels/play-service-account.json`, the same Play account).

```sh
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --check       # exit 3: not in Play yet
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --next-code
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --aab <aab> --version-code <n> [--commit]
```

Play keeps a draft app's releases as drafts: roll it out to the testers in Play Console › Test and
release › Testing › Internal testing. Every commit asks for `changesInReviewBehavior=ERROR_IF_IN_REVIEW`.
For the workflow's `upload`, the repository also needs the secret `PLAY_SERVICE_ACCOUNT_JSON`.

### One-time steps in Play Console (Mark)

The Play API cannot create an app or make its first release, and Play only lets you create an in-app
product after a build with the BILLING permission is uploaded. So, in this order:

1. Create the app: name `Honeybomb`, default language Dutch (nl-NL), Game, Free; the package name
   `work.westerweel.honeybomb` is fixed by the first upload.
2. Test and release › Testing › Internal testing › Create new release: upload the AAB
   `honeybomb-1.0.0-1.aab` (the private draft release `android-1.0.0` in this repository, or the
   artifact `honeybomb-aab` of a workflow run; the artifact can be missing when the account's Actions
   storage is full), release name `1.0.0`, Save and roll out to the testers.
3. Users and permissions: give the service account Bazibo uses access to this app (Release to
   testing tracks, Manage testing tracks), so `scripts/play-internal.py` can reach it.
4. Monetise with Play › Products › One-time products › Create: product ID `full_unlock`, name
   `Volledige versie`, description `Alle dagen uit het archief en onbeperkt nieuwe puzzels, in elk spel
   en op elk niveau.`, one purchase option "Buy" (backwards compatible), price EUR 1,00, Activate.
5. Testers: Internal testing › Testers: a list with Mark's Google account; Setup › License testing:
   the same account (test purchases, no money moves).
6. On the phone, from the testing link: buy, restart (also offline), "Aankoop herstellen" after a
   reinstall, a Bazibo code through "Al een code?", Sudoku and Woordzoeker archive open.

Production (store listing, privacy policy URL, Data safety, content rating, target audience, review)
waits on Mark's word; texts and answers are in `store/listing-nl.md`.

## Not checked on this host

No emulator here (no KVM): the app's first real run is the CI emulator (AOSP image, no Google Play,
so not the purchase) and then the internal testing track on a phone.
