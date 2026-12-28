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
  applyTheme,
  baselineTheme,
  createTheme,
  reportThemeContrast,
  requiredThemeContrastPairs,
} from "@ui-m3e-sdk/core/theme";
import type {
  ThemeColorRole,
  ThemeContrastLevel,
  ThemeHexColor,
  ThemeScheme,
  ThemeSchemeStyle,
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

const schemeStyles = [
  "tonal-spot",
  "expressive",
  "neutral",
  "vibrant",
] as const satisfies readonly ThemeSchemeStyle[];
const contrastLevels = [
  "standard",
  "medium",
  "high",
] as const satisfies readonly ThemeContrastLevel[];
const schemes = ["light", "dark"] as const satisfies readonly ThemeScheme[];
const isThemeColorRole = (value: string): value is ThemeColorRole =>
  Object.hasOwn(baselineTheme.colors.standard.light, value);
const colorRoles = Object.keys(baselineTheme.colors.standard.light).filter(
  isThemeColorRole
);

describe("theme generation properties", () => {
  it("derives every role for every contrast level and scheme deterministically", async () => {
    const roles = colorRoles.toSorted();
    const hexPattern = /^#[\da-f]{6}$/u;

    await fc.assert(
      fc.property(
        hexColorArbitrary,
        fc.constantFrom(...schemeStyles),
        (primary, schemeStyle) => {
          const input = {
            name: "brand",
            schemeStyle,
            sourceColors: { primary },
          };
          const first = createTheme(input);
          const second = createTheme(input);

          expect(second).toStrictEqual(first);
          expect(first.name).toBe("brand");
          expect(first.schemeStyle).toBe(schemeStyle);
          expect(first.sourceColors).toStrictEqual({ primary });
          expect(Object.isFrozen(first)).toBeTruthy();
          expect(Object.isFrozen(first.colors)).toBeTruthy();

          for (const contrastLevel of contrastLevels) {
            expect(Object.isFrozen(first.colors[contrastLevel])).toBeTruthy();

            for (const scheme of schemes) {
              const values = first.colors[contrastLevel][scheme];

              expect(Object.keys(values).toSorted()).toStrictEqual(roles);
              expect(Object.isFrozen(values)).toBeTruthy();

              for (const role of roles) {
                expect(
                  values[role],
                  `${contrastLevel}/${scheme}/${role}`
                ).toMatch(hexPattern);
              }
            }
          }
        }
      ),
      optionsFor(0x51_a7_e1, 20)
    );
  });

  it("applies scoped role overrides only to the selected scheme and contrast level", async () => {
    await fc.assert(
      fc.property(
        hexColorArbitrary,
        fc.constantFrom(...colorRoles),
        fc.constantFrom(...schemes),
        fc.constantFrom(...contrastLevels),
        hexColorArbitrary,
        (primary, role, scheme, contrastLevel, explicit) => {
          const base = createTheme({
            name: "override",
            sourceColors: { primary },
          });
          const overridden = createTheme({
            colorRoles: { [role]: { [scheme]: { [contrastLevel]: explicit } } },
            name: "override",
            sourceColors: { primary },
          });

          for (const level of contrastLevels) {
            for (const candidateScheme of schemes) {
              const expected =
                level === contrastLevel && candidateScheme === scheme
                  ? { ...base.colors[level][candidateScheme], [role]: explicit }
                  : base.colors[level][candidateScheme];

              expect(
                overridden.colors[level][candidateScheme],
                `${level}/${candidateScheme}`
              ).toStrictEqual(expected);
            }
          }
        }
      ),
      optionsFor(0x0b_0e_2e, 20)
    );
  });

  it("reports contrast accounting for any scheme and contrast selection", async () => {
    await fc.assert(
      fc.property(
        hexColorArbitrary,
        fc.option(fc.constantFrom(...schemes), { nil: undefined }),
        fc.option(fc.constantFrom(...contrastLevels), { nil: undefined }),
        (primary, scheme, contrastLevel) => {
          const theme = createTheme({
            name: "report",
            sourceColors: { primary },
          });
          const snapshot = structuredClone(theme);
          const report = reportThemeContrast(theme, { contrastLevel, scheme });
          const schemeCount = scheme === undefined ? schemes.length : 1;
          const levelCount =
            contrastLevel === undefined ? contrastLevels.length : 1;

          expect(report.pairsChecked).toBe(
            requiredThemeContrastPairs.length * schemeCount * levelCount
          );
          expect(report.passes).toBe(report.failures.length === 0);
          expect(report.failures.length).toBeLessThanOrEqual(
            report.pairsChecked
          );

          for (const failure of report.failures) {
            expect(failure.ratio).toBeLessThan(failure.minimumRatio);
            expect(failure.minimumRatio).toBe(failure.pair.minimumRatio);
            expect(requiredThemeContrastPairs).toContain(failure.pair);
            expect(
              scheme === undefined || failure.scheme === scheme
            ).toBeTruthy();
            expect(
              contrastLevel === undefined ||
                failure.contrastLevel === contrastLevel
            ).toBeTruthy();

            const values = theme.colors[failure.contrastLevel][failure.scheme];

            expect(failure.foreground).toBe(values[failure.pair.foreground]);
            expect(failure.background).toBe(values[failure.pair.background]);
          }

          expect(
            report.passes
              ? (report.lowestRatios.text ?? 0) >= 4.5 &&
                  (report.lowestRatios.nonText ?? 0) >= 3
              : true
          ).toBeTruthy();
          expect(
            [report.lowestRatios.text, report.lowestRatios.nonText].every(
              (ratio) => ratio !== undefined && ratio >= 1 && ratio <= 21
            )
          ).toBeTruthy();

          expect(structuredClone(theme)).toStrictEqual(snapshot);
        }
      ),
      optionsFor(0xc0_a7_7e, 30)
    );
  });

  it("reports same-color foreground and background pairs with ratio one", async () => {
    await fc.assert(
      fc.property(
        hexColorArbitrary,
        fc.constantFrom(...schemes),
        fc.constantFrom(...contrastLevels),
        (primary, scheme, contrastLevel) => {
          const theme = createTheme({
            colorRoles: { "on-primary": primary, primary },
            name: "failing",
            sourceColors: { primary },
          });
          const report = reportThemeContrast(theme, {
            contrastLevel,
            scheme,
          });
          const failure = report.failures.find(
            (candidate) =>
              candidate.pair.foreground === "on-primary" &&
              candidate.pair.background === "primary"
          );

          expect(report.passes).toBeFalsy();
          expect(failure).toBeDefined();
          expect(failure?.foreground).toBe(primary);
          expect(failure?.background).toBe(primary);
          expect(failure?.minimumRatio).toBe(4.5);
          expect(failure?.ratio).toBeCloseTo(1, 10);
          expect(failure?.scheme).toBe(scheme);
          expect(failure?.contrastLevel).toBe(contrastLevel);
        }
      ),
      optionsFor(0xf4_11_ed, 30)
    );
  });

  it("applies theme declarations exactly and removes stale overrides", async () => {
    await fc.assert(
      fc.property(
        hexColorArbitrary,
        fc.constantFrom(...contrastLevels),
        fc.boolean(),
        (primary, contrastLevel, canRemoveAttribute) => {
          const attributes = new Map<string, string>();
          const properties = new Map<string, string>();
          const target = {
            ...(canRemoveAttribute
              ? {
                  removeAttribute: (name: string): void => {
                    attributes.delete(name);
                  },
                }
              : {}),
            setAttribute: (name: string, value: string): void => {
              attributes.set(name, value);
            },
            style: {
              removeProperty: (name: string): void => {
                properties.delete(name);
              },
              setProperty: (name: string, value: string): void => {
                properties.set(name, value);
              },
            },
          };
          const first = createTheme({
            components: { "--md-button-container-shape": "8px" },
            name: "first",
            sourceColors: { primary },
            system: { "--md-sys-shape-corner-small": "4px" },
          });
          const second = createTheme({
            name: "second",
            sourceColors: { primary },
          });

          applyTheme(target, first, { contrastLevel });

          const expectedFirst = new Map<string, string>();

          for (const role of colorRoles) {
            expectedFirst.set(
              `--md-sys-color-${role}`,
              `light-dark(${first.colors[contrastLevel].light[role]}, ${first.colors[contrastLevel].dark[role]})`
            );
          }

          expectedFirst.set("--md-sys-shape-corner-small", "4px");
          expectedFirst.set("--md-button-container-shape", "8px");

          expect(properties).toStrictEqual(expectedFirst);
          expect(attributes.get("data-ui-m3e-theme")).toBe("first");
          expect(attributes.get("data-ui-m3e-theme-inherited")).toBe(
            canRemoveAttribute ? undefined : "false"
          );

          applyTheme(target, second, { contrastLevel });

          const expectedSecond = new Map<string, string>();

          for (const role of colorRoles) {
            expectedSecond.set(
              `--md-sys-color-${role}`,
              `light-dark(${second.colors[contrastLevel].light[role]}, ${second.colors[contrastLevel].dark[role]})`
            );
          }

          expect(properties).toStrictEqual(expectedSecond);
          expect(attributes.get("data-ui-m3e-theme")).toBe("second");
        }
      ),
      optionsFor(0xa9_91_7e, 20)
    );
  });
});
