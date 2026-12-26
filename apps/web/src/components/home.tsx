"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { Icon, IconTile } from "@/components/icons";
import { GiftBox, Progress, StockMark } from "@/components/ui";
import { GiftStatus } from "@hushare/shared/abi";
import type { MyGift, Profile } from "@/lib/account";
import { ensureFunded, formatDeadline, formatUnits6, readDollars, readGift, findMyGifts, readShares, type GiftView } from "@/lib/actions";
import { STOCKS } from "@hushare/shared/deployment";

/** What a person with an account sees first: gifts waiting for them, their balance, one button. */
export function HomeScreen({ profile }: { profile: Profile }) {
  const ids = [...new Set(profile.gifts.map((g) => g.id))];
  return (
    <div className="narrow home">
      <h1 className="hidden-label">My gifts</h1>
      {profile.handle && <Waiting />}
      <Balance />
      <div className="tiles">
        <Link href="/create" className="tile main">
          <Icon name="gift" size={30} />
          Wrap a gift
        </Link>
        {!profile.handle && (
          <Link href="/handle" className="tile">
            <Icon name="at" size={30} />
            Get gifts by name
          </Link>
        )}
      </div>
      <section className="panel">
        <h2>Your gifts</h2>
        {ids.length === 0 ? (
          <p className="soft">Gifts you wrap, chip in for or open show up here.</p>
        ) : (
          <ul className="rows links">
            {ids.map((id) => (
              <GiftRow key={id} id={id} mine={profile.gifts.filter((g) => g.id === id)} />
            ))}
          </ul>
        )}
      </section>
      <p className="small soft">
        This demo keeps your account in this browser. Clearing site data deletes it, along with anything it holds.
      </p>
      <Link className="button quiet" href="/account">
        <Icon name="lock" size={21} />
        Save your account
      </Link>
    </div>
  );
}

function Waiting() {
  const [gifts, setGifts] = useState<GiftView[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    findMyGifts()
      .then((found) => Promise.all(found.map(readGift)))
      .then(
        (all) => setGifts(all.filter((g) => g !== null && g.isOpenable && g.givers > 0) as GiftView[]),
        () => setFailed(true),
      );
  }, []);
  if (failed) return <p className="error">Could not check for new gifts. Reload to try again.</p>;
  return gifts.map((gift) => (
    <div key={gift.id} className="waiting" role="status">
      <GiftBox />
      <span>
        <b>You got a gift</b>
        <br />
        <span className="small">
          From {gift.givers} {gift.givers === 1 ? "person" : "people"}, open by {formatDeadline(gift.deadline)}
        </span>
      </span>
      <Link className="button" href={`/open/${gift.id}`}>
        Open
      </Link>
    </div>
  ));
}

function Balance() {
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
  const total = values && STOCKS.reduce((sum, { price }, i) => sum + values.shares[i] * BigInt(price), values.dollars);
  return (
    <section className="balance">
      <h2 className="small">Your balance</h2>
      <p className="total">{total === null ? <span aria-label="Hidden">$•••</span> : `$${formatUnits6(total)}`}</p>
      {values ? (
        <ul className="rows">
          <li>
            <IconTile name="dollar" />
            <span className="name">Demo dollars</span>
            <b>${formatUnits6(values.dollars)}</b>
          </li>
          {STOCKS.map((stock, i) =>
            values.shares[i] > 0n ? (
              <li key={stock.symbol}>
                <StockMark index={i} />
                <span className="name">
                  {stock.company}
                  <br />
                  <span className="small soft">{formatUnits6(values.shares[i], 6)} mock shares</span>
                </span>
                <b>${formatUnits6(values.shares[i] * BigInt(stock.price))}</b>
              </li>
            ) : null,
          )}
        </ul>
      ) : (
        <p className="small soft">Encrypted onchain. Only this browser can read it.</p>
      )}
      <Progress step={step} error={error} />
      <button className="chip" onClick={values ? () => setValues(null) : reveal} disabled={isBusy}>
        <Icon name={values ? "hide" : "eye"} size={21} />
        {values ? "Hide" : "Show my balance"}
      </button>
    </section>
  );
}

function GiftRow({ id, mine }: { id: string; mine: MyGift[] }) {
  const [gift, setGift] = useState<GiftView | null>(null);
  useEffect(() => void readGift(id).then(setGift, () => setGift(null)), [id]);
  const received = mine.some((g) => g.role === "recipient");
  const gave = mine.find((g) => g.role === "giver");

  const state = !gift
    ? "Loading"
    : gift.status === GiftStatus.Claimed
      ? received
        ? `From ${gift.givers} ${gift.givers === 1 ? "person" : "people"}`
        : "Opened"
      : gift.isRefundable && gave
        ? gift.isOwed
          ? "Money to take back"
          : "Refunded"
        : gift.status === GiftStatus.Cancelled
          ? "Cancelled"
          : gift.isOpen
            ? `${gift.givers} chipped in, open until ${formatDeadline(gift.deadline)}`
            : "Not opened in time";
  return (
    <li>
      <Link href={`/gift/${id}`}>
        <IconTile name={gift?.status === GiftStatus.Claimed ? "check" : gift && !gift.isOpen ? "undo" : "gift"} />
        <span className="name">
          <b>{received ? "Gift you opened" : `For ${mine[0].forName}`}</b>
          <br />
          <span className="small soft">{state}</span>
        </span>
        <span className="go">
          <Icon name="next" size={18} />
        </span>
      </Link>
    </li>
  );
}

/** Shows the home screen to people with an account, and `children` to everyone else. */
export function HomeOr({ children }: { children: ReactNode }) {
  const profile = useProfile();
  return profile && (profile.handle || profile.gifts.length > 0) ? <HomeScreen profile={profile} /> : children;
}
