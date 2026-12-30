import Link from "next/link";
import { PRIVY_APP_ID } from "@/lib/config";
import testnet from "../../../../packages/contracts/deployments/97.json";
import { Disclaimer } from "./disclaimer";
import { Logo } from "./logo";
import { SiteNav } from "./site-nav";

/** The top and the bottom of the public pages: the landing page and the docs. */

export const SCAN = "https://testnet.bscscan.com/address/";
export const CODE = "https://github.com/arsenicbreaker/hushare";
const X_PROFILE = "https://x.com/hushare_gift";

const MENUS = [
  {
    name: "Developers",
    items: [
      { name: "Gift contract", text: "Read it on BscScan", href: SCAN + testnet.gift },
      { name: "Handle registry", text: "Names that receive gifts", href: SCAN + testnet.registry },
      { name: "Source code", text: "The project on GitHub", href: CODE },
    ],
  },
  {
    name: "Resources",
    items: [
      { name: "Docs", text: "How everything works", href: "/docs" },
      { name: "How it works", text: "Wrap, chip in, unwrap", href: "/#how" },
      { name: "Privacy", text: "What stays hidden", href: "/#privacy" },
      { name: "Help", text: "Every question answered", href: "/app/help" },
    ],
  },
];

const Buttons = () => (
  <>
    {PRIVY_APP_ID && (
      <Link href="/app/login" className="button small cream">
        Log in
      </Link>
    )}
    <Link href="/app" className="button small dark">
      Open the app
    </Link>
  </>
);

export const SiteHeader = () => (
  <header className="site-top">
    <div className="wide">
      <Logo href="/" />
      <SiteNav menus={MENUS} share={X_PROFILE}>
        <Buttons />
      </SiteNav>
      <div className="site-actions">
        <Buttons />
      </div>
    </div>
  </header>
);

export const SiteFooter = () => (
  <footer className="site-foot">
    <div className="wide">
      <img src="/logo.svg" alt="Hushare" width="140" height="33" className="foot-logo" />
      <Links title="App" links={[["Open the app", "/app"], ["Wrap a gift", "/app/create"], ["Pick a handle", "/app/handle"]]} />
      <Links title="Resources" links={[["Docs", "/docs"], ["How it works", "/#how"], ["Privacy", "/#privacy"], ["Help", "/app/help"], ["Follow on X", X_PROFILE]]} />
      <Links title="Developers" links={[["Gift contract", SCAN + testnet.gift], ["Handle registry", SCAN + testnet.registry], ["Source code", CODE]]} />
      <Links title="Legal" links={[["Privacy policy", "/docs/privacy-policy"], ["Terms of use", "/docs/terms"]]} />
      <div className="legal">
        <Disclaimer />
      </div>
    </div>
  </footer>
);

const Links = ({ title, links }: { title: string; links: [name: string, href: string][] }) => (
  <div>
    <b>{title}</b>
    {links.map(([name, href]) => (
      <Link key={name} href={href}>
        {name}
      </Link>
    ))}
  </div>
);
