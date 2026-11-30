import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

const config: OxlintConfig = defineConfig({
  env: core.env,
  extends: [core, react, vitest],
  ignorePatterns: [
    ...core.ignorePatterns,
    ".worktrees/**",
    "packages/*/build/**",
    "packages/*/dist/**",
    "packages/*/.svelte-kit/**",
    "**/generated/**",
    "**/*.generated.*",
  ],
  options: {
    maxWarnings: 0,
    typeAware: true,
  },
});

export default config;
