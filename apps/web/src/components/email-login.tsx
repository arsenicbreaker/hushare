"use client";
import {
  PrivyProvider,
  useCreateWallet,
  useLoginWithEmail,
  usePrivy,
  useSignMessage,
  type PrivyClientConfig,
  type User,
} from "@privy-io/react-auth";
import { useEffect, useRef, useState } from "react";
import { isAddressEqual, isHex, recoverMessageAddress, type Address } from "viem";
import { EMAIL_ACCOUNT_MESSAGE, emailAccountKeys } from "@hushare/shared/keys";
import { openEmailAccount } from "@/lib/account";
import { PRIVY_APP_ID } from "@/lib/config";
import { useAction } from "./hooks";
import { Screen } from "./screen";
import { Loading, Progress } from "./ui";

const config: PrivyClientConfig = {
  loginMethods: ["email"],
  embeddedWallets: { ethereum: { createOnLogin: "off" }, showWalletUIs: false },
  externalWallets: { walletConnect: { enabled: false } },
};

interface Props {
  onBack: () => void;
  /** The account in this browser holds something that would be lost. */
  replaces: boolean;
}

export default function EmailLogin(props: Props) {
  return (
    <PrivyProvider appId={PRIVY_APP_ID!} config={config}>
      <Flow {...props} />
    </PrivyProvider>
  );
}

function Flow(props: Props) {
  const { ready, authenticated, user, logout } = usePrivy();
  const [hasTyped, setHasTyped] = useState(false);
  // Kept through the logout at the end, so this screen stays until the next page loads.
  const [account, setAccount] = useState<User | null>(null);
  // A login that was cut off earlier. Start over, so nobody lands in an account they did not just ask for.
  const isLeftover = ready && authenticated && !hasTyped;
  useEffect(() => {
    if (isLeftover) logout().catch(console.error);
  }, [isLeftover, logout]);
  useEffect(() => {
    if (hasTyped && authenticated && user) setAccount(user);
  }, [hasTyped, authenticated, user]);

  if (account) return <OpenAccount user={account} />;
  if (!ready || isLeftover) return <Connecting onBack={props.onBack} />;
  return <EmailForm {...props} onCode={() => setHasTyped(true)} />;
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
      title="Email login does not answer"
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

function EmailForm({ onBack, replaces, onCode }: Props & { onCode: () => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isSent, setSent] = useState(false);
  const { sendCode, loginWithCode } = useLoginWithEmail();
  const { step, error, run, isBusy } = useAction();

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

  if (!isSent) {
    return (
      <Screen
        onBack={onBack}
        title="Continue with email"
        onSubmit={send}
        action={
          <>
            <Progress step={step} error={error} />
            <button className="button" disabled={isBusy || !/^\S+@\S+\.\S+$/.test(email.trim())}>
              Send me a code
            </button>
          </>
        }
      >
        <div>
          <label className="label" htmlFor="email">
            Your email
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
          No wallet and no password needed. The same email opens the same account in any browser. Privy, the service that
          runs this login, sees your email. It is never put onchain.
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

/** Turns the wallet behind the email into the keys of this app. The person never sees a wallet. */
function OpenAccount({ user }: { user: User }) {
  const { logout } = usePrivy();
  const { createWallet } = useCreateWallet();
  const { signMessage } = useSignMessage();
  const { step, error, run, isBusy } = useAction();

  const open = () =>
    run(async (onStep) => {
      onStep("Opening your account");
      const address = (emailWallet(user) ?? (await createWallet()).address) as Address;
      const sign = async () => {
        const { signature } = await signMessage(
          { message: EMAIL_ACCOUNT_MESSAGE },
          { address, uiOptions: { showWalletUIs: false } },
        );
        return signature;
      };
      const signature = await sign();
      if (!isHex(signature)) throw new Error("The email wallet did not answer. Try again.");
      const signer = await recoverMessageAddress({ message: EMAIL_ACCOUNT_MESSAGE, signature });
      // The account is made from this signature, so it must come out the same every time.
      if (!isAddressEqual(signer, address) || signature !== (await sign())) {
        throw new Error("Email login does not work with this wallet. Use a recovery code instead.");
      }
      // Without this, the email session would stay behind and get around the password.
      await logout();
      openEmailAccount(emailAccountKeys(signature));
    });
  const start = useRef(open);
  useEffect(() => void start.current(), []);

  return (
    <Screen
      title="Opening your account"
      action={
        <>
          <Progress step={step} error={error} />
          {error && (
            <button type="button" className="button" onClick={open} disabled={isBusy}>
              Try again
            </button>
          )}
        </>
      }
    />
  );
}
