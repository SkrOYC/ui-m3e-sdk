import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "button/index": "src/button/index.ts",
    "icon-button/index": "src/icon-button/index.ts",
    "server/index": "src/server/index.ts",
    "card/index": "src/card/index.ts",
    "dialog/index": "src/dialog/index.ts",
    "loading-indicator/index": "src/loading-indicator/index.ts",
    "menu/index": "src/menu/index.ts",
    "navigation/index": "src/navigation/index.ts",
    "switch/index": "src/switch/index.ts",
    "text-field/index": "src/text-field/index.ts",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
