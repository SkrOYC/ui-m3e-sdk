import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "button/index": "src/button/index.tsx",
    "icon-button/index": "src/icon-button/index.tsx",
    "card/index": "src/card/index.tsx",
    "dialog/index": "src/dialog/index.tsx",
    "loading-indicator/index": "src/loading-indicator/index.tsx",
    "menu/index": "src/menu/index.tsx",
    "navigation/index": "src/navigation/index.tsx",
    "switch/index": "src/switch/index.tsx",
    "text-field/text-field": "src/text-field/text-field.tsx",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
