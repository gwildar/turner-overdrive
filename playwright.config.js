// End-to-end tests: the built app in Chromium, served by `vite preview`.
// Run with `npm run test:e2e`. Unit tests (vitest) live in src/test.
import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"], // the app is mostly used on phones
    trace: "retain-on-failure",
  },
  projects: [
    { name: "app", testIgnore: /update\.spec/ },
    // changes the served service worker, so runs on its own, after the rest
    {
      name: "update",
      testMatch: /update\.spec/,
      dependencies: ["app"],
      workers: 1,
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
