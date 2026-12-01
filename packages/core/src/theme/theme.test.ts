/// <reference types="node" />

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { baselineTheme, createTheme } from "@ui-m3e-sdk/core/theme";
import type { CreateThemeInput } from "@ui-m3e-sdk/core/theme";
import { describe, expect, it } from "vitest";

import {
  baselineReferenceProvenance,
  themeColorRoles,
} from "./baseline.generated";
import type { baselineColorRoles } from "./baseline.generated";
import {
  isReferenceIndex,
  isReferenceToken,
  requireColorSystemTokens,
  requireTokenArray,
} from "./reference-artifacts";

const repositoryRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const generatedRoot = path.join(
  repositoryRoot,
  "reference",
  "values",
  "generated"
);
const readJson = (fileName: string): unknown =>
  JSON.parse(readFileSync(path.join(generatedRoot, fileName), "utf-8"));
const referenceIndexValue = readJson("index.json");

if (!isReferenceIndex(referenceIndexValue)) {
  throw new TypeError("index.json is not a valid reference index");
}

// Deliberately malformed runtime input: the widening assertion to object keeps
// the spread out of the static input type, as it would be for untyped callers.
const malformedInput = (colorRoles: unknown): CreateThemeInput => ({
  name: "bad",
  sourceColors: { primary: "#006874" },
  ...({ colorRoles } as object),
});

const referenceIndex = referenceIndexValue;
const referenceTokens = requireTokenArray(
  readJson("ref-tokens.json"),
  isReferenceToken,
  "ref-tokens.json"
);
const systemTokens = requireColorSystemTokens(
  readJson("sys-tokens.json"),
  "sys-tokens.json"
);

const referenceColors = new Map(
  referenceTokens
    .filter((token) => typeof token.value.hex === "string")
    .map((token) => [token.name, token.value.hex ?? ""] as const)
);
const colorSystemTokens = systemTokens.filter(
  (token) => token.type === "color" && token.name.startsWith("md.sys.color.")
);
const systemTokensByName = new Map(
  colorSystemTokens.map((token) => [token.name, token] as const)
);
const themeColorRoleNames: ReadonlySet<string> = new Set(themeColorRoles);
const isBaselineColorRole = (
  value: string
): value is keyof typeof baselineColorRoles.light =>
  themeColorRoleNames.has(value);

const resolveReferenceColor = (
  name: string,
  scheme: "dark" | "light"
): string => {
  const direct = referenceColors.get(name);

  if (direct !== undefined) {
    return direct;
  }

  const token = systemTokensByName.get(name);
  const target = token?.value[scheme].target;

  if (target === undefined) {
    throw new Error(`unresolved reference color ${name}`);
  }

  return resolveReferenceColor(target, scheme);
};

describe("theme derivation and baseline provenance", () => {
  it("derives the complete pinned color role inventory in both schemes at every contrast level", () => {
    const theme = createTheme({
      name: "brand",
      sourceColors: { primary: "#006874" },
    });

    expect(themeColorRoles).toHaveLength(48);
    expect(theme.specVersion).toBe("2025");
    expect(theme.schemeStyle).toBe("tonal-spot");

    for (const contrastLevel of ["standard", "medium", "high"] as const) {
      for (const scheme of ["light", "dark"] as const) {
        expect(
          Object.keys(theme.colors[contrastLevel][scheme]).toSorted()
        ).toStrictEqual([...themeColorRoles].toSorted());
      }
    }

    expect(theme.colors.medium.light.primary).not.toBe(
      theme.colors.standard.light.primary
    );
    expect(theme.colors.high.dark.primary).not.toBe(
      theme.colors.standard.dark.primary
    );
  });

  it("keeps the baseline standard schemes byte-identical to the pinned Material reference", () => {
    expect(themeColorRoles).toStrictEqual(
      colorSystemTokens.map((token) => token.name.slice("md.sys.color.".length))
    );
    expect(baselineReferenceProvenance).toStrictEqual(referenceIndex.source);

    for (const token of colorSystemTokens) {
      const roleName = token.name.slice("md.sys.color.".length);

      if (!isBaselineColorRole(roleName)) {
        throw new Error(`unexpected reference color role ${roleName}`);
      }

      expect(baselineTheme.colors.standard.light[roleName]).toBe(
        resolveReferenceColor(token.name, "light")
      );
      expect(baselineTheme.colors.standard.dark[roleName]).toBe(
        resolveReferenceColor(token.name, "dark")
      );
    }
  });

  it("uses additional source colors as exact tonal palette anchors", () => {
    const defaultTheme = createTheme({
      name: "default",
      sourceColors: { primary: "#006874" },
    });
    const anchoredTheme = createTheme({
      name: "anchored",
      sourceColors: { primary: "#006874", secondary: "#7d5260" },
    });

    expect(anchoredTheme.colors.standard.light.secondary).not.toBe(
      defaultTheme.colors.standard.light.secondary
    );
  });

  it("applies explicit role and system overrides with system values winning last", () => {
    const theme = createTheme({
      colorRoles: {
        outline: {
          dark: "#222222",
          light: { standard: "#111111" },
        },
        "outline-variant": "#abcdef",
        primary: "#654321",
      },
      components: { "--md-button-container-shape": "8px" },
      name: "explicit",
      sourceColors: { primary: "#006874" },
      system: {
        "--md-sys-color-primary": "#123456",
        "--md-sys-shape-corner-small": "4px",
      },
    });

    expect({
      component: theme.components["--md-button-container-shape"],
      highDarkOutline: theme.colors.high.dark.outline,
      highDarkPrimary: theme.colors.high.dark.primary,
      highLightOutlineVariant: theme.colors.high.light["outline-variant"],
      mediumLightOutlineChanged:
        theme.colors.medium.light.outline !== "#111111",
      standardDarkOutlineVariant: theme.colors.standard.dark["outline-variant"],
      standardLightOutline: theme.colors.standard.light.outline,
      standardLightPrimary: theme.colors.standard.light.primary,
      system: theme.system["--md-sys-shape-corner-small"],
    }).toStrictEqual({
      component: "8px",
      highDarkOutline: "#222222",
      highDarkPrimary: "#123456",
      highLightOutlineVariant: "#abcdef",
      mediumLightOutlineChanged: true,
      standardDarkOutlineVariant: "#abcdef",
      standardLightOutline: "#111111",
      standardLightPrimary: "#123456",
      system: "4px",
    });
  });

  it("rejects invalid colors, unsafe values, and misplaced override properties", () => {
    expect(() =>
      createTheme({ name: "bad", sourceColors: { primary: "#12345" } })
    ).toThrow(TypeError);
    expect(() =>
      createTheme({
        name: "bad",
        sourceColors: { primary: "#006874" },
        system: { "--md-sys-shape-corner-small": "4px; color: red" },
      })
    ).toThrow(TypeError);
    expect(() =>
      createTheme({
        components: { "--md-sys-color-primary": "#ffffff" },
        name: "bad",
        sourceColors: { primary: "#006874" },
      })
    ).toThrow(TypeError);
    expect(() =>
      createTheme({
        name: "bad",
        sourceColors: { primary: "#006874" },
        system: { "--md-sys-shape-corner-small": "calc(4px" },
      })
    ).toThrow(TypeError);
  });

  it("rejects values that open or close CSS comments", () => {
    for (const value of ["4px /*", "/* 4px", "4px */", "4px /* nested */"]) {
      expect(() =>
        createTheme({
          name: "bad",
          sourceColors: { primary: "#006874" },
          system: { "--md-sys-shape-corner-small": value },
        })
      ).toThrow(TypeError);
      expect(() =>
        createTheme({
          components: { "--md-button-container-shape": value },
          name: "bad",
          sourceColors: { primary: "#006874" },
        })
      ).toThrow(TypeError);
    }
  });

  it("rejects unknown keys and malformed values in structured color role overrides", () => {
    expect(() =>
      createTheme(
        malformedInput({ primary: { light: { standard: "#111111" } } })
      )
    ).not.toThrow();

    for (const colorRoles of [
      { primary: { lightest: "#111111" } },
      { primary: { light: { extreme: "#111111" } } },
      { primary: 42 },
      { primary: null },
      { primary: ["#111111"] },
      { primary: { light: 42 } },
      { primary: { light: { standard: 42 } } },
    ]) {
      expect(() => createTheme(malformedInput(colorRoles))).toThrow(TypeError);
    }
  });

  it("freezes the exported baseline provenance metadata", () => {
    expect(Object.isFrozen(baselineReferenceProvenance)).toBeTruthy();
  });
});
