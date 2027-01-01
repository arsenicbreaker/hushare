import { normalizeHandle } from "@hushare/shared/keys";
import { SITE_URL } from "./config";

/** Only recipient handles and links produced by Hushare's existing handle QR are accepted. */
export function recipientFromQr(payload: string, currentOrigin: string): string | null {
  const text = payload.trim();
  if (text.length > 2048) return null;

  const asHandle = (value: string) => {
    if (!value.startsWith("@")) return null;
    const handle = normalizeHandle(value);
    return handle ? `@${handle}` : null;
  };
  if (text.startsWith("@")) return asHandle(text);

  try {
    // Never follow the QR link or accept arbitrary sites, gift links, wallet addresses or secrets.
    if (!/^https?:\/\//i.test(text) && !text.startsWith("/app/create?")) return null;
    const url = new URL(text, currentOrigin);
    if (url.origin !== currentOrigin && url.origin !== SITE_URL) return null;
    if (url.username || url.password || url.hash || !/^\/app\/create\/?$/.test(url.pathname)) return null;
    if (url.searchParams.size !== 1 || !url.searchParams.has("to")) return null;
    return asHandle(url.searchParams.get("to") ?? "");
  } catch {
    return null;
  }
}
