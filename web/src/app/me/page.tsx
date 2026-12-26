"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { CopyLink, Progress } from "@/components/ui";
import { GiftStatus } from "@/lib/abi";
import type { MyGift } from "@/lib/account";
import {
  cancelGift,
  ensureFunded,
  formatUnits6,
  giftPaths,
  readDollars,
  readGift,
  readInbox,
  readMyContribution,
  readShares,
  refundMe,
  registerHandle,
  type GiftView,
} from "@/lib/actions";
import { STOCKS } from "@/lib/config";

export default function Me() {
  const profile = useProfile();
  if (!profile) return <p>Loading your gifts…</p>;
  const ids = [...new Set(profile.gifts.map((g) => g.id))];
  return (
    <div className="narrow">
      <h1>{profile.handle ? `Hi, @${profile.handle}` : "My gifts"}</h1>
      {profile.handle ? <Inbox /> : <ClaimHandle />}
      <Holdings />
      <section className="panel">
        <h2>Gifts you are part of</h2>
        {ids.length === 0 ? (
          <p>
            None yet. <Link href="/create">Wrap one</Link>.
          </p>
        ) : (
          <ul className="rows">
            {ids.map((id) => (
              <GiftRow key={id} id={id} mine={profile.gifts.filter((g) => g.id === id)} />
            ))}
          </ul>
        )}
      </section>
      <p className="small">
        This demo keeps your account in this browser. Clearing site data deletes it, along with anything it holds.
      </p>
    </div>
  );
}

function ClaimHandle() {
  const [name, setName] = useState("");
  const { step, error, run, isBusy } = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async (onStep) => {
      onStep("Registering your handle");
      await registerHandle(name);
    });
  };
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Pick a handle so friends can send you gifts</h2>
      <p>Handles are public. Your wallet address is not linked to yours until you open a gift.</p>
      <input
        id="handle"
        aria-label="Handle"
        placeholder="@maya"
        autoCapitalize="none"
        autoComplete="off"
        maxLength={21}
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={isBusy}
      />
      <button className="button" disabled={isBusy || !name}>
        Take this handle
      </button>
      <Progress step={step} error={error} />
    </form>
  );
}

function Inbox() {
  const [gifts, setGifts] = useState<GiftView[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    readInbox()
      .then((found) => Promise.all(found.map((g) => readGift(g.id))))
      .then(
        (all) => setGifts(all.filter((g) => g !== null && g.isOpen && g.givers > 0) as GiftView[]),
        () => setFailed(true),
      );
  }, []);
  return (
    <section className="panel">
      <h2>Waiting for you</h2>
      {failed ? (
        <p className="error">Could not check for gifts. Reload to try again.</p>
      ) : gifts === null ? (
        <p>Looking for gifts…</p>
      ) : gifts.length === 0 ? (
        <p>No unopened gifts right now.</p>
      ) : (
        <ul className="rows">
          {gifts.map((gift) => (
            <li key={gift.id}>
              <span>
                A gift from {gift.givers} {gift.givers === 1 ? "person" : "people"}
              </span>
              <Link className="button" href={`/open/${gift.id}`}>
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Holdings() {
  const [values, setValues] = useState<{ dollars: bigint; shares: bigint[] } | null>(null);
  const { step, error, run, isBusy } = useAction();
  const reveal = () =>
    run(async (onStep) => {
      onStep("Getting your account ready");
      await ensureFunded();
      onStep("Decrypting your balances");
      const [dollars, shares] = await Promise.all([readDollars(), readShares()]);
      setValues({ dollars, shares });
    });
  return (
    <section className="panel">
      <h2>What you hold</h2>
      {values ? (
        <ul className="rows">
          <li>
            <span>Demo dollars</span>
            <b>${formatUnits6(values.dollars)}</b>
          </li>
          {STOCKS.map((stock, i) =>
            values.shares[i] > 0n ? (
              <li key={stock.symbol}>
                <span>
                  {stock.company} <span className="soft">{stock.symbol}</span>
                </span>
                <b>{formatUnits6(values.shares[i], 6)}</b>
              </li>
            ) : null,
          )}
        </ul>
      ) : (
        <p>Balances are encrypted onchain. Only this browser can read yours.</p>
      )}
      <button className="button quiet" onClick={reveal} disabled={isBusy}>
        {values ? "Refresh" : "Show my balances"}
      </button>
      <Progress step={step} error={error} />
    </section>
  );
}

function GiftRow({ id, mine }: { id: string; mine: MyGift[] }) {
  const [gift, setGift] = useState<GiftView | null>(null);
  const [part, setPart] = useState<bigint | null>(null);
  const [refunded, setRefunded] = useState(false);
  const { step, error, run, isBusy } = useAction();
  const created = mine.find((g) => g.role === "creator");
  const received = mine.some((g) => g.role === "recipient");
  const gave = mine.some((g) => g.role === "giver");

  const load = useCallback(() => readGift(id).then(setGift, () => setGift(null)), [id]);
  useEffect(() => void load(), [load]);

  const state = !gift
    ? "Loading"
    : gift.status === GiftStatus.Claimed
      ? "Opened"
      : gift.status === GiftStatus.Cancelled
        ? "Cancelled"
        : gift.isOpen
          ? `Open until ${gift.deadline.toLocaleDateString([], { dateStyle: "medium" })}`
          : "Not opened in time";

  const refund = () =>
    run(async (onStep) => {
      onStep("Checking your part");
      const amount = await readMyContribution(id);
      if (amount === 0n) {
        setRefunded(true);
        return;
      }
      onStep("Sending your money back");
      await refundMe(id);
      setPart(amount);
      setRefunded(true);
    });
  const cancel = () =>
    run(async (onStep) => {
      onStep("Cancelling the gift");
      await cancelGift(id);
      await load();
    });

  return (
    <li>
      <span>
        <b>{received ? "Gift you received" : `For ${mine[0].forName}`}</b>
        <br />
        <span className="soft">
          {state}
          {gift && !received && `, ${gift.givers} chipped in`}
        </span>
      </span>
      <span className="actions">
        {gift?.isOpen && created && (
          <>
            <CopyLink path={giftPaths(created).contributePath} label="Friends link" />
            {created.linkSecret && <CopyLink path={giftPaths(created).openPath!} label="Gift link (key)" />}
            <button className="button quiet" onClick={cancel} disabled={isBusy}>
              Cancel gift
            </button>
          </>
        )}
        {gift?.isRefundable && gave && !refunded && (
          <button className="button" onClick={refund} disabled={isBusy}>
            Take my money back
          </button>
        )}
        <Link className="button quiet" href={`/proof/${id}`}>
          Proof
        </Link>
      </span>
      {refunded && <p role="status">{part ? `$${formatUnits6(part)} is back in your balance.` : "You have already been refunded."}</p>}
      <Progress step={step} error={error} />
    </li>
  );
}
