import { createHash, timingSafeEqual } from "node:crypto";
import { HttpError } from "@/server/env";
import { handle } from "@/server/http";
import { refundExpired } from "@/server/refunds";

const digest = (text: string) => createHash("sha256").update(text).digest();

export const dynamic = "force-dynamic";

/** Called by the hosting scheduler, see vercel.json. Vercel sends CRON_SECRET with it. */
export const GET = async (request: Request) => {
  const response = await handle(async () => {
    const secret = process.env.CRON_SECRET;
    const given = request.headers.get("authorization") ?? "";
    if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) throw new HttpError(401, "Not allowed.");
    return { refunded: await refundExpired() };
  });
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, headers });
};
