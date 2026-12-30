# The Android app: build and release

Cortibo, the puzzle platform, as an Android app (Mark, 15 Dec 2026: "dan richting een app gaan, en kan
ik die bij de store gaan aanmelden"). Package `work.westerweel.zirabo`, name "Cortibo" (the app Mark
made in Play Console on 15 Dec 2026; built first as `work.westerweel.honeybomb`, which was never
uploaded to Play). Built
the way Bazibo builds its app (MWest2020/bazibo `docs/release.md`): Capacitor around the same pages,
Google Play Billing through `cordova-plugin-purchase`, a code entry for a code the player already has.

## What the app is

- **The same pages as the website**, from inside the app (`https://localhost`, no server): the puzzle
  home `/puzzels/` (the app starts there), Honeybomb `/`, Klassiek (`/klassiek/woordzoeker/`,
  `/klassiek/sudoku/`) and `/about`. Offline from the first start; no tracking, no ads, no account,
  nothing sent anywhere (CSP `connect-src 'self'`; Google Play's own billing library talks to Play).
  Only the code's own calls to the issuer, behind the flags `code-tellen`, `code-ophalen`,
  `apparaten-vergeten`, which a normal build has off (below).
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
  `site.canonicalOrigin` (`https://cortibo.nl` since 18 Dec 2026: the Pages project honeybomb's custom domain; it works once the domain resolves).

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
  "Al een code?"). Buying, restoring and entering a code open at once (no adult question since 21 Dec
  2026: Cortibo is for grown-ups; Google Play's own purchase sheet confirms a buy).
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
- Behind the flag `code-ophalen`: someone who bought through Google Play sees "Mijn code voor andere
  apparaten" in Instellingen, which shows their code as plain text. Other apps are named only after a
  code was accepted or claimed (never on the paywall or the empty code field), never a place or a
  price to buy; no link (`tests/e2e/devices.spec.mjs`). Bazibo's note on the store rules:
  [store-compliance.md](https://github.com/MWest2020/bazibo/blob/main/docs/reference/store-compliance.md).

### The flags in the app

The platform's own flags (`home-secties`, `kiss`, `taal-en` and one per game) are `"on"` since 18 Dec
2026 (the first production version, issue #46); `legpuzzel`, `schuifpuzzel`, `legpuzzel-foto` and
`honeybomb-woorden` since 21 Dec 2026 (Mark, 19 Dec: "mooi werk, mag maandag live"): every build has
them, and they call nothing outside the app. The own photo needs no permission on Android (the camera
app through Capacitor's file chooser, docs/how-to/ios.md). The app speaks the device's language (Dutch or English) unless Instellingen › Taal says
otherwise; the emulator check (`scripts/android-emulator.mjs`) accepts both.

#### The code's flags (16 Dec 2026)

`platform.flags` (`code-tellen`, `code-ophalen`, `apparaten-vergeten`; docs/design.md "The code's
devices") are decided when the app is built: `scripts/build-app.mjs` writes `"off"` for every
`"preview"` flag, and the app's CSP stays `connect-src 'self'`. A **test build** turns them on and
lets the app reach exactly their addresses at `https://api.westerweel.work`:

```sh
ZIRABO_TEST_FLAGS=1 npm run app:sync
gh workflow run android.yml -R MWest2020/zirabo -f version_code=<n> -f version_name=<x.y.z> -f test_flags=true [-f upload=true]
```

A test build is for the internal testing track only: never promote it to production. For production
the flags become `"on"` in `public/config.json`, after the Play Data safety form is changed
(store/forms.md step 11).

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
launch screens, `store/play-icon-512.png` and the feature graphics (nl, en) from
`design/app/*.svg`: Cortibo's own icon, variant A "Raster" (a 4x4 puzzle grid whose filled cells spell a
Z). The three variants are in `design/app/variants/`; `node scripts/icon-sheet.mjs sheet.png` draws them
side by side. To take another, copy its two files over `design/app/background.svg` and
`foreground.svg` and run `npm run app:icons` again.

**CI:** the workflow `android` builds the AAB on every pull request (unsigned: a pull request's code
never sees the upload key) and the signed AAB on every push to main that touches the app (artifact
`zirabo-aab`, 14 days; signature and upload certificate checked; the repository is public, so a run's artifact can be
downloaded by anyone signed in to GitHub, which is harmless for an AAB), and starts the debug APK on an emulator
(`scripts/android-emulator.mjs`: the home, a tap on Sudoku opens its page, back returns, no crash, none
of the website's selling words). Run it by hand for a release (from main only):

```sh
gh workflow run android.yml -R MWest2020/zirabo -f version_code=<n> -f version_name=<x.y.z> [-f upload=true]
```

## The upload key

Play App Signing: Google keeps the app signing key; we hold only the upload key (made 15 Dec 2026).

- keystore `~/.config/zirabo/upload-keystore.jks` (PKCS12, alias `upload`, RSA 4096, valid to 2054)
  and `~/.config/zirabo/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`,
  `keyPassword`), both 0600; `android/app/build.gradle` reads `$ZIRABO_KEYSTORE_PROPERTIES`, else
  that file; without either the release is unsigned.
- repository secrets `ZIRABO_UPLOAD_KEYSTORE_B64` and `ZIRABO_UPLOAD_KEYSTORE_PASSWORD` (the
  workflow `android`).
- backup: OpenBao KV v2 `kv/zirabo/play-upload` (written 16 Dec 2026, version 1; fields `keystore_b64`,
  `store_password`, `key_alias`, `key_password`, `cert_sha256`), as Bazibo's `kv/bubbels/play-upload`. Checked
  after writing: `cert_sha256` read back equals the certificate below, and the keystore decoded from
  `keystore_b64` has the same SHA-256 as the local file. Read a field from jumpy (homelab runbook
  "Key backups", section "Other secrets in OpenBao KV"):

  ```sh
  R=$(kubectl -n openbao get secret openbao-keys -o jsonpath='{.data.root_token}' | base64 -d)
  kubectl -n openbao exec -i openbao-0 -- env BAO_ADDR=http://127.0.0.1:8200 BAO_TOKEN=$R \
    bao kv get -field=cert_sha256 kv/zirabo/play-upload </dev/null
  ```
- upload certificate SHA-256:
  `71:79:D0:E7:FB:37:C3:EF:06:CC:E0:96:D3:4D:D1:41:78:D2:21:DE:34:A0:A1:7D:03:85:ED:18:FF:1C:F5:AE`

Lost or leaked: Play Console › Test and release › App integrity › Upload key reset, with a new key's
certificate. Never commit a keystore (`*.jks`, `keystore.properties` are ignored).

## Every release: the checklist

Every store release goes to **all three platforms together**: the website (cortibo.nl), Google Play and the
App Store, from **one production commit** and under **one version name** (Mark, 29 Dec 2026: "we ontwikkelen, net
als Bazibo, voor alle drie de platforms"; Bazibo `docs/release.md`). Mark's approval of a release ("live",
"stores") covers both store submissions; the agent sends both, Play through `play-release.py`, iOS through the
App Store Connect API (`scripts/app-store.py ... submit`). Between 21 and 29 Dec 2026 iOS stayed at 1.0 while
Play went to 1.3.0, because only the Android build was ever started after 1.0 and the iOS submit was left as
Mark's click; 1.4.0 (29 Dec 2026) is the first release sent to both.

In this order. Step 4 is required (Mark, 23 Dec 2026: "Store
vermelding Cortibo moet ook up to date. (Altijd een check bij de store en builds.)").

1. **Release notes**: `store/release/<x.y.z>.json`, nl-NL, en-US, de-DE, fr-FR and es-ES (since 1.6.0), at most 500 characters each;
   all but the Dutch proofread (agy).
   **Code flags**: a code flag (`code-tellen`, `code-ophalen`, `apparaten-vergeten`) reaches a store build only
   as `"on"` (`"web"` and `"preview"` are `"off"` there); before one goes `"on"`, Play Data safety and App
   Privacy are changed (store/forms.md step 11). `code-tellen` is `"web"` since 24 Dec 2026.
2. **Build, both apps, from the production commit** (the one cortibo.nl serves; main at that commit):
   ```sh
   gh workflow run android.yml -R MWest2020/zirabo --ref main -f version_code=<next code> -f version_name=<x.y.z>
   gh workflow run ios.yml -R MWest2020/zirabo --ref main -f version=<x.y.z> -f upload=true
   ```
   (the next version code: `play-internal.py --next-code`; docs/how-to/ios.md). Note the commit each run came from.
   GitHub's hosted macOS runners are sometimes full: a run cancelled with "The job was not acquired by Runner of
   type hosted" ran no step; `gh run rerun <id>` until one takes it (Dec 2026: two to four attempts).
3. **Internal testing**: `scripts/play-internal.py --aab … --version-code … --commit`.
4. **Store listing check** (every build, also when nothing seems to change):
   - Compare `store/listing-nl.md`, `store/listing-en.md` and `store/talen/listing-*.md` (title, short and full description) with what
     THIS build shows: the number of games (the names are on https://cortibo.nl/puzzels/, not in the short description,
     Mark, 30 Dec 2026), new features, what is free and what
     the full version adds (`needsUnlock` in `public/js/klassiek/platform.js`), no claim the build does not
     keep (no ads, no account, no tracking, offline), no price in the shared text (Play € 1,00, App Store
     € 0,99), nothing about a parental question. `tests/unit/store-listing.test.mjs` fails in CI when a game
     the build shows is not counted, or is missing from the App Store review notes, or the screenshot sets differ; the rest is reading.
   - Compare the screenshots (`store/screenshots/<nl|en>/{phone,tablet}/`, `store/app-store/<nl|en>/{iphone,ipad}/`)
     with the build: a screen that changed, or a new game worth showing, means new shots
     (`node scripts/store-screenshots.mjs` and `--ios`, against `npm run dev` at the build's commit; look at
     every shot before committing).
   - Compare with what the stores show now: the public Play page (or Play Console › Store listing) and,
     for iOS, `app-store.py check` and the App Store page; a store can lag the repo.
   - iOS: `store/app-store.md` (keywords, promotional text, review notes) for the next iOS version.
   - Anything out of date is fixed **in the same release**: one PR with the texts and screenshots,
     merged before step 5.
5. **Production**, on Mark's approval of the release, both stores:
   - Play: `scripts/play-release.py --version-code <n> --name <x.y.z> --notes store/release/<x.y.z>.json --listing
     --commit` (the release and the listing in one edit, one review; dry run first, without `--commit`). Exit 4 =
     earlier changes still in review: run it again later.
   - App Store: `scripts/app-store.py --version <x.y.z> texts shots`, then `build <n.m>` once the build is VALID,
     `check`, and `submit` (docs/how-to/ios.md). A version already in review is not replaced without asking Mark.
6. **After**: the store page shows the new version and listing (Play Console › Publishing overview, or a
   read-only edit); the roadmap (`docs/reference/roadmap.yml`) records it with the evidence.

## Release to internal testing

`scripts/play-internal.py` writes only the **internal** track, as a draft release; never another
track, never a review. The key: `$ZIRABO_PLAY_KEY`, else `~/.config/zirabo/play-service-account.json`,
else Bazibo's service account (`~/.config/bubbels/play-service-account.json`, the same Play account).

```sh
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --check       # exit 3: not in Play yet, or no access
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --next-code
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --aab <aab> --version-code <n> --name <x.y.z> [--notes store/release/<x.y.z>.json] [--commit]
```

Play keeps a draft app's releases as drafts: roll it out to the testers in Play Console › Test and
release › Testing › Internal testing. Every commit asks for `changesInReviewBehavior=ERROR_IF_IN_REVIEW`.
For the workflow's `upload`, the repository also needs the secret `PLAY_SERVICE_ACCOUNT_JSON`.

### Release to production

Only on Mark's word (the first production version: issue #46, 17 Dec 2026). `scripts/play-release.py`
puts a version code that is already on Google Play (uploaded to internal testing first) on the
production track, with the release notes from `store/release/<version>.json` (nl-NL, en-US):

```sh
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-release.py --version-code <n> --name <x.y.z> --notes store/release/<x.y.z>.json [--draft] [--listing] [--commit]
```

`--listing` puts the store listing (as `scripts/play-listing.py` below: texts, contact, graphics,
screenshots) into the **same edit** as the release (since 23 Dec 2026). Use it for every release whose
listing changed: on a published app both go to Google's review, and Play refuses a commit while an
earlier change is still in review (400 `CHANGES_ALREADY_IN_REVIEW`), so a release and a listing sent
separately wait on each other. That refusal exits 4 with nothing committed: run the same command again
later (a cron may retry it). Once the track holds the release, the command prints "nothing to do" and
changes nothing, so a retry after success is harmless. Never `CANCEL_IN_REVIEW_AND_SUBMIT`: that cancels
a review (Mark's call).

Without `--draft` the release is `completed` (100%); `--fraction 0.2` makes it a staged rollout. As
long as the app was never published, Play takes only a draft ("Only releases with status draft may be
created on draft app", checked 18 Dec 2026): then `--draft --commit`, and Mark sends it in Play Console
(Publishing overview › Send changes for review; the release itself: Test and release › Production ›
the release › Start rollout to Production). Rollback: Play cannot take a version back; halt a staged
rollout in Play Console, or ship the previous build under a higher version code.

### Store listing through the API

`scripts/play-listing.py` writes the store listing (nl-NL and en-US texts from `store/listing-*.md`),
the contact e-mail and the graphics (icon, feature graphic, phone and tablet screenshots per language from `store/`); never a
release or a track (for a listing that goes with a release: `play-release.py --listing`). Dry run without `--commit`; `--not-for-review` keeps the changes out of Play's
review (a published app would otherwise send them by itself). Exit 3 while the service account has no
access.

```sh
uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-listing.py [--commit [--not-for-review]]
```

### Mark's steps in Play Console

In order, with the literal values: [store/forms.md](../../store/forms.md). The Play API cannot
create an app, the first upload may have to be by hand, and Play only lets you create an in-app
product after a build with the BILLING permission is uploaded. Production waits on Mark's word.

## Not checked on this host

No emulator here (no KVM): the app's first real run is the CI emulator (AOSP image, no Google Play,
so not the purchase) and then the internal testing track on a phone.
