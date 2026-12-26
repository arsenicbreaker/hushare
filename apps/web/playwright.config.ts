import { defineConfig } from "@playwright/test";

/** Needs the local chain from the root README, and .env.local pointing at it. */
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: "http://localhost:3000",
    screenshot: "only-on-failure",
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: { command: "npm run start", url: "http://localhost:3000", reuseExistingServer: true },
});
