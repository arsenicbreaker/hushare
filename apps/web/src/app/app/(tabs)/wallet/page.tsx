"use client";
import { useState } from "react";
import { STOCKS, worth } from "@hushare/shared/stocks";
import { Balance, useBalance } from "@/components/balance";
import { useAction, useProfile } from "@/components/hooks";
import { IconTile } from "@/components/icons";
import { CopyButton, Loading, Progress, StockMark } from "@/components/ui";
import { walletAccount } from "@/lib/account";
import { refillDemoDollars } from "@/lib/actions";
import { formatUnits6 } from "@/lib/money";
import { explorer } from "@/lib/config";

const HIDDEN = (
  <b>
    <span aria-label="Hidden">•••</span>
  </b>
);

const LOW_DOLLARS = 100_000_000n;

export default function Wallet() {
  const profile = useProfile();
  const { values, reveal } = useBalance();
  const { step, error, run, isBusy } = useAction();
  const [toppedUp, setToppedUp] = useState(false);
  if (!profile) return <Loading>Loading your wallet</Loading>;
  const { address } = walletAccount(profile);
  const link = explorer("address", address);
  const canTopUp = values !== null && values.dollars < LOW_DOLLARS;
  const topUp = () =>
    run(async (onStep) => {
      setToppedUp(false);
      onStep("Adding $500 demo dollars");
      await refillDemoDollars();
      onStep("Refreshing your balance");
      await reveal();
      setToppedUp(true);
    });
  return (
    <div className="tab">
      <h1>Wallet</h1>
      <div className="column">
        <Balance />
        <section className="panel">
          <h2>What you have</h2>
          <ul className="rows">
            <li>
              <IconTile name="dollar" />
              <span className="name">
                <b>Demo dollars</b>
                <span className="small soft">For chipping in to gifts</span>
              </span>
              {values ? <b>${formatUnits6(values.dollars)}</b> : HIDDEN}
            </li>
            {values?.shares.map(({ stock, shares }) => (
              <li key={stock}>
                <StockMark index={stock} />
                <span className="name">
                  <b>{STOCKS[stock].company}</b>
                  <span className="small soft">{formatUnits6(shares, 6)} mock shares</span>
                </span>
                <b>${formatUnits6(worth(shares, STOCKS[stock]))}</b>
              </li>
            ))}
          </ul>
          {canTopUp && (
            <button type="button" className="button quiet" onClick={topUp} disabled={isBusy}>
              {isBusy ? "Topping up..." : "Top up $500 (demo)"}
            </button>
          )}
          <Progress step={step} error={error} />
          {toppedUp && (
            <p className="small" role="status">
              Added $500 demo dollars.
            </p>
          )}
          {!values && <p className="small soft">Your stocks show up here once you open your balance.</p>}
          {values?.shares.length === 0 && <p className="small soft">No stocks yet. They land here when you open a gift.</p>}
          <p className="small soft">Demo testnet balance (no real value). Mainnet deposit and withdraw launch in Q1 2027.</p>
        </section>
      </div>
      <div className="column">
        <section className="panel">
          <h2>Your wallet address</h2>
          <p className="soft">Hushare made this wallet for you and pays its test gas. You only need the address to look it up.</p>
          <p>
            <code className="address">{address}</code>
          </p>
          <CopyButton text={address} label="Copy the address" />
          {link && (
            <a className="text-link" href={link} target="_blank" rel="noreferrer">
              See it on BscScan
            </a>
          )}
        </section>
        <section className="panel">
          <h2>Who can see what</h2>
          <ul className="facts">
            <li>Only you can read your balance and what you put in a gift.</li>
            <li>Everyone can see your wallet address and when it was used.</li>
            <li>These are mock tokens on a test network. You cannot sell them or take them out.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
