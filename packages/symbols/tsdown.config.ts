import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "node",
  unbundle: true,
  fixedExtension: false,
  dts: { generator: "oxc" },
});

export default config;
