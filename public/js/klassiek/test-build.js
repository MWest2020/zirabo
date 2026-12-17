// The test build's switch (docs/how-to/test-build.md). In this repository, on the website as it goes
// to production and in the Android app it is null: nothing is unlocked by it. Only the copy that
// scripts/stage-preview.sh makes for a branch preview (`scripts/deploy.sh preview`) gets
// scripts/test-build.on.js in its place, and test-unlock.js opens it only on <branch>.honeybomb.pages.dev.
// scripts/check-no-test-build.mjs (npm test, ci.yml, the app build, android.yml and the production
// deploy) fails when this file is anything but `//` comment lines and the line below.
export const TEST_BUILD = null;
