"use client";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { onShelf, priceOf, searchStocks, shelfOf, STOCKS } from "@hushare/shared/stocks";
import { Icon } from "./icons";
import { StockMark } from "./ui";

const PAGE = 48;

/** All stocks as glass coins. More of them are drawn as the end of the wall comes near. */
export function StockPicker({ value, onChange }: { value: number | null; onChange: (stock: number) => void }) {
  const [query, setQuery] = useState("");
  const found = searchStocks(useDeferredValue(query));
  const [shown, setShown] = useState(PAGE);
  const end = useRef<HTMLDivElement>(null);
  const chosen = value === null ? null : STOCKS[value];

  useEffect(() => {
    if (shown >= found.length || !end.current) return;
    const watcher = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown((count) => count + PAGE), {
      rootMargin: "600px",
    });
    watcher.observe(end.current);
    return () => watcher.disconnect();
  }, [shown, found.length]);

  return (
    <div className="picker">
      {chosen && (
        <div className="chosen">
          <span className="with-coin">
            <StockMark index={chosen.number} />
            <span>
              <b>{chosen.company}</b>
              <br />
              <span className="small soft">
                {chosen.symbol}, testnet mock, {priceOf(chosen)}. The real one is on {chosen.issuers.join(", ")}.
              </span>
            </span>
          </span>
          <p className="small soft">
            Your pick is encrypted. Others can only see that it is one of these four:{" "}
            <span className="mates" role="img" aria-label={onShelf(shelfOf(chosen.number)).map((s) => s.company).join(", ")}>
              {onShelf(shelfOf(chosen.number)).map(({ number }) => (
                <StockMark key={number} index={number} />
              ))}
            </span>
          </p>
        </div>
      )}
      <div className="search">
        <Icon name="search" size={22} />
        <input
          type="search"
          aria-label="Search stocks"
          placeholder={`Search ${STOCKS.length.toLocaleString("en-US")} stocks`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
          // Enter would send the form and jump to the next step.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
      </div>
      <fieldset className="coin-grid">
        <legend className="hidden-label">Stock</legend>
        {found.slice(0, shown).map(({ number, company, ticker }) => (
          <label key={number} className="choice coin-choice">
            <input type="radio" name="stock" checked={value === number} onChange={() => onChange(number)} />
            <StockMark index={number} />
            <span>
              <b>{ticker}</b>
              <span className="small soft company">{company}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {found.length === 0 && <p className="soft">No stock by that name yet. Try the ticker, such as AAPL.</p>}
      <div ref={end} />
    </div>
  );
}
