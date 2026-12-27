export { markerAttributeName } from "../theme/brands.js";
export type { MarkerAttributeName } from "../theme/brands.js";
export { regionAttributes } from "./attributes.js";
export type { RegionAttribute } from "./attributes.js";
export {
  createRegionSettingsPreferences,
  prepareSavedChoiceScript,
} from "./preferences.js";
export type {
  PrepareSavedChoiceScriptOptions,
  RegionSettingsDimensionConfig,
  RegionSettingsPreferences,
  RegionSettingsPreferencesConfig,
  RegionThemePreference,
  RegionThemePreferenceConfig,
} from "./preferences.js";
export {
  applyRegionSettings,
  bindRegionSettings,
  readRegionSettings,
  resolveRegionDirection,
  resolveRegionLocale,
} from "./region.js";
export type {
  ApplyRegionSettingsOptions,
  BindRegionSettingsOptions,
  RegionBinding,
  RegionElementLike,
  RegionPreferenceChannel,
  RegionSettingsPreferenceChannels,
  RegionTargetElement,
} from "./region.js";
export { prepareRegionAttributes, resolveRegionSettings } from "./resolve.js";
export type { RegionAttributeMap } from "./resolve.js";
export {
  regionContrastValues,
  regionDensityLevels,
  regionMotionValues,
  regionSchemeValues,
} from "./types.js";
export type {
  RegionContrastSetting,
  RegionDensityLevel,
  RegionDirection,
  RegionMotionSetting,
  RegionSchemeSetting,
  RegionSettings,
  RegionSettingsDimension,
  RegionSettingsInput,
  ResolvedRegionSettings,
  ResolveRegionSettingsInput,
} from "./types.js";
export {
  widthRangeForWidth,
  widthRangeMediaFeature,
  widthRangeNames,
  widthRanges,
} from "./width.js";
export type { WidthRange, WidthRangeName } from "./width.js";
