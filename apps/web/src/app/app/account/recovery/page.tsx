"use client";
import { useRouter } from "next/navigation";
import { useHasPassword, useProfile } from "@/components/hooks";
import { Screen } from "@/components/screen";
import { CopyButton, Loading } from "@/components/ui";
import { recoveryCode, updateProfile } from "@/lib/account";

export default function Recovery() {
  const router = useRouter();
  const profile = useProfile();
  const hasPassword = useHasPassword();
  if (!profile) return <Loading>Loading</Loading>;
  return (
    <Screen
      onBack={() => router.push("/app/account")}
      title="Your recovery code"
      action={
        <CopyButton
          text={recoveryCode(profile)}
          label="Copy my recovery code"
          primary
          onCopy={() => updateProfile({ isBackedUp: true })}
        />
      }
    >
      <p>
        It brings back your balance, your handle and your gifts in any browser. Keep it in a password manager or another
        private place, and copy a new one after you wrap a gift.
      </p>
      {profile.isEmail && (
        <p>
          Your Google or email login also restores your synced handle, gifts and recent activity. Keep a recovery code as an
          independent backup in case sync is unavailable.
        </p>
      )}
      {hasPassword ? (
        <p>This account has a password, and the code only works together with it.</p>
      ) : (
        <p className="error">Whoever has the code controls the account. Never send it to anyone.</p>
      )}
    </Screen>
  );
}
