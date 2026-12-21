# Cortibo's public site and the acceptance site

Two Cloudflare Pages projects in Mark's account, kept apart on purpose (Mark, 15 Dec 2026: "Zirabo.westerweel.work
was ook goed. Beter zelfs"):

| | Public site | Acceptance site |
|---|---|---|
| Address | **https://zirabo.westerweel.work** (also `zirabo.pages.dev`, `noindex`) | `honeybomb.pages.dev`, `<branch>.honeybomb.pages.dev`; and since 18 Dec 2026 the custom domains **https://cortibo.nl** and `www.cortibo.nl` (public, not behind Access: production, `site.canonicalOrigin`, the store listings' website and privacy URL `https://cortibo.nl/privacy/`) |
| Pages project | `zirabo` | `honeybomb` (cannot be renamed) |
| What | the landing page (`site/index.html`) and the privacy policy (`/privacy/`, nl + en) | the whole platform: since 21 Dec 2026 on cortibo.nl exactly as in the apps (`klassiekPublic`, `unlock.codePublic` true; `/` goes to the home `/puzzels/`, Honeybomb at `/honeybomb/`), previews |
| Who | everyone | Mark only: Cloudflare Access app "honeybomb preview (private)" on `honeybomb.pages.dev` and `*.honeybomb.pages.dev` |
| Build | `node scripts/build-site.mjs` → `dist/site/` (an allowlist, no script, no Function) | `public/` + `functions/` |
| Deploy | `scripts/deploy-site.sh` | `scripts/deploy.sh [preview]` |

The public site never gets a puzzle by accident: `scripts/build-site.mjs` copies only the files on
its allowlist, drops the privacy page's theme script, and stops when the result holds a stray file,
a `.js` file, a `<script>` or a link to a puzzle page; `tests/unit/site.test.mjs` (CI) checks the
same. `scripts/deploy-site.sh` runs wrangler from an empty temporary directory, so the repository's
`functions/` (Honeybomb's share pages) and the `honeybomb` project's `wrangler.toml` are not picked up.
Its `_headers` allow no script at all (`script-src 'none'`) and no framing.

The privacy page is one source, `public/privacy/index.html`: the app, the acceptance site and the
public site all serve it. Change it there (and `PRIVACY.md`), then `scripts/deploy-site.sh`.

## Deploy

```sh
scripts/deploy-site.sh            # production: https://zirabo.westerweel.work
scripts/deploy-site.sh preview    # https://<branch>.zirabo.pages.dev (public, noindex)
```

Token: `CLOUDFLARE_API_TOKEN` with Pages edit and `CLOUDFLARE_ACCOUNT_ID`, or
`~/.config/cloudflare/worldofnines.env`.

## Set up once (done 16 Dec 2026, at night)

The shell for every command below (the token never printed):

```sh
set -a; . ~/.config/cloudflare/worldofnines.env; set +a
CF=https://api.cloudflare.com/client/v4
A="$CLOUDFLARE_ACCOUNT_ID"
Z=5e1914abbbbbff7f35ccb5ec10ae8b38          # zone westerweel.work
H="Authorization: Bearer $CLOUDFLARE_API_TOKEN"
```

1. The project (direct upload, production branch `main`):
   ```sh
   curl -sf -X POST -H "$H" -H 'Content-Type: application/json' "$CF/accounts/$A/pages/projects" \
     -d '{"name":"zirabo","production_branch":"main"}' | jq '.success'
   ```
2. The first deploy: `scripts/deploy-site.sh`; check `https://zirabo.pages.dev/` and `/privacy/`.
3. The custom domain on the project:
   ```sh
   curl -sf -X POST -H "$H" -H 'Content-Type: application/json' "$CF/accounts/$A/pages/projects/zirabo/domains" \
     -d '{"name":"zirabo.westerweel.work"}' | jq '.result.status'
   ```
4. The DNS record (through the API, Pages does not make it; the only DNS change):
   ```sh
   curl -sf -X POST -H "$H" -H 'Content-Type: application/json' "$CF/zones/$Z/dns_records" \
     -d '{"type":"CNAME","name":"zirabo","content":"zirabo.pages.dev","proxied":true,"comment":"Cortibo public site (MWest2020/zirabo docs/how-to/public-site.md)"}' | jq '.result.id'
   ```
5. Wait until the domain is `active` (certificate issued), then verify:
   ```sh
   curl -sf -H "$H" "$CF/accounts/$A/pages/projects/zirabo/domains/zirabo.westerweel.work" | jq -r '.result.status'
   curl -sI https://zirabo.westerweel.work/ | head -1            # HTTP/2 200
   curl -sI https://zirabo.westerweel.work/privacy/ | head -1    # HTTP/2 200
   curl -sI https://zirabo.westerweel.work/puzzels/ | head -1    # HTTP/2 404: no puzzles here
   curl -sI https://honeybomb.pages.dev/puzzels/ | grep -i '^location'   # still to cloudflareaccess.com
   ```

The Access application stays as it is: it covers `honeybomb.pages.dev` and `*.honeybomb.pages.dev`
only, so the acceptance site stays private and the public project is not behind it.

## Rollback

Same shell as above. Each step is instant and loses no data; the repository is not involved.

1. **Take the address down** (the kill switch; `zirabo.westerweel.work` stops resolving within a minute):
   ```sh
   id=$(curl -sf -H "$H" "$CF/zones/$Z/dns_records?type=CNAME&name=zirabo.westerweel.work" | jq -er '.result[0].id') &&
   curl -sf -X DELETE -H "$H" "$CF/zones/$Z/dns_records/$id" | jq '.success'
   ```
2. **Remove the custom domain** from the project:
   ```sh
   curl -sf -X DELETE -H "$H" "$CF/accounts/$A/pages/projects/zirabo/domains/zirabo.westerweel.work" | jq '.success'
   ```
3. **Remove the project** (only to undo everything; `zirabo.pages.dev` goes with it):
   ```sh
   curl -sf -X DELETE -H "$H" "$CF/accounts/$A/pages/projects/zirabo" | jq '.success'
   ```

**A bad deploy only** (content, not the address): put the previous deployment back.

```sh
curl -sf -H "$H" "$CF/accounts/$A/pages/projects/zirabo/deployments?env=production" | jq -r '.result[] | [.id, .created_on, .deployment_trigger.metadata.commit_hash[0:7]] | @tsv'
curl -sf -X POST -H "$H" "$CF/accounts/$A/pages/projects/zirabo/deployments/<previous id>/rollback" | jq '.success'
```

Mind: once Play Console has `https://zirabo.westerweel.work/privacy/` as the privacy policy URL
(store/forms.md), taking the address down breaks that link; put the GitHub address
`https://github.com/MWest2020/zirabo/blob/main/PRIVACY.md` back in Play Console first.
