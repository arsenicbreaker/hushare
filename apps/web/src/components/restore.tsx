"use client";
import { useId, useState } from "react";
import { needsPassword, restoreProfile } from "@/lib/account";
import { useAction } from "./hooks";
import { Screen } from "./screen";
import { Progress } from "./ui";

export function PasswordField({
  label,
  value,
  onChange,
  disabled,
  isNew,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  isNew?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="password"
        autoComplete={isNew ? "new-password" : "current-password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
}

/** Brings an account from another browser here. */
export function Restore({ onBack, replaces }: { onBack: () => void; replaces: boolean }) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const { step, error, run, isBusy } = useAction();
  const isSealed = needsPassword(code);
  return (
    <Screen
      onBack={onBack}
      title="Use a recovery code"
      onSubmit={() =>
        run(async (onStep) => {
          onStep("Restoring your account");
          await restoreProfile(code, password);
        })
      }
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || !code.trim() || (isSealed && !password)}>
            {replaces ? "Replace the account here" : "Restore this account"}
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="code">
          Recovery code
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
      {isSealed && <PasswordField label="Password of that account" value={password} onChange={setPassword} disabled={isBusy} />}
      {replaces && <p className="error">This replaces the account in this browser, and everything it holds.</p>}
    </Screen>
  );
}
