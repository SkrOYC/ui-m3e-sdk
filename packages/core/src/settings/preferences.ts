import { createPreference, preferencesScript } from "@ui-sdk/core";
import type { Preference, PreferenceLike, ValueStorage } from "@ui-sdk/core";

import { markerAttributeName } from "../theme/brands.js";
import type { MarkerAttributeName } from "../theme/brands.js";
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
  // Omitting the default gives the Theme dimension omission semantics: until
  // a person chooses, no theme attribute appears anywhere — not in the server
  // render, not from the inline script, not from a client binding — and the
  // baseline Theme (CAP-065) applies. A default instead names the Theme
  // everyone starts with, written consistently by all three.
  readonly defaultValue?: string;
}

export interface RegionSettingsPreferencesConfig {
  readonly theme?: RegionThemePreferenceConfig;
  readonly scheme?: RegionSettingsDimensionConfig;
  readonly contrast?: RegionSettingsDimensionConfig;
  readonly motion?: RegionSettingsDimensionConfig;
  readonly density?: RegionSettingsDimensionConfig;
}

export interface RegionThemePreference {
  readonly attribute: MarkerAttributeName;
  readonly global: boolean;
  readonly values: readonly string[];
  readonly defaultValue: string | undefined;
  readonly storage: ValueStorage | undefined;
  readonly initialState: { readonly value: string | undefined };
  readonly get: () => { readonly value: string | undefined };
  readonly set: (value: string | undefined) => boolean;
  readonly subscribe: (
    listener: (state: { readonly value: string | undefined }) => void
  ) => () => void;
}

export interface RegionSettingsPreferences {
  readonly theme?: RegionThemePreference;
  readonly scheme?: Preference<RegionSchemeSetting>;
  readonly contrast?: Preference<RegionContrastSetting>;
  readonly motion?: Preference<RegionMotionSetting>;
  readonly density?: Preference<RegionDensityLevel>;
}

export interface PrepareSavedChoiceScriptOptions {
  readonly excluding?: readonly RegionSettingsDimension[];
}

// A blank string can never be a Theme name — asThemeName rejects whitespace
// everywhere — so it safely marks "no choice" inside the underlying
// preference, which requires some default of its own.
const themeOmissionSentinel = " ";

// Foundation finishes an older synchronous listener loop after a nested write,
// so a payload is meaningful only while it still matches current storage.
const latestStorage = (storage: ValueStorage): ValueStorage => ({
  available: () => storage.available(),
  get: () => storage.get(),
  id: storage.id,
  kind: storage.kind,
  readsOnServer: storage.readsOnServer,
  remove: () => storage.remove(),
  script: (options) => storage.script(options),
  set: (value) => storage.set(value),
  subscribe: (listener) =>
    storage.subscribe((value) => {
      if (value === storage.get()) {
        listener(value);
      }
    }),
});

const checkThemeValues = (values: readonly string[]): void => {
  for (const value of values) {
    if (value.trim().length === 0) {
      throw new Error("A Theme name cannot be empty or whitespace.");
    }
  }
};

const createDefaultThemePreference = (
  config: RegionThemePreferenceConfig & { readonly defaultValue: string }
): RegionThemePreference => {
  const inner = createPreference({
    attribute: regionAttributes.theme,
    defaultValue: config.defaultValue,
    global: config.global,
    storage: config.storage,
    values: config.values,
  });

  return {
    attribute: markerAttributeName(inner.attribute),
    defaultValue: inner.defaultValue,
    get: inner.get,
    global: inner.global,
    initialState: inner.initialState,
    set: (value) => inner.set(value ?? inner.defaultValue),
    storage: inner.storage,
    subscribe: inner.subscribe,
    values: inner.values,
  };
};

const createOmissionThemePreference = (
  config: RegionThemePreferenceConfig
): RegionThemePreference => {
  const storage =
    config.storage === undefined ? undefined : latestStorage(config.storage);
  const inner = createPreference({
    attribute: regionAttributes.theme,
    defaultValue: themeOmissionSentinel,
    global: config.global,
    storage,
    values: [themeOmissionSentinel, ...config.values],
  });
  const expose = (value: string): string | undefined =>
    value === themeOmissionSentinel ? undefined : value;
  // The mapped state is memoized on the underlying state object, which the
  // preference itself keeps stable until the value changes.
  let witnessed: { readonly value: string } = inner.get();
  let exposed: { readonly value: string | undefined } = {
    value: expose(witnessed.value),
  };
  let choiceWrites = 0;
  const get = (): { readonly value: string | undefined } => {
    const current = inner.get();

    if (current !== witnessed) {
      witnessed = current;
      exposed = { value: expose(current.value) };
    }

    return exposed;
  };

  return {
    attribute: markerAttributeName(inner.attribute),
    defaultValue: undefined,
    get,
    global: inner.global,
    initialState: { value: expose(inner.initialState.value) },
    set: (value) => {
      // The sentinel marks "no choice" inside the underlying preference only;
      // it can never be a Theme name, so setting it directly is rejected
      // rather than persisted.
      if (value === themeOmissionSentinel) {
        return false;
      }

      if (value !== undefined) {
        const changed = inner.set(value);

        if (changed) {
          choiceWrites += 1;
        }

        return changed;
      }

      const hadChoice = get().value !== undefined;
      const writesBeforeClear = choiceWrites;

      const removed = inner.storage?.remove() ?? false;
      const storedAfterClear = removed ? inner.storage?.get() : null;
      const replacementCommitted =
        storedAfterClear !== null &&
        storedAfterClear !== undefined &&
        config.values.includes(storedAfterClear);

      if (choiceWrites === writesBeforeClear && !replacementCommitted) {
        inner.set(themeOmissionSentinel, {
          reason: "storage-sync",
        });
      }

      return hadChoice || get().value !== undefined;
    },
    storage: inner.storage,
    subscribe: (listener) =>
      inner.subscribe((state) => {
        if (state.value === inner.get().value) {
          listener({ value: expose(state.value) });
        }
      }),
    values: config.values,
  };
};

export const createRegionSettingsPreferences = (
  config: RegionSettingsPreferencesConfig
): RegionSettingsPreferences => {
  const preferences: {
    contrast?: Preference<RegionContrastSetting>;
    density?: Preference<RegionDensityLevel>;
    motion?: Preference<RegionMotionSetting>;
    scheme?: Preference<RegionSchemeSetting>;
    theme?: RegionThemePreference;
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
    checkThemeValues(config.theme.values);
    preferences.theme =
      config.theme.defaultValue === undefined
        ? createOmissionThemePreference(config.theme)
        : createDefaultThemePreference({
            ...config.theme,
            defaultValue: config.theme.defaultValue,
          });
  }

  return preferences;
};

// The inline script strings embedded here run before first paint with nothing
// but parser globals, matching the Foundation Library's own generated script.
const scriptLiteral = (value: unknown): string =>
  JSON.stringify(value).replaceAll("<", "\\u003c");

const storageRead = (storage: ValueStorage): string => {
  switch (storage.kind) {
    case "cookie": {
      return `var m=("; "+document.cookie).split("; "+encodeURIComponent(${scriptLiteral(storage.id)})+"=");if(m.length>1)s=decodeURIComponent(m[1].split(";")[0]);`;
    }
    case "local":
    case "session": {
      return `s=${storage.kind === "local" ? "localStorage" : "sessionStorage"}.getItem(${scriptLiteral(storage.id)});`;
    }
    default: {
      const exhaustive = storage.kind satisfies never;
      throw new TypeError(`unexpected storage kind: ${String(exhaustive)}`);
    }
  }
};

// With omission semantics the script writes the attribute only when a valid
// choice is saved and removes it otherwise, so the pre-hydration DOM matches
// the server render, which omits the attribute unless a cookie saved one.
const themeOmissionScript = (theme: RegionThemePreference): string => {
  const { storage } = theme;

  if (storage === undefined) {
    return "";
  }

  const read = storageRead(storage);

  return `(function(){try{var t=document.currentScript,e=t&&t.parentElement,o=${theme.global ? "document.documentElement" : "e"};if(!o)return;var s=null;${read}var v=${scriptLiteral([...theme.values])},a=${scriptLiteral(theme.attribute)};if(s!==null&&v.indexOf(s)>-1)o.setAttribute(a,s);else o.removeAttribute(a)}catch(n){}})()`;
};

export const prepareSavedChoiceScript = (
  preferences: RegionSettingsPreferences,
  options: PrepareSavedChoiceScriptOptions = {}
): string | undefined => {
  const excluding = new Set<RegionSettingsDimension>(options.excluding);
  const managed: PreferenceLike[] = [];
  let omissionScript = "";

  for (const dimension of [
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

  const { theme } = preferences;

  if (theme !== undefined && !excluding.has("theme")) {
    const { defaultValue } = theme;

    if (defaultValue === undefined) {
      omissionScript = themeOmissionScript(theme);
    } else {
      // With a default the value is never undefined at runtime; the fallbacks
      // only reconcile the wider omission-aware type with PreferenceLike.
      managed.push({
        attribute: theme.attribute,
        defaultValue,
        get: () => ({ value: theme.get().value ?? defaultValue }),
        global: theme.global,
        initialState: { value: theme.initialState.value ?? defaultValue },
        storage: theme.storage,
        subscribe: theme.subscribe,
        values: theme.values,
      });
    }
  }

  const parts: string[] = [];

  if (managed.length > 0) {
    parts.push(preferencesScript(managed));
  }

  if (omissionScript.length > 0) {
    parts.push(omissionScript);
  }

  if (parts.length === 0) {
    return undefined;
  }

  // Self-executing scripts must be separated: without the semicolon the second
  // opening parenthesis would parse as a call of the first script's result.
  return parts.join(";");
};
