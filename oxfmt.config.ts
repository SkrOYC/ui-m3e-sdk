import { defineConfig } from "oxfmt";
import type { OxfmtConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

const config: OxfmtConfig = defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...ultracite.ignorePatterns,
    ".agents/**",
    ".constitution/**",
    ".devenv/**",
    ".worktrees/**",
    "devenv.lock",
    "**/generated/**",
    "**/*.generated.css",
  ],
});

export default config;
