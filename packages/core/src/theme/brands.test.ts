import {
  createRegionSettingsPreferences,
  prepareRegionAttributes,
} from "@ui-m3e-sdk/core/settings";
import {
  cssCustomPropertyName,
  markerAttributeName,
} from "@ui-m3e-sdk/core/theme";
import type {
  CssCustomPropertyName,
  MarkerAttributeName,
  ThemeRegionTarget,
} from "@ui-m3e-sdk/core/theme";
import { describe, expect, it } from "vitest";

const asString = (value: string): string => value;
const rawCssProperty = asString("--md-sys-color-primary");
const rawMarkerAttribute = asString("data-ui-m3e-theme");

const typeSurfaceChecks = (themeTarget: ThemeRegionTarget): void => {
  themeTarget.style.setProperty(
    cssCustomPropertyName("--md-sys-color-primary"),
    "red"
  );
  themeTarget.setAttribute(markerAttributeName("data-ui-m3e-theme"), "brand");
  // @ts-expect-error an unbranded property name cannot be written
  themeTarget.style.setProperty(rawCssProperty, "red");
  // @ts-expect-error an unbranded marker attribute cannot be written
  themeTarget.setAttribute(rawMarkerAttribute, "brand");
};

describe("branded CSS custom property and marker attribute names", () => {
  it("constructs branded names and rejects values outside each domain", () => {
    expect({
      css: cssCustomPropertyName("--md-sys-color-primary"),
      marker: markerAttributeName("data-ui-m3e-theme"),
    }).toStrictEqual({
      css: "--md-sys-color-primary",
      marker: "data-ui-m3e-theme",
    });

    for (const invalid of ["color", "--", "--has space"]) {
      expect(() => cssCustomPropertyName(invalid)).toThrow(TypeError);
    }

    for (const invalid of ["aria-label", "data-", "Data-upper"]) {
      expect(() => markerAttributeName(invalid)).toThrow(TypeError);
    }
  });

  it("rejects unbranded strings in branded CSS property and marker attribute types", () => {
    const cssName = cssCustomPropertyName("--md-sys-color-primary");
    const markerName = markerAttributeName("data-ui-m3e-theme");
    // @ts-expect-error an arbitrary string is not a branded CSS custom property name
    const rejectedCss: CssCustomPropertyName = rawCssProperty;
    // @ts-expect-error a plain literal is not a branded CSS custom property name
    const rejectedCssLiteral: CssCustomPropertyName = "--md-sys-color-primary";
    // @ts-expect-error an arbitrary string is not a branded marker attribute name
    const rejectedMarker: MarkerAttributeName = rawMarkerAttribute;
    // @ts-expect-error a plain literal is not a branded marker attribute name
    const rejectedMarkerLiteral: MarkerAttributeName = "data-ui-m3e-theme";

    expect({
      cssName,
      markerName,
      rejectedCss,
      rejectedCssLiteral,
      rejectedMarker,
      rejectedMarkerLiteral,
    }).toStrictEqual({
      cssName: "--md-sys-color-primary",
      markerName: "data-ui-m3e-theme",
      rejectedCss: "--md-sys-color-primary",
      rejectedCssLiteral: "--md-sys-color-primary",
      rejectedMarker: "data-ui-m3e-theme",
      rejectedMarkerLiteral: "data-ui-m3e-theme",
    });
  });

  it("guards theme target methods and prepared attribute map keys", () => {
    const target: ThemeRegionTarget = {
      removeAttribute: () => {},
      setAttribute: () => {},
      style: {
        removeProperty: () => {},
        setProperty: () => {},
      },
    };
    const attributes = prepareRegionAttributes({
      override: { theme: "brand" },
    });
    const brandedRead = attributes[markerAttributeName("data-ui-m3e-theme")];
    // @ts-expect-error an unbranded marker attribute cannot index the map
    const unbrandedRead: string | undefined = attributes["data-ui-m3e-theme"]; // oxlint-disable-line typescript/no-unsafe-assignment
    const preferences = createRegionSettingsPreferences({
      theme: { values: ["baseline", "brand"] },
    });
    const preferenceAttribute: MarkerAttributeName | undefined =
      preferences.theme?.attribute;

    expect(brandedRead).toBe("brand");
    expect(unbrandedRead).toBe("brand");
    expect({
      preferenceAttribute,
      target: typeof target,
      typeChecks: typeof typeSurfaceChecks,
    }).toStrictEqual({
      preferenceAttribute: "data-ui-m3e-theme",
      target: "object",
      typeChecks: "function",
    });
  });
});
