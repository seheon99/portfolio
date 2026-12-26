import { defineConfig, devices } from "@playwright/test";

// Tests run against the static export in `out/`, the same files GitHub Pages serves.
const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `serve out --listen tcp://127.0.0.1:${port} --no-clipboard`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
