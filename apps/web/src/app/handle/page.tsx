"use client";
import Link from "next/link";
import { useState } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { Screen, Tick, useStepFocus } from "@/components/screen";
import { CopyButton, Loading, Progress } from "@/components/ui";
import { registerHandle } from "@/lib/actions";
import { normalizeHandle } from "@hushare/shared/keys";

export default function Handle() {
  const profile = useProfile();
  const [name, setName] = useState("");
  const { step, error, run, isBusy } = useAction();
  useStepFocus(profile?.handle);
  if (!profile) return <Loading>Loading</Loading>;

  if (profile.handle) {
    return (
      <Screen
        title={`You are @${profile.handle}`}
        action={
          <>
            <CopyButton text={`@${profile.handle}`} label="Copy my handle" primary />
            <Link className="button quiet" href="/">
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
      title="Pick a handle"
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
      <p className="soft">Use 3 to 20 letters, numbers or underscores.</p>
      <p className="soft">Handles are public. Your wallet address is not linked to yours until you open a gift.</p>
    </Screen>
  );
}
