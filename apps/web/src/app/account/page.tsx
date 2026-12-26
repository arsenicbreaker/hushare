"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useProfile } from "@/components/hooks";
import { Screen } from "@/components/screen";
import { CopyButton, Progress } from "@/components/ui";
import { recoveryCode, restoreProfile } from "@/lib/account";

/** The account lives in one browser, so this is how it moves to another or survives a cleanup. */
export default function Account() {
  const router = useRouter();
  const profile = useProfile();
  const [code, setCode] = useState("");
  const { step, error, run, isBusy } = useAction();
  if (!profile) return <p>Loading…</p>;

  const hasAccount = profile.funded || profile.handle !== null || profile.gifts.length > 0;
  return (
    <Screen
      onBack={() => router.push("/")}
      title="Keep your account"
      onSubmit={() => run(async () => restoreProfile(code))}
      action={
        <>
          <Progress step={step} error={error} />
          {code.trim() ? (
            <button className="button" disabled={isBusy}>
              {hasAccount ? "Replace the account here" : "Restore this account"}
            </button>
          ) : (
            <CopyButton text={recoveryCode(profile)} label="Copy my recovery code" primary />
          )}
        </>
      }
    >
      <p>
        The recovery code brings back your balance, your handle and your gifts in any browser. Copy a new one after you
        wrap a gift.
      </p>
      <p className="error">Whoever has the code controls the account. Keep it somewhere private.</p>
      <div>
        <label className="label" htmlFor="code">
          Have a code already?
        </label>
        <textarea
          id="code"
          rows={3}
          autoComplete="off"
          spellCheck={false}
          placeholder="hushare1:…"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={isBusy}
        />
      </div>
      {code.trim() && hasAccount && (
        <p className="error">This replaces the account in this browser. Copy its code first if you want to keep it.</p>
      )}
    </Screen>
  );
}
