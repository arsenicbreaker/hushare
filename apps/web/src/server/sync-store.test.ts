import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readSync, SYNC_SCHEMA, writeSync } from "./sync-store";
import type { Query } from "./db";

describe("encrypted account sync database", () => {
  let db: PGlite;
  const query: Query = async (text, params) => (await db.query<Record<string, unknown>>(text, params)).rows;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SYNC_SCHEMA);
    await db.exec(SYNC_SCHEMA);
  }, 30_000);
  afterAll(async () => { await db?.close(); });
  it("creates the additive table and rejects stale concurrent writes", async () => {
    expect(await readSync(query, "account-a")).toEqual({ revision: 0 });
    expect(await writeSync(query, "account-a", 0, "iv-1", "data-1")).toEqual({ revision: 1 });
    expect(await writeSync(query, "account-a", 0, "stale", "stale")).toEqual({ conflict: true });
    const results = await Promise.all([
      writeSync(query, "account-a", 1, "iv-2", "data-2"),
      writeSync(query, "account-a", 1, "iv-3", "data-3"),
    ]);
    expect(results).toContainEqual({ revision: 2 });
    expect(results).toContainEqual({ conflict: true });
    const row = await readSync(query, "account-a");
    expect(row.revision).toBe(2);
    expect(["data-2", "data-3"]).toContain("data" in row ? row.data : "");
    expect(await readSync(query, "account-b")).toEqual({ revision: 0 });
  });
});