"""Turns ./source into the stock list of the app and one glass coin per stock.

  pip install pillow numpy
  python3 fetch.py && python3 build.py

Writes
  packages/shared/src/stocks.json     [symbol, company, demo price, issuers] in shelf order
  packages/contracts/stocks.hex       the same list packed for the MockShelves contract
  apps/web/public/coins/<shelf>.webp  four coins side by side

The place of a stock in the list is its number onchain. So a stock that is in the list never moves: new
ones are added at the end, in whole shelves of four.
"""
import json, pathlib
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from glass import SIZE, draw
from logos import read_ondo, read_xstocks

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIST = ROOT / "packages/shared/src/stocks.json"
COINS = ROOT / "apps/web/public/coins"
SHELF = 4
FIRST = ["AAPL", "NVDA", "TSLA", "MSFT"]
BSTOCKS, XSTOCKS, ONDO = 1, 2, 4
NO_QUOTE = 100  # demo price of a stock whose issuer did not give a price that day
SAME = {"SAP"}  # listed at home by xStocks and in New York by Ondo: the same symbol and company
BORROWED = {"EWZS": "o-AGG", "ARTY": "o-AGG"}  # iShares funds that only Binance lists, without a logo


def catalogue():
    read = lambda name: json.loads((HERE / name).read_text())
    bstocks, xstocks, ondo = read("bstocks.json"), read("source/xstocks.json"), read("source/ondo.json")
    stocks = {}
    for a in xstocks:
        stocks[a["symbol"]] = {"name": a["name"], "price": a["price"], "by": XSTOCKS, "logo": f"x-{a['symbol']}"}
    american = {a["symbol"] for a in xstocks if a["symbol"] == a["underlying"]}
    number = {a["underlying"]: a["symbol"] for a in xstocks}
    for a in ondo:
        symbol = a["symbol"]
        if symbol in american or symbol in SAME:
            stocks[symbol]["by"] |= ONDO
            # Ondo spells the names of funds out.
            if stocks[symbol]["name"].isupper() or symbol in ("QQQ", "GLD", "IWM", "IEMG", "DIS"):
                stocks[symbol]["name"] = a["name"]
        else:
            assert symbol not in stocks, symbol
            stocks[symbol] = {"name": a["name"], "price": None, "by": ONDO, "logo": f"o-{symbol}"}
    popular = []
    for b in bstocks:
        symbol = number.get(b["underlying"], b["underlying"])
        s = stocks.setdefault(symbol, {"name": b.get("name"), "price": None, "by": 0, "logo": BORROWED.get(symbol)})
        s["by"] |= BSTOCKS
        s["price"] = s["price"] or b["price"]
        popular.append(symbol)

    # Known names first, because a gift hides among the three stocks next to it. A famous stock between
    # three that nobody buys would be easy to guess.
    wanted = FIRST + popular
    wanted += [a["symbol"] for a in ondo if a["symbol"] in american]
    wanted += [a["symbol"] for a in reversed(xstocks)] + [a["symbol"] for a in ondo if a["symbol"] in stocks]
    old = json.loads(LIST.read_text()) if LIST.exists() else []
    order = list(dict.fromkeys([s[0] for s in old] + wanted))
    order = order[: len(order) // SHELF * SHELF]
    rows = []
    for symbol in order:
        s = stocks[symbol]
        rows.append([symbol, s["name"], max(1, round(s["price"] or NO_QUOTE, 2)), s["by"]])
    return rows, stocks


def pack(rows):
    """9 bytes of symbol and 4 bytes of price in cents for each stock."""
    out = b""
    for symbol, _, price, _ in rows:
        code = symbol.encode("ascii")
        assert len(code) <= 9, symbol
        out += code.ljust(9, b"\0") + round(price * 100).to_bytes(4, "big")
    return out


def initial(name):
    """For the few stocks without a logo file: the first letter of the company."""
    image = Image.new("RGB", (400, 400), "#4B2BD6")
    font = ImageFont.load_default(260)
    ImageDraw.Draw(image).text((200, 200), name[0], "white", font, "mm")
    return np.asarray(image, np.float32) / 255, np.array([0x4B, 0x2B, 0xD6], np.float32) / 255


def coin(stock):
    if not stock["logo"]:
        return draw(*initial(stock["name"]))
    path = HERE / "source/logos" / f"{stock['logo']}.png"
    return draw(*(read_xstocks if stock["logo"][0] == "x" else read_ondo)(path))


def shelf(job):
    number, stocks = job
    strip = Image.new("RGBA", (SIZE * SHELF, SIZE))
    for i, stock in enumerate(stocks):
        strip.paste(coin(stock), (i * SIZE, 0))
    strip.save(COINS / f"{number}.webp", quality=82, method=4)


if __name__ == "__main__":
    rows, stocks = catalogue()
    LIST.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n")
    (ROOT / "packages/contracts/stocks.hex").write_text("0x" + pack(rows).hex())
    COINS.mkdir(exist_ok=True)
    jobs = [(i // SHELF, [stocks[r[0]] for r in rows[i : i + SHELF]]) for i in range(0, len(rows), SHELF)]
    with Pool() as pool:
        for _ in pool.imap_unordered(shelf, jobs, 4):
            pass
    print(len(rows), "stocks on", len(jobs), "shelves;", sum(not s["logo"] for s in stocks.values()), "without a logo;",
          sum(s["price"] is None for s in stocks.values()), "without a price")
