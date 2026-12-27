import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const materialModule = "/node_modules/@material/material-color-utilities/";

const config: UserConfig = defineConfig({
  entry: {
    index: "src/index.ts",
    "diagnostics/index": "src/diagnostics/index.ts",
    "diagnostics/report-development": "src/diagnostics/report-development.ts",
    "diagnostics/report-noop": "src/diagnostics/report-noop.ts",
    "theme/index": "src/theme/index.ts",
    "theme/boundary": "src/theme/boundary.ts",
    "settings/index": "src/settings/index.ts",
    "blocks/index": "src/blocks/index.ts",
    "descriptions/index": "src/descriptions/index.ts",
    "behaviors/index": "src/behaviors/index.ts",
    "behaviors/card/behavior": "src/behaviors/card/behavior.ts",
    "behaviors/loading-indicator/loading-indicator":
      "src/behaviors/loading-indicator/loading-indicator.ts",
    "behaviors/navigation/navigation": "src/behaviors/navigation/navigation.ts",
    "descriptions/adapter": "src/descriptions/adapter.ts",
    "descriptions/button/index": "src/descriptions/button/index.ts",
    "descriptions/card/description": "src/descriptions/card/description.ts",
    "descriptions/dialog/index": "src/descriptions/dialog/index.ts",
    "descriptions/icon-button/index": "src/descriptions/icon-button/index.ts",
    "descriptions/loading-indicator/description":
      "src/descriptions/loading-indicator/description.ts",
    "descriptions/menu/index": "src/descriptions/menu/index.ts",
    "descriptions/navigation/description":
      "src/descriptions/navigation/description.ts",
    "descriptions/switch/index": "src/descriptions/switch/index.ts",
    "descriptions/text-field/index": "src/descriptions/text-field/index.ts",
  },
  format: "esm",
  platform: "neutral",
  unbundle: true,
  fixedExtension: false,
  deps: {
    neverBundle: ["#report"],
    onlyBundle: ["@material/material-color-utilities"],
  },
  outputOptions: {
    entryFileNames: (chunk) => {
      // Keep the embedded ESM modules in Core's package scope under Yarn PnP.
      const module = chunk.facadeModuleId?.split(materialModule).at(1);
      return module === undefined
        ? "[name].js"
        : `vendor/material-color-utilities/${module}`;
    },
  },
  dts: { generator: "oxc" },
  treeshake: {
    // material-color-utilities modules are pure color computation: dropping an
    // unreferenced re-export cannot change behavior, so only the modules the
    // theme entry actually uses are copied into the unbundled output.
    moduleSideEffects: [
      {
        sideEffects: false,
        test: /@material[+/]material-color-utilities/u,
      },
    ],
  },
});

export default config;
