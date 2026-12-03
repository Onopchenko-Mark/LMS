import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./env";

const CI = !!process.env.CI;

export default defineConfig({
  testDir: "tests",
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  // Production is a small shared server: generous limits, so slowness alone is not an outage
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: BASE_URL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
