import { toLocale } from "@ui-sdk/core";

import { themeInheritedAttribute } from "../theme/boundary.js";
import type { MarkerAttributeName } from "../theme/brands.js";
import {
  asRegionContrast,
  asRegionDensity,
  asRegionMotion,
  asRegionScheme,
  asThemeName,
  regionAttributes,
} from "./attributes.js";
import { resolveRegionSettings, resolvesInheritedTheme } from "./resolve.js";
import type {
  RegionContrastSetting,
  RegionDensityLevel,
  RegionDirection,
  RegionMotionSetting,
  RegionSchemeSetting,
  RegionSettings,
  RegionSettingsDimension,
  RegionSettingsInput,
  ResolvedRegionSettings,
} from "./types.js";

type RegionElementAttribute = MarkerAttributeName | "dir" | "lang";

export interface RegionElementLike {
  readonly parentElement: RegionElementLike | null;
  readonly getAttribute: (name: RegionElementAttribute) => string | null;
}

export interface RegionTargetElement extends RegionElementLike {
  readonly removeAttribute: (name: RegionElementAttribute) => void;
  readonly setAttribute: (name: RegionElementAttribute, value: string) => void;
}

export interface RegionPreferenceChannel {
  readonly values: readonly string[];
  // The value is undefined when the dimension has no choice yet, which only
  // a Theme without a configured default can be.
  readonly get: () => { readonly value: string | undefined };
  readonly subscribe: (
    listener: (state: { readonly value: string | undefined }) => void
  ) => () => void;
}

export type RegionSettingsPreferenceChannels = Partial<
  Record<RegionSettingsDimension, RegionPreferenceChannel>
>;

export interface ApplyRegionSettingsOptions {
  readonly override?: RegionSettingsInput;
  readonly saved?: RegionSettingsInput;
  readonly providedThemes?: readonly string[];
}

export interface BindRegionSettingsOptions {
  readonly override?: RegionSettingsInput;
  readonly preferences?: RegionSettingsPreferenceChannels;
  readonly providedThemes?: readonly string[];
}

export interface RegionBinding {
  readonly update: (override: RegionSettingsInput | undefined) => void;
  readonly refresh: () => void;
  readonly unbind: () => void;
}

interface ChainInspection {
  contrast: RegionContrastSetting | undefined;
  density: RegionDensityLevel | undefined;
  direction: RegionDirection | undefined;
  locale: string | undefined;
  motion: RegionMotionSetting | undefined;
  scheme: RegionSchemeSetting | undefined;
  theme: string | undefined;
}

const asDirection = (value: string | null): RegionDirection | undefined => {
  // The dir attribute is case-insensitive in HTML, so "RTL" is as explicit as "rtl".
  const lowered = value?.toLowerCase();

  if (lowered === "ltr" || lowered === "rtl") {
    return lowered;
  }

  return undefined;
};

const asLocale = (value: string | null): string | undefined => {
  if (value === null) {
    return undefined;
  }

  return toLocale(value);
};

const inspectChain = (element: RegionElementLike): ChainInspection => {
  const inspection: {
    contrast?: RegionContrastSetting;
    density?: RegionDensityLevel;
    direction?: RegionDirection;
    locale?: string;
    motion?: RegionMotionSetting;
    scheme?: RegionSchemeSetting;
    theme?: string;
  } = {};
  let node: RegionElementLike | null = element;

  while (node !== null) {
    inspection.scheme ??= asRegionScheme(
      node.getAttribute(regionAttributes.scheme)
    );
    inspection.contrast ??= asRegionContrast(
      node.getAttribute(regionAttributes.contrast)
    );
    inspection.motion ??= asRegionMotion(
      node.getAttribute(regionAttributes.motion)
    );
    inspection.density ??= asRegionDensity(
      node.getAttribute(regionAttributes.density)
    );
    inspection.theme ??= asThemeName(node.getAttribute(regionAttributes.theme));
    inspection.direction ??= asDirection(node.getAttribute("dir"));
    inspection.locale ??= asLocale(node.getAttribute("lang"));
    node = node.parentElement;
  }

  return {
    contrast: inspection.contrast,
    density: inspection.density,
    direction: inspection.direction,
    locale: inspection.locale,
    motion: inspection.motion,
    scheme: inspection.scheme,
    theme: inspection.theme,
  };
};

export const resolveRegionDirection = (
  element: RegionElementLike
): RegionDirection => inspectChain(element).direction ?? "ltr";

export const resolveRegionLocale = (
  element: RegionElementLike
): string | undefined => inspectChain(element).locale;

export const readRegionSettings = (
  element: RegionElementLike
): RegionSettings => {
  const inspection = inspectChain(element);

  return {
    contrast: inspection.contrast ?? "auto",
    density: inspection.density ?? "0",
    direction: inspection.direction ?? "ltr",
    locale: inspection.locale,
    motion: inspection.motion ?? "auto",
    scheme: inspection.scheme ?? "auto",
    theme: inspection.theme,
  };
};

const regionWriteListeners = new Set<(origin: RegionTargetElement) => void>();

const writeRegionAttributes = (
  target: RegionTargetElement,
  resolved: ResolvedRegionSettings,
  inheritedTheme: boolean
): void => {
  let changed = false;
  const entries: readonly (readonly [MarkerAttributeName, string])[] = [
    [regionAttributes.scheme, resolved.scheme],
    [regionAttributes.contrast, resolved.contrast],
    [regionAttributes.motion, resolved.motion],
    [regionAttributes.density, resolved.density],
  ];

  for (const [attribute, value] of entries) {
    if (target.getAttribute(attribute) !== value) {
      target.setAttribute(attribute, value);
      changed = true;
    }
  }

  if (resolved.theme === undefined) {
    if (target.getAttribute(regionAttributes.theme) !== null) {
      target.removeAttribute(regionAttributes.theme);
      changed = true;
    }
  } else if (target.getAttribute(regionAttributes.theme) !== resolved.theme) {
    target.setAttribute(regionAttributes.theme, resolved.theme);
    changed = true;
  }

  if (inheritedTheme) {
    if (target.getAttribute(themeInheritedAttribute) !== "true") {
      target.setAttribute(themeInheritedAttribute, "true");
      changed = true;
    }
  } else if (target.getAttribute(themeInheritedAttribute) !== null) {
    target.removeAttribute(themeInheritedAttribute);
    changed = true;
  }

  if (changed) {
    for (const listener of regionWriteListeners) {
      listener(target);
    }
  }
};

// Inherited resolution inspects the ancestors' own attributes only. Reading
// them through readRegionSettings would synthesize the device-following
// defaults for ancestors that carry nothing — ordinary html, body, and
// application shell elements — and those invented values would then win over
// the saved choice, so no saved preference would ever reach a nested region.
const inheritedSettings = (
  target: RegionElementLike
): RegionSettingsInput | undefined => {
  const parent = target.parentElement;

  if (parent === null) {
    return undefined;
  }

  const inspection = inspectChain(parent);

  return {
    contrast: inspection.contrast,
    density: inspection.density,
    motion: inspection.motion,
    scheme: inspection.scheme,
    theme: inspection.theme,
  };
};

export const applyRegionSettings = (
  target: RegionTargetElement,
  options: ApplyRegionSettingsOptions = {}
): ResolvedRegionSettings => {
  const input = {
    inherited: inheritedSettings(target),
    override: options.override,
    providedThemes: options.providedThemes,
    saved: options.saved,
  };
  const resolved = resolveRegionSettings(input);

  writeRegionAttributes(target, resolved, resolvesInheritedTheme(input));

  return resolved;
};

const savedFromPreferences = (
  preferences: RegionSettingsPreferenceChannels | undefined
): RegionSettingsInput => {
  const saved: {
    contrast?: RegionContrastSetting;
    density?: RegionDensityLevel;
    motion?: RegionMotionSetting;
    scheme?: RegionSchemeSetting;
    theme?: string;
  } = {};

  if (preferences === undefined) {
    return saved;
  }

  const scheme = asRegionScheme(preferences.scheme?.get().value ?? null);
  const contrast = asRegionContrast(preferences.contrast?.get().value ?? null);
  const motion = asRegionMotion(preferences.motion?.get().value ?? null);
  const density = asRegionDensity(preferences.density?.get().value ?? null);
  const theme = asThemeName(preferences.theme?.get().value ?? null);

  if (scheme !== undefined) {
    saved.scheme = scheme;
  }

  if (contrast !== undefined) {
    saved.contrast = contrast;
  }

  if (motion !== undefined) {
    saved.motion = motion;
  }

  if (density !== undefined) {
    saved.density = density;
  }

  if (theme !== undefined) {
    saved.theme = theme;
  }

  return saved;
};

export const bindRegionSettings = (
  target: RegionTargetElement,
  options: BindRegionSettingsOptions = {}
): RegionBinding => {
  let { override } = options;
  let bound = true;

  const run = (): void => {
    if (!bound) {
      return;
    }

    applyRegionSettings(target, {
      override,
      providedThemes:
        options.providedThemes ?? options.preferences?.theme?.values,
      saved: savedFromPreferences(options.preferences),
    });
  };

  const onRegionWrite = (origin: RegionTargetElement): void => {
    if (origin !== target) {
      run();
    }
  };

  const unsubscriptions: (() => void)[] = [];

  run();
  regionWriteListeners.add(onRegionWrite);
  unsubscriptions.push(() => {
    regionWriteListeners.delete(onRegionWrite);
  });

  for (const dimension of [
    "scheme",
    "contrast",
    "motion",
    "density",
    "theme",
  ] as const) {
    const channel = options.preferences?.[dimension];

    if (channel !== undefined) {
      unsubscriptions.push(channel.subscribe(run));
    }
  }

  return {
    refresh: run,
    unbind: (): void => {
      if (!bound) {
        return;
      }

      bound = false;

      for (const unsubscribe of unsubscriptions) {
        unsubscribe();
      }
    },
    update: (nextOverride: RegionSettingsInput | undefined): void => {
      override = nextOverride;
      run();
    },
  };
};
