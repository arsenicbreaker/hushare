"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { recipientFromQr } from "@/lib/recipient-qr";
import { Icon } from "./icons";

type Decoder = typeof import("jsqr").default;
type Mode = "starting" | "camera" | "image" | "idle";

// The decoder is downloaded only when the scanner is used, not on the gift creation screen.
const loadDecoder = () => import("jsqr").then((module) => module.default);
const NOT_RECIPIENT = "This is not a Hushare recipient QR. Scan your friend's handle QR.";

function readQr(decoder: Decoder, canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number, limit: number) {
  const scale = Math.min(1, limit / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("QR decoding is unavailable in this browser.");
  context.drawImage(source, 0, 0, w, h);
  return decoder(context.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "attemptBoth" })?.data ?? null;
}

function readImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    // The existing CSP allows data images, and no upload or remote object URL is needed.
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not open the image."));
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function cameraError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") return "Camera access was denied. Allow it in your browser settings or choose a QR image.";
    if (error.name === "NotFoundError" || error.name === "OverconstrainedError") return "No camera was found. You can choose a QR image instead.";
    if (error.name === "NotReadableError" || error.name === "AbortError") return "The camera is busy or unavailable. Close other camera apps and try again.";
  }
  return "Could not start the scanner. Try again or choose a QR image.";
}

/** A private, client-only scan. Camera tracks and pending results are discarded on close. */
export function RecipientScanner({ onRecipient, disabled }: { onRecipient: (handle: string) => void; disabled?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const generation = useRef(0);
  const headingId = useId();
  const [mode, setMode] = useState<Mode>("idle");
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    generation.current++;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);
  useEffect(() => stop, [stop]);

  const close = () => {
    stop();
    dialog.current?.close();
  };

  const isCurrent = (token: number) => generation.current === token && dialog.current?.open === true;

  const accept = (payload: string, token: number) => {
    if (!isCurrent(token)) return;
    const handle = recipientFromQr(payload, window.location.origin);
    if (!handle) {
      setError(NOT_RECIPIENT);
      return false;
    }
    close();
    onRecipient(handle);
    return true;
  };

  const startCamera = async () => {
    stop();
    const token = generation.current;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMode("idle");
      setError("Camera scanning needs HTTPS or localhost. You can still choose a QR image.");
      return;
    }
    setMode("starting");
    try {
      const camera = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (!isCurrent(token)) { camera.getTracks().forEach((track) => track.stop()); return; }
      stream.current = camera;
      const preview = video.current!;
      preview.srcObject = camera;
      const [decoder] = await Promise.all([loadDecoder(), preview.play()]);
      if (!isCurrent(token)) return;
      setMode("camera");
      const canvas = document.createElement("canvas");
      // At most four scans per second; decoding every camera frame needlessly heats up a phone.
      const tick = () => {
        if (!isCurrent(token)) return;
        try {
          if (preview.readyState >= 2 && preview.videoWidth && preview.videoHeight) {
            const value = readQr(decoder, canvas, preview, preview.videoWidth, preview.videoHeight, 720);
            if (value && accept(value, token)) return;
          }
          timer.current = window.setTimeout(tick, 250);
        } catch {
          stop();
          setMode("idle");
          setError("Could not read the camera. Try again or choose a QR image.");
        }
      };
      tick();
    } catch (reason) {
      if (!isCurrent(token)) return;
      stop();
      setMode("idle");
      setError(cameraError(reason));
    }
  };

  const scanImage = async (file: File) => {
    stop();
    const token = generation.current;
    setError(null);
    setMode("image");
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Choose an image smaller than 20 MB.");
      if (file.type && !file.type.startsWith("image/")) throw new Error("Choose an image of a QR code.");
      const [decoder, image] = await Promise.all([loadDecoder(), readImage(file)]);
      if (!isCurrent(token)) return;
      const payload = readQr(decoder, document.createElement("canvas"), image, image.naturalWidth, image.naturalHeight, 2048);
      if (payload && accept(payload, token)) return;
      if (!payload) setError("No QR code found. Try a clear image of your friend's handle QR.");
      setMode("idle");
    } catch (reason) {
      if (!isCurrent(token)) return;
      setMode("idle");
      setError(reason instanceof Error ? reason.message : "Could not scan the image. Try another one.");
    }
  };

  const open = () => {
    dialog.current?.showModal();
    void startCamera();
  };

  return (
    <>
      <button type="button" className="button recipient-scan-trigger" aria-label="Scan recipient QR" title="Scan recipient QR" disabled={disabled} onClick={open}>
        <Icon name="scan" size={26} />
      </button>
      <dialog
        ref={dialog}
        className="sheet recipient-scan-sheet"
        aria-labelledby={headingId}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        onCancel={stop}
        onClose={() => { if (!dialog.current?.open) stop(); }}
      >
        <div className="sheet-body">
          <h2 id={headingId}>Scan recipient QR</h2>
          <p className="soft">Point your camera at your friend's Hushare QR.</p>
          <div className={`recipient-scan-preview${mode === "camera" ? " is-scanning" : ""}`}>
            <video ref={video} autoPlay playsInline muted aria-label="QR scanner camera preview" />
            {mode !== "camera" && (
              <div className="recipient-scan-placeholder" role="status">
                <Icon name="scan" size={46} />
                <span>{mode === "starting" ? "Starting camera…" : mode === "image" ? "Reading image…" : "Camera off"}</span>
              </div>
            )}
            {mode === "camera" && <div className="recipient-scan-guide" aria-hidden="true" />}
          </div>
          {error && <p className="error" role="status">{error}</p>}
          {mode === "idle" && <button type="button" className="button" onClick={() => void startCamera()}>Try camera again</button>}
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void scanImage(file);
          }} />
          <button type="button" className="button quiet" disabled={mode === "image"} onClick={() => fileInput.current?.click()}>
            Choose QR image
          </button>
          <button type="button" className="button quiet" onClick={close}>Cancel</button>
          <p className="small soft">Scans stay on your device.</p>
        </div>
      </dialog>
    </>
  );
}
