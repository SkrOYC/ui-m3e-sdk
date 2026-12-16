import process from "node:process";
import { fileURLToPath } from "node:url";

import { defineConfig } from "@playwright/test";
import driver from "@playwright/test/package.json" with { type: "json" };

const { PLAYWRIGHT_DRIVER_VERSION } = process.env;
if (PLAYWRIGHT_DRIVER_VERSION !== driver.version) {
  throw new Error(
    `Run B9 measurements in devenv with Playwright driver ${driver.version}. Got ${PLAYWRIGHT_DRIVER_VERSION ?? "no driver version"}.`
  );
}

const origin = "http://127.0.0.1:4173";
const conformanceRoot = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig({
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { args: ["--disable-lcd-text"] },
      },
    },
  ],
  reporter: [["list"], ["./publish-reporter.ts"]],
  testDir: ".",
  testMatch: "**/*.b9.ts",
  use: {
    baseURL: origin,
    locale: "en-US",
    timezoneId: "UTC",
    viewport: { width: 1000, height: 800 },
  },
  webServer: {
    command: "pnpm exec vite",
    cwd: conformanceRoot,
    reuseExistingServer: false,
    url: `${origin}/fixtures/harness-ready`,
  },
  workers: 1,
});
