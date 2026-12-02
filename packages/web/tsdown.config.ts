import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "button/index": "src/button/index.ts",
    "icon-button/index": "src/icon-button/index.ts",
    "server/index": "src/server/index.ts",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
