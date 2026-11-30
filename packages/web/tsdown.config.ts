import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
