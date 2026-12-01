import type { RegionAttribute } from "./attributes.js";
import {
  asRegionContrast,
  asRegionDensity,
  asRegionMotion,
  asRegionScheme,
  asThemeName,
  regionAttributes,
} from "./attributes.js";
import type {
  RegionContrastSetting,
  RegionDensityLevel,
  RegionMotionSetting,
  RegionSchemeSetting,
  RegionSettingsInput,
  ResolvedRegionSettings,
  ResolveRegionSettingsInput,
} from "./types.js";

export type RegionAttributeMap = Readonly<
  Partial<Record<RegionAttribute, string>>
>;

const pickScheme = (
  input: RegionSettingsInput | ResolvedRegionSettings | undefined
): RegionSchemeSetting | undefined =>
  input?.scheme === undefined ? undefined : asRegionScheme(input.scheme);

const pickContrast = (
  input: RegionSettingsInput | ResolvedRegionSettings | undefined
): RegionContrastSetting | undefined =>
  input?.contrast === undefined ? undefined : asRegionContrast(input.contrast);

const pickMotion = (
  input: RegionSettingsInput | ResolvedRegionSettings | undefined
): RegionMotionSetting | undefined =>
  input?.motion === undefined ? undefined : asRegionMotion(input.motion);

const pickDensity = (
  input: RegionSettingsInput | ResolvedRegionSettings | undefined
): RegionDensityLevel | undefined =>
  input?.density === undefined ? undefined : asRegionDensity(input.density);

const pickTheme = (
  input: RegionSettingsInput | ResolvedRegionSettings | undefined
): string | undefined =>
  input?.theme === undefined ? undefined : asThemeName(input.theme);

const pickSavedTheme = (
  input: RegionSettingsInput | undefined,
  providedThemes: readonly string[] | undefined
): string | undefined => {
  const theme = pickTheme(input);

  // A saved choice is stale storage, so the theme must be one the application
  // still provides; an override is trusted because the application just made it.
  if (
    theme === undefined ||
    providedThemes === undefined ||
    !providedThemes.includes(theme)
  ) {
    return undefined;
  }

  return theme;
};

export const resolveRegionSettings = (
  input: ResolveRegionSettingsInput = {}
): ResolvedRegionSettings => {
  const { inherited, override, saved, providedThemes } = input;

  return {
    contrast:
      pickContrast(override) ??
      pickContrast(inherited) ??
      pickContrast(saved) ??
      "auto",
    density:
      pickDensity(override) ??
      pickDensity(inherited) ??
      pickDensity(saved) ??
      "0",
    motion:
      pickMotion(override) ??
      pickMotion(inherited) ??
      pickMotion(saved) ??
      "auto",
    scheme:
      pickScheme(override) ??
      pickScheme(inherited) ??
      pickScheme(saved) ??
      "auto",
    theme:
      pickTheme(override) ??
      pickTheme(inherited) ??
      pickSavedTheme(saved, providedThemes),
  };
};

export const prepareRegionAttributes = (
  input: ResolveRegionSettingsInput = {}
): RegionAttributeMap => {
  const resolved = resolveRegionSettings(input);
  const attributes: Partial<Record<RegionAttribute, string>> = {
    [regionAttributes.contrast]: resolved.contrast,
    [regionAttributes.density]: resolved.density,
    [regionAttributes.motion]: resolved.motion,
    [regionAttributes.scheme]: resolved.scheme,
  };

  if (resolved.theme !== undefined) {
    attributes[regionAttributes.theme] = resolved.theme;
  }

  return attributes;
};
