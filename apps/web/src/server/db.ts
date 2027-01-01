import "server-only";
import path from "node:path";
import { CHAIN_ID } from "@/lib/config";
import { HttpError } from "./env";
import { SYNC_SCHEMA } from "./sync-store";

type Row = Record<string, unknown>;
export type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

interface Database {
  query: Query;
  /** Runs one `work` at a time across every server that shares this database. */
  locked: <T>(work: (query: Query) => Promise<T>, key?: string) => Promise<T>;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS claims (
  gift_contract text NOT NULL,
  gift_id text NOT NULL,
  recipient text NOT NULL,
  tx_hash text NOT NULL,
  PRIMARY KEY (gift_contract, gift_id)
);
CREATE TABLE IF NOT EXISTS usage (
  kind text NOT NULL,
  subject text NOT NULL,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, subject)
);
CREATE INDEX IF NOT EXISTS usage_by_ip ON usage (kind, ip_hash, created_at);
CREATE INDEX IF NOT EXISTS usage_to_wipe ON usage (created_at) WHERE ip_hash <> '';
${SYNC_SCHEMA}
CREATE TABLE IF NOT EXISTS nonces (
  address text PRIMARY KEY,
  nonce int NOT NULL,
  used_at timestamptz NOT NULL DEFAULT now()
);
`;

async function connect(): Promise<Database> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { prepare: false, max: 5 });
    await sql.unsafe(SCHEMA);
    const on =
      (client: Pick<typeof sql, "unsafe">): Query =>
      async (text, params = []) => [...(await client.unsafe(text, params as never[]))] as Row[];
    return {
      query: on(sql),
      locked: async (work, key) =>
        (await sql.begin(async (tx) => {
          if (key === undefined) await tx.unsafe("SELECT pg_advisory_xact_lock(7201)");
          else await tx.unsafe("SELECT pg_advisory_xact_lock(7202, hashtext($1))", [key]);
          return work(on(tx));
        })) as Awaited<ReturnType<typeof work>>,
    };
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is required in production.");
  const { mkdirSync } = await import("node:fs");
  const { PGlite } = await import("@electric-sql/pglite");
  // The user that runs the server must be able to write here, and it must survive a new build.
  const folder = path.join(/*turbopackIgnore: true*/ process.env.DATA_DIR || ".data", String(CHAIN_ID));
  mkdirSync(folder, { recursive: true });
  const pg = new PGlite(folder);
  await pg.exec(SCHEMA);
  const query: Query = async (text, params = []) => (await pg.query<Row>(text, params)).rows;
  // The embedded database serves this process only, so a queue is enough.
  const queues = new Map<string, Promise<unknown>>();
  return {
    query,
    locked: (work, key = "") => {
      const prev = queues.get(key) ?? Promise.resolve();
      const mine = prev.then(() => work(query));
      const tail = mine.catch(() => {});
      queues.set(key, tail);
      void tail.finally(() => {
        if (queues.get(key) === tail) queues.delete(key);
      });
      return mine;
    },
  };
}

const shared = globalThis as unknown as { hushareDb?: Promise<Database> };

function database(): Promise<Database> {
  shared.hushareDb ??= connect().catch((error) => {
    shared.hushareDb = undefined;
    console.error("The database did not open. Check DATABASE_URL, or that the server can write to DATA_DIR. See docs/DEPLOY.md.", error);
    throw new HttpError(503, "The server cannot reach its database right now. Nothing was moved, try again later.");
  });
  return shared.hushareDb;
}

export const query: Query = async (text, params) => (await database()).query(text, params);
export const locked: Database["locked"] = async (work, key) => (await database()).locked(work, key);
