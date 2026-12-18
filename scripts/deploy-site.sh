#!/usr/bin/env bash
# Deploys Cortibo's PUBLIC site (the landing page and the privacy policy, scripts/build-site.mjs) to the
# Cloudflare Pages project "zirabo": https://zirabo.westerweel.work (docs/how-to/public-site.md).
# The puzzles never go here: they stay on the acceptance site (project "honeybomb", behind Access,
# scripts/deploy.sh).
#
#   scripts/deploy-site.sh            production (branch main)  -> zirabo.westerweel.work, zirabo.pages.dev
#   scripts/deploy-site.sh preview    a preview of the current branch -> <branch>.zirabo.pages.dev
#
# Needs CLOUDFLARE_API_TOKEN (Pages edit) and CLOUDFLARE_ACCOUNT_ID in the environment, or in
# ~/.config/cloudflare/worldofnines.env.
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" && -f "$HOME/.config/cloudflare/worldofnines.env" ]]; then
  set -a; . "$HOME/.config/cloudflare/worldofnines.env"; set +a
fi
: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"

case "${1:-}" in
  "") branch=main ;;
  preview)
    branch="$(git rev-parse --abbrev-ref HEAD)"
    if [[ "$branch" == main || "$branch" == HEAD ]]; then
      echo "a preview needs a branch other than main (this is ${branch}); production is scripts/deploy-site.sh without arguments" >&2
      exit 1
    fi
    ;;
  *) echo "usage: $0 [preview]" >&2; exit 2 ;;
esac

if ! out="$(node --test tests/unit/site.test.mjs tests/unit/pages.test.mjs 2>&1)"; then
  echo "$out" >&2; exit 1
fi
node scripts/build-site.mjs
commit="$(git rev-parse --short HEAD)"
dirty=""
git diff --quiet HEAD -- site public scripts/build-site.mjs || dirty=" (uncommitted changes)"

# wrangler run from an empty directory outside the repository: it would otherwise pick up ./functions
# (Honeybomb's share pages) and the honeybomb project's wrangler.toml
root="$PWD"
stage="$(TMPDIR=/tmp mktemp -d)"
trap 'rm -rf "$stage"' EXIT
[[ "$stage" != "$root"/* ]] || { echo "staging directory $stage is inside the repository" >&2; exit 1; }
cp -r dist/site "$stage/site"

echo "Deploying ${commit}${dirty} to Pages project zirabo, branch ${branch}"
cd "$stage"
"$root/node_modules/.bin/wrangler" pages deploy site \
  --project-name zirabo \
  --branch "$branch" \
  --commit-hash "$(git -C "$root" rev-parse HEAD)" \
  --commit-message "public site ${commit}${dirty}" \
  --commit-dirty="$([[ -n "$dirty" ]] && echo true || echo false)"
