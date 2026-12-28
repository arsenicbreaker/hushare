import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { onShelf, placeOf, priceOf, searchStocks, SHELF, shelfOf, stockAt, STOCKS, worth } from "./stocks";

const root = new URL("../../../", import.meta.url);

test("the app and the contract have the same list", () => {
  const hex = readFileSync(new URL("packages/contracts/stocks.hex", root), "utf8").slice(2);
  const entries = hex.match(/.{26}/g)!.map((entry) => ({
    ticker: Buffer.from(entry.slice(0, 18), "hex").toString().replace(/\0+$/, ""),
    cents: parseInt(entry.slice(18), 16),
  }));
  expect(entries).toEqual(STOCKS.map(({ ticker, cents }) => ({ ticker, cents })));
});

test("every shelf is full, and every stock is there once with a usable price", () => {
  expect(STOCKS.length % SHELF).toBe(0);
  expect(new Set(STOCKS.map((s) => s.ticker)).size).toBe(STOCKS.length);
  for (const stock of STOCKS) {
    expect(stock.cents).toBeGreaterThanOrEqual(100);
    expect(stock.issuers.length).toBeGreaterThan(0);
    expect(stock.company).not.toBe("");
  }
});

test("every shelf has its coins", () => {
  for (let shelf = 0; shelf < STOCKS.length / SHELF; shelf++) {
    expect(existsSync(new URL(`apps/web/public/coins/${shelf}.webp`, root)), `shelf ${shelf}`).toBe(true);
  }
});

test("a stock is found again from its shelf and place", () => {
  for (const number of [0, 3, 4, STOCKS.length - 1]) {
    expect(stockAt(shelfOf(number), placeOf(number))).toBe(number);
    expect(onShelf(shelfOf(number))[placeOf(number)].number).toBe(number);
  }
});

test("search finds tickers and companies, the best match first", () => {
  expect(searchStocks("aapl")[0].company).toBe("Apple");
  expect(searchStocks(" Apple ")[0].ticker).toBe("AAPL");
  expect(searchStocks("mcdonalds")[0].ticker).toBe("MCD");
  expect(searchStocks("v")[0].ticker).toBe("V");
  expect(searchStocks("cola").map((s) => s.ticker)).toContain("KO");
  expect(searchStocks("")).toHaveLength(STOCKS.length);
  expect(searchStocks("no such company")).toEqual([]);
});

test("prices and values keep their cents", () => {
  const stock = { ...STOCKS[0], cents: 34674 };
  expect(priceOf(stock)).toBe("$346.74");
  expect(priceOf({ ...stock, cents: 40000 })).toBe("$400");
  expect(worth(500_000n, stock)).toBe(173_370_000n);
});
