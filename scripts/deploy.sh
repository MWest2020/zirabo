#!/usr/bin/env bash
# Deploys public/ and functions/ to the Cloudflare Pages project "honeybomb".
#
#   scripts/deploy.sh            deploy as production (branch main)  -> honeybomb.pages.dev
#   scripts/deploy.sh preview    deploy as a preview of the current git branch
#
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
if [[ "${1:-}" == "preview" ]]; then
  branch="$(git rev-parse --abbrev-ref HEAD)"
fi
commit="$(git rev-parse --short HEAD)"
dirty=""
git diff --quiet || dirty=" (uncommitted changes)"

echo "Deploying ${commit}${dirty} to Pages project honeybomb, branch ${branch}"
npx wrangler pages deploy public \
  --project-name honeybomb \
  --branch "$branch" \
  --commit-hash "$(git rev-parse HEAD)" \
  --commit-message "deploy ${commit}${dirty}" \
  --commit-dirty="$([[ -n "$dirty" ]] && echo true || echo false)"
