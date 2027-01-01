import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { BaseError, ContractFunctionRevertedError, isAddress, isHex, type Address, type Hex } from "viem";
import { locked, query } from "./db";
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

const MAX_BODY = 16_000;

/** Stops reading as soon as it is too much, so a huge body never fills the memory. */
async function readText(request: Request, maxBytes: number): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  const reader = request.body?.getReader();
  for (let part = await reader?.read(); part?.value; part = await reader?.read()) {
    size += part.value.byteLength;
    if (size > maxBytes) {
      await reader?.cancel();
      throw new HttpError(413, "Too large.");
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return text + decoder.decode();
}

const MINUTE = 60_000;
const LIMIT_PER_MINUTE = 60;
let recent = new Map<string, number>();
let recentSince = 0;

/**
 * Requests that fail cost no gas and do not count for the daily limit, but each one still asks the
 * node and the database something. This counts all of them, per server process.
 */
function slowDown(request: Request): void {
  const now = Date.now();
  if (now - recentSince > MINUTE) {
    recent = new Map();
    recentSince = now;
  }
  const from = visitor(request);
  const count = (recent.get(from) ?? 0) + 1;
  recent.set(from, count);
  if (count > LIMIT_PER_MINUTE) throw new HttpError(429, "Too many requests. Wait a minute and try again.");
}

function expectedHosts(request: Request): Set<string> {
  const hosts = new Set<string>();
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  const host = request.headers.get("host")?.trim().toLowerCase();
  if (forwarded) hosts.add(forwarded);
  if (host) hosts.add(host);
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) {
    try {
      hosts.add(new URL(site).host.toLowerCase());
    } catch {}
  }
  return hosts;
}

/**
 * Another website could make the browsers of its visitors send requests here, each from a new network
 * address, and use up the free gas. Browsers say where a request comes from, and pages cannot change it.
 */
function sameSiteOnly(request: Request): void {
  const from = request.headers.get("sec-fetch-site");
  if (from !== null && from !== "same-origin") throw new HttpError(403, "Only the Hushare site can ask this.");
  const origin = request.headers.get("origin");
  if (origin !== null) {
    let originHost: string;
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      throw new HttpError(403, "Only the Hushare site can ask this.");
    }
    if (!expectedHosts(request).has(originHost)) throw new HttpError(403, "Only the Hushare site can ask this.");
  }
}

export async function body(request: Request, maxBytes = MAX_BODY): Promise<Record<string, unknown>> {
  sameSiteOnly(request);
  slowDown(request);
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (contentType !== "application/json") throw new HttpError(415, "Use JSON.");
  const text = await readText(request, maxBytes);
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

export function exactBytes(value: unknown, bytes: number): Hex {
  if (typeof value === "string" && isHex(value, { strict: true }) && value.length === 2 + bytes * 2) return value;
  throw new HttpError(400, "Bad data.");
}

export function giftId(value: unknown): bigint {
  if (typeof value === "string" && /^[1-9]\d{0,17}$/.test(value)) return BigInt(value);
  throw new HttpError(400, "Bad gift number.");
}

function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (Number.isSafeInteger(value) && value > 0) return value;
  console.warn(`${name} must be a positive integer; using ${fallback}.`);
  return fallback;
}

const DAILY_LIMIT_PER_IP = positiveInt("DAILY_LIMIT_PER_IP", 5);
/** Opening and refunding are cheap, and people at one party share an address. */
export const LIGHT = 4;
/** For each kind of transaction. Raise it together with the balance of the sponsor wallet. */
const DAILY_LIMIT_TOTAL = positiveInt("DAILY_LIMIT_TOTAL", 300);
const UNKNOWN = "local";
const IP_HASH_SECRET = process.env.IP_HASH_SECRET || randomBytes(32).toString("hex");

/**
 * The address the hosting proxy saw. Anything the visitor writes in the header themselves is ignored.
 * With more than one proxy in front, the last one only sees the one before it, and everybody would
 * share one daily limit. CLIENT_IP_HEADER then names the header that holds the visitor's own address.
 */
function visitor(request: Request): string {
  const header = process.env.CLIENT_IP_HEADER || (process.env.VERCEL ? "x-vercel-forwarded-for" : "x-forwarded-for");
  const forwarded = request.headers.get(header)?.split(",").at(-1)?.trim();
  return forwarded || UNKNOWN;
}

interface Budget {
  /** Multiplies the limit per network address. */
  ease?: number;
  /** Serves each subject once. Leave it out where the contract itself refuses a second time. */
  once?: boolean;
}

let tidiedAt = 0;

/** Old rows only matter for demo dollars, which each account gets once. The rest would pile up forever. */
async function tidy(): Promise<void> {
  if (Date.now() - tidiedAt < 60 * MINUTE) return;
  tidiedAt = Date.now();
  await query("DELETE FROM usage WHERE created_at < now() - interval '2 days' AND kind NOT IN ('faucet', 'dollars')");
}

/**
 * Spends one unit of the sponsor's daily budget and runs `work`. The unit comes back when that fails,
 * unless `work` called `paid` because a transaction already cost gas.
 */
export async function sponsored<T>(
  request: Request,
  kind: string,
  subject: string,
  work: (paid: () => void) => Promise<T>,
  { ease = 1, once = false }: Budget = {},
): Promise<T> {
  const ipHash = createHash("sha256")
    .update(`${IP_HASH_SECRET}:${visitor(request)}`)
    .digest("hex")
    .slice(0, 32);
  const entry = once ? subject : `${subject}:${randomUUID()}`;
  await locked(async (tx) => {
    await tx("UPDATE usage SET ip_hash = '' WHERE ip_hash <> '' AND created_at < now() - interval '1 day'");
    if (once) {
      const existing = await tx("SELECT 1 FROM usage WHERE kind = $1 AND subject = $2", [kind, entry]);
      if (existing.length > 0) throw new HttpError(409, "Already done.");
    }
    const [counts] = await tx(
      `SELECT count(*) FILTER (WHERE ip_hash = $2)::int AS mine, count(*)::int AS everyone
       FROM usage WHERE kind = $1 AND created_at > now() - interval '1 day'`,
      [kind, ipHash],
    );
    if (Number(counts.mine) >= DAILY_LIMIT_PER_IP * ease) throw new HttpError(429, "Daily limit reached here. Try again tomorrow.");
    if (Number(counts.everyone) >= DAILY_LIMIT_TOTAL) throw new HttpError(429, "The demo is out of free gas for today.");
    const taken = await tx(
      "INSERT INTO usage (kind, subject, ip_hash) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING subject",
      [kind, entry, ipHash],
    );
    if (taken.length === 0) throw new HttpError(409, "Already done.");
  }, `usage:${kind}`);
  await tidy();
  let isPaid = false;
  try {
    return await work(() => (isPaid = true));
  } catch (error) {
    if (!isPaid) await query("DELETE FROM usage WHERE kind = $1 AND subject = $2", [kind, entry]);
    throw error;
  }
}
