"""Downloads the lists of tokenized stocks on BNB Chain with their logos and prices into ./source.

  python3 -I fetch.py

xStocks: the issuer's public API. Ondo: the issuer's token list on GitHub. bStocks: bstocks.json,
copied by hand from Binance's product list, because Binance refuses servers in some countries.
"""
import json, pathlib, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent / "source"
XSTOCKS = "https://api.xstocks.fi/api/v2/public/assets"
ONDO = "https://raw.githubusercontent.com/ondoprotocol/ondo-global-markets-token-list/HEAD/tokenlist.json"
BNB_CHAIN = 56


def get(url, tries=4):
    for attempt in range(tries):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "curl/8"})
            return urllib.request.urlopen(request, timeout=30).read(5_000_000)
        except Exception:
            if attempt == tries - 1:
                return None
            time.sleep(1 + attempt)


def main():
    (HERE / "logos").mkdir(parents=True, exist_ok=True)
    assets, page = [], 0
    while True:
        answer = json.loads(get(f"{XSTOCKS}?page={page}"))
        assets += answer["nodes"]
        if not answer["page"]["hasNextPage"]:
            break
        page += 1
    xstocks = [
        {
            "symbol": a["symbol"].removesuffix("x"),
            "underlying": a["underlyingSymbol"],
            "name": a["name"].removesuffix(" xStock"),
            "address": next(d["address"] for d in a["deployments"] if d["chainId"] == BNB_CHAIN),
            "logo": a["logo"],
        }
        for a in assets
        if any(d["chainId"] == BNB_CHAIN for d in a["deployments"])
    ]
    ondo = [
        {
            "symbol": t["symbol"].removesuffix("on"),
            "name": t["name"].replace(" (Ondo Tokenized)", ""),
            "address": t["address"],
            "logo": t["logoURI"],
        }
        for t in json.loads(get(ONDO))["tokens"]
        if t["chainId"] == BNB_CHAIN and t["symbol"] not in ("USDon", "USDY")
    ]

    def price(asset):
        raw = get(f"{XSTOCKS}/{urllib.parse.quote(asset['symbol'])}x/price-data", tries=3)
        asset["price"] = json.loads(raw).get("quote") if raw else None

    def logo(job):
        path, url = job
        if not path.exists() and (data := get(urllib.parse.quote(url, safe=":/"))):
            path.write_bytes(data)

    jobs = [(HERE / "logos" / f"x-{a['symbol']}.png", a["logo"]) for a in xstocks]
    jobs += [(HERE / "logos" / f"o-{a['symbol']}.png", a["logo"]) for a in ondo]
    with ThreadPoolExecutor(16) as pool:
        list(pool.map(price, xstocks))
        list(pool.map(logo, jobs))
    (HERE / "xstocks.json").write_text(json.dumps(xstocks, indent=1, ensure_ascii=False))
    (HERE / "ondo.json").write_text(json.dumps(ondo, indent=1, ensure_ascii=False))
    print(len(xstocks), "xStocks,", len(ondo), "Ondo,", sum(a["price"] is None for a in xstocks), "without a price,",
          sum(not path.exists() for path, _ in jobs), "without a logo")


main()
