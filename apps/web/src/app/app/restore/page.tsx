"use client";
import { useRouter } from "next/navigation";
import { useReplaces } from "@/components/hooks";
import { Restore } from "@/components/restore";
import { rememberedPage } from "@/lib/account";

export default function RestorePage() {
  const router = useRouter();
  return <Restore onBack={() => router.push(rememberedPage())} replaces={useReplaces()} />;
}
