"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useHasPassword } from "@/components/hooks";
import { PasswordField } from "@/components/restore";
import { Screen } from "@/components/screen";
import { Progress } from "@/components/ui";
import { MIN_PASSWORD, setPassword } from "@/lib/account";

export default function Password() {
  const router = useRouter();
  const onDone = () => router.push("/app/account");
  const hasPassword = useHasPassword();
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const { step, error, run, isBusy } = useAction();
  const change = (password: string | null) =>
    run(async (onStep) => {
      onStep(password === null ? "Removing the password" : "Encrypting your account");
      await setPassword(password);
      onDone();
    });
  return (
    <Screen
      onBack={onDone}
      title={hasPassword ? "Change the password" : "Set a password"}
      onSubmit={() => change(first)}
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || first.length < MIN_PASSWORD || first !== second}>
            Save the password
          </button>
          {hasPassword && (
            <button type="button" className="button quiet" onClick={() => change(null)} disabled={isBusy}>
              Remove the password
            </button>
          )}
        </>
      }
    >
      <PasswordField label={`New password, at least ${MIN_PASSWORD} characters`} value={first} onChange={setFirst} disabled={isBusy} isNew />
      <PasswordField label="Type it again" value={second} onChange={setSecond} disabled={isBusy} isNew />
      {second && first !== second && <p className="error">The two passwords are not the same.</p>}
      <p className="soft">
        You type it each time you open or reload Hushare. Nobody can reset it. Codes you copied before still work
        without it.
      </p>
    </Screen>
  );
}
