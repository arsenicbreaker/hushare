"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { rememberPage } from "@/lib/account";
import { Loading } from "./ui";

/** True on the page that Google sends people back to. Privy cleans the address up right after. */
export const isLoginReturn = (): boolean => new URLSearchParams(window.location.search).has("privy_oauth_code");

/**
 * Privy is only downloaded, and only learns that you are here, once you choose to log in.
 * Google logins send the whole address of the page to Privy, so this belongs on /app/login only:
 * the address of a gift page holds the key to the gift.
 */
export const Login = dynamic(() => import("./login-flow"), {
  ssr: false,
  loading: () => <Loading>Loading</Loading>,
});

/** Goes to the login or the recovery code, and comes back to this page afterwards. */
export function useDetour() {
  const router = useRouter();
  return (to: "/app/login" | "/app/restore") => {
    rememberPage();
    router.push(to);
  };
}
