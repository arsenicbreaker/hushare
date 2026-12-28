"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { STOCKS, worth } from "@hushare/shared/stocks";
import { ensureFunded, readDollars, readShares, type Holding } from "@/lib/actions";
import { formatUnits6 } from "@/lib/money";
import { useAction } from "./hooks";
import { Icon } from "./icons";
import { Toy } from "./toy";
import { Progress } from "./ui";

interface Balances {
  dollars: bigint;
  shares: Holding[];
}

function useReveal() {
  const [values, setValues] = useState<Balances | null>(null);
  const { run, ...action } = useAction();
  const reveal = () =>
    run(async (onStep) => {
      onStep("Getting your account ready");
      await ensureFunded();
      onStep("Decrypting your balances");
      const [dollars, shares] = await Promise.all([readDollars(), readShares()]);
      setValues({ dollars, shares });
    });
  return { values, reveal, hide: () => setValues(null), ...action };
}

const BalanceContext = createContext<ReturnType<typeof useReveal> | null>(null);

/** Shares the balance between the tabs. It is forgotten on the pages where money moves, so it is never out of date. */
export const BalanceProvider = ({ children }: { children: ReactNode }) => (
  <BalanceContext value={useReveal()}>{children}</BalanceContext>
);

export function useBalance() {
  const balance = useContext(BalanceContext);
  if (!balance) throw new Error("useBalance needs a BalanceProvider");
  return balance;
}

/** The total, closed until its owner asks for it. */
export function Balance() {
  const { values, reveal, hide, step, error, isBusy } = useBalance();
  const total = values && values.shares.reduce((sum, { stock, shares }) => sum + worth(shares, STOCKS[stock]), values.dollars);
  return (
    <section className="balance">
      <Toy name={values ? "hush-hi" : "hush-shh"} />
      <h2 className="small">Your balance</h2>
      <p className="total">{total === null ? <span aria-label="Hidden">$•••</span> : `$${formatUnits6(total)}`}</p>
      {!values && <p className="small soft">Locked. Only you can open it.</p>}
      <Progress step={step} error={error} />
      <button className="chip" onClick={values ? hide : reveal} disabled={isBusy}>
        <Icon name={values ? "hide" : "eye"} size={21} />
        {values ? "Hide" : "Show my balance"}
      </button>
    </section>
  );
}
