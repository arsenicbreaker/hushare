"use client";
import { useRouter } from "next/navigation";
import { useReplaces } from "@/components/hooks";
import { Login } from "@/components/login";
import { Notice } from "@/components/ui";
import { rememberedPage } from "@/lib/account";
import { PRIVY_APP_ID } from "@/lib/config";

export default function LoginPage() {
  const router = useRouter();
  const replaces = useReplaces();
  if (!PRIVY_APP_ID) return <Notice title="Login is turned off">You can still use the app without a login.</Notice>;
  return <Login onBack={() => router.push(rememberedPage())} replaces={replaces} />;
}

