import { baselineColorRoles, themeColorRoles } from "./baseline.generated.js";
import type { CssCustomPropertyName } from "./brands.js";
import { deriveThemeColorRoles } from "./derive.js";
import type {
  CreateThemeInput,
  Theme,
  ThemeColorRole,
  ThemeColorRoleOverride,
  ThemeColorRoleValues,
  ThemeComponentOverrides,
  ThemeContrastLevel,
  ThemeHexColor,
  ThemeScheme,
  ThemeSchemeStyle,
  ThemeSourceColors,
  ThemeSystemOverrides,
} from "./types.js";
import {
  requireComponentProperty,
  requireHexColor,
  requireSafeCssCustomValue,
  requireSystemProperty,
  requireThemeName,
} from "./validation.js";

const colorRoleSet: ReadonlySet<string> = new Set(themeColorRoles);
const systemColorPrefix = "--md-sys-color-";

const isThemeColorRole = (value: string): value is ThemeColorRole =>
  colorRoleSet.has(value);

const requireSchemeStyle = (
  schemeStyle: ThemeSchemeStyle
): ThemeSchemeStyle => {
  switch (schemeStyle) {
    case "tonal-spot":
    case "expressive":
    case "neutral":
    case "vibrant": {
      return schemeStyle;
    }
    default: {
      const exhaustive = schemeStyle satisfies never;
      throw new TypeError(
        `unsupported 2025 scheme style: ${String(exhaustive)}`
      );
    }
  }
};

const normalizeSourceColors = (
  sourceColors: ThemeSourceColors
): Readonly<ThemeSourceColors> => {
  const normalized: {
    primary: ThemeHexColor;
    secondary?: ThemeHexColor;
    tertiary?: ThemeHexColor;
    neutral?: ThemeHexColor;
    neutralVariant?: ThemeHexColor;
    error?: ThemeHexColor;
  } = {
    primary: requireHexColor(sourceColors.primary, "sourceColors.primary"),
  };

  for (const key of [
    "secondary",
    "tertiary",
    "neutral",
    "neutralVariant",
    "error",
  ] as const) {
    const value = sourceColors[key];

    if (value !== undefined) {
      normalized[key] = requireHexColor(value, `sourceColors.${key}`);
    }
  }

  return Object.freeze(normalized);
};

const overrideSchemes: ReadonlySet<string> = new Set(["dark", "light"]);
const overrideContrastLevels: ReadonlySet<string> = new Set([
  "high",
  "medium",
  "standard",
]);

const requireOverrideKeys = (
  value: object,
  allowed: ReadonlySet<string>,
  label: string
): void => {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new TypeError(`unknown key ${key} in ${label}`);
    }
  }
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const requireHexOverride = (value: unknown, label: string): ThemeHexColor => {
  if (typeof value !== "string") {
    throw new TypeError(`${label} must be a hex color string`);
  }

  return requireHexColor(value, label);
};

const resolveRoleOverride = (
  override: ThemeColorRoleOverride,
  scheme: ThemeScheme,
  contrastLevel: ThemeContrastLevel
): ThemeHexColor | undefined => {
  if (typeof override === "string") {
    return requireHexColor(override, "color role override");
  }

  if (!isPlainObject(override)) {
    throw new TypeError(
      "color role override must be a hex color or a scheme override object"
    );
  }

  requireOverrideKeys(override, overrideSchemes, "color role override");

  const schemeOverride = override[scheme];

  if (schemeOverride === undefined) {
    return undefined;
  }

  if (typeof schemeOverride === "string") {
    return requireHexColor(schemeOverride, "color role scheme override");
  }

  if (!isPlainObject(schemeOverride)) {
    throw new TypeError(
      "color role scheme override must be a hex color or a contrast override object"
    );
  }

  requireOverrideKeys(
    schemeOverride,
    overrideContrastLevels,
    "color role contrast override"
  );

  const contrastOverride = schemeOverride[contrastLevel];

  if (contrastOverride !== undefined) {
    return requireHexOverride(contrastOverride, "color role contrast override");
  }

  return undefined;
};

const applyColorOverrides = (
  derived: ThemeColorRoleValues,
  input: CreateThemeInput,
  scheme: ThemeScheme,
  contrastLevel: ThemeContrastLevel
): ThemeColorRoleValues => {
  const values: Record<ThemeColorRole, ThemeHexColor> = { ...derived };

  for (const [role, override] of Object.entries(input.colorRoles ?? {})) {
    if (!isThemeColorRole(role)) {
      throw new TypeError(`unknown theme color role override: ${role}`);
    }

    if (override === undefined) {
      continue;
    }

    const explicit = resolveRoleOverride(override, scheme, contrastLevel);

    if (explicit !== undefined) {
      values[role] = explicit;
    }
  }

  for (const [name, value] of Object.entries(input.system ?? {})) {
    if (value === undefined) {
      continue;
    }

    const property = requireSystemProperty(name);

    if (!property.startsWith(systemColorPrefix)) {
      continue;
    }

    const role = property.slice(systemColorPrefix.length);

    if (isThemeColorRole(role)) {
      values[role] = requireHexColor(value, property);
    }
  }

  return Object.freeze(values);
};

const copySystemOverrides = (
  overrides: ThemeSystemOverrides | undefined
): ThemeSystemOverrides => {
  const copy: Record<CssCustomPropertyName, string> = {};

  for (const [name, value] of Object.entries(overrides ?? {}).toSorted(
    ([first], [second]) => first.localeCompare(second)
  )) {
    if (value === undefined) {
      continue;
    }

    const property = requireSystemProperty(name);

    copy[property] = property.startsWith(systemColorPrefix)
      ? requireHexColor(value, property)
      : requireSafeCssCustomValue(value, property);
  }

  return Object.freeze(copy) as ThemeSystemOverrides;
};

const copyComponentOverrides = (
  overrides: ThemeComponentOverrides | undefined
): ThemeComponentOverrides => {
  const copy: Record<CssCustomPropertyName, string> = {};

  for (const [name, value] of Object.entries(overrides ?? {}).toSorted(
    ([first], [second]) => first.localeCompare(second)
  )) {
    if (value === undefined) {
      continue;
    }

    const property = requireComponentProperty(name);
    copy[property] = requireSafeCssCustomValue(value, property);
  }

  return Object.freeze(copy) as ThemeComponentOverrides;
};

export const createTheme = (input: CreateThemeInput): Theme => {
  const name = requireThemeName(input.name);
  const schemeStyle = requireSchemeStyle(input.schemeStyle ?? "tonal-spot");
  const sourceColors = normalizeSourceColors(input.sourceColors);
  const deriveFor = (
    contrastLevel: ThemeContrastLevel,
    scheme: ThemeScheme
  ): ThemeColorRoleValues =>
    applyColorOverrides(
      deriveThemeColorRoles(sourceColors, schemeStyle, contrastLevel, scheme),
      input,
      scheme,
      contrastLevel
    );
  const deriveSchemes = (
    contrastLevel: ThemeContrastLevel
  ): Readonly<Record<ThemeScheme, ThemeColorRoleValues>> =>
    Object.freeze({
      dark: deriveFor(contrastLevel, "dark"),
      light: deriveFor(contrastLevel, "light"),
    });

  return Object.freeze({
    colors: Object.freeze({
      high: deriveSchemes("high"),
      medium: deriveSchemes("medium"),
      standard: deriveSchemes("standard"),
    }),
    components: copyComponentOverrides(input.components),
    name,
    schemeStyle,
    sourceColors,
    specVersion: "2025",
    system: copySystemOverrides(input.system),
  });
};

const derivedBaselineTheme = createTheme({
  name: "baseline",
  schemeStyle: "tonal-spot",
  sourceColors: { primary: baselineColorRoles.light.primary },
});
const baselineStandardSchemes = Object.freeze({
  dark: Object.freeze({ ...baselineColorRoles.dark }),
  light: Object.freeze({ ...baselineColorRoles.light }),
});

export const baselineTheme: Theme = Object.freeze({
  ...derivedBaselineTheme,
  colors: Object.freeze({
    ...derivedBaselineTheme.colors,
    standard: baselineStandardSchemes,
  }),
});
