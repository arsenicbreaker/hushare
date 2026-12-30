"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { Screen, Tick, useStepFocus } from "@/components/screen";
import { ShareQr } from "@/components/share-qr";
import { Door } from "@/components/toy";
import { CopyButton, Loading, Progress } from "@/components/ui";
import { registerHandle } from "@/lib/actions";
import { normalizeHandle } from "@hushare/shared/keys";

export default function Handle() {
  const router = useRouter();
  const profile = useProfile();
  const [name, setName] = useState("");
  const { step, error, run, isBusy } = useAction();
  useStepFocus(profile?.handle);
  if (!profile) return <Loading>Loading</Loading>;

  if (profile.handle) {
    const handle = `@${profile.handle}`;
    const shareUrl = `/app/create?to=${encodeURIComponent(handle)}`;
    return (
      <Screen
        title={`You are ${handle}`}
        action={
          <>
            <CopyButton text={handle} label="Copy my handle" primary />
            <ShareQr
              url={shareUrl}
              title={`Send a gift to ${handle}`}
              text={`Send me a stock gift on Hushare using ${handle}.`}
              label={handle}
            />
            <Link className="button quiet" href="/app">
              Done
            </Link>
          </>
        }
      >
        <Tick />
        <p>Tell friends your handle. Gifts sent to it show up on your home screen.</p>
      </Screen>
    );
  }

  const submit = () =>
    run(async (onStep) => {
      onStep("Registering your handle");
      await registerHandle(name);
    });
  return (
    <Screen
      onBack={isBusy ? undefined : () => router.push("/app")}
      title="Pick your @handle"
      onSubmit={submit}
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || !normalizeHandle(name)}>
            Take this handle
          </button>
        </>
      }
    >
      <input
        aria-label="Handle"
        placeholder="@maya"
        autoCapitalize="none"
        autoComplete="off"
        maxLength={21}
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={isBusy}
      />
      <p>This is your name on Hushare. Friends type it to send you a gift that only you can open.</p>
      <p className="soft">Use 3 to 20 letters, numbers or underscores.</p>
      <p className="soft">Handles are public. Your wallet address is not linked to yours until you open a gift.</p>
      <Door name="mail" />
    </Screen>
  );
}
