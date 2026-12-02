import { defineConfig } from "@playwright/test";

import conformance from "./playwright.config.js";

export default defineConfig(conformance, {
  testDir: "./pictures",
  testMatch: "**/*.capture.ts",
});
