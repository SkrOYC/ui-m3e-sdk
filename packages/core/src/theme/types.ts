import type { themeColorRoles } from "./baseline.generated.js";

export type ThemeHexColor = `#${string}`;
export type ThemeScheme = "dark" | "light";
export type ThemeContrastLevel = "high" | "medium" | "standard";
export type ThemeSchemeStyle =
  | "expressive"
  | "neutral"
  | "tonal-spot"
  | "vibrant";
export type ThemeColorRole = (typeof themeColorRoles)[number];
export type ThemeColorRoleValues = Readonly<
  Record<ThemeColorRole, ThemeHexColor>
>;
export type ThemeContrastColorRoleOverrides = Partial<
  Record<ThemeContrastLevel, ThemeHexColor>
>;
export type ThemeColorRoleOverride =
  | ThemeHexColor
  | Readonly<
      Partial<
        Record<ThemeScheme, ThemeContrastColorRoleOverrides | ThemeHexColor>
      >
    >;

export interface ThemeSourceColors {
  readonly primary: ThemeHexColor;
  readonly secondary?: ThemeHexColor;
  readonly tertiary?: ThemeHexColor;
  readonly neutral?: ThemeHexColor;
  readonly neutralVariant?: ThemeHexColor;
  readonly error?: ThemeHexColor;
}

export type ThemeSystemProperty = `--md-sys-${string}`;
export type ThemeComponentProperty = `--md-${string}-${string}`;
export type ThemeSystemOverrides = Readonly<
  Partial<Record<ThemeSystemProperty, string>>
>;
export type ThemeComponentOverrides = Readonly<
  Partial<Record<ThemeComponentProperty, string>>
>;

export interface Theme {
  readonly name: string;
  readonly specVersion: "2025";
  readonly schemeStyle: ThemeSchemeStyle;
  readonly sourceColors: Readonly<ThemeSourceColors>;
  readonly colors: Readonly<
    Record<
      ThemeContrastLevel,
      Readonly<Record<ThemeScheme, ThemeColorRoleValues>>
    >
  >;
  readonly system: ThemeSystemOverrides;
  readonly components: ThemeComponentOverrides;
}

export interface CreateThemeInput {
  readonly name: string;
  readonly sourceColors: ThemeSourceColors;
  readonly schemeStyle?: ThemeSchemeStyle;
  readonly colorRoles?: Readonly<
    Partial<Record<ThemeColorRole, ThemeColorRoleOverride>>
  >;
  readonly system?: ThemeSystemOverrides;
  readonly components?: ThemeComponentOverrides;
}
