const EVERY = 60_000;

/** A server that keeps running refunds expired gifts by itself. On Vercel the schedule in vercel.json does it. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.VERCEL || !process.env.SPONSOR_PRIVATE_KEY || !process.env.NEXT_PUBLIC_DEPLOYMENT) return;
    const { refundExpired } = await import("./server/refunds");
    setInterval(() => refundExpired().catch((error) => console.error("Refund round failed", error.shortMessage ?? error)), EVERY).unref();
  }
}
