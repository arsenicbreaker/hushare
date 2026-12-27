"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useReplaces } from "@/components/hooks";
import { Loading, Notice } from "@/components/ui";
import { rememberedPage } from "@/lib/account";
import { PRIVY_APP_ID } from "@/lib/config";

// Keep Privy out of shared navigation. OAuth redirects must never include a gift URL.
const Login = dynamic(() => import("@/components/login-flow"), {
  ssr: false,
  loading: () => <Loading>Loading</Loading>,
});

export default function LoginPage() {
  const router = useRouter();
  const replaces = useReplaces();
  if (!PRIVY_APP_ID) return <Notice title="Login is turned off">You can still use the app without a login.</Notice>;
  return <Login onBack={() => router.push(rememberedPage())} replaces={replaces} />;
}

