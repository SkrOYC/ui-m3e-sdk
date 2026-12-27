import { readdirSync } from "node:fs";

import { defineConfig } from "oxlint";
import type { OxlintConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import vitest from "ultracite/oxlint/vitest";

const workspacePackageDirectories = readdirSync(
  new URL("packages/", import.meta.url),
  { withFileTypes: true }
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .toSorted((first, second) => first.localeCompare(second));
const crossPackageImportPattern = {
  regex: `^(?:\\.\\./)+(?:${workspacePackageDirectories.join("|")})(?:/|$)`,
  message:
    "Cross-package relative imports are not allowed. Import from the sibling package's declared @ui-m3e-sdk/<package> entrypoint (for example @ui-m3e-sdk/web/server) instead of a relative path across packages.",
};

const config: OxlintConfig = defineConfig({
  env: core.env,
  extends: [core, react, vitest],
  ignorePatterns: [
    ...core.ignorePatterns,
    ".worktrees/**",
    ".grok-bot/**",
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
  overrides: [
    {
      // packages/symbols/src is a Node-only build tool and stays exempt.
      files: [
        "packages/core/src/**/*.{ts,tsx}",
        "packages/react/src/**/*.{ts,tsx}",
        "packages/svelte/src/**/*.{ts,tsx,svelte}",
        "packages/web/src/**/*.{ts,tsx}",
      ],
      excludeFiles: ["**/*.test.ts", "**/*.test.tsx", "**/*.test.svelte"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: "^node:",
                message:
                  "Browser/server-shipped package source cannot import node:* modules. Move Node-only code under tools/generators/ or keep it in a *.test.ts file.",
              },
              crossPackageImportPattern,
            ],
          },
        ],
      },
    },
    {
      files: ["packages/*/**/*.{ts,tsx,js,mjs,svelte}"],
      excludeFiles: [
        "packages/core/src/**/*.ts",
        "packages/core/src/**/*.tsx",
        "packages/react/src/**/*.ts",
        "packages/react/src/**/*.tsx",
        "packages/svelte/src/**/*.ts",
        "packages/svelte/src/**/*.tsx",
        "packages/svelte/src/**/*.svelte",
        "packages/web/src/**/*.ts",
        "packages/web/src/**/*.tsx",
      ],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [crossPackageImportPattern] },
        ],
      },
    },
    {
      files: [
        "packages/core/src/**/*.test.{ts,tsx}",
        "packages/react/src/**/*.test.{ts,tsx}",
        "packages/svelte/src/**/*.test.{ts,tsx,svelte}",
        "packages/web/src/**/*.test.{ts,tsx}",
      ],
      rules: {
        "no-restricted-imports": [
          "error",
          { patterns: [crossPackageImportPattern] },
        ],
      },
    },
  ],
});

export default config;
