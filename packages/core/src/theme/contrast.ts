import { Contrast, Hct, argbFromHex } from "@material/material-color-utilities";

import type {
  Theme,
  ThemeColorRole,
  ThemeContrastLevel,
  ThemeHexColor,
  ThemeScheme,
} from "./types.js";

export interface ThemeContrastPair {
  readonly foreground: ThemeColorRole;
  readonly background: ThemeColorRole;
  readonly kind: "non-text" | "text";
  readonly minimumRatio: 3 | 4.5;
  readonly basis: string;
}

export interface ThemeContrastReportOptions {
  readonly contrastLevel?: ThemeContrastLevel;
  readonly scheme?: ThemeScheme;
}

export interface ThemeContrastFailure {
  readonly pair: ThemeContrastPair;
  readonly scheme: ThemeScheme;
  readonly contrastLevel: ThemeContrastLevel;
  readonly foreground: ThemeHexColor;
  readonly background: ThemeHexColor;
  readonly ratio: number;
  readonly minimumRatio: number;
}

export interface ThemeContrastReport {
  readonly passes: boolean;
  readonly pairsChecked: number;
  readonly failures: readonly ThemeContrastFailure[];
  readonly lowestRatios: Readonly<{
    readonly nonText?: number;
    readonly text?: number;
  }>;
}

// Content surfaces: every role content can sit on, including surface-variant,
// which fills variant containers (text fields, chips) that carry text.
const surfaceRoles = [
  "surface",
  "surface-dim",
  "surface-bright",
  "surface-container-lowest",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
  "surface-container-highest",
  "surface-variant",
] as const satisfies readonly ThemeColorRole[];

// Layout surfaces: what independent controls sit on. surface-variant is a
// component fill, so control boundaries are measured against layout surfaces.
const layoutSurfaceRoles = [
  "surface",
  "surface-dim",
  "surface-bright",
  "surface-container-lowest",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
  "surface-container-highest",
] as const satisfies readonly ThemeColorRole[];

const textPair = (
  foreground: ThemeColorRole,
  background: ThemeColorRole,
  basis: string
): ThemeContrastPair =>
  Object.freeze({
    background,
    basis,
    foreground,
    kind: "text",
    minimumRatio: 4.5,
  });

const nonTextPair = (
  foreground: ThemeColorRole,
  background: ThemeColorRole,
  basis: string
): ThemeContrastPair =>
  Object.freeze({
    background,
    basis,
    foreground,
    kind: "non-text",
    minimumRatio: 3,
  });

const directTextPairs = [
  textPair("on-primary", "primary", "primary content"),
  textPair(
    "on-primary-container",
    "primary-container",
    "primary container content"
  ),
  textPair("on-secondary", "secondary", "secondary content"),
  textPair(
    "on-secondary-container",
    "secondary-container",
    "secondary container content"
  ),
  textPair("on-tertiary", "tertiary", "tertiary content"),
  textPair(
    "on-tertiary-container",
    "tertiary-container",
    "tertiary container content"
  ),
  textPair("on-error", "error", "error content"),
  textPair("on-error-container", "error-container", "error container content"),
  textPair("on-background", "background", "background content"),
  textPair("inverse-on-surface", "inverse-surface", "inverse surface content"),
  textPair("inverse-primary", "inverse-surface", "inverse actionable content"),
];

const fixedAccentPairs = (
  ["primary", "secondary", "tertiary"] as const
).flatMap((accent) => {
  const fixed = `${accent}-fixed` as ThemeColorRole;
  const fixedDim = `${accent}-fixed-dim` as ThemeColorRole;
  const onFixed = `on-${accent}-fixed` as ThemeColorRole;
  const onFixedVariant = `on-${accent}-fixed-variant` as ThemeColorRole;

  return [
    textPair(onFixed, fixed, `${accent} fixed content`),
    textPair(onFixedVariant, fixed, `${accent} fixed variant content`),
    textPair(onFixed, fixedDim, `${accent} fixed dim content`),
    textPair(onFixedVariant, fixedDim, `${accent} fixed dim variant content`),
  ];
});

const surfaceTextPairs = surfaceRoles.map((background) =>
  textPair("on-surface", background, "surface content")
);
const surfaceVariantTextPairs = surfaceRoles.map((background) =>
  textPair("on-surface-variant", background, "secondary surface content")
);

// Accent roles carrying text on surfaces. primary is the canonical emphasis
// color for text actions and links; error is the canonical error text color.
// secondary and tertiary are fill accents paired with their own on-colors in
// Material semantics, not surface text colors, so they stay out of the text
// floor here.
const surfaceAccentTextPairs = (
  [
    ["primary", "primary text action"],
    ["error", "error text"],
  ] as const
).flatMap(([foreground, basis]) =>
  surfaceRoles.map((background) => textPair(foreground, background, basis))
);

const nonTextSurfacePairs = (
  [
    ["outline", "control boundary"],
    ["secondary", "focus indicator"],
    ["primary", "active state indicator"],
    ["error", "error state indicator"],
  ] as const
).flatMap(([foreground, basis]) =>
  layoutSurfaceRoles.map((background) =>
    nonTextPair(foreground, background, basis)
  )
);

export const requiredThemeContrastPairs: readonly ThemeContrastPair[] =
  Object.freeze([
    ...directTextPairs,
    ...fixedAccentPairs,
    ...surfaceTextPairs,
    ...surfaceVariantTextPairs,
    ...surfaceAccentTextPairs,
    ...nonTextSurfacePairs,
  ]);

const contrastRatio = (
  foreground: ThemeHexColor,
  background: ThemeHexColor
): number =>
  Contrast.ratioOfTones(
    Hct.fromInt(argbFromHex(foreground)).tone,
    Hct.fromInt(argbFromHex(background)).tone
  );

export const reportThemeContrast = (
  theme: Theme,
  options: ThemeContrastReportOptions = {}
): ThemeContrastReport => {
  const schemes = (
    options.scheme === undefined ? ["light", "dark"] : [options.scheme]
  ) as readonly ThemeScheme[];
  const contrastLevels = (
    options.contrastLevel === undefined
      ? ["standard", "medium", "high"]
      : [options.contrastLevel]
  ) as readonly ThemeContrastLevel[];
  const failures: ThemeContrastFailure[] = [];
  let lowestText: number | undefined;
  let lowestNonText: number | undefined;
  let pairsChecked = 0;

  for (const contrastLevel of contrastLevels) {
    for (const scheme of schemes) {
      const colors = theme.colors[contrastLevel][scheme];

      for (const pair of requiredThemeContrastPairs) {
        const foreground = colors[pair.foreground];
        const background = colors[pair.background];
        const ratio = contrastRatio(foreground, background);
        pairsChecked += 1;

        switch (pair.kind) {
          case "text": {
            lowestText =
              lowestText === undefined ? ratio : Math.min(lowestText, ratio);
            break;
          }
          case "non-text": {
            lowestNonText =
              lowestNonText === undefined
                ? ratio
                : Math.min(lowestNonText, ratio);
            break;
          }
          default: {
            const exhaustive = pair.kind satisfies never;
            throw new TypeError(
              `unexpected contrast pair kind: ${String(exhaustive)}`
            );
          }
        }

        if (ratio < pair.minimumRatio) {
          failures.push(
            Object.freeze({
              background,
              contrastLevel,
              foreground,
              minimumRatio: pair.minimumRatio,
              pair,
              ratio,
              scheme,
            })
          );
        }
      }
    }
  }

  return Object.freeze({
    failures: Object.freeze(failures),
    lowestRatios: Object.freeze({
      nonText: lowestNonText,
      text: lowestText,
    }),
    pairsChecked,
    passes: failures.length === 0,
  });
};
