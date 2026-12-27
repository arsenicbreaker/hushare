"use client";
import dynamic from "next/dynamic";
import { Loading } from "./ui";

/** Privy is only downloaded, and only learns that you are here, once you choose to log in with email. */
export const EmailLogin = dynamic(() => import("./email-login"), {
  ssr: false,
  loading: () => <Loading>Loading</Loading>,
});
