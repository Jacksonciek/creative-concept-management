import { defineConfig, devices } from "@playwright/test";

// E2E needs the local Supabase (pnpm db:start, then pnpm db:reset for seed data) and
// .env.local pointing at it. Turnstile uses Cloudflare's always-pass test keys locally.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure", locale: "id-ID" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120_000 },
});
