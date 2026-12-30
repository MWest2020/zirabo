"""Cortibo's App Store page through the App Store Connect API (docs/how-to/ios.md, store/app-store.md).
Submits for review only with the step `submit`: every release Mark approved goes to both stores (docs/how-to/android.md).

  uv run --with 'pyjwt[crypto]==2.10.1' --with requests==2.34.2 python -I scripts/app-store.py [--version X.Y] <step>...

--version: the App Store version the steps work on (default 1.0, the first). A version that does not exist
yet is made (App Store Connect's "+ Version"; nothing is submitted). The texts and screenshots in the repo
always describe the NEXT version (store/app-store.md): app, texts, shots and build refuse a version Apple
no longer lets anyone edit (in review, approved, for sale), so a live version never gets a later build's
description.

Steps (each one can run again; it changes only what differs):
  check      the app record, the version, the in-app purchase and the builds, as they are now
  app        price (free), availability (every territory), category, content rights, age rating
  texts      name, subtitle, privacy URL (app info); description, keywords, promotional text, URLs,
             copyright (the version), every language of LOCALES; What's New from store/release/<version>.json (every
             version after the first); the review contact and notes
  iap        the Non-Consumable full_unlock: names, € 0,99, every territory, review note and screenshot
  shots      the screenshots of store/app-store/<lang>/{iphone,ipad}/*.png (scripts/store-screenshots.mjs --ios)
  build N    attach build N (once VALID) to the version
  submit     send the version to App Review (a release Mark approved; refuses when another version
             of the app is already waiting or in review, and when the version has no build or no What's New)

The key: ~/.config/apple/asc.env (APPLE_KEY_ID, APPLE_ISSUER_ID, APPLE_KEY_FILE), as Bazibo's. Exit 3
while App Store Connect has no app with the bundle ID (Mark creates it once, docs/how-to/ios.md).
"""
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path

import jwt
import requests

ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "store"
BUNDLE = "work.westerweel.zirabo"
VERSION = "1.0"
# the states in which Apple lets the version's texts, screenshots and build change
EDITABLE = {"PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"}
PRODUCT = "full_unlock"
SITE = "https://cortibo.nl/"
GAMES = SITE + "puzzels/"  # every game on one page: the Marketing URL (Mark, 30 Dec 2026)
LOCALES = {"nl-NL": "listing-nl.md", "en-US": "listing-en.md", "de-DE": "talen/listing-de.md", "fr-FR": "talen/listing-fr.md", "es-ES": "talen/listing-es.md"}
SHOT_LANG = {"nl-NL": "nl"}  # the other languages: the English screenshots, until they have their own
SHOT_SETS = {"iphone": "APP_IPHONE_67", "ipad": "APP_IPAD_PRO_3GEN_129"}
BASE = "https://api.appstoreconnect.apple.com"
BAZIBO = "6842174422"  # the review contact is copied from Bazibo's (Mark's name, phone and mail)


def env():
    out = {}
    for line in (Path.home() / ".config/apple/asc.env").read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip("'\"")
    return out


E = env()
KEY = Path(os.path.expanduser(E["APPLE_KEY_FILE"])).read_text()


def headers():
    now = int(time.time())
    tok = jwt.encode({"iss": E["APPLE_ISSUER_ID"], "iat": now, "exp": now + 1200, "aud": "appstoreconnect-v1"},
                     KEY, algorithm="ES256", headers={"kid": E["APPLE_KEY_ID"]})
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


def call(method, path, body=None, **params):
    r = requests.request(method, BASE + path, headers=headers(), json=body, params=params or None, timeout=60)
    if r.status_code >= 300:
        sys.exit(f"{method} {path}: {r.status_code} {r.text[:900]}")
    return r.json() if r.content else {}


get = lambda p, **q: call("GET", p, **q)
post = lambda p, b: call("POST", p, b)
patch = lambda p, b: call("PATCH", p, b)
rel = lambda t, i: {"data": {"type": t, "id": i}}


def sections(md):
    """`## heading` -> body, and the `- Key: value` lines of each."""
    parts = re.split(r"^## (.+)$", md, flags=re.M)
    sec = {parts[i].strip(): parts[i + 1].strip() for i in range(1, len(parts), 2)}
    fields = {k: dict(re.findall(r"^- ([A-Za-z ]+): (.+)$", v, flags=re.M)) for k, v in sec.items()}
    return sec, fields


SEC, FIELDS = sections((STORE / "app-store.md").read_text())
for _loc, _file in LOCALES.items():  # German, French, Spanish: the fields are in the listing's own "App Store" section
    if _loc not in FIELDS:
        FIELDS[_loc] = sections((STORE / _file).read_text())[1]["App Store"]
LIMITS = {"Name": 30, "Subtitle": 30, "Keywords": 100, "Promotional text": 170, "Purchase name": 30, "Purchase description": 45}


def texts(locale):
    f = FIELDS[locale]
    for k, n in LIMITS.items():
        if len(f[k]) > n:
            sys.exit(f"store/app-store.md {locale}: {k} is {len(f[k])} characters, Apple allows {n}")
    lsec, _ = sections((STORE / LOCALES[locale]).read_text())
    full = "\n\n".join(re.sub(r"\n(?!• )", " ", p) for p in lsec["Full description"].split("\n\n"))
    if re.search(r"Google|Android|Play Store", full):
        sys.exit(f"{LOCALES[locale]}: the description names another store (guideline 2.3.10)")
    if len(full) > 4000:
        sys.exit(f"{LOCALES[locale]}: description {len(full)} characters, Apple allows 4000")
    return {**f, "description": full}


def whats_new():
    """What's New for VERSION (every language of LOCALES) from store/release/<VERSION>.json, the Play release notes; the first version
    (1.0) has none. A later version without the file stops here: Apple refuses a submission without it."""
    if VERSION == "1.0":
        return None
    f = STORE / "release" / f"{VERSION}.json"
    if not f.exists():
        sys.exit(f"store/release/{VERSION}.json: no release notes for What's New")
    notes = json.loads(f.read_text())
    for loc in LOCALES:
        if not notes.get(loc) or len(notes[loc]) > 4000:
            sys.exit(f"store/release/{VERSION}.json: {loc} missing or too long")
    return notes


def review_notes():
    body = SEC["Review notes"]
    return "\n\n".join(" ".join(p.split("\n")) for p in body.split("\n\n"))


def the_app():
    apps = get("/v1/apps", **{"filter[bundleId]": BUNDLE})["data"]
    if not apps:
        print(f"no app with bundle ID {BUNDLE} in App Store Connect yet: Mark creates it (docs/how-to/ios.md)")
        sys.exit(3)
    return apps[0]


def the_version(aid):
    vs = get(f"/v1/apps/{aid}/appStoreVersions", **{"filter[platform]": "IOS", "limit": 10})["data"]
    v = next((x for x in vs if x["attributes"]["versionString"] == VERSION), None)
    if not v:
        # a new app record comes with one version ("1.0" by default): use that one, named VERSION
        open_ = [x for x in vs if x["attributes"]["appStoreState"] == "PREPARE_FOR_SUBMISSION"]
        if not open_ and VERSION != "1.0":
            # the next version: made here, as "+ Version" in App Store Connect does (never submitted)
            v = post("/v1/appStoreVersions", {"data": {"type": "appStoreVersions", "attributes": {"platform": "IOS", "versionString": VERSION, "releaseType": "AFTER_APPROVAL"},
                "relationships": {"app": rel("apps", aid)}}})["data"]
            print("made version", VERSION)
            return v
        if len(open_) != 1:
            sys.exit(f"no version {VERSION} and not exactly one open version: {[(x['attributes']['versionString'], x['attributes']['appStoreState']) for x in vs]}")
        v = patch(f"/v1/appStoreVersions/{open_[0]['id']}", {"data": {"type": "appStoreVersions", "id": open_[0]["id"], "attributes": {"versionString": VERSION}}})["data"]
    return v


def editable_info(aid):
    infos = get(f"/v1/apps/{aid}/appInfos")["data"]
    return next(i for i in infos if i["attributes"].get("state") not in ("READY_FOR_DISTRIBUTION", "REPLACED_WITH_NEW_INFO"))


def step_check(aid, v):
    a = get(f"/v1/apps/{aid}")["data"]["attributes"]
    print("app", aid, a["name"], a["bundleId"], a["primaryLocale"], a.get("contentRightsDeclaration"))
    print("version", v["id"], v["attributes"]["versionString"], v["attributes"]["appStoreState"], v["attributes"].get("releaseType"))
    b = get(f"/v1/appStoreVersions/{v['id']}/build").get("data")
    print("attached build", b and b["attributes"]["version"])
    for x in get(f"/v1/apps/{aid}/inAppPurchasesV2")["data"]:
        print("iap", x["id"], x["attributes"]["productId"], x["attributes"]["state"])
    for x in get("/v1/builds", **{"filter[app]": aid, "sort": "-uploadedDate", "limit": 5})["data"]:
        print("build", x["attributes"]["version"], x["attributes"]["processingState"], x["attributes"]["uploadedDate"])
    for x in get("/v1/reviewSubmissions", **{"filter[app]": aid, "filter[platform]": "IOS", "limit": 5})["data"]:
        print("review submission", x["id"], x["attributes"]["state"], x["attributes"].get("submittedDate"))


def step_app(aid, v):
    patch(f"/v1/apps/{aid}", {"data": {"type": "apps", "id": aid, "attributes": {"contentRightsDeclaration": "USES_THIRD_PARTY_CONTENT"}}})
    info = editable_info(aid)
    patch(f"/v1/appInfos/{info['id']}", {"data": {"type": "appInfos", "id": info["id"], "relationships": {
        "primaryCategory": rel("appCategories", "GAMES"),
        "primarySubcategoryOne": rel("appCategories", "GAMES_PUZZLE"),
        "primarySubcategoryTwo": rel("appCategories", "GAMES_WORD")}}})
    age = get(f"/v1/appInfos/{info['id']}/ageRatingDeclaration")["data"]
    # the questionnaire's current fields (as Bazibo's, approved 4+): every content level NONE, every yes/no false
    levels = ["alcoholTobaccoOrDrugUseOrReferences", "contests", "gamblingSimulated", "gunsOrOtherWeapons",
              "medicalOrTreatmentInformation", "profanityOrCrudeHumor", "sexualContentGraphicAndNudity",
              "sexualContentOrNudity", "horrorOrFearThemes", "matureOrSuggestiveThemes", "violenceCartoonOrFantasy",
              "violenceRealisticProlongedGraphicOrSadistic", "violenceRealistic", "ageRatingOverrideV2", "koreaAgeRatingOverride"]
    flags = ["advertising", "datingAndRelationships", "gambling", "healthOrWellnessTopics", "lootBox", "messagingAndChat",
             "parentalControls", "ageAssurance", "sharedLocation", "socialMedia", "socialMediaAgeRestricted",
             "unrestrictedWebAccess", "userGeneratedContent"]
    known = age["attributes"].keys()
    attrs = {**{k: "NONE" for k in levels if k in known}, **{k: False for k in flags if k in known}}
    patch(f"/v1/ageRatingDeclarations/{age['id']}", {"data": {"type": "ageRatingDeclarations", "id": age["id"], "attributes": attrs}})
    print("content rights, category Games/Puzzle/Word, age rating: all none")
    # free, every territory (new ones too)
    free = next(p for p in get(f"/v1/apps/{aid}/appPricePoints", **{"filter[territory]": "USA", "limit": 200})["data"]
                if float(p["attributes"]["customerPrice"]) == 0)
    post("/v1/appPriceSchedules", {"data": {"type": "appPriceSchedules", "relationships": {
        "app": rel("apps", aid), "baseTerritory": rel("territories", "USA"),
        "manualPrices": {"data": [{"type": "appPrices", "id": "${free}"}]}}},
        "included": [{"type": "appPrices", "id": "${free}", "attributes": {"startDate": None},
                      "relationships": {"appPricePoint": rel("appPricePoints", free["id"])}}]})
    print("price: free (", free["attributes"]["customerPrice"], ")")
    availability(aid)
    patch(f"/v1/appStoreVersions/{v['id']}", {"data": {"type": "appStoreVersions", "id": v["id"], "attributes": {
        "releaseType": "AFTER_APPROVAL", "copyright": FIELDS["Everything else"].get("Copyright", "2026 Westerweel Works")}}})
    print("release: after approval")


def territories():
    out, url = [], "/v1/territories"
    params = {"limit": 200}
    while url:
        r = get(url, **params)
        out += [t["id"] for t in r["data"]]
        nxt = r.get("links", {}).get("next")
        url, params = (nxt.replace(BASE, ""), {}) if nxt else (None, {})
    return out


def availability(aid):
    r = requests.get(f"{BASE}/v1/apps/{aid}/appAvailabilityV2", headers=headers(), timeout=60)
    if r.status_code < 300 and r.json().get("data"):
        print("availability: already set")
        return
    ts = territories()
    post("/v2/appAvailabilities", {"data": {"type": "appAvailabilities", "attributes": {"availableInNewTerritories": True},
        "relationships": {"app": rel("apps", aid), "territoryAvailabilities": {"data": [{"type": "territoryAvailabilities", "id": f"${{{t}}}"} for t in ts]}}},
        "included": [{"type": "territoryAvailabilities", "id": f"${{{t}}}", "attributes": {"available": True},
                      "relationships": {"territory": rel("territories", t)}} for t in ts]})
    print("availability:", len(ts), "territories and new ones")


def step_texts(aid, v):
    info = editable_info(aid)
    have = {L["attributes"]["locale"]: L for L in get(f"/v1/appInfos/{info['id']}/appInfoLocalizations")["data"]}
    vhave = {L["attributes"]["locale"]: L for L in get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]}
    for loc in LOCALES:
        t = texts(loc)
        ia = {"name": t["Name"], "subtitle": t["Subtitle"], "privacyPolicyUrl": SITE + "privacy/"}
        if loc in have:
            patch(f"/v1/appInfoLocalizations/{have[loc]['id']}", {"data": {"type": "appInfoLocalizations", "id": have[loc]["id"], "attributes": ia}})
        else:
            post("/v1/appInfoLocalizations", {"data": {"type": "appInfoLocalizations", "attributes": {"locale": loc, **ia}, "relationships": {"appInfo": rel("appInfos", info["id"])}}})
            # App Store Connect makes the version's localization along with a new app-info one: read them again
            vhave = {L["attributes"]["locale"]: L for L in get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]}
        va = {"description": t["description"], "keywords": t["Keywords"], "promotionalText": t["Promotional text"],
              "marketingUrl": GAMES, "supportUrl": SITE}
        notes = whats_new()
        if notes:
            va["whatsNew"] = notes[loc]
        if loc in vhave:
            patch(f"/v1/appStoreVersionLocalizations/{vhave[loc]['id']}", {"data": {"type": "appStoreVersionLocalizations", "id": vhave[loc]["id"], "attributes": va}})
        else:
            post("/v1/appStoreVersionLocalizations", {"data": {"type": "appStoreVersionLocalizations", "attributes": {"locale": loc, **va}, "relationships": {"appStoreVersion": rel("appStoreVersions", v["id"])}}})
        print(loc, "texts:", ia["name"], "/", ia["subtitle"], f"({len(va['description'])} characters)")
    # the review contact from Bazibo's latest version (never printed), the notes from store/app-store.md
    bv = get(f"/v1/apps/{BAZIBO}/appStoreVersions", limit=1)["data"][0]
    src = get(f"/v1/appStoreVersions/{bv['id']}/appStoreReviewDetail").get("data") or {"attributes": {}}
    contact = {k: src["attributes"].get(k) for k in ("contactFirstName", "contactLastName", "contactPhone", "contactEmail")}
    attrs = {**{k: x for k, x in contact.items() if x}, "demoAccountRequired": False, "notes": review_notes()}
    cur = get(f"/v1/appStoreVersions/{v['id']}/appStoreReviewDetail").get("data")
    if cur:
        patch(f"/v1/appStoreReviewDetails/{cur['id']}", {"data": {"type": "appStoreReviewDetails", "id": cur["id"], "attributes": attrs}})
    else:
        post("/v1/appStoreReviewDetails", {"data": {"type": "appStoreReviewDetails", "attributes": attrs, "relationships": {"appStoreVersion": rel("appStoreVersions", v["id"])}}})
    print("review detail: contact copied from Bazibo, notes", len(attrs["notes"]), "characters")


def upload(path, reserve_path, reserve_body, commit_type):
    data = path.read_bytes()
    reserve_body["data"]["attributes"].update({"fileName": path.name, "fileSize": len(data)})
    r = post(reserve_path, reserve_body)["data"]
    for op in r["attributes"]["uploadOperations"]:
        hdr = {h["name"]: h["value"] for h in op.get("requestHeaders", [])}
        rr = requests.request(op["method"], op["url"], headers=hdr, data=data[op["offset"]: op["offset"] + op["length"]], timeout=120)
        if rr.status_code >= 300:
            sys.exit(f"upload {path.name}: {rr.status_code}")
    patch(f"{reserve_path}/{r['id']}", {"data": {"type": commit_type, "id": r["id"], "attributes": {"uploaded": True, "sourceFileChecksum": hashlib.md5(data).hexdigest()}}})
    return r["id"]


def step_iap(aid, v):
    have = [x for x in get(f"/v1/apps/{aid}/inAppPurchasesV2")["data"] if x["attributes"]["productId"] == PRODUCT]
    note = ("Open Settings (the gear on the home screen) and tap 'Open everything for ...' (Dutch: 'Alles open voor ...'), "
            "or tap a locked level in any game. 'Restore purchase' is next to the buy button. "
            "The app follows the device language (Dutch, English, German, French or Spanish); Settings > Language switches it.")
    if have:
        iap = have[0]
        iap = patch(f"/v2/inAppPurchases/{iap['id']}", {"data": {"type": "inAppPurchases", "id": iap["id"], "attributes": {"reviewNote": note, "familySharable": True}}})["data"]
    else:
        iap = post("/v2/inAppPurchases", {"data": {"type": "inAppPurchases", "attributes": {
            "name": "Volledige versie", "productId": PRODUCT, "inAppPurchaseType": "NON_CONSUMABLE",
            "reviewNote": note, "familySharable": True}, "relationships": {"app": rel("apps", aid)}}})["data"]
    iid = iap["id"]
    print("iap", iid, iap["attributes"]["productId"], iap["attributes"]["state"])
    locs = {L["attributes"]["locale"]: L for L in get(f"/v2/inAppPurchases/{iid}/inAppPurchaseLocalizations")["data"]}
    for loc in LOCALES:
        t = texts(loc)
        a = {"name": t["Purchase name"], "description": t["Purchase description"]}
        if loc in locs:
            patch(f"/v1/inAppPurchaseLocalizations/{locs[loc]['id']}", {"data": {"type": "inAppPurchaseLocalizations", "id": locs[loc]["id"], "attributes": a}})
        else:
            post("/v1/inAppPurchaseLocalizations", {"data": {"type": "inAppPurchaseLocalizations", "attributes": {"locale": loc, **a}, "relationships": {"inAppPurchaseV2": rel("inAppPurchases", iid)}}})
        print(" ", loc, a["name"])
    # € 0,99 in the Netherlands, Apple equalises the rest
    points, url, params = [], f"/v2/inAppPurchases/{iid}/pricePoints", {"filter[territory]": "NLD", "limit": 200}
    while url:
        r = get(url, **params)
        points += r["data"]
        nxt = r.get("links", {}).get("next")
        url, params = (nxt.replace(BASE, ""), {}) if nxt else (None, {})
    p = next(x for x in points if x["attributes"]["customerPrice"] == "0.99")
    post("/v1/inAppPurchasePriceSchedules", {"data": {"type": "inAppPurchasePriceSchedules", "relationships": {
        "inAppPurchase": rel("inAppPurchases", iid), "baseTerritory": rel("territories", "NLD"),
        "manualPrices": {"data": [{"type": "inAppPurchasePrices", "id": "${p}"}]}}},
        "included": [{"type": "inAppPurchasePrices", "id": "${p}", "attributes": {"startDate": None},
                      "relationships": {"inAppPurchasePricePoint": rel("inAppPurchasePricePoints", p["id"])}}]})
    print("  price: EUR", p["attributes"]["customerPrice"], "(NLD base)")
    ts = territories()
    r = requests.post(f"{BASE}/v1/inAppPurchaseAvailabilities", headers=headers(), timeout=60, json={"data": {
        "type": "inAppPurchaseAvailabilities", "attributes": {"availableInNewTerritories": True},
        "relationships": {"inAppPurchase": rel("inAppPurchases", iid), "availableTerritories": {"data": [{"type": "territories", "id": t} for t in ts]}}}})
    if r.status_code >= 300 and r.status_code != 409:
        sys.exit(f"iap availability: {r.status_code} {r.text[:600]}")
    print("  availability:", len(ts), "territories" if r.status_code < 300 else "(was set already)")
    shot = STORE / "app-store" / "iap-review.png"
    cur = requests.get(f"{BASE}/v2/inAppPurchases/{iid}/appStoreReviewScreenshot", headers=headers(), timeout=60)
    if cur.status_code < 300 and cur.json().get("data"):
        call("DELETE", f"/v1/inAppPurchaseAppStoreReviewScreenshots/{cur.json()['data']['id']}")
    upload(shot, "/v1/inAppPurchaseAppStoreReviewScreenshots",
           {"data": {"type": "inAppPurchaseAppStoreReviewScreenshots", "attributes": {}, "relationships": {"inAppPurchaseV2": rel("inAppPurchases", iid)}}},
           "inAppPurchaseAppStoreReviewScreenshots")
    print("  review screenshot:", shot.name)
    print("  state now:", get(f"/v2/inAppPurchases/{iid}")["data"]["attributes"]["state"])


def step_shots(aid, v):
    vhave = {L["attributes"]["locale"]: L for L in get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]}
    for loc in LOCALES:
        lang = SHOT_LANG.get(loc, "en")
        L = vhave[loc]
        sets = {s["attributes"]["screenshotDisplayType"]: s for s in get(f"/v1/appStoreVersionLocalizations/{L['id']}/appScreenshotSets")["data"]}
        for device, kind in SHOT_SETS.items():
            files = sorted((STORE / "app-store" / lang / device).glob("*.png"))
            if not 1 <= len(files) <= 10:
                sys.exit(f"store/app-store/{lang}/{device}: {len(files)} screenshots (1 to 10)")
            if kind in sets:
                sid = sets[kind]["id"]
                for s in get(f"/v1/appScreenshotSets/{sid}/appScreenshots")["data"]:
                    call("DELETE", f"/v1/appScreenshots/{s['id']}")
            else:
                sid = post("/v1/appScreenshotSets", {"data": {"type": "appScreenshotSets", "attributes": {"screenshotDisplayType": kind},
                    "relationships": {"appStoreVersionLocalization": rel("appStoreVersionLocalizations", L["id"])}}})["data"]["id"]
            for f in files:
                upload(f, "/v1/appScreenshots", {"data": {"type": "appScreenshots", "attributes": {}, "relationships": {"appScreenshotSet": rel("appScreenshotSets", sid)}}}, "appScreenshots")
            print(loc, kind, len(files), "uploaded")
    time.sleep(15)
    for loc in LOCALES:
        for s in get(f"/v1/appStoreVersionLocalizations/{vhave[loc]['id']}/appScreenshotSets")["data"]:
            st = [x["attributes"]["assetDeliveryState"]["state"] for x in get(f"/v1/appScreenshotSets/{s['id']}/appScreenshots")["data"]]
            print(loc, s["attributes"]["screenshotDisplayType"], st)


def step_build(aid, v, number):
    b = get("/v1/builds", **{"filter[app]": aid, "filter[version]": number, "filter[preReleaseVersion.version]": VERSION})["data"]
    if not b:
        sys.exit(f"no build {number} of {VERSION}")
    b = b[0]
    print("build", number, b["attributes"]["processingState"])
    if b["attributes"]["processingState"] != "VALID":
        sys.exit("not VALID yet")
    patch(f"/v1/appStoreVersions/{v['id']}/relationships/build", rel("builds", b["id"]))
    print("attached build", number, "to", VERSION)


def step_submit(aid, v):
    """App Review: one review submission holding this version. Apple allows one open submission per platform, so a
    submission already waiting or in review stops here (replacing one is Mark's call)."""
    state = v["attributes"]["appStoreState"]
    if state not in EDITABLE:
        sys.exit(f"version {VERSION} is {state}: nothing to submit")
    b = get(f"/v1/appStoreVersions/{v['id']}/build").get("data")
    if not b:
        sys.exit(f"version {VERSION} has no build: attach one first (step build N)")
    if VERSION != "1.0":
        locs = get(f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")["data"]
        empty = [L["attributes"]["locale"] for L in locs if not (L["attributes"].get("whatsNew") or "").strip()]
        if empty:
            sys.exit(f"no What's New in {empty}: run the step texts first")
    subs = get("/v1/reviewSubmissions", **{"filter[app]": aid, "filter[platform]": "IOS", "limit": 20})["data"]
    busy = [x for x in subs if x["attributes"]["state"] in ("WAITING_FOR_REVIEW", "IN_REVIEW", "UNRESOLVED_ISSUES")]
    if busy:
        sys.exit(f"a submission is already {busy[0]['attributes']['state']} ({busy[0]['id']}): not replaced (Mark's call)")
    # a submission left open (READY_FOR_REVIEW) by an earlier attempt is reused
    rs = next((x for x in subs if x["attributes"]["state"] == "READY_FOR_REVIEW"), None)
    if rs is None:
        rs = post("/v1/reviewSubmissions", {"data": {"type": "reviewSubmissions", "attributes": {"platform": "IOS"},
                                                     "relationships": {"app": rel("apps", aid)}}})["data"]
    items = get(f"/v1/reviewSubmissions/{rs['id']}/items", include="appStoreVersion", limit=50)["data"]
    holds = any(((i.get("relationships") or {}).get("appStoreVersion") or {}).get("data", {}).get("id") == v["id"] for i in items)
    if not holds:
        post("/v1/reviewSubmissionItems", {"data": {"type": "reviewSubmissionItems", "relationships": {
            "reviewSubmission": rel("reviewSubmissions", rs["id"]), "appStoreVersion": rel("appStoreVersions", v["id"])}}})
    out = patch(f"/v1/reviewSubmissions/{rs['id']}", {"data": {"type": "reviewSubmissions", "id": rs["id"], "attributes": {"submitted": True}}})["data"]
    print("review submission", rs["id"], out["attributes"]["state"], "version", VERSION, "build", b["attributes"]["version"])
    print("version now", get(f"/v1/appStoreVersions/{v['id']}")["data"]["attributes"]["appStoreState"])


def main(argv):
    global VERSION
    if argv[:1] == ["--version"]:
        VERSION, argv = argv[1], argv[2:]
        if not re.fullmatch(r"\d+\.\d+(\.\d+)?", VERSION):
            sys.exit(f"not a version: {VERSION}")
    if not argv:
        sys.exit(__doc__)
    app = the_app()
    aid = app["id"]
    v = the_version(aid)
    steps = {"check": step_check, "app": step_app, "texts": step_texts, "iap": step_iap, "shots": step_shots, "submit": step_submit}
    state = v["attributes"]["appStoreState"]
    if state not in EDITABLE and any(s in ("app", "texts", "shots", "build") for s in argv):
        sys.exit(f"version {VERSION} is {state}: Apple allows no change to it, and the repo's texts and screenshots are for the next version\n"
                 "(run again with --version <next>, e.g. --version 1.3.0; docs/how-to/ios.md)")
    i = 0
    while i < len(argv):
        s = argv[i]
        if s == "build":
            step_build(aid, v, argv[i + 1])
            i += 2
            continue
        if s not in steps:
            sys.exit(f"unknown step {s}\n{__doc__}")
        steps[s](aid, v)
        i += 1


if __name__ == "__main__":
    main(sys.argv[1:])
