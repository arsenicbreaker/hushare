"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProfile } from "@/components/hooks";
import { Screen } from "@/components/screen";
import { Loading } from "@/components/ui";
import { logOut } from "@/lib/account";

export default function LogOut() {
  const router = useRouter();
  const profile = useProfile();
  const [isSure, setSure] = useState(false);
  if (!profile) return <Loading>Loading</Loading>;
  return (
    <Screen
      onBack={() => router.push("/app/account")}
      title="Log out?"
      onSubmit={logOut}
      action={
        <>
          <button className="button danger" disabled={!isSure}>
            Log out
          </button>
          <Link className="button quiet" href="/app/account/recovery">
            Get my recovery code first
          </Link>
        </>
      }
    >
      <p>This removes the account from this browser.</p>
      {profile.isEmail ? (
        <p>
          Log in the same way to get your balance back. Your list of gifts and their links only come back with the recovery
          code.
        </p>
      ) : (
        <p className="error">You use Hushare without a login. Without the recovery code, everything in this account is lost.</p>
      )}
      <label className="consent">
        <input type="checkbox" checked={isSure} onChange={(e) => setSure(e.target.checked)} />
        <span>{profile.isEmail ? "I understand" : "I saved my recovery code, or I do not need this account"}</span>
      </label>
    </Screen>
  );
}
