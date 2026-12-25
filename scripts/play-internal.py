"""Cortibo's Android app to Google Play's INTERNAL testing track, through the Play Developer API
(docs/how-to/android.md). Never another track: no closed or open testing, no production, no review.

  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --check
      Is the app in Play Console and can this key reach it? Prints the tracks and the highest
      version code. Exit 3 when Play answers "Package not found" (no app yet, no first upload by
      hand yet) or "no permission" (the service account has no access to this app yet).
  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --next-code
      Prints the next version code (the highest Play knows + 1), for -PhbVersionCode.
  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-internal.py --aab <file> --version-code <n> [--name <x.y.z>] [--notes <file>] [--commit]
      Uploads the AAB and puts it on the internal track as a draft release (Play only allows drafts
      until the app is published; roll it out to the testers in Play Console). Without --commit the
      edit is validated and deleted (a dry run). The commit asks for
      changesInReviewBehavior=ERROR_IF_IN_REVIEW: it fails instead of cancelling a review.

The key: $ZIRABO_PLAY_KEY, else ~/.config/zirabo/play-service-account.json, else Bazibo's
~/.config/bubbels/play-service-account.json (the same Play developer account). Never printed.
"""
import json
import os
import sys
from pathlib import Path

from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account

PACKAGE = "work.westerweel.zirabo"
TRACK = "internal"  # the only track this script ever writes
API = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}"
UPLOAD = f"https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}"
COMMIT_PARAMS = {"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"}
NOT_FOUND = 3


def key_file():
    env = os.environ.get("ZIRABO_PLAY_KEY")
    if env:
        return Path(env)
    for p in (Path.home() / ".config/zirabo/play-service-account.json", Path.home() / ".config/bubbels/play-service-account.json"):
        if p.exists():
            return p
    sys.exit("no Play key: set ZIRABO_PLAY_KEY or put it in ~/.config/zirabo/play-service-account.json")


def session():
    creds = service_account.Credentials.from_service_account_file(
        str(key_file()), scopes=["https://www.googleapis.com/auth/androidpublisher"]
    )
    return AuthorizedSession(creds)


def ok(r):
    if r.status_code >= 300:
        sys.exit(f"{r.request.method} {r.url.split('?')[0].replace(API, '').replace(UPLOAD, '')}: {r.status_code} {r.text[:500]}")
    return r.json() if r.content else {}


def open_edit(s):
    r = s.post(f"{API}/edits", json={}, timeout=120)
    if r.status_code == 403:
        print(
            f"Play: no access to {PACKAGE}. The app is in Play Console, but this service account may not\n"
            "reach it yet: Play Console > Users and permissions > the service account > App permissions.\n"
            "See docs/how-to/android.md.",
            file=sys.stderr,
        )
        sys.exit(NOT_FOUND)
    if r.status_code == 404:
        print(
            f"Play: package {PACKAGE} not found. Either the app is not in Play Console yet, it has no first\n"
            "upload by hand yet (the API cannot make an app's first release), or this service account has\n"
            "no access to it (Play Console > Users and permissions). See docs/how-to/android.md.",
            file=sys.stderr,
        )
        sys.exit(NOT_FOUND)
    return ok(r)["id"]


IN_REVIEW = 4


def commit(s, edit, not_for_review=False):
    """Commits the edit, never cancelling a review (ERROR_IF_IN_REVIEW). Exit 4 when Play still has
    changes in review (CHANGES_ALREADY_IN_REVIEW): nothing changed, try again later."""
    params = dict(COMMIT_PARAMS)
    if not_for_review:
        params["changesNotSentForReview"] = "true"
    r = s.post(f"{API}/edits/{edit}:commit", params=params, timeout=300)
    if r.status_code == 400 and ("CHANGES_ALREADY_IN_REVIEW" in r.text or "changes in review" in r.text):
        print("Play: earlier changes are still in review; nothing committed (try again once that review is done)", file=sys.stderr)
        sys.exit(IN_REVIEW)
    if r.status_code == 400 and "changesNotSentForReview" in r.text:
        print("Play cannot send these changes for review by itself: run again with --not-for-review", file=sys.stderr)
    return ok(r)


def highest_code(s, edit):
    codes = [int(b["versionCode"]) for b in ok(s.get(f"{API}/edits/{edit}/bundles", timeout=120)).get("bundles", [])]
    for t in ok(s.get(f"{API}/edits/{edit}/tracks", timeout=120)).get("tracks", []):
        for rel in t.get("releases", []):
            codes += [int(c) for c in rel.get("versionCodes", [])]
    return max(codes, default=0)


def arg(name):
    if name not in sys.argv:
        return None
    at = sys.argv.index(name) + 1
    if at >= len(sys.argv):
        sys.exit(f"{name} needs a value")
    return sys.argv[at]


def main():
    s = session()
    if "--check" in sys.argv or "--next-code" in sys.argv:
        edit = open_edit(s)
        try:
            top = highest_code(s, edit)
            if "--next-code" in sys.argv:
                print(top + 1)
            else:
                tracks = ok(s.get(f"{API}/edits/{edit}/tracks", timeout=120)).get("tracks", [])
                print(f"{PACKAGE}: in Play Console, highest version code {top}")
                for t in tracks:
                    rels = [f"{r.get('name', '?')} {r.get('versionCodes', [])} {r.get('status')}" for r in t.get("releases", [])]
                    print(f"  {t['track']}: {'; '.join(rels) or '(empty)'}")
        finally:
            s.delete(f"{API}/edits/{edit}", timeout=120)
        return

    aab = arg("--aab")
    code = arg("--version-code")
    if not aab or not code:
        sys.exit(__doc__)
    aab, code = Path(aab), int(code)
    notes_file = arg("--notes")
    commit = "--commit" in sys.argv
    edit = open_edit(s)
    done = False
    try:
        top = highest_code(s, edit)
        if code <= top:
            sys.exit(f"version code {code} is not above Play's highest ({top}): build with -PhbVersionCode={top + 1}")
        with aab.open("rb") as f:
            r = s.post(
                f"{UPLOAD}/edits/{edit}/bundles",
                params={"uploadType": "media"},
                headers={"Content-Type": "application/octet-stream"},
                data=f,
                timeout=900,
            )
        got = int(ok(r)["versionCode"])
        if got != code:
            sys.exit(f"the AAB is version code {got}, not {code}")
        release = {"versionCodes": [str(code)], "status": "draft"}
        if arg("--name"):
            release["name"] = arg("--name")  # else Play keeps an older draft's name
        if notes_file:
            notes = json.loads(Path(notes_file).read_text())
            release["releaseNotes"] = [{"language": k, "text": v} for k, v in notes.items()]
        # the track's live release (completed, in progress, halted) stays for the testers next to the new
        # draft; an older draft is replaced by this one
        current = ok(s.get(f"{API}/edits/{edit}/tracks/{TRACK}", timeout=120))
        kept = [r for r in current.get("releases", []) if r.get("status") != "draft"]
        ok(s.put(f"{API}/edits/{edit}/tracks/{TRACK}", json={"track": TRACK, "releases": [*kept, release]}, timeout=120))
        ok(s.post(f"{API}/edits/{edit}:validate", timeout=120))
        if commit:
            ok(s.post(f"{API}/edits/{edit}:commit", params=COMMIT_PARAMS, timeout=300))
            done = True
            print(f"version code {code} is on the internal track as a draft: roll it out in Play Console > Testing > Internal testing")
        else:
            print(f"dry run: version code {code} uploaded into an edit, validated, and the edit deleted (--commit to keep it)")
    finally:
        if not done:
            s.delete(f"{API}/edits/{edit}", timeout=120)


if __name__ == "__main__":
    main()
