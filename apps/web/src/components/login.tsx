"use client";
import dynamic from "next/dynamic";
import { Loading } from "./ui";

/** True on the page that Google sends people back to. Privy cleans the address up right after. */
export const isLoginReturn = (): boolean => new URLSearchParams(window.location.search).has("privy_oauth_code");

/** Privy is only downloaded, and only learns that you are here, once you choose to log in. */
export const Login = dynamic(() => import("./login-flow"), {
  ssr: false,
  loading: () => <Loading>Loading</Loading>,
});
