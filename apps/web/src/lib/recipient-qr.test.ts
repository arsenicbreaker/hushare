import { describe, expect, it } from "vitest";
import { recipientFromQr } from "./recipient-qr";

const local = "http://localhost:3000";
const live = "https://hushare.web.id";

describe("recipient QR", () => {
  it("reads the existing shared handle URL on production and localhost", () => {
    expect(recipientFromQr(`${live}/app/create?to=%40seavellia`, local)).toBe("@seavellia");
    expect(recipientFromQr(`${live}/app/create?to=%40seavellia`, live)).toBe("@seavellia");
    expect(recipientFromQr(`${local}/app/create?to=%40ArsenicBreaker`, local)).toBe("@arsenicbreaker");
    expect(recipientFromQr(`/app/create?to=%40maya`, live)).toBe("@maya");
  });

  it("accepts raw handles and uses the same normalization rules as typed handles", () => {
    expect(recipientFromQr(" @Maya_123 ", local)).toBe("@maya_123");
    expect(recipientFromQr("@ab", local)).toBeNull();
    expect(recipientFromQr("@bad-handle", local)).toBeNull();
    expect(recipientFromQr("@" + "a".repeat(21), local)).toBeNull();
    expect(recipientFromQr("Maya", local)).toBeNull();
  });

  it("rejects spoofed origins, credentials, and non-recipient links", () => {
    for (const payload of [
      "https://example.com/app/create?to=%40maya",
      "https://hushare.web.id.evil.test/app/create?to=%40maya",
      "https://evil.test@hushare.web.id/app/create?to=%40maya",
      "//hushare.web.id/app/create?to=%40maya",
      "javascript:alert(1)",
      `${live}/open/123#k=secret`,
      `${live}/g/123?to=%40maya`,
      `${local}/app/create?to=%40maya`,
      "0x" + "a".repeat(40),
      "hushare1:recovery-code",
    ]) expect(recipientFromQr(payload, live), payload).toBeNull();
  });

  it("rejects ambiguous or invalid recipient query strings", () => {
    for (const query of ["", "?to=Maya", "?to=%40a", "?to=%40maya&to=%40other", "?to=%40maya&foo=bar", "?to=%40maya#secret"]) {
      expect(recipientFromQr(`${live}/app/create${query}`, local)).toBeNull();
    }
  });
});
