"use client";
import Link from "next/link";
import { use, useEffect, useState, type FormEvent } from "react";
import type { Hex } from "viem";
import { useAction, useFragment, useGift, useProfile } from "@/components/hooks";
import { GiftBox, Missing, Progress } from "@/components/ui";
import { GiftStatus } from "@/lib/abi";
import { contribute, formatUnits6, lookupHandle, parseDollars, type GiftView } from "@/lib/actions";
import { isGiftFor, normalizeHandle } from "@/lib/keys";

export default function Contribute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const fragment = useFragment();
  const profile = useProfile();
  const { gift, error: loadError, reload } = useGift(id);
  const [amount, setAmount] = useState("");
  const [credited, setCredited] = useState<bigint | null>(null);
  const { step, error, run, isBusy } = useAction();
  const forName = fragment?.get("for")?.slice(0, 40) || "a friend";
  const recipient = useRecipientCheck(gift, forName, fragment?.get("c") as Hex | null | undefined);

  if (loadError) return <p className="error">{loadError}</p>;
  if (gift === undefined || !profile) return <p>Finding the gift…</p>;
  if (gift === null) return <Missing />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async (onStep) => {
      const value = parseDollars(amount);
      if (!value) throw new Error("Type an amount like 25 or 12.50.");
      const result = await contribute(id, value, forName, onStep);
      await reload();
      if (result.credited === 0n) {
        throw new Error("Nothing was added. The gift may be full, and your money is still yours.");
      }
      setCredited(result.credited);
      setAmount("");
    });
  };

  return (
    <div className="hero">
      <div className="stack">
        <h1>Chip in for {forName}</h1>
        <p>
          {gift.givers === 0 ? "Nobody has chipped in yet." : `${gift.givers} ${gift.givers === 1 ? "person has" : "people have"} chipped in.`}{" "}
          {gift.isOpen && `Open until ${gift.deadline.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}.`}
        </p>
        {recipient === "verified" && <p>Checked: only {forName} can open this gift.</p>}
        {recipient === "mismatch" && (
          <p className="error">This gift is not locked to {forName}. Ask whoever sent you the link for the right one.</p>
        )}
        {recipient === "link" && (
          <p className="small">This gift opens with a link that its creator holds, so chip in only if you trust them.</p>
        )}
        {gift.isOpen ? (
          <form className="panel" onSubmit={submit}>
            {credited !== null && (
              <p role="status">
                <b>${formatUnits6(credited)} is in.</b> Only you can see that number.
              </p>
            )}
            <div>
              <label className="label" htmlFor="amount">
                Your part, in demo dollars
              </label>
              <input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="25"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isBusy}
              />
            </div>
            <button className="button" disabled={isBusy || recipient === "checking" || recipient === "mismatch"}>
              Add to the gift
            </button>
            <Progress step={step} error={error} />
            {gift.givers < 3 && (
              <p className="small soft">
                With fewer than three givers, someone who learns the total could work out the other amounts.
              </p>
            )}
          </form>
        ) : (
          <div className="panel">
            <p>
              {gift.status === GiftStatus.Claimed
                ? "This gift has been opened. Nice one."
                : "This gift is closed. If you chipped in, you can take your money back."}
            </p>
            <Link className="button" href="/me">
              Go to my gifts
            </Link>
          </div>
        )}
        <Link href={`/proof/${id}`}>See what the public sees</Link>
      </div>
      <GiftBox open={false} />
    </div>
  );
}

/** Checks onchain that a gift addressed to a handle can only be opened by that handle. */
function useRecipientCheck(gift: GiftView | null | undefined, forName: string, claimSecret: Hex | null | undefined) {
  const [result, setResult] = useState<"checking" | "verified" | "mismatch" | "link">("checking");
  const claimKey = gift?.claimKey;
  useEffect(() => {
    if (!claimKey || claimSecret === undefined) return;
    const handle = forName.startsWith("@") ? normalizeHandle(forName) : null;
    if (!handle) return setResult(forName.startsWith("@") ? "mismatch" : "link");
    if (!claimSecret) return setResult("mismatch");
    let current = true;
    lookupHandle(handle).then(
      (key) => current && setResult(key && isGiftFor(key, claimSecret, claimKey) ? "verified" : "mismatch"),
      () => current && setResult("mismatch"),
    );
    return () => {
      current = false;
    };
  }, [claimKey, forName, claimSecret]);
  return result;
}
