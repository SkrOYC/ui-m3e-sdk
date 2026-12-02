import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "button/index": "src/button/index.tsx",
    "icon-button/index": "src/icon-button/index.tsx",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
