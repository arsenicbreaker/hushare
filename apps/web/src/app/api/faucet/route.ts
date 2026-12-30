import { maxUint256 } from "viem";
import { confidentialAbi, erc20Abi } from "@hushare/shared/abi";
import { DEMO_DOLLARS, deployment } from "@/lib/config";
import { query } from "@/server/db";
import { HttpError, publicClient, sponsor } from "@/server/env";
import { address, body, handle, sponsored } from "@/server/http";
import { RESERVE_UNITS, send, sendGas } from "@/server/send";

const AMOUNT = BigInt(DEMO_DOLLARS) * 1_000_000n;
/** Enough for about ten contributions. */
const GAS_UNITS = 20_000_000n;

/**
 * Gives a new account a little gas and the same 500 confidential demo dollars as everyone else.
 * Each half is skipped when it already arrived, so a retry never pays twice. The dollars are noted
 * here, because opening a gift also writes to the encrypted balance. The gas goes last: the browser
 * takes it as the sign that both arrived.
 *
 * Also supports `mode: "refill"`, which wraps another 500 demo dollars at most once per UTC day
 * per wallet address while still respecting the same rate, reserve, and daily IP/global limits.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const to = address(input.address);
    const mode = input.mode;
    if (mode !== undefined && mode !== "initial" && mode !== "refill") {
      throw new HttpError(400, "Bad request.");
    }
    const isRefill = mode === "refill";
    const { usdc, cusdc } = deployment();

    const ensureSponsorFunds = async (
      balance: bigint,
      allowance: bigint,
      reserve: bigint,
      gasPrice: bigint,
    ) => {
      const owner = sponsor().account.address;
      if (reserve < gasPrice * RESERVE_UNITS) {
        throw new HttpError(503, "The demo is low on test gas, so it cannot take new accounts right now.");
      }
      if (balance < AMOUNT) {
        await send(usdc, erc20Abi, "mint", [owner, AMOUNT * 100n]);
      }
      if (allowance < AMOUNT) {
        await send(usdc, erc20Abi, "approve", [cusdc, maxUint256]);
      }
    };

    if (isRefill) {
      const day = new Date().toISOString().slice(0, 10);
      const subject = `${cusdc}:${to}:${day}`.toLowerCase();
      const work = async (paid: () => void) => {
        const owner = sponsor().account.address;
        const [balance, allowance, gas, reserve, gasPrice] = await Promise.all([
          publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [owner] }),
          publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [owner, cusdc] }),
          publicClient.getBalance({ address: to }),
          publicClient.getBalance({ address: owner }),
          publicClient.getGasPrice(),
        ]);
        await ensureSponsorFunds(balance, allowance, reserve, gasPrice);
        await send(cusdc, confidentialAbi, "wrap", [to, AMOUNT]);
        paid();
        if (gas === 0n) {
          await sendGas(to, gasPrice * GAS_UNITS);
          paid();
        }
        return { ok: true };
      };
      try {
        return await sponsored(request, "faucet-refill", subject, work, { once: true });
      } catch (error) {
        if (error instanceof HttpError && error.status === 409) {
          throw new HttpError(409, "You already topped up today. Try again tomorrow.");
        }
        throw error;
      }
    }

    const subject = `${cusdc}:${to}`.toLowerCase();
    const work = async (paid: () => void) => {
      const owner = sponsor().account.address;
      const [balance, allowance, paidDollars, gas, reserve, gasPrice] = await Promise.all([
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [owner] }),
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [owner, cusdc] }),
        query("SELECT 1 FROM usage WHERE kind = 'dollars' AND subject = $1", [subject]),
        publicClient.getBalance({ address: to }),
        publicClient.getBalance({ address: owner }),
        publicClient.getGasPrice(),
      ]);
      if (reserve < gasPrice * RESERVE_UNITS) {
        throw new HttpError(503, "The demo is low on test gas, so it cannot take new accounts right now.");
      }
      if (paidDollars.length === 0) {
        await ensureSponsorFunds(balance, allowance, reserve, gasPrice);
        await send(cusdc, confidentialAbi, "wrap", [to, AMOUNT]);
        paid();
        await query("INSERT INTO usage (kind, subject, ip_hash) VALUES ('dollars', $1, '') ON CONFLICT DO NOTHING", [subject]);
      }
      if (gas === 0n) {
        await sendGas(to, gasPrice * GAS_UNITS);
        paid();
      }
      return { ok: true };
    };
    return sponsored(request, "faucet", subject, work, { once: true });
  });
