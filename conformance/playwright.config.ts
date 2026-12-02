import process from "node:process";

import { defineConfig } from "@playwright/test";
import driver from "@playwright/test/package.json" with { type: "json" };

const { OLDEST_CHROMIUM_EXECUTABLE, PLAYWRIGHT_DRIVER_VERSION } = process.env;
if (PLAYWRIGHT_DRIVER_VERSION !== driver.version) {
  throw new Error(
    `Run conformance in devenv with Playwright driver ${driver.version}. Got ${PLAYWRIGHT_DRIVER_VERSION ?? "no driver version"}.`
  );
}
if (
  OLDEST_CHROMIUM_EXECUTABLE === undefined ||
  OLDEST_CHROMIUM_EXECUTABLE === ""
) {
  throw new Error("devenv must provide OLDEST_CHROMIUM_EXECUTABLE.");
}

const origin = "http://127.0.0.1:4173";

export default defineConfig({
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { args: ["--disable-lcd-text"] },
      },
    },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
    {
      name: "oldest-chromium",
      use: {
        browserName: "chromium",
        launchOptions: {
          args: ["--disable-lcd-text"],
          executablePath: OLDEST_CHROMIUM_EXECUTABLE,
        },
      },
    },
  ],
  reporter: [["list", { printSteps: true }]],
  testDir: "./tests",
  use: {
    baseURL: origin,
    locale: "en-US",
    timezoneId: "UTC",
    viewport: { width: 1000, height: 800 },
  },
  webServer: {
    command: "pnpm exec vite",
    reuseExistingServer: false,
    url: `${origin}/fixtures/web`,
  },
  workers: 2,
});
