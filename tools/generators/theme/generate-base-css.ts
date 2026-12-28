// Regeneration mechanism for css/base.generated.css. Run with plain Node
// after building the core package:
//
//   node tools/generators/theme/generate-base-css.ts
//
// The drift test in ./base-css.test.ts compares the checked-in artifact
// against this module byte for byte and probes the cascade structure.

/// <reference types="node" />

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { sampleSpringLinear } from "../../../packages/core/dist/blocks/spring.js";
import { uiM3eAttributePrefix } from "../../../packages/core/dist/diagnostics/prefix.js";
import { themeColorRoles } from "../../../packages/core/dist/theme/baseline.generated.js";
import { baselineTheme } from "../../../packages/core/dist/theme/index.js";

// Mirrors packages/core/src/theme/boundary.ts, which is not a public entry.
const themeInheritedAttribute = `${uiM3eAttributePrefix}-theme-inherited`;

const themeDirectory = import.meta.dirname;
const repositoryRoot = path.resolve(themeDirectory, "../../..");
const generatedDirectory = path.join(
  repositoryRoot,
  "reference",
  "values",
  "generated"
);

const readJson = (fileName: string): unknown =>
  JSON.parse(readFileSync(path.join(generatedDirectory, fileName), "utf-8"));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const requireTokens = (value: unknown, label: string): readonly unknown[] => {
  if (!isRecord(value) || !Array.isArray(value.tokens)) {
    throw new TypeError(`${label} does not contain a token array`);
  }

  return value.tokens;
};

const requireString = (value: unknown, label: string): string => {
  if (typeof value !== "string") {
    throw new TypeError(`${label} must be a string`);
  }

  return value;
};

const requireNumber = (value: unknown, label: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`);
  }

  return value;
};

const requireRecord = (
  value: unknown,
  label: string
): Record<string, unknown> => {
  if (!isRecord(value)) {
    throw new TypeError(`${label} must be an object`);
  }

  return value;
};

const tokenProperty = (token: unknown, key: string, label: string): unknown => {
  const record = requireRecord(token, label);
  const value = record[key];

  if (value === undefined) {
    throw new TypeError(`${label} is missing ${key}`);
  }

  return value;
};

const numberPrecision = 5;

const formatNumber = (value: number): string => {
  const rounded =
    Math.round(value * 10 ** numberPrecision) / 10 ** numberPrecision;

  return String(Object.is(rounded, -0) ? 0 : rounded);
};

// Compose measures density and elevation in dp and type in sp. On the web the
// reference pixel is the CSS pixel, so dp convert one to one; sp convert into
// rem so type follows the root font size, at 16px per rem.
const formatDimension = (
  value: Record<string, unknown>,
  label: string
): string => {
  const numericValue = requireNumber(
    value.numericValue,
    `${label} numericValue`
  );
  const unit = requireString(value.unit, `${label} unit`);

  if (unit === "dp") {
    return `${formatNumber(numericValue)}px`;
  }

  if (unit === "sp") {
    return `${formatNumber(numericValue / 16)}rem`;
  }

  throw new TypeError(`${label} uses unsupported unit ${unit}`);
};

// Compose typeface and font-weight tokens are named constants rather than
// measurements: FontFamily.SansSerif is the platform sans-serif family and
// FontWeight carries its numeric weight by definition. Anything outside this
// table is a form the reference never carried before and fails the generation.
const externalRefValues: Readonly<Record<string, string>> = {
  "FontFamily.SansSerif": "sans-serif",
  "FontWeight.Bold": "700",
  "FontWeight.Medium": "500",
  "FontWeight.Normal": "400",
};

const constantShapes: Readonly<Record<string, string>> = {
  circle: "50%",
  rectangle: "0",
};

const customPropertyFor = (tokenName: string): string =>
  `--md-${tokenName.slice("md.".length).replaceAll(".", "-")}`;

const referenceValue = (target: unknown, label: string): string =>
  `var(${customPropertyFor(requireString(target, `${label} target`))})`;

const dimensionValue = (
  value: Record<string, unknown>,
  label: string
): string => formatDimension(requireRecord(value, label), label);

interface CssDeclaration {
  readonly name: string;
  readonly value: string;
}

const springDeclarations = (
  baseName: string,
  value: Record<string, unknown>,
  label: string
): CssDeclaration[] => {
  const declarations: CssDeclaration[] = [];

  for (const scheme of ["standard", "expressive"] as const) {
    const schemeValue = requireRecord(value[scheme], `${label} ${scheme}`);
    const damping = requireRecord(
      schemeValue.damping,
      `${label} ${scheme} damping`
    );
    const stiffness = requireRecord(
      schemeValue.stiffness,
      `${label} ${scheme} stiffness`
    );
    const sampled = sampleSpringLinear({
      dampingRatio: requireNumber(damping.numericValue, `${label} damping`),
      stiffness: requireNumber(stiffness.numericValue, `${label} stiffness`),
    });

    declarations.push(
      {
        name: `${baseName}-${scheme}`,
        value: sampled.css,
      },
      {
        name: `${baseName}-${scheme}-duration`,
        value: `${formatNumber(sampled.durationSeconds * 1000)}ms`,
      }
    );
  }

  // The expressive Motion Scheme is the Material 3 default, so the unprefixed
  // spring resolves to the expressive sampling.
  declarations.push(
    {
      name: baseName,
      value: `var(${baseName}-expressive)`,
    },
    {
      name: `${baseName}-duration`,
      value: `var(${baseName}-expressive-duration)`,
    }
  );

  return declarations;
};

const shapeCornerOrder = [
  ["topStart", "top-start"],
  ["topEnd", "top-end"],
  ["bottomEnd", "bottom-end"],
  ["bottomStart", "bottom-start"],
] as const;

const shapeDeclarations = (
  baseName: string,
  value: Record<string, unknown>,
  label: string
): CssDeclaration[] => {
  if (value.kind === "shape-constant") {
    const shape = requireString(value.shape, `${label} shape`);
    const resolved = constantShapes[shape];

    if (resolved === undefined) {
      throw new TypeError(`${label} uses unsupported shape constant ${shape}`);
    }

    return [{ name: baseName, value: resolved }];
  }

  if (value.kind !== "rounded-shape") {
    throw new TypeError(`${label} uses unsupported shape kind`);
  }

  const corners = requireRecord(value.corners, `${label} corners`);
  const lengths = shapeCornerOrder.map(([key]) =>
    dimensionValue(
      requireRecord(corners[key], `${label} ${key}`),
      `${label} ${key}`
    )
  );
  const uniform = lengths.every((length) => length === lengths[0]);
  const declarations: CssDeclaration[] = [
    {
      name: baseName,
      value: uniform ? (lengths[0] ?? "0") : lengths.join(" "),
    },
  ];

  for (const [index, [, suffix]] of shapeCornerOrder.entries()) {
    declarations.push({
      name: `${baseName}-${suffix}`,
      value: lengths[index] ?? "0",
    });
  }

  return declarations;
};

const typographyDeclarations = (baseName: string): CssDeclaration[] => [
  {
    name: baseName,
    value:
      `var(${baseName}-weight) var(${baseName}-size)/` +
      `var(${baseName}-line-height) var(${baseName}-font)`,
  },
];

const systemTokenDeclarations = (token: unknown): CssDeclaration[] => {
  const name = requireString(
    tokenProperty(token, "name", "system token"),
    "system token name"
  );
  const type = requireString(
    tokenProperty(token, "type", name),
    `${name} type`
  );
  const value = requireRecord(
    tokenProperty(token, "value", name),
    `${name} value`
  );
  const baseName = customPropertyFor(name);
  const kind = typeof value.kind === "string" ? value.kind : "";

  if (type === "color") {
    return [];
  }

  if (type === "spring" && kind === "motion-spring-schemes") {
    return springDeclarations(baseName, value, name);
  }

  if (type === "shape") {
    return shapeDeclarations(baseName, value, name);
  }

  if (type === "typography" && kind === "text-style") {
    return typographyDeclarations(baseName);
  }

  if (kind === "dimension") {
    return [{ name: baseName, value: dimensionValue(value, name) }];
  }

  if (kind === "corner-size") {
    return [
      {
        name: baseName,
        value: dimensionValue(
          requireRecord(value.value, `${name} value`),
          name
        ),
      },
    ];
  }

  if (kind === "cubic-bezier") {
    const x1 = requireNumber(value.x1, `${name} x1`);
    const y1 = requireNumber(value.y1, `${name} y1`);
    const x2 = requireNumber(value.x2, `${name} x2`);
    const y2 = requireNumber(value.y2, `${name} y2`);

    return [
      {
        name: baseName,
        value: `cubic-bezier(${formatNumber(x1)}, ${formatNumber(y1)}, ${formatNumber(x2)}, ${formatNumber(y2)})`,
      },
    ];
  }

  if (kind === "reference") {
    return [{ name: baseName, value: referenceValue(value.target, name) }];
  }

  if (kind === "number") {
    const numericValue = requireNumber(
      value.numericValue,
      `${name} numericValue`
    );

    if (type === "duration") {
      return [{ name: baseName, value: `${formatNumber(numericValue)}ms` }];
    }

    return [{ name: baseName, value: formatNumber(numericValue) }];
  }

  throw new TypeError(`${name} uses unsupported value kind ${kind}`);
};

const referenceTokenDeclarations = (token: unknown): CssDeclaration[] => {
  const name = requireString(
    tokenProperty(token, "name", "reference token"),
    "reference token name"
  );
  const value = requireRecord(
    tokenProperty(token, "value", name),
    `${name} value`
  );
  const baseName = customPropertyFor(name);

  if (value.kind === "color") {
    return [{ name: baseName, value: requireString(value.hex, `${name} hex`) }];
  }

  if (value.kind === "external") {
    const pathValue = requireString(value.path, `${name} path`);
    const resolved = externalRefValues[pathValue];

    if (resolved === undefined) {
      throw new TypeError(`${name} uses unsupported external ${pathValue}`);
    }

    return [{ name: baseName, value: resolved }];
  }

  throw new TypeError(`${name} uses unsupported value kind`);
};

const renderDeclarations = (
  declarations: readonly CssDeclaration[],
  indent: string
): string =>
  declarations
    .map((declaration) => `${indent}${declaration.name}: ${declaration.value};`)
    .join("\n");

const renderRule = (
  selectors: readonly string[],
  declarations: readonly CssDeclaration[]
): string =>
  `${selectors.join(",\n")} {\n${renderDeclarations(declarations, "  ")}\n}`;

export interface BaseCssProvenance {
  readonly aggregateSha256: string;
  readonly commit: string;
}

const requireProvenance = (value: unknown): BaseCssProvenance => {
  const index = requireRecord(value, "index.json");
  const source = requireRecord(index.source, "index.json source");

  return {
    aggregateSha256: requireString(source.aggregateSha256, "aggregateSha256"),
    commit: requireString(source.commit, "commit"),
  };
};

const compareStrings = (first: string, second: string): number =>
  first.localeCompare(second);

const uniqueDeclarations = (
  declarations: readonly CssDeclaration[]
): readonly CssDeclaration[] => {
  const byName = new Map<string, string>();

  for (const declaration of declarations) {
    const existing = byName.get(declaration.name);

    if (existing !== undefined && existing !== declaration.value) {
      throw new TypeError(
        `conflicting generated values for ${declaration.name}`
      );
    }

    byName.set(declaration.name, declaration.value);
  }

  return [...byName.entries()]
    .map(([name, value]) => ({ name, value }))
    .toSorted((first, second) => compareStrings(first.name, second.name));
};

type BaselineContrast = "high" | "medium" | "standard";

const baselineColorDeclarations = (
  contrast: BaselineContrast
): CssDeclaration[] => {
  const schemes = baselineTheme.colors[contrast];

  return [...themeColorRoles].toSorted(compareStrings).map((role) => ({
    name: `--md-sys-color-${role}`,
    value: `light-dark(${schemes.light[role]}, ${schemes.dark[role]})`,
  }));
};

const contrastIs = (level: string): string =>
  `[${uiM3eAttributePrefix}-contrast="${level}"]`;

export const serializeBaseCss = (): string => {
  const provenance = requireProvenance(readJson("index.json"));
  const referenceTokens = requireTokens(
    readJson("ref-tokens.json"),
    "ref-tokens.json"
  );
  const systemTokens = requireTokens(
    readJson("sys-tokens.json"),
    "sys-tokens.json"
  );
  const schemeAttribute = `[${uiM3eAttributePrefix}-scheme]`;
  const themeAttribute = `[${uiM3eAttributePrefix}-theme]`;
  const contrastAttribute = `[${uiM3eAttributePrefix}-contrast]`;
  const constants = uniqueDeclarations([
    ...referenceTokens.flatMap(referenceTokenDeclarations),
    ...systemTokens.flatMap(systemTokenDeclarations),
  ]);
  // Baseline values redeclare at every genuine Theme boundary, while a
  // managed region that only repeats an inherited Theme carries a marker
  // and keeps the ancestor values.
  const outsideTheme = `:not(${themeAttribute} *)`;
  const withoutTheme = `:not(${themeAttribute})${outsideTheme}`;
  const themeBoundary = `${themeAttribute}:where(:not([${themeInheritedAttribute}="true"]))`;
  const sections: string[] = [
    `/* Generated by packages/core/src/theme/generate-base-css.ts. Do not edit by hand.`,
    `   Regenerate with: node packages/core/src/theme/generate-base-css.ts`,
    `   Pinned Material Reference commit ${provenance.commit}, aggregate ${provenance.aggregateSha256}. */`,
    ``,
    `/* Reference and system constants are scoped to scheme regions outside a`,
    `   Theme boundary. Managed regions that only inherit a Theme repeat`,
    `   its name with an inheritance marker, so nested distinct Theme boundaries`,
    `   restore the generated constants. Shape tuples are in logical`,
    `   top-start, top-end, bottom-end, bottom-start order. */`,
    ``,
    renderRule([`${schemeAttribute}${withoutTheme}`, themeBoundary], constants),
  ];
  const baselineSelectors = [
    `${schemeAttribute}${withoutTheme}`,
    `${contrastAttribute}${withoutTheme}`,
  ];

  const automaticHighContrastSelectors = [
    `${contrastIs("auto")}${withoutTheme}`,
    `${schemeAttribute}${withoutTheme}:not(${contrastIs("standard")})` +
      `:not(${contrastIs("medium")}):not(${contrastIs("high")})`,
  ];
  const automaticHighContrastRule = `@media (prefers-contrast: more) {\n${automaticHighContrastSelectors
    .map((selector) => `  ${selector}`)
    .join(
      ",\n"
    )} {\n${renderDeclarations(baselineColorDeclarations("high"), "    ")}\n  }\n}`;

  sections.push(
    ``,
    `/* Baseline Theme colors: standard contrast is generated from the pinned`,
    `   reference values, medium and high are derived with the 2025`,
    `   specification, exactly as baselineTheme resolves them. */`,
    ``,
    renderRule(baselineSelectors, baselineColorDeclarations("standard")),
    ``,
    renderRule(
      [`${contrastIs("medium")}${withoutTheme}`],
      baselineColorDeclarations("medium")
    ),
    ``,
    renderRule(
      [`${contrastIs("high")}${withoutTheme}`],
      baselineColorDeclarations("high")
    ),
    ``,
    automaticHighContrastRule
  );

  return `${sections.join("\n")}\n`;
};

const generatedFilePath = path.resolve(
  repositoryRoot,
  "packages",
  "core",
  "css",
  "base.generated.css"
);

export const writeBaseCss = (): void => {
  writeFileSync(generatedFilePath, serializeBaseCss());
};

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  writeBaseCss();
}
