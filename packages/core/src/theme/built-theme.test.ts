/// <reference types="node" />

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const corePackageRoot = fileURLToPath(new URL("../../", import.meta.url));
const themeDist = path.join(corePackageRoot, "dist", "theme");

const probeScript = [
  'const themeModule = await import("@ui-m3e-sdk/core/theme");',
  'const theme = themeModule.createTheme({ name: "plain-node", sourceColors: { primary: "#006874" } });',
  'const report = themeModule.reportThemeContrast(theme, { contrastLevel: "standard" });',
  "const css = themeModule.prepareThemeCss(theme);",
  'console.log(JSON.stringify({ baseline: themeModule.baselineTheme.name, colors: Object.keys(theme.colors.standard.light).length, css: css.includes("light-dark("), passes: report.passes }));',
].join("\n");

describe("built theme entry", () => {
  it("imports and runs under plain Node without a bundler", () => {
    expect(existsSync(path.join(themeDist, "index.js"))).toBeTruthy();

    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", probeScript],
      { cwd: corePackageRoot, encoding: "utf-8" }
    );

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toStrictEqual({
      baseline: "baseline",
      colors: 48,
      css: true,
      passes: true,
    });
  });

  it("does not leave a bare Material color utilities import in the public entry graph", () => {
    const entry = readFileSync(path.join(themeDist, "index.js"), "utf-8");
    const derive = readFileSync(path.join(themeDist, "derive.js"), "utf-8");
    const declarations = readFileSync(
      path.join(themeDist, "index.d.ts"),
      "utf-8"
    );

    expect(entry).not.toMatch(/(?:from|import)\s*["']@material\//u);
    expect(derive).not.toMatch(/(?:from|import)\s*["']@material\//u);
    expect(derive).not.toMatch(/material-color-utilities\/index\.js/u);
    expect(declarations).not.toContain("@material/material-color-utilities");
  });
});
