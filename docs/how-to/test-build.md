# The test build: everything open on a branch preview

Mark, 17 Dec 2026: "can you do a full unlock on the zirabo preview page?" Like Bazibo's acceptance
"Testversie": on a **branch preview** of the Pages project `honeybomb` every level, the archive and
every game are open as if the full version were bought, with a small **Testversie** badge at the top
of every page so nobody takes it for the real thing. Nothing to buy, no code. Instellingen › Volledige
versie says "Testversie: alles is open op deze testpagina…".

## Where it is on, and where never

| Host | Test build |
|---|---|
| `<branch>.honeybomb.pages.dev` (a branch alias, from `scripts/deploy.sh preview`) | **on** |
| `<hash>.honeybomb.pages.dev` of a **preview** deployment | **on** |
| `honeybomb.pages.dev` (the production deployment, behind Access) | never |
| `<hash>.honeybomb.pages.dev` of a **production** deployment | never (production carries `TEST_BUILD = null`) |
| `honeybomb.westerweel.work`, `zirabo.westerweel.work`, `*.zirabo.pages.dev` | never |
| `localhost` (`npm run dev`, the e2e server) | never |
| the Android app (and any later iOS app) | never |

No address, query (`?test=1`), fragment, storage or setting turns it on: `test-unlock.js` reads only
the hostname and the build's own file.

## How

```sh
git switch -c my-branch        # never main: deploy.sh refuses a preview of main
scripts/deploy.sh preview      # https://my-branch.honeybomb.pages.dev (behind Cloudflare Access)
```

`scripts/deploy.sh preview` stages a copy of `public/` (`scripts/stage-preview.sh`) in which
`js/klassiek/test-build.js` is `scripts/test-build.on.js` and the service worker's cache name ends in
`-test`, and deploys that copy. `public/` itself is never changed.

## Two locks, both needed

1. **The build.** `public/js/klassiek/test-build.js` is `export const TEST_BUILD = null;` in the
   repository, so in production and in the app. `scripts/check-no-test-build.mjs` fails a build that has
   anything else in that file, the test build's marker or its sentences anywhere, or a `-test` cache name.
   It runs in:
   - `npm test` (`tests/unit/test-build.test.mjs`: `public/` is clean, and the guard catches the staged copy);
   - CI (`ci.yml`, step "No test build in what goes to production");
   - `scripts/deploy.sh` before a production deploy;
   - `scripts/build-app.mjs` on `app/www/` (the app's build stops);
   - `android.yml` on `app/www/` and `android/app/src/main/assets/public` after `cap sync`, and on
     `base/assets/public` unpacked from the AAB that goes to Google Play.
2. **The host.** `public/js/klassiek/test-unlock.js` opens everything only when the build says so
   **and** the host is exactly one label before `honeybomb.pages.dev`
   (`^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.honeybomb\.pages\.dev$`, lower-cased, one trailing dot
   allowed) **and** the page is not inside Capacitor. A test build that reached
   `honeybomb.pages.dev` or `honeybomb.westerweel.work` by mistake stays locked there.

Tests: `tests/unit/test-build.test.mjs` (the host rule with its edge cases, the guard, deploy.sh, the
workflows) and `tests/e2e/test-build.spec.mjs` (the pages on `https://feat-test-unlock.honeybomb.pages.dev`,
`https://honeybomb.pages.dev` and `https://honeybomb.westerweel.work`, answered by the local server).

## Not (yet)

- No switch to lock a test build again to try the purchase (Bazibo has one). To test buying or a
  code, use localhost or `honeybomb.pages.dev`.
