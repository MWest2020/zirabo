#!/bin/sh
# Stages public/ for a branch preview of the Pages project "honeybomb" (docs/how-to/test-build.md),
# used by `scripts/deploy.sh preview`. The site's files are copied unchanged, except two:
#   js/klassiek/test-build.js  becomes scripts/test-build.on.js: on <branch>.honeybomb.pages.dev every
#                level, the archive and every game are open, with a small "Testversie" badge;
#   sw.js        its cache name gets "-test", so a test build never shares a cache name with production.
# Production never runs this script (`scripts/deploy.sh` without `preview` deploys public/ itself, after
# scripts/check-no-test-build.mjs), and public/js/klassiek/test-unlock.js opens nothing on
# honeybomb.pages.dev or honeybomb.westerweel.work even if this copy got there by mistake.
# Usage: scripts/stage-preview.sh <out dir>                 the dir must not exist yet; it is made here
#        scripts/stage-preview.sh --check-target <out dir>  only says "allowed" or "refused" (exit 0 or 1)
# The script never deletes anything: a target that exists already is refused, as is / , the home
# folder, the repository itself and anything inside it.
set -eu
check=false
if [ "${1:-}" = "--check-target" ]; then check=true; shift; fi
out=${1:?usage: scripts/stage-preview.sh [--check-target] <out dir>}
# the target as an absolute, normalised path, from where the caller stands
abs=$(node -e 'console.log(require("node:path").resolve(process.argv[1]))' "$out")
cd "$(dirname "$0")/.."
repo=$(pwd -P)
why=""
case "$abs" in
  /|"$HOME"|"$repo"|"$repo"/*|"$(pwd)"|"$(pwd)"/*) why="it is /, the home folder or inside the repository" ;;
esac
if [ -z "$why" ] && { [ -e "$abs" ] || [ -L "$abs" ]; }; then why="it exists already"; fi
if [ -n "$why" ]; then
  echo "stage-preview: refused: $abs ($why; use a fresh path outside the repository)" >&2
  exit 1
fi
if [ "$check" = true ]; then echo "allowed: $abs"; exit 0; fi
mkdir "$abs"
cp -R public/. "$abs/"
cp scripts/test-build.on.js "$abs/js/klassiek/test-build.js"
sed -i.bak "s/^const CACHE = '\([^']*\)';/const CACHE = '\1-test';/" "$abs/sw.js" && rm "$abs/sw.js.bak"
grep -q "^const CACHE = '[^']*-test';" "$abs/sw.js" || { echo "stage-preview: could not mark the cache name in sw.js" >&2; exit 1; }
echo "staged the test build in $abs"
