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
  prepareRegionAttributes,
  regionAttributes,
  regionContrastValues,
  regionDensityLevels,
  regionMotionValues,
  regionSchemeValues,
  resolveRegionSettings,
  widthRangeForWidth,
  widthRangeNames,
  widthRanges,
} from "@ui-m3e-sdk/core/settings";
import type {
  RegionSettingsInput,
  ResolvedRegionSettings,
  ResolveRegionSettingsInput,
} from "@ui-m3e-sdk/core/settings";
import { markerAttributeName } from "@ui-m3e-sdk/core/theme";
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

const optional = <T>(arbitrary: fc.Arbitrary<T>): fc.Arbitrary<T | undefined> =>
  fc.option(arbitrary, { nil: undefined });

const settingsInputArbitrary: fc.Arbitrary<RegionSettingsInput> = fc.record({
  contrast: optional(fc.constantFrom(...regionContrastValues)),
  density: optional(fc.constantFrom(...regionDensityLevels)),
  motion: optional(fc.constantFrom(...regionMotionValues)),
  scheme: optional(fc.constantFrom(...regionSchemeValues)),
  theme: optional(fc.string({ maxLength: 12 })),
});

const resolveInputArbitrary: fc.Arbitrary<ResolveRegionSettingsInput> =
  fc.record({
    inherited: optional(settingsInputArbitrary),
    override: optional(settingsInputArbitrary),
    providedThemes: optional(
      fc.uniqueArray(fc.string({ maxLength: 8 }), { maxLength: 5 })
    ),
    saved: optional(settingsInputArbitrary),
  });

const pickValue = <Value extends string>(
  values: readonly Value[],
  value: string | undefined
): Value | undefined => {
  if (value === undefined) {
    return undefined;
  }
  for (const candidate of values) {
    if (candidate === value) {
      return candidate;
    }
  }
  return undefined;
};

const pickTheme = (value: string | undefined): string | undefined =>
  value === undefined || value.trim().length === 0 ? undefined : value;

const pickFromSources = <Value extends string>(
  values: readonly Value[],
  candidates: readonly (string | undefined)[],
  fallback: Value
): Value => {
  for (const candidate of candidates) {
    const picked = pickValue(values, candidate);
    if (picked !== undefined) {
      return picked;
    }
  }
  return fallback;
};

const referenceResolve = (
  input: ResolveRegionSettingsInput
): ResolvedRegionSettings => {
  const { inherited, override, providedThemes, saved } = input;
  const sources = [override, inherited, saved];
  const savedTheme = pickTheme(saved?.theme);
  const providedSavedTheme =
    savedTheme !== undefined &&
    providedThemes !== undefined &&
    providedThemes.includes(savedTheme)
      ? savedTheme
      : undefined;

  return {
    contrast: pickFromSources(
      regionContrastValues,
      sources.map((source) => source?.contrast),
      "auto"
    ),
    density: pickFromSources(
      regionDensityLevels,
      sources.map((source) => source?.density),
      "0"
    ),
    motion: pickFromSources(
      regionMotionValues,
      sources.map((source) => source?.motion),
      "auto"
    ),
    scheme: pickFromSources(
      regionSchemeValues,
      sources.map((source) => source?.scheme),
      "auto"
    ),
    theme:
      pickTheme(override?.theme) ??
      pickTheme(inherited?.theme) ??
      providedSavedTheme,
  };
};

const expectedWidthRange = (width: number): string => {
  if (width < 600) {
    return "compact";
  }
  return width < 840 ? "medium" : "expanded";
};

const minimumWidthFor = (name: (typeof widthRangeNames)[number]): number =>
  widthRanges.find((range) => range.name === name)?.minWidth ??
  Number.POSITIVE_INFINITY;

const inheritedThemeAttribute = markerAttributeName(
  "data-ui-m3e-theme-inherited"
);

describe("region settings resolution properties", () => {
  it("matches the precedence reference model without mutating its input", async () => {
    await fc.assert(
      fc.property(resolveInputArbitrary, (input) => {
        const snapshot = structuredClone(input);
        const resolved = resolveRegionSettings(input);

        expect(resolved).toStrictEqual(referenceResolve(input));
        expect(structuredClone(input)).toStrictEqual(snapshot);
        expect(regionContrastValues).toContain(resolved.contrast);
        expect(regionDensityLevels).toContain(resolved.density);
        expect(regionMotionValues).toContain(resolved.motion);
        expect(regionSchemeValues).toContain(resolved.scheme);

        expect(
          resolved.theme === undefined || resolved.theme.trim().length > 0
        ).toBeTruthy();

        expect(
          resolveRegionSettings({
            inherited: resolved,
            providedThemes: input.providedThemes,
            saved: input.saved,
          })
        ).toStrictEqual(resolved);
      }),
      optionsFor(0x5e_77, 100)
    );
  });

  it("serializes every resolved dimension and theme inheritance marker", async () => {
    await fc.assert(
      fc.property(resolveInputArbitrary, (input) => {
        const resolved = resolveRegionSettings(input);
        const attributes = prepareRegionAttributes(input);
        const inheritedTheme =
          pickTheme(input.override?.theme) === undefined &&
          pickTheme(input.inherited?.theme) !== undefined;

        expect(attributes[regionAttributes.contrast]).toBe(resolved.contrast);
        expect(attributes[regionAttributes.density]).toBe(resolved.density);
        expect(attributes[regionAttributes.motion]).toBe(resolved.motion);
        expect(attributes[regionAttributes.scheme]).toBe(resolved.scheme);
        expect(attributes[regionAttributes.theme]).toBe(resolved.theme);
        expect(Object.hasOwn(attributes, regionAttributes.theme)).toBe(
          resolved.theme !== undefined
        );
        expect(Object.hasOwn(attributes, inheritedThemeAttribute)).toBe(
          resolved.theme !== undefined && inheritedTheme
        );

        expect(attributes[inheritedThemeAttribute] ?? null).toBe(
          resolved.theme !== undefined && inheritedTheme ? "true" : null
        );

        expect(Object.keys(attributes)).toHaveLength(
          4 +
            (resolved.theme === undefined ? 0 : 1) +
            (resolved.theme !== undefined && inheritedTheme ? 1 : 0)
        );

        for (const value of Object.values(attributes)) {
          expect(value).toBeTypeOf("string");
        }
      }),
      optionsFor(0x5e_78, 100)
    );
  });
});

describe("width range properties", () => {
  it("maps widths monotonically across the named ranges", async () => {
    await fc.assert(
      fc.property(
        fc.double({ max: 2000, min: 0, noNaN: true }),
        fc.double({ max: 2000, min: 0, noNaN: true }),
        (first, second) => {
          const low = Math.min(first, second);
          const high = Math.max(first, second);
          const lowRange = widthRangeForWidth(low);
          const highRange = widthRangeForWidth(high);
          const expected = expectedWidthRange(low);

          expect(lowRange).toBe(expected);
          expect(widthRangeNames.indexOf(lowRange)).toBeLessThanOrEqual(
            widthRangeNames.indexOf(highRange)
          );
        }
      ),
      optionsFor(0x5e_79, 100)
    );
  });

  it("chooses a supported range for any subset of width ranges", async () => {
    await fc.assert(
      fc.property(
        fc.double({ max: 2000, min: 0, noNaN: true }),
        fc.subarray([...widthRangeNames], { minLength: 1 }),
        (width, supported) => {
          const actual = widthRangeForWidth(width, supported);
          const eligible = supported
            .filter((name) => width >= minimumWidthFor(name))
            .toSorted(
              (first, second) =>
                minimumWidthFor(second) - minimumWidthFor(first)
            );
          const expected =
            eligible[0] ??
            supported.toSorted(
              (first, second) =>
                minimumWidthFor(first) - minimumWidthFor(second)
            )[0];

          expect(supported).toContain(actual);
          expect(actual).toBe(expected);
        }
      ),
      optionsFor(0x5e_7a, 100)
    );
  });

  it("rejects negative and non-finite widths", () => {
    for (const width of [-1, -0.001, Number.NaN, Infinity, -Infinity]) {
      expect(() => widthRangeForWidth(width)).toThrow(RangeError);
    }
  });
});
