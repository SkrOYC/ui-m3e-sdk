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
        "packages/svelte/src/**/*.{ts,tsx}",
        "packages/web/src/**/*.{ts,tsx}",
      ],
      excludeFiles: ["**/*.test.ts", "**/*.test.tsx"],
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
            ],
          },
        ],
      },
    },
  ],
});

export default config;
