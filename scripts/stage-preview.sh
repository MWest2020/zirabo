#!/bin/sh
# Stages public/ for a branch preview of the Pages project "honeybomb" (docs/how-to/test-build.md),
# used by `scripts/deploy.sh preview`. The site's files are copied unchanged, except two:
#   js/klassiek/test-build.js  becomes scripts/test-build.on.js: on <branch>.honeybomb.pages.dev every
#                level, the archive and every game are open, with a small "Testversie" badge;
#   sw.js        its cache name gets "-test", so a test build never shares a cache name with production.
# Production never runs this script (`scripts/deploy.sh` without `preview` deploys public/ itself, after
# scripts/check-no-test-build.mjs), and public/js/klassiek/test-unlock.js opens nothing on
# honeybomb.pages.dev or honeybomb.westerweel.work even if this copy got there by mistake.
# Usage: scripts/stage-preview.sh <out dir>   (the dir is emptied first)
set -eu
out=${1:?usage: scripts/stage-preview.sh <out dir>}
cd "$(dirname "$0")/.."
case "$(cd "$(dirname "$out")" 2>/dev/null && pwd)/$(basename "$out")" in
  "$(pwd)"|"$(pwd)/public"|"$(pwd)/public/"*) echo "stage-preview: refusing to stage into the repository or public/" >&2; exit 1 ;;
esac
rm -rf "$out"
cp -R public "$out"
cp scripts/test-build.on.js "$out/js/klassiek/test-build.js"
sed -i.bak "s/^const CACHE = '\([^']*\)';/const CACHE = '\1-test';/" "$out/sw.js" && rm "$out/sw.js.bak"
grep -q "^const CACHE = '[^']*-test';" "$out/sw.js" || { echo "stage-preview: could not mark the cache name in sw.js" >&2; exit 1; }
echo "staged the test build in $out"
