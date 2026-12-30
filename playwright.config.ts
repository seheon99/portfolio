import { defineConfig, devices } from "@playwright/test";

/*
 * Tests run against the static export, the same files GitHub Pages serves.
 * By default they run against `out/`, built from the vault. With FIXTURE=1 they run against `out-fixture/`,
 * built from the made-up exhibition in e2e/fixture-vault (see `npm run test:fixture`).
 */
const fixture = !!process.env.FIXTURE;
if (fixture) process.env.VAULT_DIR = "e2e/fixture-vault";

const port = fixture ? 4174 : 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // Software WebGL and the shared CI runners make the exhibition slow, so one test may take longer than the default 30 s.
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    fixture
      ? {
          name: "fixture",
          testMatch: /fixture\.spec\.ts/,
          use: { ...devices["Desktop Chrome"] },
        }
      : {
          name: "chromium",
          testIgnore: /fixture\.spec\.ts/,
          use: { ...devices["Desktop Chrome"] },
        },
  ],
  webServer: {
    command: `serve ${fixture ? "out-fixture" : "out"} --listen tcp://127.0.0.1:${port} --no-clipboard`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
