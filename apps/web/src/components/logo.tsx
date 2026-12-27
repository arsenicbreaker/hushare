import Link from "next/link";

export const Logo = ({ href }: { href: string }) => (
  <Link href={href} className="logo">
    <img src="/logo.svg" alt="Hushare" width="156" height="37" />
  </Link>
);
