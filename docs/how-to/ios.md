# The iOS app: build, TestFlight and the App Store

Cortibo for iPhone and iPad (Mark, 17 Dec 2026: "an iOS build of Zirabo in App Store Connect, ready
for my Submit for Review"). Bundle ID `work.westerweel.zirabo`, name "Cortibo". Built the way Bazibo
builds its iOS app (MWest2020/bazibo `docs/how-to/ios.md`): Capacitor around the same pages as the
Android app ([android.md](android.md)), Apple's In-App Purchase through `cordova-plugin-purchase`.

There is no Mac. The workflow [`ios`](../../.github/workflows/ios.yml) builds on GitHub's macOS runners:
on a pull request that touches the app it builds for the simulator (no signing, no secrets); started by
hand from main it signs, uploads to App Store Connect and the build shows in TestFlight. Every release goes
to the App Store together with Google Play and the website ([android.md](android.md#every-release-the-checklist));
Mark's approval of the release covers the submission, which the agent sends through the API:
`scripts/app-store.py --version <x.y.z> submit` (below). 1.0 was submitted by Mark (21 Dec 2026); from 1.4.0 (29 Dec
2026, his mail "Please live asap and stores" and chat "net als Bazibo, voor alle drie de platforms") the agent does.

## What is set up (18 Dec 2026)

| What | Value |
| --- | --- |
| Team ID | `3FWK4VPKK8` (Mark Westerweel, individual; the same team as Bazibo and Nines) |
| Bundle ID | `work.westerweel.zirabo`, registered through the API as "Zirabo" (kept at the rename) (id `9TLG7ZLRJK`, In-App Purchase on) |
| Certificate | Apple Distribution: Mark Westerweel (id `KP395V3XTH`, until 2 Dec 2027; Bazibo's) |
| Profile | "Zirabo App Store", App Store distribution (id `R3TSX6D63V`, until 2 Dec 2027) |
| App Store Connect app | Mark creates it once by hand (below); the API cannot |

The profile is on the agent host as `~/.config/apple/zirabo_appstore.mobileprovision` (0600), next to
the certificate's `.p12` and the API key Bazibo uses. The secrets are in the GitHub environment `ios` of
this repository, which only the branch `main` may use; never committed, never printed:

| Secret | Holds |
| --- | --- |
| `IOS_DIST_P12` | base64 of `~/.config/apple/dist.p12` (certificate and private key) |
| `IOS_DIST_P12_PASSWORD` | the content of `~/.config/apple/dist.p12.pass` |
| `IOS_PROFILE` | base64 of `~/.config/apple/zirabo_appstore.mobileprovision` |
| `ASC_KEY_ID`, `ASC_ISSUER_ID` | the App Store Connect API key (`~/.config/apple/asc.env`) |
| `ASC_KEY_P8` | the `.p8` of that key, as text |

## What the app is

- **The same pages as the Android app**: `scripts/build-app.mjs` writes `app/www/` (no payment link, no
  service worker, the code's flags decided at build time), `npx cap sync ios` copies it into
  `ios/App/App/public`. The app starts at `/puzzels/index.html` (`server.appStartPath`) at
  `capacitor://localhost`.
- **Folder pages.** Capacitor answers every path without a file name with the root `index.html`
  (Honeybomb). `ios/App/App/ZiraboViewController.swift` (its `FolderPages` router) answers a folder that
  has an `index.html` in the app (`/klassiek/sudoku/`, `/about`) with that file, as the Android app's
  `MainActivity` does.
- **Back.** iOS has no back button: a swipe from the left edge goes back a page, as in Safari
  (`allowsBackForwardNavigationGestures`). Every game page has its own link home.
- **The store's words.** `platform.js` `appPlatform()` tells the apps apart; `byStore(android, ios)`
  picks the text. The iOS app says "Kopen via de App Store", "Apple Account", and never Google Play:
  `public/js/native.js` removes the privacy page's Android-only lines (`data-store="android"`).
- iOS 16 or newer (`IPHONEOS_DEPLOYMENT_TARGET`). A code needs Ed25519 in WebKit, iOS 17 or newer; an
  older iOS gets "Werk je iPhone of iPad bij naar iOS 17 of nieuwer om een code te gebruiken."
- Icon and launch screen: `npm run ios:icons` (`scripts/ios-icons.mjs`) from `design/app/*.svg`, the
  Android icon's drawings; the 1024 px icon has no alpha channel (App Store Connect refuses one).

## The full version on iOS

The same as on Google Play: one Non-Consumable in-app purchase, **`full_unlock`** (the Play product's id),
€ 0,99 (Apple's price point nearest € 1 in the Netherlands), Family Sharing on.

- `billing-native.js` registers `APPLE_APPSTORE` / `full_unlock` / `NON_CONSUMABLE` and starts the App
  Store without the app receipt (`needAppReceipt: false`, as Bazibo). No receipt server: the purchase is
  delivered and finished on the device.
- **StoreKit does not report an earlier purchase at a start** (the plugin's StoreKit 1 bridge, no
  receipt validation). So in the iOS app only "owned" counts outside a restore (`storeSays` in
  `platform.js`): the kept answer stays after a restart, and only "Aankoop herstellen" that finds
  nothing closes the full version again. Restore waits up to 8 s for StoreKit to hand the purchase
  over; cancelling the Apple Account sign-in it asks for just closes the dialog.
- **Refunds** are therefore not taken back on a device that is open already (there is no restore
  button once everything is open, and StoreKit 1 has no revocation without a receipt server). A
  € 0,99 risk, chosen over ever relocking a buyer; StoreKit 2 (`Transaction.currentEntitlements`)
  would fix it if it ever matters.
- **Where:** Instellingen (the gear) has "Alles open voor € 0,99", "Aankoop herstellen" and "Al een
  code? Vul hem hier in"; a locked level or the archive opens the offer with "Kopen via de App Store",
  "Aankoop herstellen" and "Later". Buying and restoring go straight to Apple's own purchase sheet (no
  adult question since 21 Dec 2026: Cortibo is for grown-ups, not in the Kids category).
- **A code** (App Store Review Guideline 3.1.3(b), multiplatform services; Bazibo
  `docs/reference/store-compliance.md`): content bought elsewhere may open the app as long as the same
  item is an in-app purchase. So the code entry is in Instellingen only: never under Apple's buy button,
  never after a restore or a failed purchase (on Android both offer it), no price, link or website for
  it (3.1.1). The code is checked offline; with the code's flags off nothing is sent.
- `tests/e2e/ios.spec.mjs` (a stand-in iOS app, `tests/fake-play.mjs` with `platform: 'ios'`) and
  `tests/unit/app.test.mjs` check this.
- **Testing the purchase in TestFlight:** a TestFlight build buys in Apple's sandbox, free, with the
  tester's own Apple Account. Buy, close the app fully and open it again (still open), delete and
  reinstall it, then "Aankoop herstellen".

## Privacy and export compliance

- `Info.plist`: `ITSAppUsesNonExemptEncryption = false` (only the encryption built into iOS), Dutch and
  English (`CFBundleLocalizations`), no tracking keys, no microphone or location; the camera only for the
  own photo (below).
- `PrivacyInfo.xcprivacy`: no tracking, no tracking domains, no collected data, no required-reason API
  in the app's own code (Capacitor's frameworks carry their own manifests).
- App Privacy in App Store Connect: **"Data Not Collected"**. True while the code's flags
  (`code-tellen`, `code-ophalen`, `apparaten-vergeten`) are off in store builds. Turning one on for iOS
  means: declare what it sends in `PrivacyInfo.xcprivacy` and change App Privacy first
  (`tests/unit/ios.test.mjs` fails otherwise). `code-ophalen` stays off in the iOS app anyway: the issuer
  has no App Store claim for Cortibo (`devices.js` `APPLE` is empty).
- **Legpuzzel's and Schuifpuzzel's own photo** (flag `legpuzzel-foto`, `on` since 21 Dec 2026): `Info.plist`
  has `NSCameraUsageDescription` (WKWebView's "Take Photo" in a file input needs it; the photo library
  picker needs no key), translated in `en.lproj/InfoPlist.strings` and `nl.lproj/InfoPlist.strings`
  (a variant group in the Xcode project's resources; `tests/unit/foto.test.mjs` and `ios.test.mjs` check
  it). The photo stays on the device, so App Privacy stays "Data Not Collected":
  - en: `Take a photo to do it as a jigsaw. The photo stays on your device.`
  - nl: `Maak een foto om als legpuzzel te leggen. De foto blijft op je apparaat.`
  Android needs no permission: Capacitor's file chooser starts the camera app through an intent and the
  existing FileProvider, without the `CAMERA` permission (which the manifest must keep undeclared); the
  manifest only says it looks for a camera app (`<queries>` for `IMAGE_CAPTURE`, needed from Android 11).

## Mark, once: create the app in App Store Connect

1. Open https://appstoreconnect.apple.com and go to **Apps**.
2. Click **+**, then **New App**.
3. Fill in:
   - Platforms: **iOS**
   - Name: `Cortibo` (`scripts/app-store.py texts` then sets "Name" from store/app-store.md: `Cortibo: puzzels & spellen`, Mark's Play title)
   - Primary Language: **Dutch**
   - Bundle ID: `Zirabo - work.westerweel.zirabo` (the bundle ID keeps its registered name)
   - SKU: `zirabo-ios`
   - User Access: **Full Access**
4. Click **Create**.

Then the agent runs the workflow and `scripts/app-store.py` (below).

## Build and upload

Every store build follows the release checklist in [android.md](android.md#every-release-the-checklist),
the store listing check (step 4) included: the App Store texts in `store/app-store.md` and the
screenshots in `store/app-store/` must match the build before it is submitted.

```sh
gh workflow run ios.yml -R MWest2020/zirabo --ref main -f version=1.0 -f upload=true
```

- version: the version in App Store Connect (`1.0`); the build number is the run number and the attempt
  (`3.1`, a re-run `3.2`).
- The job checks the signature, the embedded profile, the privacy manifest, the bundle ID, the version
  and the encryption key in the IPA, then uploads with `xcrun altool` and the API key. Apple processes
  the build (10 to 30 minutes); then it is in TestFlight.

## The App Store page: `scripts/app-store.py`

The texts and settings are in [`store/app-store.md`](../../store/app-store.md); the description is the Play
listing's. The script uses the API key in `~/.config/apple/asc.env`:

```sh
A="uv run --with pyjwt[crypto]==2.10.1 --with requests==2.34.2 python -I scripts/app-store.py"
$A check                     # the app, version 1.0, the purchase, the builds
$A app texts iap shots       # price, availability, category, age rating; texts and review notes; full_unlock; screenshots
$A build 3.1                 # attach build 3.1 (once VALID) to version 1.0
$A --version 1.4.0 submit    # App Review (the release approved by Mark)
```

A later version, step by step (1.4.0, 29 Dec 2026):

```sh
gh workflow run ios.yml -R MWest2020/zirabo --ref main -f version=1.4.0 -f upload=true
$A --version 1.4.0 texts shots     # makes the version; texts, What's New (store/release/1.4.0.json), screenshots
$A --version 1.4.0 build <n.m>     # once the build is VALID (10 to 30 minutes after the upload)
$A --version 1.4.0 check           # the version, its build, open review submissions
$A --version 1.4.0 submit          # refuses while another submission waits or is in review
```

`--version X.Y` (first) works on another version than 1.0, and makes it when App Store Connect has none
yet (never submitted). The repo's texts and screenshots always describe the NEXT version: `app`,
`texts`, `shots` and `build` refuse a version Apple no longer lets anyone change (in review, approved,
for sale). Since 23 Dec 2026 1.0 is for sale (build 45.1, eleven games); the next version takes the
1.3.0 texts: `$A --version 1.3.0 texts shots`, then `build <n>` once the iOS build of that content is
VALID, then Mark submits.

Screenshots: `node scripts/store-screenshots.mjs --ios` (with `npm run dev`) writes
`store/app-store/<nl|en>/iphone/` (1320 × 2868, the 6.9-inch iPhone) and `ipad/` (2064 × 2752, the
13-inch iPad), with the full version, and `store/app-store/iap-review.png` (the offer, for the purchase's
review).

What only App Store Connect's website can do, so Mark: **App Privacy** (App Store Connect › Cortibo ›
App Privacy › Get Started › "No, we do not collect data from this app" › Save › Publish). **Submit for Review**
goes through the API (`submit`) for every release he approved. A first in-app purchase goes to review together
with the version: on the version page, under "In-App Purchases and Subscriptions", select `full_unlock`
(approved since 23 Dec 2026, so later versions need nothing here).

## Renewing

The certificate and the profile run out on 2 Dec 2027 (Bazibo's how-to has the steps; for Cortibo the
profile is "Zirabo App Store" on bundle ID `9TLG7ZLRJK`). After a new profile: `gh secret set IOS_PROFILE
-R MWest2020/zirabo -e ios` with its base64.
