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

import {
  baselineTheme,
  createTheme,
  cssCustomPropertyName,
  markerAttributeName,
  prepareThemeCss,
} from "@ui-m3e-sdk/core/theme";
import type {
  ThemeColorRole,
  ThemeComponentOverrides,
  ThemeHexColor,
  ThemeSystemOverrides,
} from "@ui-m3e-sdk/core/theme";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

const environment = (name: string): string | undefined => {
  const value = globalThis.process?.env?.[name];
  return value === undefined || value === "" ? undefined : value;
};

const seedFor = (fallback: number): number => {
  const raw = environment("FC_SEED");
  if (raw === undefined) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

const optionsFor = (seed: number, numRuns: number) => {
  const path = environment("FC_PATH");
  return {
    numRuns,
    seed: seedFor(seed),
    ...(path === undefined ? {} : { path }),
  };
};

const hexColorArbitrary: fc.Arbitrary<ThemeHexColor> = fc
  .integer({ max: 0xff_ff_ff, min: 0 })
  .map((value): ThemeHexColor => `#${value.toString(16).padStart(6, "0")}`);

const nameCharacters =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 _-\\"\n\r\t/'.split(
    ""
  );
const nameArbitrary = fc
  .array(fc.constantFrom(...nameCharacters), { maxLength: 16, minLength: 1 })
  .map((characters) => {
    const name = characters.join("");
    return name.trim().length === 0 ? `${name}theme` : name;
  });

const cssPropertyPattern = /^--[A-Za-z_][A-Za-z\d_-]*$/u;
const markerAttributePattern = /^data-[a-z][a-z\d]*(?:-[a-z\d]+)*$/u;

const cssValueArbitrary = fc.constantFrom(
  "4px",
  "8px",
  "12px",
  "50%",
  "color-mix(in srgb, #000000 50%, #ffffff)"
);

const overrideArbitrary = fc.record({
  componentShape: fc.option(cssValueArbitrary, { nil: undefined }),
  cardShape: fc.option(cssValueArbitrary, { nil: undefined }),
  cornerMedium: fc.option(cssValueArbitrary, { nil: undefined }),
  cornerSmall: fc.option(cssValueArbitrary, { nil: undefined }),
});

interface OverrideSelection {
  readonly cardShape: string | undefined;
  readonly componentShape: string | undefined;
  readonly cornerMedium: string | undefined;
  readonly cornerSmall: string | undefined;
}

const overridesFrom = (
  selection: OverrideSelection
): {
  readonly components: ThemeComponentOverrides;
  readonly system: ThemeSystemOverrides;
} => ({
  components: {
    ...(selection.cardShape === undefined
      ? {}
      : { "--md-card-container-shape": selection.cardShape }),
    ...(selection.componentShape === undefined
      ? {}
      : { "--md-button-container-shape": selection.componentShape }),
  },
  system: {
    ...(selection.cornerMedium === undefined
      ? {}
      : { "--md-sys-shape-corner-medium": selection.cornerMedium }),
    ...(selection.cornerSmall === undefined
      ? {}
      : { "--md-sys-shape-corner-small": selection.cornerSmall }),
  },
});

const declarationsOf = (
  source: string
): readonly { readonly name: string; readonly value: string }[] => {
  const declarations: { readonly name: string; readonly value: string }[] = [];

  for (const line of source.split("\n")) {
    const match = /^\s+(?<name>--[\da-z-]+): (?<value>.+);$/u.exec(line);

    if (match?.groups !== undefined) {
      declarations.push({
        name: match.groups.name ?? "",
        value: match.groups.value ?? "",
      });
    }
  }

  return declarations;
};

const isThemeColorRole = (value: string): value is ThemeColorRole =>
  Object.hasOwn(baselineTheme.colors.standard.light, value);
const colorRoles = Object.keys(baselineTheme.colors.standard.light).filter(
  isThemeColorRole
);

const colorDeclarations = (
  theme: ReturnType<typeof createTheme>,
  contrastLevel: "standard" | "medium" | "high"
): ReadonlyMap<string, string> => {
  const declarations = new Map<string, string>();

  for (const role of colorRoles) {
    declarations.set(
      `--md-sys-color-${role}`,
      `light-dark(${theme.colors[contrastLevel].light[role]}, ${theme.colors[contrastLevel].dark[role]})`
    );
  }

  return declarations;
};

const declarationsMap = (
  declarations: readonly { readonly name: string; readonly value: string }[]
): ReadonlyMap<string, string> =>
  new Map(declarations.map(({ name, value }) => [name, value]));

const acceptsCssProperty = (value: string): boolean => {
  try {
    expect(cssCustomPropertyName(value)).toBe(value);
    return true;
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    return false;
  }
};

const acceptsMarkerAttribute = (value: string): boolean => {
  try {
    expect(markerAttributeName(value)).toBe(value);
    return true;
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    return false;
  }
};

describe("branded token and marker domains", () => {
  it("accepts exactly the documented CSS custom property and marker domains", async () => {
    const values = fc.oneof(
      fc.string({ maxLength: 24 }),
      fc.constantFrom(
        "--md-sys-color-primary",
        "--x",
        "--a-b_9",
        "data-ui-m3e-theme",
        "data-a-1",
        "-data-x"
      )
    );

    await fc.assert(
      fc.property(values, (value) => {
        expect(acceptsCssProperty(value)).toBe(cssPropertyPattern.test(value));
        expect(acceptsMarkerAttribute(value)).toBe(
          markerAttributePattern.test(value)
        );
      }),
      optionsFor(0xba_4d, 100)
    );
  });

  it("constructs every default theme marker attribute and color property name", () => {
    expect(cssCustomPropertyName("--md-sys-color-primary")).toBe(
      "--md-sys-color-primary"
    );

    for (const role of Object.keys(baselineTheme.colors.standard.light)) {
      expect(() =>
        cssCustomPropertyName(`--md-sys-color-${role}`)
      ).not.toThrow();
    }

    for (const name of [
      "data-ui-m3e-theme",
      "data-ui-m3e-contrast",
      "data-ui-m3e-theme-inherited",
    ]) {
      expect(markerAttributeName(name)).toBe(name);
    }
  });
});

describe("prepared theme CSS token completeness", () => {
  it("emits every color role and override with matching selectors and values", async () => {
    await fc.assert(
      fc.property(
        nameArbitrary,
        hexColorArbitrary,
        overrideArbitrary,
        (name, primary, overrides) => {
          const { components, system } = overridesFrom(overrides);
          const theme = createTheme({
            components,
            name,
            sourceColors: { primary },
            system,
          });
          const css = prepareThemeCss(theme);
          const chunks = css.trimEnd().split("\n\n");

          const openBraces = css.match(/\{/gu) ?? [];
          const closeBraces = css.match(/\}/gu) ?? [];

          expect(chunks).toHaveLength(4);
          expect(css.endsWith("\n")).toBeTruthy();
          expect(openBraces).toHaveLength(closeBraces.length);
          expect(css).not.toContain("color-scheme");

          const standardChunk = chunks[0] ?? "";
          const mediumChunk = chunks[1] ?? "";
          const highChunk = chunks[2] ?? "";
          const mediaChunk = chunks[3] ?? "";
          const standardLines = standardChunk.split("\n");
          const firstLine = standardLines[0] ?? "";

          expect(firstLine).toMatch(
            /^\[data-ui-m3e-theme="(?:[^"\\\n\r]|\\[\s\S])*"\] \{$/u
          );

          const selector = firstLine.slice(0, -2);

          expect(mediumChunk.split("\n")[0]).toBe(
            `${selector}[data-ui-m3e-contrast="medium"] {`
          );
          expect(highChunk.split("\n")[0]).toBe(
            `${selector}[data-ui-m3e-contrast="high"] {`
          );
          expect(
            mediaChunk.startsWith("@media (prefers-contrast: more) {")
          ).toBeTruthy();
          expect(mediaChunk.split("\n")[1]).toBe(
            `  ${selector}:not([data-ui-m3e-contrast="standard"]):not([data-ui-m3e-contrast="medium"]):not([data-ui-m3e-contrast="high"]) {`
          );

          for (const match of css.matchAll(/\[(?<name>data-[\w-]+)=/gu)) {
            const attribute = match.groups?.name ?? "";
            expect(markerAttributeName(attribute)).toBe(attribute);
          }

          const standardDeclarations = declarationsOf(standardChunk);
          const expectedStandard = new Map(
            colorDeclarations(theme, "standard")
          );

          for (const [property, value] of Object.entries(theme.system)) {
            if (value !== undefined) {
              expectedStandard.set(property, value);
            }
          }

          for (const [property, value] of Object.entries(theme.components)) {
            if (value !== undefined) {
              expectedStandard.set(property, value);
            }
          }

          expect(declarationsMap(standardDeclarations)).toStrictEqual(
            expectedStandard
          );

          for (const declaration of standardDeclarations) {
            expect(cssCustomPropertyName(declaration.name)).toBe(
              declaration.name
            );
          }

          expect(declarationsMap(declarationsOf(mediumChunk))).toStrictEqual(
            colorDeclarations(theme, "medium")
          );
          expect(declarationsMap(declarationsOf(highChunk))).toStrictEqual(
            colorDeclarations(theme, "high")
          );
          expect(declarationsMap(declarationsOf(mediaChunk))).toStrictEqual(
            colorDeclarations(theme, "high")
          );
          expect(css.match(/--md-sys-color-/gu) ?? []).toHaveLength(192);
        }
      ),
      optionsFor(0x0c_55, 30)
    );
  });
});
