import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 4310);

/** Runs against the static export (`pnpm build` first): apps/web/out served by e2e/serve.mjs. */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  // Locally use the installed Google Chrome: on some Windows GPUs (e.g. Intel UHD) Playwright's bundled
  // headless shell cannot create a WebGL context, which every three.js lab needs. CI keeps the bundled
  // browser (SwiftShader). Override with E2E_CHANNEL=chromium|chrome|msedge.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL ?? (process.env.CI ? undefined : "chrome") },
    },
  ],
  webServer: {
    command: `node e2e/serve.mjs out ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
