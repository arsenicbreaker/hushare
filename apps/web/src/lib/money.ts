export const UNIT = 1_000_000n;

export function formatUnits6(value: bigint, digits = 2): string {
  return (Number(value) / 1e6).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

/** "12.50" to 6-decimal units, or null when it is not a positive amount with at most two decimals. */
export function parseDollars(input: string): bigint | null {
  const match = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const amount = BigInt(match[1]) * UNIT + BigInt((match[2] ?? "").padEnd(6, "0"));
  return amount > 0n ? amount : null;
}
