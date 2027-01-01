import type { Query } from "./db";

export const SYNC_SCHEMA = `
CREATE TABLE IF NOT EXISTS account_sync (
  sync_id text PRIMARY KEY,
  revision integer NOT NULL CHECK (revision > 0),
  iv text NOT NULL,
  data text NOT NULL
);
`;

export async function readSync(query: Query, id: string) {
  const [row] = await query("SELECT revision, iv, data FROM account_sync WHERE sync_id = $1", [id]);
  return row ? { revision: Number(row.revision), iv: row.iv, data: row.data } : { revision: 0 };
}

/** A single atomic database operation, usable with both Postgres and the embedded database. */
export async function writeSync(query: Query, id: string, revision: number, iv: string, data: string) {
  const updated = revision === 0
    ? await query(
        "INSERT INTO account_sync (sync_id, revision, iv, data) VALUES ($1, 1, $2, $3) ON CONFLICT DO NOTHING RETURNING revision",
        [id, iv, data],
      )
    : await query(
        "UPDATE account_sync SET revision = revision + 1, iv = $3, data = $4 WHERE sync_id = $1 AND revision = $2 RETURNING revision",
        [id, revision, iv, data],
      );
  return updated.length ? { revision: Number(updated[0].revision) } : { conflict: true };
}