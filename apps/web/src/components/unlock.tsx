"use client";
import { useState } from "react";
import { PRIVY_APP_ID } from "@/lib/config";
import { unlock } from "@/lib/account";
import { isLoginReturn, Login } from "./login";
import { useAction } from "./hooks";
import { PasswordField, Restore } from "./restore";
import { Screen } from "./screen";
import { Progress } from "./ui";

/** Stands in front of every page while the account in this browser is locked. */
export function Unlock() {
  const [password, setPassword] = useState("");
  const [other, setOther] = useState<"code" | "login" | null>(() => (isLoginReturn() ? "login" : null));
  const { step, error, run, isBusy } = useAction();
  if (other === "code") return <Restore onBack={() => setOther(null)} replaces />;
  if (other === "login") return <Login onBack={() => setOther(null)} replaces />;
  return (
    <Screen
      title="Welcome back"
      onSubmit={() =>
        run(async (onStep) => {
          onStep("Unlocking");
          await unlock(password);
        })
      }
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || !password}>
            Unlock
          </button>
          <button type="button" className="button quiet" onClick={() => setOther("code")} disabled={isBusy}>
            Use a recovery code
          </button>
          {PRIVY_APP_ID && (
            <button type="button" className="button quiet" onClick={() => setOther("login")} disabled={isBusy}>
              Continue with Google or email
            </button>
          )}
        </>
      }
    >
      <PasswordField label="Password" value={password} onChange={setPassword} disabled={isBusy} />
      <p className="soft">Your account is encrypted in this browser. Nobody can reset the password, not even us.</p>
    </Screen>
  );
}
