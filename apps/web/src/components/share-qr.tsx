"use client";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { encode } from "uqr";
import { Icon } from "./icons";

export interface ShareQrProps {
  url: string;
  title?: string;
  text?: string;
  label?: string;
}

const subscribeEmpty = () => () => {};
const readOrigin = () => window.location.origin;
const serverOrigin = () => "";

/** Builds a compact SVG path for all dark QR modules by merging horizontal runs. */
function qrSvgPath(value: string): { size: number; path: string } {
  const { size, data } = encode(value, { ecc: "M", border: 4 });
  const parts: string[] = [];
  for (let y = 0; y < size; y++) {
    const row = data[y];
    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < size && row[x + run]) run++;
      parts.push(`M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  }
  return { size, path: parts.join("") };
}

/** Native share button with clipboard fallback plus a sharp QR code sheet. */
export function ShareQr({ url, title, text, label }: ShareQrProps) {
  const origin = useSyncExternalStore(subscribeEmpty, readOrigin, serverOrigin);
  const fullUrl = url.startsWith("/") && origin ? origin + url : url;
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "copied" | "manual">("idle");

  useEffect(() => {
    if (shareState !== "copied") return;
    const timer = setTimeout(() => setShareState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [shareState]);

  const qr = useMemo(() => (open && fullUrl ? qrSvgPath(fullUrl) : null), [open, fullUrl]);

  const copyFallback = () =>
    navigator.clipboard.writeText(fullUrl).then(
      () => setShareState("copied"),
      () => setShareState("manual"),
    );

  const share = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: fullUrl });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyFallback();
  };

  const openSheet = () => {
    setOpen(true);
    dialog.current?.showModal();
  };

  const closeSheet = () => {
    dialog.current?.close();
    setOpen(false);
  };

  return (
    <div className="share-qr">
      <div className="share-qr-actions">
        <button type="button" className="button quiet" onClick={share}>
          <Icon name={shareState === "copied" ? "check" : "share"} size={21} />
          {shareState === "copied" ? "Link copied" : "Share"}
        </button>
        <button type="button" className="button quiet" onClick={openSheet}>
          <Icon name="qr" size={21} />
          QR code
        </button>
      </div>
      {shareState === "manual" && (
        <input readOnly value={fullUrl} aria-label={label ?? "Share link"} onFocus={(e) => e.target.select()} />
      )}
      <dialog
        ref={dialog}
        className="sheet"
        aria-labelledby={headingId}
        onClick={(e) => e.target === e.currentTarget && closeSheet()}
        onClose={() => setOpen(false)}
      >
        <div className="sheet-body">
          <h2 id={headingId}>{title ?? "Scan to open"}</h2>
          {qr && (
            <div className="qr-frame">
              <svg
                viewBox={`0 0 ${qr.size} ${qr.size}`}
                width="220"
                height="220"
                shapeRendering="crispEdges"
                role="img"
                aria-label={label ? `QR code for ${label}` : "QR code"}
              >
                <rect width={qr.size} height={qr.size} fill="#ffffff" />
                <path d={qr.path} fill="#000000" />
              </svg>
            </div>
          )}
          {label && <p className="qr-label">{label}</p>}
          <code className="address qr-url">{fullUrl}</code>
          <button type="button" className="button quiet" onClick={closeSheet}>
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}
