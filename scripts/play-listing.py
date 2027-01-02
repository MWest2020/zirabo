"""Cortibo's Play store listing through the Play Developer API (store/forms.md): the texts in nl-NL, en-US,
en-GB (since 2 Jan 2027: British spelling in the texts only), de-DE, fr-FR and es-ES (store/listing-*.md, store/talen/listing-*.md), the contact details (e-mail and the website https://cortibo.nl/,
which must answer 200 first, as must its /privacy/), and the graphics (icon, feature graphic, phone
and tablet screenshots, each language its own). Never a release or a track by itself: to send a listing
together with a production release (one edit, one review), use scripts/play-release.py --listing, which
calls prepare() and stage() below.

  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-listing.py [--commit [--not-for-review]]

Without --commit the edit is made, validated and deleted (a dry run). The commit asks for
changesInReviewBehavior=ERROR_IF_IN_REVIEW (it never cancels a review). On a published app Play sends
listing changes to review by itself; --not-for-review (changesNotSentForReview=true) keeps them in
Play Console until Mark sends them, and is what Play asks for when it answers "Changes cannot be sent
for review automatically". Exit 3 when Play does not let this key reach the app
(no access in Play Console > Users and permissions, or no app). Exit 4 when earlier changes are still in review
(CHANGES_ALREADY_IN_REVIEW): nothing is committed. The key: as scripts/play-internal.py.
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
SITE = "https://cortibo.nl/"
# Cortibo's public site (docs/how-to/public-site.md). The privacy policy URL, SITE + "privacy/", is set
# in Play Console under App content (store/forms.md step 6): the Play API has no field for it.
PRIVACY = SITE + "privacy/"
CONTACT = {"defaultLanguage": "nl-NL", "contactEmail": "mark@westerweel.work", "contactWebsite": SITE}
LANGS = {"nl-NL": "listing-nl.md", "en-US": "listing-en.md", "en-GB": "listing-en-gb.md", "de-DE": "talen/listing-de.md", "fr-FR": "talen/listing-fr.md", "es-ES": "talen/listing-es.md"}
# The screenshots per language (scripts/store-screenshots.mjs, its SHOTS): every PNG of the folder, in
# name order; phone, and one tablet set for both the 7-inch and the 10-inch slots. Play takes two to eight.
shots = lambda lang, device: [str(f.relative_to(STORE)) for f in sorted((STORE / "screenshots" / lang / device).glob("*.png"))]
IMAGES = {
    lang: {
        "icon": ["play-icon-512.png"],
        "featureGraphic": [graphic],
        "phoneScreenshots": shots(short, "phone"),
        "sevenInchScreenshots": shots(short, "tablet"),
        "tenInchScreenshots": shots(short, "tablet"),
    }
    # British English, German, French and Spanish: the English graphics (German, French and Spanish until they have their own)
    for lang, short, graphic in (("nl-NL", "nl", "feature-graphic-1024x500.png"), *((x, "en", "feature-graphic-en-1024x500.png") for x in LANGS if x != "nl-NL"))
}
LIMITS = {"title": 30, "shortDescription": 80, "fullDescription": 4000}


def listing(lang):
    """The texts of store/listing-<lang>.md: a paragraph's wrapped lines joined, paragraphs kept."""
    text = (STORE / LANGS[lang]).read_text()
    parts = re.split(r"^## (.+)$", text, flags=re.M)
    sec = {parts[i].strip(): parts[i + 1].strip() for i in range(1, len(parts), 2)}
    para = lambda s: "\n\n".join(re.sub(r"\n(?!• )", " ", p) for p in s.split("\n\n"))
    out = {"language": lang, "title": sec["Title"], "shortDescription": sec["Short description"], "fullDescription": para(sec["Full description"])}
    for k, n in LIMITS.items():
        if len(out[k]) > n:
            sys.exit(f"{LANGS[lang]}: {k} is {len(out[k])} characters, Play allows {n}")
    return out


def prepare():
    """The texts, checked against Play's limits; every graphic there; the site and its privacy page up."""
    texts = {lang: listing(lang) for lang in LANGS}
    for lang, files in IMAGES.items():
        for kind, fs in files.items():
            if not fs:
                sys.exit(f"{lang} {kind}: no files")
            if kind.endswith("Screenshots") and not 2 <= len(fs) <= 8:
                sys.exit(f"{lang} {kind}: {len(fs)} screenshots, Play takes 2 to 8")
            for f in fs:
                if not (STORE / f).exists():
                    sys.exit(f"missing store/{f}")
    for url in (SITE, PRIVACY):
        r = requests.get(url, timeout=30, allow_redirects=False)
        if r.status_code != 200:
            sys.exit(f"{url} answers {r.status_code}, not 200: the listing would point at a page that is not there")
    return texts


def stage(s, edit, texts):
    """Puts the contact details, the texts and every graphic into the open edit (replacing what is there)."""
    api, upload, ok = f"{play.API}/edits/{edit}", f"{play.UPLOAD}/edits/{edit}", play.ok
    ok(s.patch(f"{api}/details", json=CONTACT, timeout=120))
    for lang, body in texts.items():
        ok(s.put(f"{api}/listings/{lang}", json=body, timeout=120))
        for kind, files in IMAGES[lang].items():
            ok(s.delete(f"{api}/listings/{lang}/{kind}", timeout=120))
            for f in files:
                with (STORE / f).open("rb") as fh:
                    ok(s.post(f"{upload}/listings/{lang}/{kind}", params={"uploadType": "media"}, headers={"Content-Type": "image/png"}, data=fh, timeout=300))
        print(f"listing {lang}: texts, {', '.join(f'{k} {len(v)}' for k, v in IMAGES[lang].items())}")


def main():
    commit = "--commit" in sys.argv
    texts = prepare()
    s = play.session()
    edit = play.open_edit(s)
    api, ok = f"{play.API}/edits/{edit}", play.ok
    done = False
    try:
        stage(s, edit, texts)
        ok(s.post(f"{api}:validate", timeout=120))
        if commit:
            play.commit(s, edit, not_for_review="--not-for-review" in sys.argv)
            done = True
            print("committed: the store listing, contact details and graphics are in Play Console")
        else:
            print("dry run: made, validated and deleted (--commit to keep it)")
    finally:
        if not done:
            s.delete(api, timeout=120)


if __name__ == "__main__":
    main()
