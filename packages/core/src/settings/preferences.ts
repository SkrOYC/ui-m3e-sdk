import { createPreference, preferencesScript } from "@ui-sdk/core";
import type { Preference, PreferenceLike, ValueStorage } from "@ui-sdk/core";

import { regionAttributes } from "./attributes.js";
import type {
  RegionContrastSetting,
  RegionDensityLevel,
  RegionMotionSetting,
  RegionSchemeSetting,
  RegionSettingsDimension,
} from "./types.js";
import {
  regionContrastValues,
  regionDensityLevels,
  regionMotionValues,
  regionSchemeValues,
} from "./types.js";

export interface RegionSettingsDimensionConfig {
  readonly storage?: ValueStorage;
  readonly global?: boolean;
}

export interface RegionThemePreferenceConfig extends RegionSettingsDimensionConfig {
  readonly values: readonly string[];
  readonly defaultValue: string;
}

export interface RegionSettingsPreferencesConfig {
  readonly theme?: RegionThemePreferenceConfig;
  readonly scheme?: RegionSettingsDimensionConfig;
  readonly contrast?: RegionSettingsDimensionConfig;
  readonly motion?: RegionSettingsDimensionConfig;
  readonly density?: RegionSettingsDimensionConfig;
}

export interface RegionSettingsPreferences {
  readonly theme?: Preference;
  readonly scheme?: Preference<RegionSchemeSetting>;
  readonly contrast?: Preference<RegionContrastSetting>;
  readonly motion?: Preference<RegionMotionSetting>;
  readonly density?: Preference<RegionDensityLevel>;
}

export interface PrepareSavedChoiceScriptOptions {
  readonly excluding?: readonly RegionSettingsDimension[];
}

export const createRegionSettingsPreferences = (
  config: RegionSettingsPreferencesConfig
): RegionSettingsPreferences => {
  const preferences: {
    contrast?: Preference<RegionContrastSetting>;
    density?: Preference<RegionDensityLevel>;
    motion?: Preference<RegionMotionSetting>;
    scheme?: Preference<RegionSchemeSetting>;
    theme?: Preference;
  } = {};

  if (config.scheme !== undefined) {
    preferences.scheme = createPreference({
      attribute: regionAttributes.scheme,
      defaultValue: "auto",
      global: config.scheme.global,
      storage: config.scheme.storage,
      values: regionSchemeValues,
    });
  }

  if (config.contrast !== undefined) {
    preferences.contrast = createPreference({
      attribute: regionAttributes.contrast,
      defaultValue: "auto",
      global: config.contrast.global,
      storage: config.contrast.storage,
      values: regionContrastValues,
    });
  }

  if (config.motion !== undefined) {
    preferences.motion = createPreference({
      attribute: regionAttributes.motion,
      defaultValue: "auto",
      global: config.motion.global,
      storage: config.motion.storage,
      values: regionMotionValues,
    });
  }

  if (config.density !== undefined) {
    preferences.density = createPreference({
      attribute: regionAttributes.density,
      defaultValue: "0",
      global: config.density.global,
      storage: config.density.storage,
      values: regionDensityLevels,
    });
  }

  if (config.theme !== undefined) {
    preferences.theme = createPreference({
      attribute: regionAttributes.theme,
      defaultValue: config.theme.defaultValue,
      global: config.theme.global,
      storage: config.theme.storage,
      values: config.theme.values,
    });
  }

  return preferences;
};

export const prepareSavedChoiceScript = (
  preferences: RegionSettingsPreferences,
  options: PrepareSavedChoiceScriptOptions = {}
): string | undefined => {
  const excluding = new Set<RegionSettingsDimension>(options.excluding);
  const managed: PreferenceLike[] = [];

  for (const dimension of [
    "theme",
    "scheme",
    "contrast",
    "motion",
    "density",
  ] as const) {
    const preference = preferences[dimension];

    if (preference !== undefined && !excluding.has(dimension)) {
      managed.push(preference);
    }
  }

  if (managed.length === 0) {
    return undefined;
  }

  return preferencesScript(managed);
};
