import { uiM3eAttributePrefix } from "../diagnostics/prefix.js";
import { markerAttributeName } from "../theme/brands.js";
import type { MarkerAttributeName } from "../theme/brands.js";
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

type RegionMarkerAttribute<Name extends string> = MarkerAttributeName &
  `${typeof uiM3eAttributePrefix}-${Name}`;

export const regionThemeAttribute: RegionMarkerAttribute<"theme"> =
  markerAttributeName(`${uiM3eAttributePrefix}-theme`);
export const regionSchemeAttribute: RegionMarkerAttribute<"scheme"> =
  markerAttributeName(`${uiM3eAttributePrefix}-scheme`);
export const regionContrastAttribute: RegionMarkerAttribute<"contrast"> =
  markerAttributeName(`${uiM3eAttributePrefix}-contrast`);
export const regionMotionAttribute: RegionMarkerAttribute<"motion"> =
  markerAttributeName(`${uiM3eAttributePrefix}-motion`);
export const regionDensityAttribute: RegionMarkerAttribute<"density"> =
  markerAttributeName(`${uiM3eAttributePrefix}-density`);

export type RegionAttribute =
  | typeof regionContrastAttribute
  | typeof regionDensityAttribute
  | typeof regionMotionAttribute
  | typeof regionSchemeAttribute
  | typeof regionThemeAttribute;

export const regionAttributes: Readonly<
  Record<RegionSettingsDimension, RegionAttribute>
> = {
  contrast: regionContrastAttribute,
  density: regionDensityAttribute,
  motion: regionMotionAttribute,
  scheme: regionSchemeAttribute,
  theme: regionThemeAttribute,
};

const isListedValue = <Value extends string>(
  values: readonly Value[],
  value: string
): value is Value => values.some((listed) => listed === value);

const asListedValue = <Value extends string>(
  values: readonly Value[],
  value: string | null
): Value | undefined => {
  if (value === null || !isListedValue(values, value)) {
    return undefined;
  }

  return value;
};

export const asRegionScheme = (
  value: string | null
): RegionSchemeSetting | undefined => asListedValue(regionSchemeValues, value);

export const asRegionContrast = (
  value: string | null
): RegionContrastSetting | undefined =>
  asListedValue(regionContrastValues, value);

export const asRegionMotion = (
  value: string | null
): RegionMotionSetting | undefined => asListedValue(regionMotionValues, value);

export const asRegionDensity = (
  value: string | null
): RegionDensityLevel | undefined => asListedValue(regionDensityLevels, value);

export const asThemeName = (value: string | null): string | undefined => {
  if (value === null || value.trim().length === 0) {
    return undefined;
  }

  return value;
};
