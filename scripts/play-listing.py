"""Cortibo's Play store listing through the Play Developer API (store/forms.md): the texts in nl-NL and
en-US (store/listing-*.md), the contact details (e-mail and the website https://zirabo.westerweel.work/,
which must answer 200 first, as must its /privacy/), and the graphics (icon, feature graphic, phone
and tablet screenshots, each language its own). Never a release or a track.

  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-listing.py [--commit [--not-for-review]]

Without --commit the edit is made, validated and deleted (a dry run). The commit asks for
changesInReviewBehavior=ERROR_IF_IN_REVIEW (it never cancels a review). On a published app Play sends
listing changes to review by itself; --not-for-review (changesNotSentForReview=true) keeps them in
Play Console until Mark sends them, and is what Play asks for when it answers "Changes cannot be sent
for review automatically". Exit 3 when Play does not let this key reach the app
(no access in Play Console > Users and permissions, or no app). The key: as scripts/play-internal.py.
"""
import re
import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
from importlib import import_module

play = import_module("play-internal")

ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "store"
SITE = "https://zirabo.westerweel.work/"
# Cortibo's public site (docs/how-to/public-site.md). The privacy policy URL, SITE + "privacy/", is set
# in Play Console under App content (store/forms.md step 6): the Play API has no field for it.
PRIVACY = SITE + "privacy/"
CONTACT = {"defaultLanguage": "nl-NL", "contactEmail": "mark@westerweel.work", "contactWebsite": SITE}
LANGS = {"nl-NL": "listing-nl.md", "en-US": "listing-en.md"}
# The screenshots per language (scripts/store-screenshots.mjs): phone, and one tablet set for both the
# 7-inch and the 10-inch slots. Play shows at most eight per kind.
SHOTS = ("1-puzzels", "2-honeybomb", "3-kruiswoord", "4-woordraden", "5-sterren", "6-schenken", "7-verdubbel", "8-kiezels")
shots = lambda lang, device: [f"screenshots/{lang}/{device}/{n}.png" for n in SHOTS]
IMAGES = {
    lang: {
        "icon": ["play-icon-512.png"],
        "featureGraphic": [graphic],
        "phoneScreenshots": shots(short, "phone"),
        "sevenInchScreenshots": shots(short, "tablet"),
        "tenInchScreenshots": shots(short, "tablet"),
    }
    for lang, short, graphic in (("nl-NL", "nl", "feature-graphic-1024x500.png"), ("en-US", "en", "feature-graphic-en-1024x500.png"))
}
LIMITS = {"title": 30, "shortDescription": 80, "fullDescription": 4000}


def listing(lang):
    """The texts of store/listing-<lang>.md: a paragraph's wrapped lines joined, paragraphs kept."""
    text = (STORE / LANGS[lang]).read_text()
    parts = re.split(r"^## (.+)$", text, flags=re.M)
    sec = {parts[i].strip(): parts[i + 1].strip() for i in range(1, len(parts), 2)}
    para = lambda s: "\n\n".join(" ".join(p.split("\n")) for p in s.split("\n\n"))
    out = {"language": lang, "title": sec["Title"], "shortDescription": sec["Short description"], "fullDescription": para(sec["Full description"])}
    for k, n in LIMITS.items():
        if len(out[k]) > n:
            sys.exit(f"{LANGS[lang]}: {k} is {len(out[k])} characters, Play allows {n}")
    return out


def main():
    commit = "--commit" in sys.argv
    texts = {lang: listing(lang) for lang in LANGS}
    for lang, files in IMAGES.items():
        for f in (f for fs in files.values() for f in fs):
            if not (STORE / f).exists():
                sys.exit(f"missing store/{f}")
    for url in (SITE, PRIVACY):
        r = requests.get(url, timeout=30, allow_redirects=False)
        if r.status_code != 200:
            sys.exit(f"{url} answers {r.status_code}, not 200: the listing would point at a page that is not there")
    s = play.session()
    edit = play.open_edit(s)
    api, upload, ok = f"{play.API}/edits/{edit}", f"{play.UPLOAD}/edits/{edit}", play.ok
    done = False
    try:
        ok(s.patch(f"{api}/details", json=CONTACT, timeout=120))
        for lang, body in texts.items():
            ok(s.put(f"{api}/listings/{lang}", json=body, timeout=120))
            for kind, files in IMAGES[lang].items():
                ok(s.delete(f"{api}/listings/{lang}/{kind}", timeout=120))
                for f in files:
                    with (STORE / f).open("rb") as fh:
                        ok(s.post(f"{upload}/listings/{lang}/{kind}", params={"uploadType": "media"}, headers={"Content-Type": "image/png"}, data=fh, timeout=300))
            print(f"{lang}: texts, {', '.join(f'{k} {len(v)}' for k, v in IMAGES[lang].items())}")
        ok(s.post(f"{api}:validate", timeout=120))
        if commit:
            params = dict(play.COMMIT_PARAMS)
            if "--not-for-review" in sys.argv:
                params["changesNotSentForReview"] = "true"
            r = s.post(f"{api}:commit", params=params, timeout=300)
            if r.status_code == 400 and "changesNotSentForReview" in r.text:
                print("Play cannot send these changes for review by itself: run again with --commit --not-for-review", file=sys.stderr)
            ok(r)
            done = True
            print("committed: the store listing, contact details and graphics are in Play Console")
        else:
            print("dry run: made, validated and deleted (--commit to keep it)")
    finally:
        if not done:
            s.delete(api, timeout=120)


if __name__ == "__main__":
    main()
