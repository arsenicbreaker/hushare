import { createHash, randomUUID } from "node:crypto";
import { MAX_SYNC_BODY, MAX_SYNC_BYTES } from "@/lib/sync-data";
import { query } from "@/server/db";
import { HttpError } from "@/server/env";
import { readSync, writeSync } from "@/server/sync-store";
import { body, exactBytes, handle, sponsored } from "@/server/http";

// POST keeps the unguessable access capability out of URLs. The database stores only its hash,
// an opaque authenticated ciphertext and a revision; it never needs Privy or wallet credentials.
export async function POST(request: Request) {
  const response = await handle(async () => {
    const input = await body(request, MAX_SYNC_BODY);
    const token = exactBytes(input.token, 32);
    const id = createHash("sha256").update(token.toLowerCase()).digest("hex");
    if (input.op === "read") {
      return readSync(query, id);
    }
    if (input.op !== "write") throw new HttpError(400, "Bad request.");
    const revision = input.revision;
    if (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0 || revision >= 2_147_483_647) {
      throw new HttpError(400, "Bad revision.");
    }
    const iv = exactBytes(input.iv, 12);
    const data = input.data;
    if (typeof data !== "string" || !/^0x(?:[0-9a-f]{2})+$/i.test(data) ||
        data.length < 34 || data.length > 2 + 2 * MAX_SYNC_BYTES) {
      throw new HttpError(400, "Bad encrypted backup.");
    }
    if (revision === 0) {
      // Bound new rows per day independently of token contents; do not associate IPs with sync IDs.
      return sponsored(request, "sync:create", randomUUID(), async (paid) => {
        const result = await writeSync(query, id, revision, iv, data);
        if (result.revision) paid();
        return result;
      }, { ease: 4 });
    }
    // Compare-and-swap prevents a stale device from silently replacing someone else's newer backup.
    return writeSync(query, id, revision, iv, data);
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}