#!/usr/bin/env bash
# Cortibo's two fonts (public/fonts/), made from the upstream variable fonts in google/fonts:
#   Newsreader (headings, served as "Cortibo Serif"): optical size pinned at 36, weight 500-700
#   Public Sans (text and puzzles, served as "Cortibo Sans"): weight 400-800
# both cut to Latin-1 plus the punctuation, arrows and euro sign the pages use. SIL OFL 1.1; the
# licences sit beside the fonts (public/fonts/OFL-*.txt) and in /licenses.txt.
#
#   scripts/subset-fonts.sh        (needs uv; downloads into a temporary folder, checks the sha256)
set -euo pipefail
cd "$(dirname "$0")/.."

NEWS_URL='https://raw.githubusercontent.com/google/fonts/main/ofl/newsreader/Newsreader%5Bopsz,wght%5D.ttf'
NEWS_SHA=8a08d13f8a6c0d51be379a60af84f945f65369a67e509ee3c3bdcc421254d7c1
SANS_URL='https://raw.githubusercontent.com/google/fonts/main/ofl/publicsans/PublicSans%5Bwght%5D.ttf'
SANS_SHA=d75a7dc1a27eb9e336d5b33f55489d2ecb5621bf694d5c43b2415bce2ca830a8
UNICODES='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215'

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -sfL -o "$tmp/news.ttf" "$NEWS_URL"
curl -sfL -o "$tmp/sans.ttf" "$SANS_URL"
echo "$NEWS_SHA  $tmp/news.ttf" | sha256sum -c --quiet
echo "$SANS_SHA  $tmp/sans.ttf" | sha256sum -c --quiet

run() { uv run --no-project --with fonttools==4.61.1 --with brotli==1.1.0 "$@"; }
run fonttools varLib.instancer "$tmp/news.ttf" opsz=36 wght=500:700 -o "$tmp/news-i.ttf"
run fonttools varLib.instancer "$tmp/sans.ttf" wght=400:800 -o "$tmp/sans-i.ttf"
run pyftsubset "$tmp/news-i.ttf" --unicodes="$UNICODES" --layout-features='*' --flavor=woff2 --output-file=public/fonts/zirabo-serif.woff2
run pyftsubset "$tmp/sans-i.ttf" --unicodes="$UNICODES" --layout-features='*' --flavor=woff2 --output-file=public/fonts/zirabo-sans.woff2
sha256sum public/fonts/*.woff2
