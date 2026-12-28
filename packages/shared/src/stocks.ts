import list from "./stocks.json";

/** Stocks on one shelf. A gift says in public which shelf it is from, never which stock. */
export const SHELF = 4;

const ISSUERS = ["bStocks", "xStocks", "Ondo"] as const;

export interface Stock {
  /** Its place in the whole list, which is also its number onchain. */
  number: number;
  /** The mock token on the testnet. */
  symbol: string;
  /** What the issuers call it, without their own letter. */
  ticker: string;
  company: string;
  /** Demo price in cents. It never changes. */
  cents: number;
  /** Who has it as a tokenized stock on BNB Chain today. */
  issuers: string[];
}

/** Every tokenized stock on BNB Chain. The file is written by design/coins/build.py. */
export const STOCKS: readonly Stock[] = (list as [string, string, number, number][]).map(
  ([ticker, company, price, issuers], number) => ({
    number,
    symbol: `m${ticker}`,
    ticker,
    company,
    cents: Math.round(price * 100),
    issuers: ISSUERS.filter((_, bit) => issuers & (1 << bit)),
  }),
);

export const shelfOf = (stock: number) => Math.floor(stock / SHELF);
export const placeOf = (stock: number) => stock % SHELF;
export const stockAt = (shelf: number, place: number) => shelf * SHELF + place;
/** The four stocks that share a shelf. */
export const onShelf = (shelf: number): readonly Stock[] => STOCKS.slice(shelf * SHELF, (shelf + 1) * SHELF);

/** "$346.74", or "$400" without cents. */
export const priceOf = ({ cents }: Stock) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** What shares with 6 decimals are worth in dollars with 6 decimals. */
export const worth = (shares: bigint, { cents }: Stock) => (shares * BigInt(cents)) / 100n;

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .toLowerCase()
    .trim();

const INDEX = STOCKS.map((stock) => ({ stock, ticker: plain(stock.ticker), name: plain(stock.company) }));

/** Finds stocks by ticker or company. The best match comes first, then the order of the list. */
export function searchStocks(query: string): readonly Stock[] {
  const wanted = plain(query);
  if (!wanted) return STOCKS;
  return INDEX.flatMap(({ stock, ticker, name }) => {
    const rank =
      ticker === wanted || name === wanted
        ? 0
        : name.startsWith(wanted)
          ? 1
          : ticker.startsWith(wanted)
            ? 2
            : name.includes(` ${wanted}`)
              ? 3
              : name.includes(wanted)
                ? 4
                : 9;
    return rank === 9 ? [] : [{ stock, rank }];
  })
    .sort((a, b) => a.rank - b.rank || a.stock.number - b.stock.number)
    .map(({ stock }) => stock);
}
