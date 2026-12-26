import "server-only";
import { CHAIN_ID } from "@/lib/config";

type Row = Record<string, unknown>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cards (
  gift_contract text NOT NULL,
  gift_id text NOT NULL,
  card text NOT NULL,
  handle text,
  ephemeral text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (gift_contract, gift_id)
);
CREATE INDEX IF NOT EXISTS cards_by_handle ON cards (gift_contract, handle);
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
`;

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { prepare: false, max: 5 });
    await sql.unsafe(SCHEMA);
    return async (text, params = []) => [...(await sql.unsafe(text, params as never[]))] as Row[];
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is required in production.");
  const { mkdirSync } = await import("node:fs");
  const { PGlite } = await import("@electric-sql/pglite");
  mkdirSync(".data", { recursive: true });
  const pg = new PGlite(`.data/${CHAIN_ID}`);
  await pg.exec(SCHEMA);
  return async (text, params = []) => (await pg.query<Row>(text, params)).rows;
}

const shared = globalThis as unknown as { hushareDb?: Promise<Query> };

export async function query(text: string, params?: unknown[]): Promise<Row[]> {
  shared.hushareDb ??= connect().catch((error) => {
    shared.hushareDb = undefined;
    throw error;
  });
  return (await shared.hushareDb)(text, params);
}
