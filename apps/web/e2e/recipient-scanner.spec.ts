import { expect, test, type Page } from "@playwright/test";
import { encode } from "uqr";

// Produce a real image from the same QR encoder used by the receiver's existing share sheet.
async function qrImage(page: Page, payload: string) {
  const { size, data } = encode(payload, { ecc: "M", border: 4 });
  const base64 = await page.evaluate(({ size, data }) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size * 8;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "black";
    data.forEach((row, y) => row.forEach((dark, x) => { if (dark) context.fillRect(x * 8, y * 8, 8, 8); }));
    return canvas.toDataURL("image/png").split(",")[1];
  }, { size, data });
  return { name: "recipient.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

test("recipient QR can be selected as an image after camera permission is denied", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => { throw new DOMException("Denied", "NotAllowedError"); },
    });
  });
  await page.goto("/app/create");
  await page.getByRole("button", { name: "Scan recipient QR" }).click();
  const modal = page.getByRole("dialog", { name: "Scan recipient QR" });
  await expect(modal.getByText(/Camera access was denied/)).toBeVisible();
  const file = modal.locator('input[type="file"]');
  await file.setInputFiles(await qrImage(page, "https://example.org/app/create?to=%40maya"));
  await expect(modal.getByText(/This is not a Hushare recipient QR/)).toBeVisible();
  await file.setInputFiles(await qrImage(page, "https://hushare.web.id/app/create?to=%40maya"));
  await expect(modal).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Their name or @handle" })).toHaveValue("@maya");
  await expect(page.getByRole("heading", { name: "Who is it for?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeEnabled();
});

test("closing the scanner stops its camera tracks", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        canvas.getContext("2d")!.fillRect(0, 0, 64, 64);
        const stream = canvas.captureStream(5);
        const paint = window.setInterval(() => canvas.getContext("2d")!.fillRect(0, 0, 64, 64), 100);
        const track = stream.getVideoTracks()[0];
        const stop = track.stop.bind(track);
        track.stop = () => { window.clearInterval(paint); stop(); document.body.dataset.cameraStopped = "true"; };
        return stream;
      },
    });
  });
  await page.goto("/app/create");
  await page.getByRole("button", { name: "Scan recipient QR" }).click();
  const modal = page.getByRole("dialog", { name: "Scan recipient QR" });
  await expect(modal.locator(".recipient-scan-preview")).toHaveClass(/is-scanning/);
  await modal.getByRole("button", { name: "Cancel" }).click();
  await expect(modal).toBeHidden();
  await expect(page.locator("body")).toHaveAttribute("data-camera-stopped", "true");
});
