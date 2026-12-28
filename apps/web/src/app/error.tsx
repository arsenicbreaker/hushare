"use client";
import { useEffect } from "react";
import { Frame } from "@/components/frame";
import { Notice } from "@/components/ui";

/** Shown when a page breaks, in place of a blank screen. */
export default function Broken({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Frame isFlow>
      <Notice title="Something broke here" onRetry={reset}>
        Your account and your gifts are still there. Try again, or go back to the app.
      </Notice>
    </Frame>
  );
}
