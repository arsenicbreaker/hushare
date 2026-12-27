import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { BaseError, ContractFunctionRevertedError, isAddress, isHex, type Address, type Hex } from "viem";
import { query } from "./db";
import { HttpError } from "./env";

/** Runs a route handler and turns errors into short JSON messages without leaking internals. */
export async function handle(run: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await run());
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    const revert = error instanceof BaseError ? error.walk((e) => e instanceof ContractFunctionRevertedError) : null;
    if (revert instanceof ContractFunctionRevertedError) {
      return Response.json({ error: REVERTS[revert.data?.errorName ?? ""] ?? "The contract refused this." }, { status: 409 });
    }
    console.error(error instanceof BaseError ? error.shortMessage : error);
    return Response.json({ error: "Something went wrong on our side. Try again in a moment." }, { status: 500 });
  }
}

const REVERTS: Record<string, string> = {
  GiftNotOpen: "This gift is no longer open.",
  GiftEmpty: "Nobody has added to this gift yet.",
  InvalidSignature: "That key does not match.",
  NotRefundable: "Refunds open after the deadline, or when the gift is cancelled.",
  CardTooLong: "That card is too long.",
  NothingToRefund: "There is nothing left to refund.",
  CommitFirst: "Registering took too long. Try again.",
  HandleTaken: "That handle is taken.",
  PriceUnavailable: "Stock prices are being updated. Your gift is safe, try again later.",
};

export async function body(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > 16_000) throw new HttpError(413, "Too large.");
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  throw new HttpError(400, "Bad request.");
}

export function address(value: unknown): Address {
  if (typeof value === "string" && isAddress(value)) return value;
  throw new HttpError(400, "Bad address.");
}

export function hex(value: unknown, maxBytes: number): Hex {
  if (typeof value === "string" && isHex(value) && value.length <= 2 + maxBytes * 2) return value;
  throw new HttpError(400, "Bad data.");
}

export function giftId(value: unknown): bigint {
  if (typeof value === "string" && /^[1-9]\d{0,17}$/.test(value)) return BigInt(value);
  throw new HttpError(400, "Bad gift number.");
}

const DAILY_LIMIT_PER_IP = Number(process.env.DAILY_LIMIT_PER_IP || 5);
/** Opening and refunding are cheap, and people at one party share an address. */
export const LIGHT = 4;
const DAILY_LIMIT_TOTAL = 300;

/**
 * The address the hosting proxy saw. Anything the visitor writes in the header themselves is ignored.
 * With more than one proxy in front, the last one only sees the one before it, and everybody would
 * share one daily limit. CLIENT_IP_HEADER then names the header that holds the visitor's own address.
 */
function visitor(request: Request): string {
  const header = process.env.CLIENT_IP_HEADER || (process.env.VERCEL ? "x-vercel-forwarded-for" : null);
  const forwarded = header ? request.headers.get(header) : request.headers.get("x-forwarded-for")?.split(",").at(-1);
  return forwarded?.trim() || "local";
}

interface Budget {
  /** Multiplies the limit per network address. */
  ease?: number;
  /** Serves each subject once. Leave it out where the contract itself refuses a second time. */
  once?: boolean;
}

/** Spends one unit of the sponsor's daily budget, runs `work`, and gives the unit back if it fails. */
export async function sponsored<T>(
  request: Request,
  kind: string,
  subject: string,
  work: () => Promise<T>,
  { ease = 1, once = false }: Budget = {},
): Promise<T> {
  const ipHash = createHash("sha256")
    .update(`${process.env.SPONSOR_PRIVATE_KEY}:${visitor(request)}`)
    .digest("hex")
    .slice(0, 32);
  const entry = once ? subject : `${subject}:${randomUUID()}`;
  await query("UPDATE usage SET ip_hash = '' WHERE ip_hash <> '' AND created_at < now() - interval '1 day'");
  const taken = await query(
    "INSERT INTO usage (kind, subject, ip_hash) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING subject",
    [kind, entry, ipHash],
  );
  if (taken.length === 0) throw new HttpError(409, "Already done.");
  try {
    // Counts this unit and those taken before it, so of many requests that arrive together only the
    // first few are served.
    const [counts] = await query(
      `SELECT count(*) FILTER (WHERE ip_hash = $2)::int AS mine, count(*)::int AS everyone
       FROM usage WHERE kind = $1 AND created_at > now() - interval '1 day'
         AND (created_at, subject) <= (SELECT created_at, subject FROM usage WHERE kind = $1 AND subject = $3)`,
      [kind, ipHash, entry],
    );
    if (Number(counts.mine) > DAILY_LIMIT_PER_IP * ease) throw new HttpError(429, "Daily limit reached here. Try again tomorrow.");
    if (Number(counts.everyone) > DAILY_LIMIT_TOTAL) throw new HttpError(429, "The demo is out of free gas for today.");
    return await work();
  } catch (error) {
    await query("DELETE FROM usage WHERE kind = $1 AND subject = $2", [kind, entry]);
    throw error;
  }
}
