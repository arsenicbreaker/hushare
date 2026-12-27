"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useFragment, useHasPassword, useProfile } from "@/components/hooks";
import { isLoginReturn, Login } from "@/components/login";
import { PasswordField, Restore } from "@/components/restore";
import { Screen, Tick } from "@/components/screen";
import { CopyButton, Loading, Progress } from "@/components/ui";
import { MIN_PASSWORD, recoveryCode, setPassword, type Profile } from "@/lib/account";
import { rotateHandleKey } from "@/lib/actions";
import { PRIVY_APP_ID } from "@/lib/config";

type View = "overview" | "password" | "restore" | "rotate" | "login";

/** The account lives in one browser. Here it gets a password, a backup and a new handle key. */
export default function Account() {
  const profile = useProfile();
  return profile ? <Overview profile={profile} /> : <Loading>Loading</Loading>;
}

function Overview({ profile }: { profile: Profile }) {
  const router = useRouter();
  const hasPassword = useHasPassword();
  const wantsLogin = useFragment()?.has("login") && PRIVY_APP_ID !== null;
  const [chosen, setView] = useState<View | null>(() => (isLoginReturn() ? "login" : null));
  const view = chosen ?? (wantsLogin ? "login" : "overview");

  const back = () => setView("overview");
  if (view === "password") return <Password onDone={back} />;
  if (view === "rotate") return <Rotate handle={profile.handle!} isEmail={profile.isEmail} onDone={back} />;
  const isUsed = profile.funded || profile.handle !== null || profile.gifts.length > 0;
  if (view === "restore") return <Restore onBack={back} replaces={isUsed} />;
  if (view === "login") return <Login onBack={back} replaces={isUsed} />;

  return (
    <Screen
      onBack={() => router.push("/")}
      title="Keep your account"
      action={<CopyButton text={recoveryCode(profile)} label="Copy my recovery code" primary />}
    >
      <p>
        The recovery code brings back your balance, your handle and your gifts in any browser. Copy a new one after you
        wrap a gift.
      </p>
      {profile.isEmail && (
        <p>
          Your login opens this account too: it brings back your balance, and your handle once you type it again. Links
          of gifts you wrapped are only in the recovery code.
        </p>
      )}
      {hasPassword ? (
        <p>This account has a password. It is encrypted in this browser, and the code only works with the password.</p>
      ) : (
        <p className="error">Whoever has the code controls the account. Set a password, or keep it somewhere private.</p>
      )}
      <div className="stack">
        {PRIVY_APP_ID && !profile.isEmail && (
          <button type="button" className="button quiet" onClick={() => setView("login")}>
            Continue with Google or email
          </button>
        )}
        <button type="button" className="button quiet" onClick={() => setView("password")}>
          {hasPassword ? "Change or remove the password" : "Set a password"}
        </button>
        <button type="button" className="button quiet" onClick={() => setView("restore")}>
          Use a recovery code
        </button>
        {profile.handle && (
          <button type="button" className="button quiet" onClick={() => setView("rotate")}>
            Get a new key for @{profile.handle}
          </button>
        )}
      </div>
    </Screen>
  );
}

function Password({ onDone }: { onDone: () => void }) {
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

function Rotate({ handle, isEmail, onDone }: { handle: string; isEmail?: boolean; onDone: () => void }) {
  const [isDone, setDone] = useState(false);
  const { step, error, run, isBusy } = useAction();
  if (isDone) {
    return (
      <Screen
        title={`@${handle} has a new key`}
        action={
          <button type="button" className="button" onClick={onDone}>
            Done
          </button>
        }
      >
        <Tick />
        <p>Copy a new recovery code now. The old one cannot open gifts that are sent from now on.</p>
      </Screen>
    );
  }
  return (
    <Screen
      onBack={onDone}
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
