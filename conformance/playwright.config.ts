/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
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
  testDir: ".",
  testMatch:
    "**/conformance/{tests,cases,mixed,symbols}/**/*.@(spec|test).?(c|m)[jt]s?(x)",
  use: {
    baseURL: origin,
    locale: "en-US",
    timezoneId: "UTC",
    viewport: { width: 1000, height: 800 },
  },
  webServer: {
    command: "pnpm exec vite",
    reuseExistingServer: false,
    url: `${origin}/fixtures/harness-ready`,
  },
  workers: 2,
});
