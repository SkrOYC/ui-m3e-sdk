/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// oxlint-disable vitest/max-expects
import { readFileSync } from "node:fs";

import { baselineTheme } from "@ui-m3e-sdk/core/theme";
import { describe, expect, it } from "vitest";

import { serializeBaseCss } from "../../../../tools/generators/theme/generate-base-css.js";

const generatedCss = readFileSync(
  "packages/core/css/base.generated.css",
  "utf-8"
);
const authoredCss = readFileSync("packages/core/css/base.css", "utf-8");

const roleValues = (
  level: "high" | "medium" | "standard",
  scheme: "dark" | "light",
  role: string
): string => {
  const values: Readonly<Record<string, string>> =
    baselineTheme.colors[level][scheme];

  return values[role] ?? "";
};

const selectorsOf = (css: string): string[] =>
  [...css.matchAll(/^(?<selector>[^\n{}@/][^\n{}]*)\s*\{/gmu)]
    .map((match) => match.groups?.selector ?? "")
    .filter((selector) => selector.trim().length > 0);

describe("base.generated.css artifact", () => {
  it("is byte-for-byte reproducible through the persistent generator", () => {
    expect(generatedCss).toBe(serializeBaseCss());
  });

  it("carries every baseline color role at every contrast level", () => {
    const roles = Object.keys(baselineTheme.colors.standard.light);
    const standard =
      generatedCss.split('[data-ui-m3e-contrast="medium"]')[0] ?? "";

    for (const role of roles) {
      const declaration = `--md-sys-color-${role}: light-dark(${roleValues("standard", "light", role)}, ${roleValues("standard", "dark", role)});`;

      expect(standard).toContain(declaration);

      for (const level of ["medium", "high"] as const) {
        expect(generatedCss).toContain(
          `--md-sys-color-${role}: light-dark(${roleValues(level, "light", role)}, ${roleValues(level, "dark", role)});`
        );
      }
    }
  });

  it("scopes reference and system constants to theme and scheme regions only", () => {
    const constantsRule = generatedCss.split("}")[0] ?? "";
    const constantsPrelude = generatedCss.slice(0, generatedCss.indexOf("{"));

    expect(constantsPrelude).toContain(
      "[data-ui-m3e-scheme]:not([data-ui-m3e-theme]):not([data-ui-m3e-theme] *),"
    );
    expect(constantsPrelude).toContain(
      '[data-ui-m3e-theme]:where(:not([data-ui-m3e-theme-inherited="true"]))'
    );
    expect(constantsPrelude).not.toContain("[data-ui-m3e-motion]");
    expect(constantsPrelude).not.toContain("[data-ui-m3e-density]");
    expect(constantsPrelude).not.toContain("[data-ui-m3e-contrast]");
    expect(constantsRule).toContain("--md-sys-density-interval: 4px;");
    expect(constantsRule).toContain("--md-sys-touch-target-minimum: 48px;");
  });

  it("excludes elements inside a Theme subtree from every baseline color rule", () => {
    const themeBoundary =
      ":not([data-ui-m3e-theme]):not([data-ui-m3e-theme] *)";
    const baselineColorPreludes = [
      ...generatedCss.matchAll(
        /^(?<selector>[^\n{}@/][^\n{}]*)\s*\{\s*\n\s*--md-sys-color-/gmu
      ),
    ].map((match) => match.groups?.selector ?? "");

    expect(baselineColorPreludes.length).toBeGreaterThanOrEqual(3);

    for (const prelude of baselineColorPreludes) {
      for (const part of prelude.split(",")) {
        expect(part.trim()).toContain(themeBoundary);
      }
    }

    const [, automaticHighContrast] = generatedCss.split(
      "@media (prefers-contrast: more)"
    );

    expect(automaticHighContrast).toBeDefined();
    expect(automaticHighContrast).toContain(themeBoundary);
  });

  it("keeps every selector marker-first and never touches the page root", () => {
    for (const selector of selectorsOf(generatedCss)) {
      for (const part of selector.split(",")) {
        expect(part.trim().startsWith("[data-ui-m3e")).toBeTruthy();
      }
    }

    expect(generatedCss).not.toMatch(/(?:^|\s)(?::root|html|body)\b/u);
    expect(
      (generatedCss.match(/\{/gu) ?? []).length ===
        (generatedCss.match(/\}/gu) ?? []).length
    ).toBeTruthy();
  });
});

describe("authored base.css cascade", () => {
  it("declares color-scheme for scheme regions only", () => {
    const colorSchemeRules = [
      ...authoredCss.matchAll(
        /^(?<selector>[^\n{}@/][^\n{}]*)\s*\{\s*\n\s*color-scheme:/gmu
      ),
    ].map((match) => match.groups?.selector ?? "");

    expect(colorSchemeRules.length).toBeGreaterThan(0);

    for (const selector of colorSchemeRules) {
      expect(selector).toContain("[data-ui-m3e-scheme");
      expect(selector).not.toContain("[data-ui-m3e-theme]");
      expect(selector).not.toContain("[data-ui-m3e-contrast]");
      expect(selector).not.toContain("[data-ui-m3e-motion]");
      expect(selector).not.toContain("[data-ui-m3e-density]");
    }
  });

  it("scopes motion and density wiring to the dimension's own attribute", () => {
    const motionSelector =
      /^\s*(?<selector>[^\s{}@/][^\n{}]*)\s*\{[^{}]*--ui-m3e-motion-easing-default-spatial: var\(/mu.exec(
        authoredCss
      )?.groups?.selector ?? "";

    expect(motionSelector).toContain("[data-ui-m3e-motion]");

    const densityRule =
      /\[data-ui-m3e-density\] \{\s*\n\s*--ui-m3e-density-adjustment: 0px;/u;

    expect(authoredCss).toMatch(densityRule);

    for (const [level, multiplier] of [
      ["-1", -1],
      ["-2", -2],
      ["-3", -3],
    ] as const) {
      expect(authoredCss).toContain(
        `[data-ui-m3e-density="${level}"] {\n  --ui-m3e-density-adjustment: calc(var(--md-sys-density-interval) * ${String(multiplier)});`
      );
    }
  });

  it("imports the generated artifact before its authored rules", () => {
    expect(
      authoredCss
        .replace(/^(?:\s|\/\*[\s\S]*?\*\/)*/u, "")
        .startsWith('@import "./base.generated.css";')
    ).toBeTruthy();
  });

  it("reserves the coarse-pointer target minimum in layout without an overlay", () => {
    const [, coarseCascade] = authoredCss.split("@media (any-pointer: coarse)");

    expect(coarseCascade).toBeDefined();
    expect(coarseCascade).toContain(
      "min-block-size: var(--md-sys-touch-target-minimum);"
    );
    expect(coarseCascade).toContain(
      "min-inline-size: var(--md-sys-touch-target-minimum);"
    );
    expect(coarseCascade).toContain('[role="button"]');
    expect(coarseCascade).toContain(":where(:not([hidden]))");
    expect(coarseCascade).not.toContain("::after");
    expect(coarseCascade).not.toContain("position: absolute");
    expect(authoredCss).not.toContain("--ui-m3e-direction-sign");
  });
});
