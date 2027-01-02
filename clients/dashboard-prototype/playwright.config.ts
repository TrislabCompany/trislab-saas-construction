import { defineConfig, devices } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

// The prototype's smoke tests: the built app, served by `vite preview` on the prototype's own port of ports.json
// (or E2E_PORT), no backend at all. They check that every screen opens, and that the main screens fit a phone.
const { ports } = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../ports.json"), "utf8"));
const port = Number(process.env.E2E_PORT ?? ports.app_prototype);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One for each core of the CI runner: each test only loads a page.
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // No service worker, so a test never reads a file that an earlier one kept.
  use: { baseURL, trace: "on-first-retry", actionTimeout: 10_000, navigationTimeout: 15_000, serviceWorkers: "block" },
  expect: { timeout: 10_000 },
  projects: [
    { name: "desktop", grepInvert: /@phone/, use: { ...devices["Desktop Chrome"] } },
    { name: "phone", grep: /@phone/, use: { ...devices["Pixel 7"] } },
  ],
  // Built fresh for every run into node_modules/.e2e-dist, never reused; a server already on the port fails the start.
  webServer: {
    command: `npm run e2e:serve -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
