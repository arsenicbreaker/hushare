"use client";
import {
  PrivyProvider,
  useCreateWallet,
  useLoginWithEmail,
  useLoginWithOAuth,
  usePrivy,
  useSignMessage,
  useWallets,
  type PrivyClientConfig,
  type User,
} from "@privy-io/react-auth";
import { useEffect, useRef, useState } from "react";
import { isAddress, isAddressEqual, isHex, recoverMessageAddress, type Address } from "viem";
import { EMAIL_ACCOUNT_MESSAGE, emailAccountKeys } from "@hushare/shared/keys";
import { openEmailAccount } from "@/lib/account";
import { PRIVY_APP_ID } from "@/lib/config";
import { useAction } from "./hooks";
import { isLoginReturn } from "./login";
import { Screen } from "./screen";
import { Door } from "./toy";
import { Loading, Progress } from "./ui";

const config: PrivyClientConfig = {
  loginMethods: ["google", "email"],
  embeddedWallets: { ethereum: { createOnLogin: "off" }, showWalletUIs: false },
  externalWallets: { walletConnect: { enabled: false } },
};

interface Props {
  onBack: () => void;
  /** The account in this browser holds something that would be lost. */
  replaces: boolean;
}

export default function LoginFlow(props: Props) {
  return (
    <PrivyProvider appId={PRIVY_APP_ID!} config={config}>
      <Flow {...props} />
    </PrivyProvider>
  );
}

function Flow(props: Props) {
  const { ready, authenticated, user, logout } = usePrivy();
  const [hasAsked, setHasAsked] = useState(isLoginReturn);
  // Kept through the logout at the end, so this screen stays until the next page loads.
  const [account, setAccount] = useState<User | null>(null);
  // A login that was cut off earlier. Start over, so nobody lands in an account they did not just ask for.
  const isLeftover = ready && authenticated && !hasAsked;
  useEffect(() => {
    if (isLeftover) logout().catch(console.error);
  }, [isLeftover, logout]);
  useEffect(() => {
    if (hasAsked && authenticated && user) setAccount(user);
  }, [hasAsked, authenticated, user]);

  if (account) return <OpenAccount user={account} onBack={props.onBack} />;
  if (!ready || isLeftover) return <Connecting onBack={props.onBack} />;
  return <LoginForm {...props} onCode={() => setHasAsked(true)} />;
}

/** Ad blockers and some networks stop Privy, and its library then waits forever without an error. */
function Connecting({ onBack }: { onBack: () => void }) {
  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10_000);
    return () => clearTimeout(timer);
  }, []);
  if (!isSlow) return <Loading>Loading</Loading>;
  return (
    <Screen
      onBack={onBack}
      title="The login does not answer"
      action={
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      }
    >
      <p>An ad blocker or your network may be blocking it. Everything else works without it.</p>
    </Screen>
  );
}

function LoginForm({ onBack, replaces, onCode }: Props & { onCode: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isSent, setSent] = useState(false);
  const { sendCode, loginWithCode } = useLoginWithEmail();
  // On the page that Google sends people back to, this hook finishes the login by itself.
  const { initOAuth, state: google } = useLoginWithOAuth();
  const [isReturning] = useState(isLoginReturn);
  const { step, error, run, isBusy } = useAction();
  const googleError = google.status === "error" && !step && !error ? "Google did not finish the login. Try again." : null;

  const withGoogle = () =>
    run(async (onStep) => {
      onStep("Going to Google");
      await initOAuth({ provider: "google" });
    });
  const send = () =>
    run(async (onStep) => {
      onStep("Sending a code");
      await sendCode({ email: email.trim() });
      setCode("");
      setSent(true);
    });
  const logIn = () =>
    run(async (onStep) => {
      onStep("Checking the code");
      onCode();
      await loginWithCode({ code });
    });

  if (isReturning && google.status !== "error") return <Loading>Finishing your login</Loading>;
  if (!isSent) {
    return (
      <Screen
        onBack={onBack}
        title="Log in"
        onSubmit={send}
        action={
          <>
            <Progress step={step} error={error ?? googleError} />
            <button className="button" disabled={isBusy || !/^\S+@\S+\.\S+$/.test(email.trim())}>
              Send me a code
            </button>
          </>
        }
      >
        <button type="button" className="button quiet" onClick={withGoogle} disabled={isBusy}>
          <GoogleMark />
          Continue with Google
        </button>
        <div>
          <label className="label" htmlFor="email">
            Or get a code by email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isBusy}
          />
        </div>
        <p className="soft">
          No wallet and no password needed. The same login opens the same account in any browser, but Google and an emailed
          code can open different ones, so pick one and stay with it. Privy, the service that runs this login, sees your
          email. It is never put onchain.
        </p>
        {replaces && (
          <p className="error">
            This replaces the account in this browser, and everything it holds. Copy its recovery code first if you want
            to keep it.
          </p>
        )}
      </Screen>
    );
  }
  return (
    <Screen
      onBack={() => setSent(false)}
      title="Check your email"
      onSubmit={logIn}
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" disabled={isBusy || code.length !== 6}>
            {replaces ? "Replace the account here" : "Continue"}
          </button>
          <button type="button" className="button quiet" onClick={send} disabled={isBusy}>
            Send a new code
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="otp">
          The 6 digits sent to {email.trim()}
        </label>
        <input
          id="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          disabled={isBusy}
        />
      </div>
    </Screen>
  );
}

function emailWallet(user: User): string | undefined {
  for (const a of user.linkedAccounts) {
    if (a.type === "wallet" && a.walletClientType === "privy" && a.chainType === "ethereum") return a.address;
  }
}

/** Google asks for its own mark, unchanged, on a button that leads there. */
const GoogleMark = () => (
  <svg width="21" height="21" viewBox="0 0 48 48" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const WALLET_TIME = 30_000;

/** Turns the wallet behind the login into the keys of this app. The person never sees a wallet. */
function OpenAccount({ user, onBack }: { user: User; onBack: () => void }) {
  const { logout } = usePrivy();
  const { createWallet } = useCreateWallet();
  const { signMessage } = useSignMessage();
  const { wallets } = useWallets();
  // Privy's functions only know what was there when they were made, so always take the newest ones.
  const privy = useRef({ signMessage, wallets });
  useEffect(() => {
    privy.current = { signMessage, wallets };
  });
  const { step, error, run, isBusy } = useAction();
  const derived = useRef<ReturnType<typeof emailAccountKeys> | null>(null);
  const [blocked, setBlocked] = useState(false);

  const open = () =>
    run(async (onStep) => {
      setBlocked(false);
      onStep("Opening your account");
      // A failed sync should not require signing again after the Privy session ended.
      if (derived.current) {
        if (!(await openEmailAccount(derived.current))) setBlocked(true);
        return;
      }
      const address = (emailWallet(user) ?? (await createWallet()).address) as Address;
      // Privy lists the wallet once its frame has loaded. Signing any earlier fails, mostly right after Google.
      const isReady = () =>
        privy.current.wallets.some((w) => w.walletClientType === "privy" && isAddress(w.address) && isAddressEqual(w.address, address));
      for (const start = Date.now(); !isReady(); await new Promise((resolve) => setTimeout(resolve, 200))) {
        if (Date.now() - start > WALLET_TIME) throw new Error("The login wallet did not answer. Try again.");
      }
      const sign = async () => {
        const { signature } = await privy.current.signMessage(
          { message: EMAIL_ACCOUNT_MESSAGE },
          { address, uiOptions: { showWalletUIs: false } },
        );
        return signature;
      };
      const signature = await sign();
      if (!isHex(signature)) throw new Error("The login wallet did not answer. Try again.");
      const signer = await recoverMessageAddress({ message: EMAIL_ACCOUNT_MESSAGE, signature });
      // The account is made from this signature, so it must come out the same every time.
      if (!isAddressEqual(signer, address) || signature !== (await sign())) {
        throw new Error("This login does not work with its wallet. Use a recovery code instead.");
      }
      // Without this, the Privy session would stay behind and get around the password.
      await logout();
      derived.current = emailAccountKeys(signature);
      if (!(await openEmailAccount(derived.current))) setBlocked(true);
    });
  const start = useRef(open);
  useEffect(() => void start.current(), []);

  return (
    <Screen
      title="Opening your account"
      onBack={isBusy ? undefined : onBack}
      action={
        <>
          <Progress step={step} error={blocked ? "The previous account is still safe in this browser. Its encrypted backup could not sync, so we have not switched accounts." : error} />
          {(error || blocked) && (
            <button type="button" className="button" onClick={open} disabled={isBusy}>
              Try again
            </button>
          )}
          {blocked && (
            <button type="button" className="button quiet" onClick={onBack} disabled={isBusy}>
              Back to my previous account
            </button>
          )}
        </>
      }
    >
      <Door name="hush-hi" />
    </Screen>
  );
}
