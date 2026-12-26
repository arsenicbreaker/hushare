import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Contract addresses come from the file the deploy script writes.
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID ?? "97";
const file = path.join(process.cwd(), "../../packages/contracts", "deployments", `${chainId}.json`);

const config: NextConfig = {
  env: {
    NEXT_PUBLIC_CHAIN_ID: chainId,
    NEXT_PUBLIC_DEPLOYMENT: existsSync(file) ? JSON.stringify(JSON.parse(readFileSync(file, "utf8"))) : "",
  },
  transpilePackages: ["@hushare/shared"],
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: { root: path.join(process.cwd(), "../..") },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default config;
