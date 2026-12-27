import type { ReactNode } from "react";
import { BalanceProvider } from "@/components/balance";

export default function Layout({ children }: { children: ReactNode }) {
  return <BalanceProvider>{children}</BalanceProvider>;
}
