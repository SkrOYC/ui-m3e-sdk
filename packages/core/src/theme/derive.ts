import {
  DynamicScheme,
  Hct,
  TonalPalette,
  Variant,
  argbFromHex,
  hexFromArgb,
} from "@material/material-color-utilities";

import type {
  ThemeColorRoleValues,
  ThemeContrastLevel,
  ThemeHexColor,
  ThemeScheme,
  ThemeSchemeStyle,
  ThemeSourceColors,
} from "./types.js";
import { requireHexColor } from "./validation.js";

const contrastLevels: Readonly<Record<ThemeContrastLevel, number>> = {
  high: 1,
  medium: 0.5,
  standard: 0,
};

const variants: Readonly<Record<ThemeSchemeStyle, Variant>> = {
  expressive: Variant.EXPRESSIVE,
  neutral: Variant.NEUTRAL,
  "tonal-spot": Variant.TONAL_SPOT,
  vibrant: Variant.VIBRANT,
};

const tonalPaletteFromHex = (color: ThemeHexColor): TonalPalette =>
  TonalPalette.fromHct(Hct.fromInt(argbFromHex(color)));

const hex = (argb: number): ThemeHexColor =>
  requireHexColor(hexFromArgb(argb), "derived theme color");

export const deriveThemeColorRoles = (
  sourceColors: ThemeSourceColors,
  schemeStyle: ThemeSchemeStyle,
  contrastLevel: ThemeContrastLevel,
  colorScheme: ThemeScheme
): ThemeColorRoleValues => {
  const sourceColorHct = Hct.fromInt(argbFromHex(sourceColors.primary));
  const scheme = new DynamicScheme({
    contrastLevel: contrastLevels[contrastLevel],
    errorPalette:
      sourceColors.error === undefined
        ? undefined
        : tonalPaletteFromHex(sourceColors.error),
    isDark: colorScheme === "dark",
    neutralPalette:
      sourceColors.neutral === undefined
        ? undefined
        : tonalPaletteFromHex(sourceColors.neutral),
    neutralVariantPalette:
      sourceColors.neutralVariant === undefined
        ? undefined
        : tonalPaletteFromHex(sourceColors.neutralVariant),
    platform: "phone",
    secondaryPalette:
      sourceColors.secondary === undefined
        ? undefined
        : tonalPaletteFromHex(sourceColors.secondary),
    sourceColorHct,
    specVersion: "2025",
    tertiaryPalette:
      sourceColors.tertiary === undefined
        ? undefined
        : tonalPaletteFromHex(sourceColors.tertiary),
    variant: variants[schemeStyle],
  });

  return Object.freeze({
    background: hex(scheme.background),
    error: hex(scheme.error),
    "error-container": hex(scheme.errorContainer),
    "inverse-on-surface": hex(scheme.inverseOnSurface),
    "inverse-primary": hex(scheme.inversePrimary),
    "inverse-surface": hex(scheme.inverseSurface),
    "on-background": hex(scheme.onBackground),
    "on-error": hex(scheme.onError),
    "on-error-container": hex(scheme.onErrorContainer),
    "on-primary": hex(scheme.onPrimary),
    "on-primary-container": hex(scheme.onPrimaryContainer),
    "on-primary-fixed": hex(scheme.onPrimaryFixed),
    "on-primary-fixed-variant": hex(scheme.onPrimaryFixedVariant),
    "on-secondary": hex(scheme.onSecondary),
    "on-secondary-container": hex(scheme.onSecondaryContainer),
    "on-secondary-fixed": hex(scheme.onSecondaryFixed),
    "on-secondary-fixed-variant": hex(scheme.onSecondaryFixedVariant),
    "on-surface": hex(scheme.onSurface),
    "on-surface-variant": hex(scheme.onSurfaceVariant),
    "on-tertiary": hex(scheme.onTertiary),
    "on-tertiary-container": hex(scheme.onTertiaryContainer),
    "on-tertiary-fixed": hex(scheme.onTertiaryFixed),
    "on-tertiary-fixed-variant": hex(scheme.onTertiaryFixedVariant),
    outline: hex(scheme.outline),
    "outline-variant": hex(scheme.outlineVariant),
    primary: hex(scheme.primary),
    "primary-container": hex(scheme.primaryContainer),
    "primary-fixed": hex(scheme.primaryFixed),
    "primary-fixed-dim": hex(scheme.primaryFixedDim),
    scrim: hex(scheme.scrim),
    secondary: hex(scheme.secondary),
    "secondary-container": hex(scheme.secondaryContainer),
    "secondary-fixed": hex(scheme.secondaryFixed),
    "secondary-fixed-dim": hex(scheme.secondaryFixedDim),
    surface: hex(scheme.surface),
    "surface-bright": hex(scheme.surfaceBright),
    "surface-container": hex(scheme.surfaceContainer),
    "surface-container-high": hex(scheme.surfaceContainerHigh),
    "surface-container-highest": hex(scheme.surfaceContainerHighest),
    "surface-container-low": hex(scheme.surfaceContainerLow),
    "surface-container-lowest": hex(scheme.surfaceContainerLowest),
    "surface-dim": hex(scheme.surfaceDim),
    "surface-tint": hex(scheme.surfaceTint),
    "surface-variant": hex(scheme.surfaceVariant),
    tertiary: hex(scheme.tertiary),
    "tertiary-container": hex(scheme.tertiaryContainer),
    "tertiary-fixed": hex(scheme.tertiaryFixed),
    "tertiary-fixed-dim": hex(scheme.tertiaryFixedDim),
  });
};
