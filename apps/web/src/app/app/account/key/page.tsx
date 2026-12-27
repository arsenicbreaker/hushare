"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { Screen, Tick } from "@/components/screen";
import { Loading, Notice, Progress } from "@/components/ui";
import { rotateHandleKey } from "@/lib/actions";

export default function Rotate() {
  const router = useRouter();
  const profile = useProfile();
  const [isDone, setDone] = useState(false);
  const { step, error, run, isBusy } = useAction();
  const onBack = () => router.push("/app/account");
  if (!profile) return <Loading>Loading</Loading>;
  const { handle, isEmail } = profile;
  if (!handle) return <Notice title="No handle yet">Pick a handle first, then you can change its key here.</Notice>;
  if (isDone) {
    return (
      <Screen
        title={`@${handle} has a new key`}
        action={
          <Link className="button" href="/app/account/recovery">
            Get the new recovery code
          </Link>
        }
      >
        <Tick />
        <p>Copy a new recovery code now. The old one cannot open gifts that are sent from now on.</p>
      </Screen>
    );
  }
  return (
    <Screen
      onBack={onBack}
      title={`Get a new key for @${handle}`}
      onSubmit={() =>
        run(async (onStep) => {
          onStep("Changing the key onchain");
          await rotateHandleKey();
          setDone(true);
        })
      }
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy}>
            Change the key
          </button>
        </>
      }
    >
      <p>Do this when someone may have seen your recovery code. New gifts to @{handle} will only open with the new key.</p>
      <p className="soft">
        Gifts that were already sent still open here, and also with the old code. The balance stays in the same wallet, so
        the old code still controls it.
      </p>
      {isEmail && <p className="soft">After this, your login alone does not bring @{handle} back. You need the new code.</p>}
    </Screen>
  );
}
