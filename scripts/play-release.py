"""Cortibo's app to Google Play's PRODUCTION track, through the Play Developer API (docs/how-to/android.md),
only after Mark's word (the first production version: issue #46, 17 Dec 2026). It never uploads: the
version code must already be on Google Play (scripts/play-internal.py puts it on internal testing).

  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-release.py \
      --version-code <n> --name <x.y.z> --notes <notes.json> [--fraction <0..1>] [--draft] [--listing [--not-for-review]] [--commit]

Writes one release on the production track: status "completed" (all users), or "inProgress" with
--fraction (a staged rollout), or "draft" with --draft (Play Console sends it). The notes file is
{"nl-NL": "...", "en-US": "..."}, at most 500 characters each. An app that was never published (a "draft app"
in Play's words) takes only --draft: Play answers "Only releases with status draft may be created on
draft app", and Mark sends the first release for review from Play Console. A full release replaces every other
release on the track; a staged rollout keeps only the full release it rolls out over; a draft keeps
what is live and replaces an older draft. Without --commit the edit is
validated and deleted (a dry run). The commit asks for changesInReviewBehavior=ERROR_IF_IN_REVIEW: it
fails instead of cancelling a review in progress (exit 4, nothing committed: run it again later).

--listing: the store listing too (scripts/play-listing.py: texts, contact details, icon, feature graphic,
screenshots from store/), in the SAME edit, so the release and the listing that describes it go to
Google's review together and one commit is all it takes (docs/how-to/android.md, "Every release"). On a
published app every listing change goes to review, and Play refuses any commit while an earlier change is
in review (CHANGES_ALREADY_IN_REVIEW): two separate commits would wait on each other.

Runs again safely (a retry from cron): when the production track already holds this version code with the
same status (and fraction), it prints so and changes nothing, listing included.

Rollback: Play cannot take a version back. Halt a staged rollout (Play Console > Production > Halt
rollout), or ship the previous build under a higher version code.

The key: as scripts/play-internal.py. Exit 3 when Play does not let this key reach the app.
"""
import json
import sys
from importlib import import_module
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
play = import_module("play-internal")
listing = import_module("play-listing")

TRACK = "production"


def main():
    code, name, notes_file = play.arg("--version-code"), play.arg("--name"), play.arg("--notes")
    if not code or not name or not notes_file:
        sys.exit(__doc__)
    code = int(code)
    notes = json.loads(Path(notes_file).read_text())
    for lang, text in notes.items():
        if len(text) > 500:
            sys.exit(f"release notes {lang}: {len(text)} characters, Play allows 500")
    fraction = play.arg("--fraction")
    release = {"name": name, "versionCodes": [str(code)], "releaseNotes": [{"language": k, "text": v} for k, v in notes.items()]}
    if "--draft" in sys.argv:
        release["status"] = "draft"
    elif fraction:
        release["status"], release["userFraction"] = "inProgress", float(fraction)
    else:
        release["status"] = "completed"
    commit = "--commit" in sys.argv
    with_listing = "--listing" in sys.argv
    texts = listing.prepare() if with_listing else None
    s = play.session()
    edit = play.open_edit(s)
    api, ok = f"{play.API}/edits/{edit}", play.ok
    done = False
    try:
        known = {int(b["versionCode"]) for b in ok(s.get(f"{api}/bundles", timeout=120)).get("bundles", [])}
        if code not in known:
            sys.exit(f"version code {code} is not on Google Play (known: {sorted(known)}): upload it first with scripts/play-internal.py")
        current = ok(s.get(f"{api}/tracks/{TRACK}", timeout=120))
        # Play allows one completed and one in-progress release per track: a full release replaces them
        # all; a staged rollout keeps only the full release it rolls out over; a draft keeps what is live
        same = [r for r in current.get("releases", []) if str(code) in r.get("versionCodes", [])
                and r.get("status") == release["status"] and r.get("userFraction") == release.get("userFraction")]
        if same and release["status"] != "draft":
            print(f"production already has {name} (version code {code}) {release['status']}: nothing to do")
            return
        others = [r for r in current.get("releases", []) if str(code) not in r.get("versionCodes", [])]
        if release["status"] == "completed":
            kept = []
        elif release["status"] == "inProgress":
            kept = [r for r in others if r.get("status") == "completed"]
        else:
            kept = [r for r in others if r.get("status") != "draft"]
        ok(s.put(f"{api}/tracks/{TRACK}", json={"track": TRACK, "releases": [*kept, release]}, timeout=120))
        if with_listing:
            listing.stage(s, edit, texts)
        ok(s.post(f"{api}:validate", timeout=120))
        what = f"production {name} (version code {code}) {release['status']}" + (" and the store listing" if with_listing else "")
        if commit:
            play.commit(s, edit, not_for_review="--not-for-review" in sys.argv)
            done = True
            print(f"committed: {what}")
        else:
            print(f"dry run: {what} validated, the edit deleted (--commit to keep it)")
    finally:
        if not done:
            s.delete(api, timeout=120)


if __name__ == "__main__":
    main()
