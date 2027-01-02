"""The full version's price per country on Google Play (the one-time product `full_unlock`, purchase option
`full-unlock`), through the Play Developer API's one-time products (2 Jan 2027, the US and UK markets:
westerweelworks-marketing cortibo/vs-vk.md section 3C). Play converted EUR 1,00 into USD 1.09 for the US; the plan
is a round price where the players are: USD 0.99 (before US sales tax, which Google adds and pays) and GBP 0.99
(VAT included, as Play's UK prices are). A product's price is not part of an app edit: changing it sends nothing to
review and never touches a release.

  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-price.py
      Prints the price in the countries of PLAN and how many regions the product has (reads only).
  uv run --with google-auth==2.63.6 --with requests==2.34.2 python -I scripts/play-price.py --commit
      Sets every country of PLAN whose price differs, and only those (every other region, its availability and
      the product's texts stay as they are), then reads the product again and prints the prices.

The key: as scripts/play-internal.py (never printed).
"""
import sys
from decimal import Decimal
from importlib import import_module
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
play = import_module("play-internal")

PRODUCT = "full_unlock"
# the round prices per region (Play's region codes); every other region keeps Play's conversion of EUR 1,00
PLAN = {"US": ("USD", Decimal("0.99")), "GB": ("GBP", Decimal("0.99"))}
SHOW = ["US", "GB", "NL", "DE"]


def money(m):
    """Play's Money ({currencyCode, units, nanos}) as (currency, Decimal)."""
    return m.get("currencyCode"), Decimal(m.get("units", "0")) + Decimal(m.get("nanos", 0)) / Decimal(10**9)


def as_money(currency, amount):
    units = int(amount)
    nanos = int((amount - units) * 10**9)
    return {"currencyCode": currency, "units": str(units), **({"nanos": nanos} if nanos else {})}


def regions(product):
    (option,) = [o for o in product["purchaseOptions"] if o.get("purchaseOptionId") == "full-unlock"]
    return {r["regionCode"]: r for r in option["regionalPricingAndAvailabilityConfigs"]}


def show(product):
    rs = regions(product)
    for c in SHOW:
        cur, amount = money(rs[c]["price"])
        print(f"{c}: {cur} {amount} ({rs[c].get('availability')})")
    print(f"{len(rs)} regions")


def main():
    s = play.session()
    url = f"{play.API}/oneTimeProducts/{PRODUCT}"
    product = play.ok(s.get(url, timeout=60))
    show(product)
    rs = regions(product)
    todo = {c: p for c, p in PLAN.items() if money(rs[c]["price"]) != p}
    if not todo:
        print("every planned price is set")
        return
    print("to set:", ", ".join(f"{c} {cur} {amount}" for c, (cur, amount) in todo.items()))
    if "--commit" not in sys.argv:
        print("dry run: nothing changed (--commit to set)")
        return
    for c, (cur, amount) in todo.items():
        rs[c]["price"] = as_money(cur, amount)
    params = {"updateMask": "purchaseOptions", "regionsVersion.version": product["regionsVersion"]["version"],
              "latencyTolerance": "PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_SENSITIVE"}
    # the patch method's path is spelled onetimeproducts (the get, list and delete paths: oneTimeProducts);
    # the camel-case path answers 404 on PATCH (Google's discovery document, read 2 Jan 2027)
    patch_url = f"{play.API}/onetimeproducts/{PRODUCT}"
    play.ok(s.patch(patch_url, params=params, json=product, timeout=120))
    print("set; Play now says:")
    show(play.ok(s.get(url, timeout=60)))


if __name__ == "__main__":
    main()
