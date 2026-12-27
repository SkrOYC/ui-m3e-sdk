import {
  prepareRegionAttributes,
  regionAttributes,
  resolveRegionSettings,
} from "@ui-m3e-sdk/core/settings";
import type {
  RegionSettingsInput,
  ResolvedRegionSettings,
} from "@ui-m3e-sdk/core/settings";
import { describe, expect, it } from "vitest";

const deviceDefaults = {
  contrast: "auto",
  density: "0",
  motion: "auto",
  scheme: "auto",
  theme: undefined,
} as const;

describe("region resolution", () => {
  it("follows the device with no input at all", () => {
    expect(resolveRegionSettings()).toStrictEqual(deviceDefaults);
    expect(resolveRegionSettings({})).toStrictEqual(deviceDefaults);
  });

  it("applies the override above every other source", () => {
    expect(
      resolveRegionSettings({
        inherited: {
          contrast: "medium",
          density: "-1",
          motion: "full",
          scheme: "dark",
          theme: "inherited-theme",
        },
        override: {
          contrast: "high",
          density: "-3",
          motion: "reduced",
          scheme: "light",
          theme: "override-theme",
        },
        providedThemes: ["saved-theme", "inherited-theme"],
        saved: {
          contrast: "standard",
          density: "-2",
          motion: "full",
          scheme: "dark",
          theme: "saved-theme",
        },
      })
    ).toStrictEqual({
      contrast: "high",
      density: "-3",
      motion: "reduced",
      scheme: "light",
      theme: "override-theme",
    });
  });

  it("applies the saved choice above the device when no override or inheritance exists", () => {
    expect(
      resolveRegionSettings({
        providedThemes: ["saved-theme"],
        saved: {
          contrast: "medium",
          density: "-2",
          motion: "reduced",
          scheme: "dark",
          theme: "saved-theme",
        },
      })
    ).toStrictEqual({
      contrast: "medium",
      density: "-2",
      motion: "reduced",
      scheme: "dark",
      theme: "saved-theme",
    });
  });

  it("applies inherited settings above the saved choice for nested regions", () => {
    expect(
      resolveRegionSettings({
        inherited: {
          contrast: "auto",
          density: "0",
          motion: "auto",
          scheme: "light",
          theme: undefined,
        },
        saved: { scheme: "dark", density: "-2" },
      })
    ).toStrictEqual({
      contrast: "auto",
      density: "0",
      motion: "auto",
      scheme: "light",
      theme: undefined,
    });
  });

  it("covers the precedence matrix for every combination of sources", () => {
    const cases: readonly {
      readonly inherited?: ResolvedRegionSettings;
      readonly override?: RegionSettingsInput;
      readonly saved?: RegionSettingsInput;
      readonly scheme: string;
    }[] = [
      { scheme: "auto" },
      { override: { scheme: "light" }, scheme: "light" },
      { override: { scheme: "dark" }, scheme: "dark" },
      { override: { scheme: "auto" }, scheme: "auto" },
      { saved: { scheme: "light" }, scheme: "light" },
      { saved: { scheme: "dark" }, scheme: "dark" },
      {
        override: { scheme: "light" },
        saved: { scheme: "dark" },
        scheme: "light",
      },
      {
        override: { scheme: "auto" },
        saved: { scheme: "dark" },
        scheme: "auto",
      },
      {
        inherited: { ...deviceDefaults, scheme: "light" },
        saved: { scheme: "dark" },
        scheme: "light",
      },
      {
        inherited: { ...deviceDefaults, scheme: "dark" },
        override: { scheme: "light" },
        saved: { scheme: "dark" },
        scheme: "light",
      },
      {
        inherited: { ...deviceDefaults, scheme: "auto" },
        saved: { scheme: "dark" },
        scheme: "auto",
      },
    ];

    for (const { scheme, ...input } of cases) {
      expect(resolveRegionSettings(input).scheme).toBe(scheme);
    }
  });

  it("resolves every dimension independently", () => {
    expect(
      resolveRegionSettings({
        override: { density: "-3" },
        saved: { scheme: "dark", motion: "full" },
      })
    ).toStrictEqual({
      contrast: "auto",
      density: "-3",
      motion: "full",
      scheme: "dark",
      theme: undefined,
    });
  });

  it("ignores invalid runtime values and falls through to the next source", () => {
    // Deliberately invalid input: untyped consumers can pass anything, and
    // resolution must validate rather than trust the declared type.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const invalid = {
      contrast: "extreme",
      density: "-9",
      motion: "frozen",
      scheme: "neon",
    } as unknown as RegionSettingsInput;

    expect(
      resolveRegionSettings({
        override: invalid,
        saved: { contrast: "high", density: "-1", motion: "full" },
      })
    ).toStrictEqual({
      contrast: "high",
      density: "-1",
      motion: "full",
      scheme: "auto",
      theme: undefined,
    });
  });

  it("applies a saved theme the application still provides", () => {
    expect(
      resolveRegionSettings({
        providedThemes: ["baseline", "brand"],
        saved: { theme: "brand" },
      }).theme
    ).toBe("brand");
  });

  it("ignores a saved theme the application no longer provides", () => {
    expect(
      resolveRegionSettings({
        providedThemes: ["baseline"],
        saved: { theme: "removed-brand" },
      }).theme
    ).toBeUndefined();
    expect(
      resolveRegionSettings({ saved: { theme: "removed-brand" } }).theme
    ).toBeUndefined();
  });

  it("trusts an override theme without requiring provided themes", () => {
    expect(
      resolveRegionSettings({ override: { theme: "anything" } }).theme
    ).toBe("anything");
  });

  it("inherits a theme through nested regions above the saved choice", () => {
    expect(
      resolveRegionSettings({
        inherited: { ...deviceDefaults, theme: "inherited-theme" },
        providedThemes: ["saved-theme"],
        saved: { theme: "saved-theme" },
      }).theme
    ).toBe("inherited-theme");
  });
});

describe("region attribute preparation", () => {
  it("serializes the resolved settings to contract attribute names", () => {
    expect(
      prepareRegionAttributes({
        override: { scheme: "light", density: "-2" },
      })
    ).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-2",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "light",
    });
  });

  it("carries the theme attribute only when a theme is resolved", () => {
    const withoutTheme = prepareRegionAttributes({});
    const withTheme = prepareRegionAttributes({
      providedThemes: ["brand"],
      saved: { theme: "brand" },
    });

    expect("data-ui-m3e-theme" in withoutTheme).toBeFalsy();
    expect(withTheme[regionAttributes.theme]).toBe("brand");
  });

  it("serializes an inherited theme marker without marking an explicit theme", () => {
    expect(
      prepareRegionAttributes({
        inherited: { theme: "brand" },
        override: { density: "-1" },
      })
    ).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-1",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "auto",
      "data-ui-m3e-theme": "brand",
      "data-ui-m3e-theme-inherited": "true",
    });
    expect(
      "data-ui-m3e-theme-inherited" in
        prepareRegionAttributes({
          inherited: { theme: "brand" },
          override: { theme: "baseline" },
        })
    ).toBeFalsy();
  });

  it("produces SSR output reflecting the saved choice before first paint", () => {
    expect(
      prepareRegionAttributes({
        override: { density: "-1" },
        providedThemes: ["brand"],
        saved: { scheme: "dark", theme: "brand", motion: "reduced" },
      })
    ).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-1",
      "data-ui-m3e-motion": "reduced",
      "data-ui-m3e-scheme": "dark",
      "data-ui-m3e-theme": "brand",
    });
  });
});
