import {
  baselineTheme,
  createTheme,
  reportThemeContrast,
  requiredThemeContrastPairs,
} from "@ui-m3e-sdk/core/theme";
import { describe, expect, it } from "vitest";

const sampleSourceColors = [
  "#6750a4",
  "#006874",
  "#7d5260",
  "#006e1c",
] as const;

const textOn = (foreground: string, background: string): boolean =>
  requiredThemeContrastPairs.some(
    (pair) =>
      pair.kind === "text" &&
      pair.foreground === foreground &&
      pair.background === background
  );
const nonTextOn = (foreground: string, background: string): boolean =>
  requiredThemeContrastPairs.some(
    (pair) =>
      pair.kind === "non-text" &&
      pair.foreground === foreground &&
      pair.background === background
  );

describe("theme contrast reporting", () => {
  it("uses a bounded semantic pair set rather than a Cartesian role product", () => {
    const keys = requiredThemeContrastPairs.map(
      (pair) => `${pair.kind}:${pair.foreground}/${pair.background}`
    );

    expect(requiredThemeContrastPairs).toHaveLength(91);
    expect(new Set(keys).size).toBe(requiredThemeContrastPairs.length);
    expect(
      requiredThemeContrastPairs.every(
        (pair) => pair.foreground !== pair.background
      )
    ).toBeTruthy();
    expect(
      requiredThemeContrastPairs.every(
        (pair) => pair.minimumRatio === (pair.kind === "text" ? 4.5 : 3)
      )
    ).toBeTruthy();
  });

  it("covers surface-variant and accent text semantics without a role product", () => {
    expect({
      errorTextOnSurface: textOn("error", "surface"),
      errorTextOnSurfaceVariant: textOn("error", "surface-variant"),
      onSurfaceOnSurfaceVariant: textOn("on-surface", "surface-variant"),
      outlineBoundaryOnSurface: nonTextOn("outline", "surface"),
      primaryTextOnSurface: textOn("primary", "surface"),
      primaryTextOnSurfaceVariant: textOn("primary", "surface-variant"),
      secondaryTextOnSurface: textOn("secondary", "surface"),
      tertiaryTextOnSurface: textOn("tertiary", "surface"),
    }).toStrictEqual({
      errorTextOnSurface: true,
      errorTextOnSurfaceVariant: true,
      onSurfaceOnSurfaceVariant: true,
      outlineBoundaryOnSurface: true,
      primaryTextOnSurface: true,
      primaryTextOnSurfaceVariant: true,
      secondaryTextOnSurface: false,
      tertiaryTextOnSurface: false,
    });
  });

  it("passes the pinned baseline at standard contrast in both schemes", () => {
    const report = reportThemeContrast(baselineTheme, {
      contrastLevel: "standard",
    });

    expect(report.passes).toBeTruthy();
    expect(report.failures).toStrictEqual([]);
    expect(report.pairsChecked).toBe(182);
    expect(report.lowestRatios.text).toBeGreaterThanOrEqual(4.5);
    expect(report.lowestRatios.nonText).toBeGreaterThanOrEqual(3);
  });

  it.each(sampleSourceColors)(
    "passes fixed sample source color %s at standard contrast in both schemes",
    (primary) => {
      const theme = createTheme({
        name: `sample-${primary.slice(1)}`,
        sourceColors: { primary },
      });
      const report = reportThemeContrast(theme, { contrastLevel: "standard" });

      expect(report.passes).toBeTruthy();
      expect(report.failures).toStrictEqual([]);
      expect(report.lowestRatios.text).toBeGreaterThanOrEqual(4.5);
      expect(report.lowestRatios.nonText).toBeGreaterThanOrEqual(3);
    }
  );

  it("reports every failing pair with role, ratio, floor, scheme, and contrast level", () => {
    const theme = createTheme({
      colorRoles: {
        "on-primary": "#123456",
        primary: "#123456",
      },
      name: "failing",
      sourceColors: { primary: "#006874" },
    });
    const report = reportThemeContrast(theme, {
      contrastLevel: "standard",
      scheme: "light",
    });
    const failures = report.failures.filter(
      (failure) =>
        failure.pair.foreground === "on-primary" &&
        failure.pair.background === "primary"
    );

    expect(report.passes).toBeFalsy();
    expect(report.pairsChecked).toBe(91);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({
      background: "#123456",
      contrastLevel: "standard",
      foreground: "#123456",
      minimumRatio: 4.5,
      ratio: 1,
      scheme: "light",
    });
    expect(failures[0]?.pair.basis).toContain("content");
  });

  it("never mutates the theme being measured", () => {
    const theme = createTheme({
      colorRoles: {
        "on-primary": "#123456",
        primary: "#123456",
      },
      name: "immutable",
      sourceColors: { primary: "#006874" },
    });
    const snapshot = structuredClone(theme);

    reportThemeContrast(theme);
    reportThemeContrast(theme, { contrastLevel: "high", scheme: "dark" });

    expect(structuredClone(theme)).toStrictEqual(snapshot);
  });
});
