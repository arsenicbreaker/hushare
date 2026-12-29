import { expect, test } from "@playwright/test";

const from = (address: string) => ({ "x-forwarded-for": address });

test.beforeEach(({ isMobile }) => test.skip(isMobile, "The server does not depend on the screen."));

test("the health check says what works", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ ok: true, checks: { database: true, chain: true, prices: true, gas: true } });
  expect(response.status()).toBe(200);
});

test("a body that is too large or broken is refused", async ({ request }) => {
  const headers = { ...from("203.0.113.10"), "content-type": "application/json" };
  expect((await request.post("/api/claim", { headers, data: "x".repeat(20_000) })).status()).toBe(413);
  expect((await request.post("/api/claim", { headers, data: "not json" })).status()).toBe(400);
  expect((await request.post("/api/refund", { headers, data: { id: "-1" } })).status()).toBe(400);
});

test("another website cannot use the free gas through its visitors", async ({ request }) => {
  const ask = async (site: string) =>
    (await request.post("/api/faucet", { headers: { ...from("203.0.113.30"), "sec-fetch-site": site }, data: {} })).status();
  expect(await ask("cross-site")).toBe(403);
  expect(await ask("same-site")).toBe(403);
  expect(await ask("same-origin")).toBe(400);
});

test("one address that keeps asking has to wait, and others do not", async ({ request }) => {
  const ask = async (address: string) => (await request.post("/api/claim", { headers: from(address), data: {} })).status();
  // Two minutes can meet in the middle, so this asks for more than two minutes allow.
  const answers = await Promise.all(Array.from({ length: 130 }, () => ask("203.0.113.20")));
  expect(answers).toContain(429);
  expect(await ask("203.0.113.21")).toBe(400);
});

test("search engines get the public pages only", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /open/");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/docs/privacy-policy");
});
