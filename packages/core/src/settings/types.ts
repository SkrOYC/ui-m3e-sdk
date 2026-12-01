export type RegionSchemeSetting = "auto" | "dark" | "light";
export type RegionContrastSetting = "auto" | "high" | "medium" | "standard";
export type RegionMotionSetting = "auto" | "full" | "reduced";
export type RegionDensityLevel = "-1" | "-2" | "-3" | "0";
export type RegionDirection = "ltr" | "rtl";

export type RegionSettingsDimension =
  | "contrast"
  | "density"
  | "motion"
  | "scheme"
  | "theme";

export const regionSchemeValues = ["light", "dark", "auto"] as const;
export const regionContrastValues = [
  "standard",
  "medium",
  "high",
  "auto",
] as const;
export const regionMotionValues = ["full", "reduced", "auto"] as const;
export const regionDensityLevels = ["0", "-1", "-2", "-3"] as const;

export interface RegionSettingsInput {
  readonly theme?: string;
  readonly scheme?: RegionSchemeSetting;
  readonly contrast?: RegionContrastSetting;
  readonly motion?: RegionMotionSetting;
  readonly density?: RegionDensityLevel;
}

export interface ResolvedRegionSettings {
  readonly theme: string | undefined;
  readonly scheme: RegionSchemeSetting;
  readonly contrast: RegionContrastSetting;
  readonly motion: RegionMotionSetting;
  readonly density: RegionDensityLevel;
}

export interface RegionSettings extends ResolvedRegionSettings {
  readonly direction: RegionDirection;
  readonly locale: string | undefined;
}

export interface ResolveRegionSettingsInput {
  // Inherited carries only attributes ancestors actually carry: a dimension
  // an ancestor never set stays absent so the saved choice still applies.
  readonly inherited?: RegionSettingsInput;
  readonly override?: RegionSettingsInput;
  readonly saved?: RegionSettingsInput;
  readonly providedThemes?: readonly string[];
}
