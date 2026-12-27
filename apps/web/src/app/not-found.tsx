"use client";
import { Frame } from "@/components/shell";
import { Notice } from "@/components/ui";

export default function NotFound() {
  return (
    <Frame isFlow>
      <Notice title="Nothing here">This page does not exist. Check the link, or go back to your gifts.</Notice>
    </Frame>
  );
}
