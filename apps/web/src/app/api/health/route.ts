import { giftAbi, shelvesAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { query } from "@/server/db";
import { publicClient, sponsor } from "@/server/env";
import { RESERVE_UNITS } from "@/server/send";

export const dynamic = "force-dynamic";

/** Oldest block, in seconds, that still counts as a working node. */
const MAX_LAG = 120;
const CACHE_MS = 15_000;

/** What has to work before people can use Hushare. Says only yes or no, and never why. */
const CHECKS: Record<string, () => Promise<boolean>> = {
  database: async () => (await query("SELECT 1 AS up")).length === 1,
  chain: async () => {
    const { timestamp } = await publicClient.getBlock();
    return Date.now() / 1000 - Number(timestamp) < MAX_LAG;
  },
  prices: async () => {
    const { gift, shelves } = deployment();
    const [maxAge, [answers, updatedAt]] = await Promise.all([
      publicClient.readContract({ address: gift, abi: giftAbi, functionName: "maxPriceAge" }),
      publicClient.readContract({ address: shelves, abi: shelvesAbi, functionName: "pricesOf", args: [0n] }),
    ]);
    const now = BigInt(Math.floor(Date.now() / 1000));
    return answers.every((answer) => answer > 0n) && updatedAt.every((at) => now - at <= maxAge);
  },
  gas: async () => {
    const [balance, gasPrice] = await Promise.all([
      publicClient.getBalance({ address: sponsor().account.address }),
      publicClient.getGasPrice(),
    ]);
    return balance >= gasPrice * RESERVE_UNITS;
  },
};

async function check() {
  const checks = Object.fromEntries(
    await Promise.all(Object.entries(CHECKS).map(async ([name, run]) => [name, await run().catch(() => false)] as const)),
  );
  return { ok: Object.values(checks).every(Boolean), checks };
}

let last: { at: number; result: ReturnType<typeof check> } | null = null;

/** For an uptime monitor: 200 when everything works, 503 when something does not. */
export async function GET() {
  // Everyone shares one answer, so asking often costs nothing.
  if (!last || Date.now() - last.at > CACHE_MS) last = { at: Date.now(), result: check() };
  const result = await last.result;
  return Response.json(result, { status: result.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
