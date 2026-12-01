/// <reference types="node" />

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const corePackageRoot = fileURLToPath(new URL("../../", import.meta.url));
const settingsDist = path.join(corePackageRoot, "dist", "settings");

const probeScript = [
  'const settings = await import("@ui-m3e-sdk/core/settings");',
  "const attributes = settings.prepareRegionAttributes({",
  '  override: { scheme: "dark" },',
  '  saved: { density: "-2" },',
  "});",
  'const foundation = await import("@ui-sdk/core");',
  "const preferences = settings.createRegionSettingsPreferences({",
  '  scheme: { storage: foundation.createLocalStorage("m3e-probe-scheme") },',
  "});",
  "const script = settings.prepareSavedChoiceScript(preferences);",
  "console.log(JSON.stringify({",
  "  attributes,",
  "  compact: settings.widthRangeForWidth(599),",
  "  expanded: settings.widthRangeForWidth(840),",
  '  media: settings.widthRangeMediaFeature("medium"),',
  '  script: typeof script === "string" && script.length > 0,',
  "}));",
].join("\n");

describe("built settings entry", () => {
  it("imports and runs under plain Node without a bundler", () => {
    expect(existsSync(path.join(settingsDist, "index.js"))).toBeTruthy();

    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", probeScript],
      { cwd: corePackageRoot, encoding: "utf-8" }
    );

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toStrictEqual({
      attributes: {
        "data-ui-m3e-contrast": "auto",
        "data-ui-m3e-density": "-2",
        "data-ui-m3e-motion": "auto",
        "data-ui-m3e-scheme": "dark",
      },
      compact: "compact",
      expanded: "expanded",
      media: "(width >= 600px) and (width < 840px)",
      script: true,
    });
  });

  it("keeps the Foundation Library as an external import instead of bundling it", () => {
    for (const file of ["preferences.js", "region.js"]) {
      const contents = readFileSync(path.join(settingsDist, file), "utf-8");

      expect(contents).toMatch(/from\s*["']@ui-sdk\/core["']/u);
    }
  });
});
