"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import type { Hex } from "viem";
import { useAction, useFragment, useGift, useProfile, useSpendable } from "@/components/hooks";
import { LoginFirst, SaveReminder } from "@/components/saved";
import { AmountField, isPayable, Screen, Tick, useStepFocus } from "@/components/screen";
import { Toy } from "@/components/toy";
import { TxSteps } from "@/components/tx-steps";
import { GiftBox, LoadFailed, Loading, Missing, Progress } from "@/components/ui";
import { GiftStatus } from "@hushare/shared/abi";
import { contribute, formatDeadline, lookupHandle, type GiftView } from "@/lib/actions";
import { formatUnits6, parseDollars } from "@/lib/money";
import { isGiftFor, normalizeHandle } from "@hushare/shared/keys";

export default function Contribute({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const fragment = useFragment();
  const profile = useProfile();
  const { gift, error: loadError, reload } = useGift(code);
  const [amount, setAmount] = useState("");
  const spendable = useSpendable();
  const [credited, setCredited] = useState<bigint | null>(null);
  const [isTrusted, setTrusted] = useState(false);
  const { step, error, run, isBusy } = useAction();
  const forName = fragment?.get("for")?.slice(0, 40) || "a friend";
  const recipient = useRecipientCheck(gift, forName, fragment?.get("c") as Hex | null | undefined);
  useStepFocus(`${isTrusted}:${credited}`);

  if (loadError) return <LoadFailed error={loadError} onRetry={reload} />;
  if (gift === undefined || !profile) return <Loading>Finding the gift</Loading>;
  if (gift === null) return <Missing />;

  // Whoever made a gift by link can also open it. Its creator knows that, everyone else has to agree.
  const needsTrust = recipient === "link" && !profile.gifts.some((g) => g.id === gift.id && g.role === "creator");
  const submit = () =>
    run(async (onStep) => {
      const value = parseDollars(amount);
      if (!value) throw new Error("Type an amount like 25 or 12.50.");
      const result = await contribute(gift.id, value, forName, onStep);
      await reload();
      if (result.credited === 0n) {
        throw new Error("Nothing was added, and your money is still yours. One person can put at most $10,000 in a gift.");
      }
      setCredited(result.credited);
      setAmount("");
    });

  if (credited !== null) {
    return (
      <Screen
        title={`$${formatUnits6(credited)} is in`}
        action={
          <>
            <Link className="button" href="/app/gifts">
              Done
            </Link>
            <Link className="button quiet" href={`/proof/${code}`}>
              See what the public sees
            </Link>
          </>
        }
      >
        <Tick />
        <p>Only you can see that number. Everyone else just sees that one more person chipped in.</p>
        <p className="soft">If {forName} does not open the gift in time, you get it all back.</p>
        <SaveReminder />
      </Screen>
    );
  }

  if (!gift.isOpen) {
    return (
      <Screen
        title={gift.status === GiftStatus.Claimed ? "This gift has been opened" : "This gift is closed"}
        action={
          <Link className="button" href="/app/gifts">
            Go to my gifts
          </Link>
        }
      >
        <GiftBox open={gift.status === GiftStatus.Claimed} />
        {gift.status !== GiftStatus.Claimed && <p>If you chipped in, you can take your money back.</p>}
      </Screen>
    );
  }

  const givers =
    gift.givers === 0 ? "Nobody has chipped in yet." : `${gift.givers} ${gift.givers === 1 ? "person has" : "people have"} chipped in.`;

  if (needsTrust && !isTrusted) {
    return (
      <Screen
        title={`A gift for ${forName}`}
        action={
          <button type="button" className="button" onClick={() => setTrusted(true)}>
            I trust them, chip in
          </button>
        }
      >
        <Toy name="givers" />
        <p>
          {givers} Open until {formatDeadline(gift.deadline)}.
        </p>
        <p className="soft">
          Do you trust the person who sent you this link? They hold the key to this gift and could open it themselves.
        </p>
      </Screen>
    );
  }

  return (
    <Screen
      title={`Chip in for ${forName}`}
      onSubmit={submit}
      action={
        <>
          {step && <TxSteps step={step} />}
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || recipient === "checking" || recipient === "mismatch" || !isPayable(amount, spendable)}>
            Add to the gift
          </button>
        </>
      }
    >
      <p>
        {givers} Open until {formatDeadline(gift.deadline)}.
      </p>
      {recipient === "mismatch" && (
        <p className="error">This gift is not locked to {forName}. Ask whoever sent you the link for the right one.</p>
      )}
      <AmountField value={amount} spendable={spendable} onChange={setAmount} disabled={isBusy} />
      <p className="soft centered">Encrypted before it leaves this browser. Friends never see it.</p>
      {recipient === "verified" && <p className="small">Checked: only {forName} can open this gift.</p>}
      {!isBusy && <LoginFirst reason="so a refund goes back to that account." />}
      {gift.givers < 3 && (
        <p className="small soft">With fewer than three givers, someone who learns the total could work out the other amounts.</p>
      )}
    </Screen>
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
