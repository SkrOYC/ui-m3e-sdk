import { defineConfig } from "vitest/config";
import type { ViteUserConfig } from "vitest/config";

const config: ViteUserConfig = defineConfig({
  test: {
    maxWorkers: 2,
    projects: [
      {
        test: {
          name: "skills",
          include: ["tools/docs/skill-install.test.ts"],
        },
      },
      {
        test: {
          name: "core",
          include: ["packages/core/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "svelte",
          include: ["packages/svelte/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "react",
          include: ["packages/react/src/**/*.test.{ts,tsx}"],
        },
      },
      {
        test: {
          name: "web",
          include: ["packages/web/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "symbols",
          include: ["packages/symbols/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "testing",
          include: ["packages/testing/src/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "evals",
          include: ["tools/evals/**/*.test.ts"],
        },
      },
    ],
  },
});

export default config;
