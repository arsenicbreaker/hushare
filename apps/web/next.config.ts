import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Contract addresses come from the file the deploy script writes.
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID ?? "97";
const file = path.join(process.cwd(), "../../packages/contracts", "deployments", `${chainId}.json`);

/** Deployments from before all stocks were added have no shelves. This app cannot talk to those contracts. */
function deployment(): string {
  const found = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  if (found && !found.shelves) console.warn(`${file} is from older contracts. Run the deploy script again.`);
  return found?.shelves ? JSON.stringify(found) : "";
}

const rpc = process.env.NEXT_PUBLIC_RPC_URL || (chainId === "31337" ? "http://127.0.0.1:8545" : "https://bsc-testnet-rpc.publicnode.com");

/** Even a compromised package could only talk to these, so it cannot easily send keys elsewhere. */
const connect = [
  "'self'",
  new URL(rpc).origin,
  "https://explorer-api.walletconnect.com",
  "https://cloudflareinsights.com",
  ...(chainId === "31337"
    ? []
    : [
        "https://bsc-testnet.drpc.org",
        "https://relayer.testnet.zama.org",
        // Where Zama publishes its encryption key, and the chain that proves the key is the right one.
        "https://zama-mpc-testnet-public-efd88e2b.s3.eu-west-1.amazonaws.com",
        "https://ethereum-sepolia-rpc.publicnode.com",
        // Zama's SDK turns text into bytes with a data: address.
        "data:",
      ]),
];

/** Google and email login: Privy keeps the login wallet in a frame of its own. */
const privy = process.env.NEXT_PUBLIC_PRIVY_APP_ID ? "https://auth.privy.io" : null;
if (!privy) {
  console.warn("Google and email login is OFF: NEXT_PUBLIC_PRIVY_APP_ID was not set in apps/web for this build. See docs/DEPLOY.md.");
}
if (privy) {
  connect.push(privy, "https://*.rpc.privy.systems");
  // Privy fetches the wallet catalog even with WalletConnect disabled. Keep this exception out of production.
  if (process.env.NODE_ENV === "development") {
    connect.push("https://explorer-api.walletconnect.com");
  }
}

const csp = [
  "default-src 'self'",
  `connect-src ${connect.join(" ")}`,
  // Next.js writes small inline scripts, Cloudflare Web Analytics runs its beacon, and Zama's encryption runs as WebAssembly in a worker.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "manifest-src 'self'",
  `frame-src ${privy ?? "'none'"}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  env: {
    NEXT_PUBLIC_CHAIN_ID: chainId,
    NEXT_PUBLIC_DEPLOYMENT: deployment(),
  },
  poweredByHeader: false,
  transpilePackages: ["@hushare/shared"],
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: { root: path.join(process.cwd(), "../..") },
  // Addresses from before the landing page and the app were split. Browsers keep the part after #.
  redirects: async () => [
    { source: "/account", has: [{ type: "query", key: "privy_oauth_code" }], destination: "/app/login", permanent: false },
    { source: "/me", destination: "/app", permanent: false },
    ...["/create", "/handle", "/account", "/gift/:id"].map((source) => ({ source, destination: `/app${source}`, permanent: false })),
  ],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "Referrer-Policy", value: "no-referrer" },
        // Browsers ignore this on http://localhost.
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Camera access is only requested by the QR scanner after a click. Allow the same origin
        // on the initial document too: client-side navigation keeps that document's policy.
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
      ],
    },
    ...["/app/:path*", "/g/:path*", "/open/:path*", "/proof/:path*", "/api/:path*"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    })),
  ],
};

export default config;
