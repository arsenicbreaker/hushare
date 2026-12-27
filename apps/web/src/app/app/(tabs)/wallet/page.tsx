"use client";
import { STOCKS } from "@hushare/shared/deployment";
import { Balance, useBalance } from "@/components/balance";
import { useProfile } from "@/components/hooks";
import { IconTile } from "@/components/icons";
import { CopyButton, Loading, StockMark } from "@/components/ui";
import { walletAccount } from "@/lib/account";
import { formatUnits6 } from "@/lib/actions";
import { explorer } from "@/lib/config";

const HIDDEN = (
  <b>
    <span aria-label="Hidden">•••</span>
  </b>
);

export default function Wallet() {
  const profile = useProfile();
  const { values } = useBalance();
  if (!profile) return <Loading>Loading your wallet</Loading>;
  const { address } = walletAccount(profile);
  const link = explorer("address", address);
  return (
    <div className="tab two">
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
            {STOCKS.map((stock, i) => (
              <li key={stock.symbol}>
                <StockMark index={i} />
                <span className="name">
                  <b>{stock.company}</b>
                  <span className="small soft">
                    {values ? `${formatUnits6(values.shares[i], 6)} mock shares` : `Demo price $${stock.price}`}
                  </span>
                </span>
                {values ? <b>${formatUnits6(values.shares[i] * BigInt(stock.price))}</b> : HIDDEN}
              </li>
            ))}
          </ul>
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
