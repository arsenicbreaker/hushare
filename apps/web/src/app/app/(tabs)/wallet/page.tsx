"use client";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { isAddress, isAddressEqual, type Address, type Hex } from "viem";
import { STOCKS, worth } from "@hushare/shared/stocks";
import { Balance, useBalance } from "@/components/balance";
import { useAction, useProfile } from "@/components/hooks";
import { Icon, IconTile, type IconName } from "@/components/icons";
import { PullRefresh } from "@/components/pull-refresh";
import { Skeleton } from "@/components/skeleton";
import { TxSteps } from "@/components/tx-steps";
import { CopyButton, Progress, StockMark } from "@/components/ui";
import { walletAccount } from "@/lib/account";
import { refillDemoDollars, sendDemoDollars } from "@/lib/actions";
import { loadActivity, subscribeActivity, type ActivityEntry, type ActivityKind } from "@/lib/activity";
import { CHAIN_ID, explorer } from "@/lib/config";
import { formatUnits6, parseDollars } from "@/lib/money";

const HIDDEN = (
  <b>
    <span aria-label="Hidden">•••</span>
  </b>
);

const LOW_DOLLARS = 100_000_000n;
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const ACTIVITY_ICON: Record<ActivityKind, IconName> = {
  faucet: "dollar",
  refill: "dollar",
  wrap: "gift",
  chip_in: "plus",
  claim: "check",
  refund: "undo",
  send: "arrow",
};

function formatActivityTime(at: number): string {
  return TIME_FORMAT.format(new Date(at));
}

function WalletSkeleton() {
  return (
    <div className="tab" aria-busy="true">
      <h1>Wallet</h1>
      <div className="column" aria-hidden="true">
        <div className="panel skeleton-balance-card">
          <Skeleton width={96} height={15} radius={8} />
          <Skeleton width={164} height={44} radius={14} />
          <Skeleton width={148} height={40} radius={999} />
        </div>
        <section className="panel">
          <Skeleton width={132} height={22} radius={8} />
          <div className="skeleton-rows">
            {[0, 1].map((index) => (
              <div key={index} className="skeleton-row">
                <Skeleton width={48} height={48} radius={14} />
                <div className="skeleton-row-text">
                  <Skeleton width="46%" height={16} radius={8} />
                  <Skeleton width="66%" height={13} radius={7} />
                </div>
                <Skeleton width={54} height={18} radius={8} />
              </div>
            ))}
          </div>
        </section>
      </div>
      <span className="hidden-label" role="status">
        Loading your wallet...
      </span>
    </div>
  );
}

export default function Wallet() {
  const profile = useProfile();
  const { values, reveal, isBusy: isBalanceBusy } = useBalance();
  const { step, error, run, isBusy } = useAction();
  const sendAction = useAction();
  const [toppedUp, setToppedUp] = useState(false);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);

  const sendDialog = useRef<HTMLDialogElement>(null);
  const sendTitleId = useId();
  const toInputId = useId();
  const amountInputId = useId();
  const [recipientInput, setRecipientInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [sentHash, setSentHash] = useState<Hex | null>(null);
  const [sentSummary, setSentSummary] = useState<string | null>(null);

  const address = profile ? walletAccount(profile).address : null;

  useEffect(() => {
    if (!address) {
      setActivity([]);
      return;
    }
    const sync = () => setActivity(loadActivity(address));
    sync();
    return subscribeActivity(sync);
  }, [address]);

  const handleRefresh = useCallback(async () => {
    if (address) setActivity(loadActivity(address));
    if (values !== null) await reveal();
  }, [address, reveal, values]);

  if (!profile || !address) return <WalletSkeleton />;

  const link = explorer("address", address);
  const canTopUp = values !== null && values.dollars < LOW_DOLLARS;
  const isDecrypting = values === null && isBalanceBusy;

  const topUp = () =>
    run(async (onStep) => {
      setToppedUp(false);
      onStep("Adding $500 demo dollars");
      await refillDemoDollars();
      onStep("Refreshing your balance");
      await reveal();
      setToppedUp(true);
    });

  const openSendSheet = () => {
    sendAction.clear();
    setSentHash(null);
    setSentSummary(null);
    sendDialog.current?.showModal();
  };

  const closeSendSheet = () => {
    if (sendAction.isBusy) return;
    sendDialog.current?.close();
  };

  const trimmedRecipient = recipientInput.trim();
  const recipientError =
    trimmedRecipient === ""
      ? null
      : !isAddress(trimmedRecipient)
        ? "Enter a valid 0x address."
        : isAddressEqual(trimmedRecipient, address)
          ? "Cannot send to your own wallet."
          : null;

  const trimmedAmount = amountInput.trim();
  const parsedAmount = trimmedAmount ? parseDollars(trimmedAmount) : null;
  const amountError =
    trimmedAmount === ""
      ? null
      : parsedAmount === null
        ? "Enter a dollar amount (e.g. 25 or 12.50)."
        : values !== null && parsedAmount > values.dollars
          ? `Too much, you have $${formatUnits6(values.dollars)}.`
          : null;

  const canSubmitSend =
    values !== null &&
    !sendAction.isBusy &&
    isAddress(trimmedRecipient) &&
    !isAddressEqual(trimmedRecipient, address) &&
    parsedAmount !== null &&
    parsedAmount > 0n &&
    parsedAmount <= values.dollars;

  const submitSend = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmitSend || !parsedAmount) return;
    void sendAction.run(async (onStep) => {
      setSentHash(null);
      setSentSummary(null);
      const hash = await sendDemoDollars(trimmedRecipient as Address, parsedAmount, onStep);
      onStep("Confirming balance update");
      await reveal();
      setSentHash(hash);
      setSentSummary(`Sent $${formatUnits6(parsedAmount)} to ${trimmedRecipient.slice(0, 6)}...${trimmedRecipient.slice(-4)}.`);
      setAmountInput("");
      setRecipientInput("");
    });
  };

  const sentExplorerUrl = sentHash ? explorer("tx", sentHash) : null;

  return (
    <>
      <PullRefresh onRefresh={handleRefresh}>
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
                {values ? <b>${formatUnits6(values.dollars)}</b> : isDecrypting ? <Skeleton width={68} height={18} radius={8} /> : HIDDEN}
              </li>
              {isDecrypting && (
                <li aria-hidden="true">
                  <Skeleton width={48} height={48} radius={24} />
                  <span className="name">
                    <Skeleton width="44%" height={15} radius={8} />
                    <Skeleton width="34%" height={13} radius={7} />
                  </span>
                  <Skeleton width={54} height={18} radius={8} />
                </li>
              )}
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
            {values !== null && (
              <div className="wallet-actions">
                <button
                  type="button"
                  className="button quiet"
                  onClick={openSendSheet}
                  disabled={isBusy || isBalanceBusy || sendAction.isBusy}
                >
                  <Icon name="arrow" size={20} />
                  Send
                </button>
                {canTopUp && (
                  <button
                    type="button"
                    className="button quiet"
                    onClick={topUp}
                    disabled={isBusy || isBalanceBusy || sendAction.isBusy}
                  >
                    {isBusy ? "Topping up..." : "Top up $500 (demo)"}
                  </button>
                )}
              </div>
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
          <section className="panel">
            <h2>Recent activity</h2>
            {activity.length === 0 ? (
              <p className="small soft">No activity on this device yet.</p>
            ) : (
              <ul className="activity-list">
                {activity.map((entry) => {
                  const txHref = entry.hash && CHAIN_ID === 97 ? `https://testnet.bscscan.com/tx/${entry.hash}` : null;
                  return (
                    <li key={entry.id} className="activity-row">
                      <span className="activity-icon" aria-hidden="true">
                        <Icon name={ACTIVITY_ICON[entry.kind]} size={18} />
                      </span>
                      <span className="activity-meta">
                        <b>{entry.label}</b>
                        <span className="small soft activity-sub">
                          <span>{formatActivityTime(entry.at)}</span>
                          {txHref && (
                            <a href={txHref} target="_blank" rel="noopener noreferrer" className="activity-tx">
                              View tx
                            </a>
                          )}
                        </span>
                      </span>
                      {entry.amount && <b className="activity-amount">{entry.amount}</b>}
                    </li>
                  );
                })}
              </ul>
            )}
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
    </PullRefresh>
    <dialog
      ref={sendDialog}
      className="sheet"
      aria-labelledby={sendTitleId}
      onCancel={(e) => {
        if (sendAction.isBusy) e.preventDefault();
      }}
      onClick={(e) => e.target === e.currentTarget && closeSendSheet()}
    >
      <form className="sheet-body send-form" onSubmit={submitSend} noValidate>
        <h2 id={sendTitleId}>Send demo dollars</h2>
        <p className="small soft">
          Encrypted on this device before leaving your browser.
          {values ? ` Available: $${formatUnits6(values.dollars)}.` : ""}
        </p>
        <div className="send-field">
          <label className="label" htmlFor={toInputId}>
            Recipient address
          </label>
          <input
            id={toInputId}
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="0x..."
            value={recipientInput}
            onChange={(e) => setRecipientInput(e.target.value)}
            disabled={sendAction.isBusy}
          />
          {recipientError && <p className="small send-error">{recipientError}</p>}
        </div>
        <div className="send-field">
          <label className="label" htmlFor={amountInputId}>
            Amount ($)
          </label>
          <input
            id={amountInputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="25"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            disabled={sendAction.isBusy}
          />
          {amountError && <p className="small send-error">{amountError}</p>}
        </div>
        {(sendAction.step || sentHash) && <TxSteps step={sendAction.step} done={sentHash !== null} />}
        <Progress step={sendAction.step} error={sendAction.error} />
        {sentSummary && (
          <div className="send-success" role="status">
            <p>{sentSummary}</p>
            {sentExplorerUrl && (
              <a href={sentExplorerUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                View tx on BscScan
              </a>
            )}
          </div>
        )}
        <button type="submit" className="button" disabled={!canSubmitSend}>
          {sendAction.isBusy ? "Sending..." : "Send demo dollars"}
        </button>
        <button type="button" className="button quiet" onClick={closeSendSheet} disabled={sendAction.isBusy}>
          Cancel
        </button>
      </form>
    </dialog>
  </>
  );
}
