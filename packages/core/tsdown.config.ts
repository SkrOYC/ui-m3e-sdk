import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "diagnostics/index": "src/diagnostics/index.ts",
    "diagnostics/report-development": "src/diagnostics/report-development.ts",
    "diagnostics/report-noop": "src/diagnostics/report-noop.ts",
    "theme/index": "src/theme/index.ts",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  deps: {
    neverBundle: ["#report"],
    onlyBundle: ["@material/material-color-utilities"],
  },
  dts: { generator: "oxc" },
});

export default config;
