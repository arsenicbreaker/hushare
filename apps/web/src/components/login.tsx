"use client";
import { useRouter } from "next/navigation";
import { rememberPage } from "@/lib/account";

/** True on the page that Google sends people back to. Privy cleans the address up right after. */
export const isLoginReturn = (): boolean => new URLSearchParams(window.location.search).has("privy_oauth_code");

/** Goes to the login or the recovery code, and comes back to this page afterwards. */
export function useDetour() {
  const router = useRouter();
  return (to: "/app/login" | "/app/restore") => {
    rememberPage();
    router.push(to);
  };
}
