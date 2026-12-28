"use client";
import { useEffect } from "react";
import { listenForInstall } from "@/lib/install";

/**
 * In the root layout, so the browser's offer is also heard on the landing page. In a file of its own,
 * because whatever this imports is loaded by every page.
 */
export function InstallListener() {
  useEffect(listenForInstall, []);
  return null;
}
