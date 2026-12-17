#!/usr/bin/env bash
# Deploys public/ and functions/ to the Cloudflare Pages project "honeybomb".
#
#   scripts/deploy.sh            deploy as production (branch main)  -> honeybomb.pages.dev
#   scripts/deploy.sh preview    deploy as a preview of the current git branch -> <branch>.honeybomb.pages.dev
#                                the test build: everything open, a "Testversie" badge (scripts/stage-preview.sh,
#                                docs/how-to/test-build.md); refused on main
#
# Production deploys public/ itself, only after scripts/check-no-test-build.mjs found no test build in it.
# Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment, or in
# ~/.config/cloudflare/worldofnines.env (the token needs Pages edit rights).
# The script refuses to deploy when the puzzles fail validation or the unit tests fail.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" && -f "$HOME/.config/cloudflare/worldofnines.env" ]]; then
  set -a; . "$HOME/.config/cloudflare/worldofnines.env"; set +a
fi
: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"

node generator/validate.mjs --no-write
node --test tests/unit/ > /dev/null

branch=main
dir=public
if [[ "${1:-}" == "preview" ]]; then
  branch="$(git rev-parse --abbrev-ref HEAD)"
  # a preview of main (or a detached HEAD) would be the production deployment
  if [[ "$branch" == "main" || "$branch" == "HEAD" ]]; then
    echo "deploy.sh preview: check out a branch other than main first (this is '$branch')" >&2
    exit 1
  fi
  stage="$(mktemp -d)"
  trap 'rm -rf "$stage"' EXIT
  dir="$stage/public"
  scripts/stage-preview.sh "$dir"
else
  node scripts/check-no-test-build.mjs public
fi
commit="$(git rev-parse --short HEAD)"
dirty=""
git diff --quiet || dirty=" (uncommitted changes)"

echo "Deploying ${commit}${dirty} to Pages project honeybomb, branch ${branch}"
npx wrangler pages deploy "$dir" \
  --project-name honeybomb \
  --branch "$branch" \
  --commit-hash "$(git rev-parse HEAD)" \
  --commit-message "deploy ${commit}${dirty}" \
  --commit-dirty="$([[ -n "$dirty" ]] && echo true || echo false)"
