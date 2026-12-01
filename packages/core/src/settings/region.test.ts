import {
  applyRegionSettings,
  bindRegionSettings,
  createRegionSettingsPreferences,
  readRegionSettings,
  resolveRegionDirection,
  resolveRegionLocale,
} from "@ui-m3e-sdk/core/settings";
import type { RegionTargetElement } from "@ui-m3e-sdk/core/settings";
import type { StorageScriptOptions, ValueStorage } from "@ui-sdk/core";
import { describe, expect, it } from "vitest";

interface FakeElement {
  readonly attributes: Map<string, string>;
  readonly target: RegionTargetElement;
  readonly children: FakeElement[];
}

const createElement = (parent?: FakeElement): FakeElement => {
  const attributes = new Map<string, string>();
  const children: FakeElement[] = [];
  const element: FakeElement = {
    attributes,
    children,
    target: {
      getAttribute: (name: string): string | null =>
        attributes.get(name) ?? null,
      parentElement: parent === undefined ? null : parent.target,
      removeAttribute: (name: string): void => {
        attributes.delete(name);
      },
      setAttribute: (name: string, value: string): void => {
        attributes.set(name, value);
      },
    },
  };

  parent?.children.push(element);

  return element;
};

const attributeMap = (element: FakeElement): Record<string, string> =>
  Object.fromEntries(element.attributes);

const requireValue = <Value>(value: Value | undefined): Value => {
  if (value === undefined) {
    throw new Error("expected a value");
  }

  return value;
};

const createRecordingStorage = () => {
  let saved: string | null = null;
  const operations: (readonly [string, string | null])[] = [];
  const storage: ValueStorage = {
    available: () => true,
    get: () => saved,
    id: "m3e-test-theme",
    kind: "local",
    readsOnServer: false,
    remove: () => {
      operations.push(["remove", null]);
      saved = null;

      return true;
    },
    script: () => "",
    set: (value) => {
      operations.push(["set", value]);
      saved = value;

      return true;
    },
    subscribe: () => () => {},
  };

  return { operations, storage };
};

const notifyStorageListeners = (
  listeners: ReadonlySet<(value: string | null) => void>,
  value: string | null
): void => {
  for (const listener of listeners) {
    listener(value);
  }
};

const createSynchronizedStorages = () => {
  let saved: string | null = null;
  const listeners = new Set<(value: string | null) => void>();
  const createStorage = (): ValueStorage => ({
    available: () => true,
    get: () => saved,
    id: "m3e-synchronized-theme",
    kind: "local",
    readsOnServer: false,
    remove: () => {
      saved = null;
      notifyStorageListeners(listeners, null);

      return true;
    },
    script: () => "",
    set: (value) => {
      saved = value;
      notifyStorageListeners(listeners, value);

      return true;
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  });

  return {
    first: createStorage(),
    second: createStorage(),
  };
};

class ReceiverBackedStorage implements ValueStorage {
  readonly id = "m3e-receiver-backed-theme";
  readonly kind = "local" as const;
  readonly readsOnServer = false;
  readonly #available = true;
  readonly #listeners = new Set<(value: string | null) => void>();
  #saved: string | null;
  readonly #scriptPrefix = "receiver";

  constructor(saved: string | null = null) {
    this.#saved = saved;
  }

  available(): boolean {
    return this.#available;
  }

  get(): string | null {
    return this.#saved;
  }

  remove(): boolean {
    this.#write(null);

    return true;
  }

  script(options: StorageScriptOptions): string {
    return `${this.#scriptPrefix}:${options.attribute}`;
  }

  set(value: string): boolean {
    this.#write(value);

    return true;
  }

  subscribe(listener: (value: string | null) => void): () => void {
    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  }

  #write(value: string | null): void {
    this.#saved = value;

    for (const listener of this.#listeners) {
      listener(value);
    }
  }
}

describe("region reading", () => {
  it("reports device-following defaults on a bare element", () => {
    expect(readRegionSettings(createElement().target)).toStrictEqual({
      contrast: "auto",
      density: "0",
      direction: "ltr",
      locale: undefined,
      motion: "auto",
      scheme: "auto",
      theme: undefined,
    });
  });

  it("merges attributes across nested regions with the nearest winning", () => {
    const outer = createElement();
    const middle = createElement(outer);
    const inner = createElement(middle);

    outer.attributes.set("data-ui-m3e-scheme", "dark");
    outer.attributes.set("data-ui-m3e-density", "-2");
    middle.attributes.set("data-ui-m3e-density", "-1");
    middle.attributes.set("data-ui-m3e-motion", "reduced");

    expect(readRegionSettings(inner.target)).toStrictEqual({
      contrast: "auto",
      density: "-1",
      direction: "ltr",
      locale: undefined,
      motion: "reduced",
      scheme: "dark",
      theme: undefined,
    });
  });

  it("reads region attributes written on any ancestor, not only region roots", () => {
    const outer = createElement();
    const inner = createElement(outer);

    outer.attributes.set("data-ui-m3e-contrast", "high");
    inner.attributes.set("data-ui-m3e-contrast", "medium");

    expect(readRegionSettings(inner.target).contrast).toBe("medium");
    expect(readRegionSettings(outer.target).contrast).toBe("high");
  });

  it("ignores attribute values outside the contract", () => {
    const outer = createElement();
    const inner = createElement(outer);

    inner.attributes.set("data-ui-m3e-scheme", "neon");
    outer.attributes.set("data-ui-m3e-scheme", "dark");

    expect(readRegionSettings(inner.target).scheme).toBe("dark");
  });

  it("ignores empty and invalid theme attributes", () => {
    const element = createElement();

    element.attributes.set("data-ui-m3e-theme", "   ");

    expect(readRegionSettings(element.target).theme).toBeUndefined();

    element.attributes.set("data-ui-m3e-theme", "brand");

    expect(readRegionSettings(element.target).theme).toBe("brand");
  });
});

describe("direction and locale", () => {
  it("resolves direction from the nearest explicit dir attribute", () => {
    const outer = createElement();
    const inner = createElement(outer);

    outer.target.setAttribute("dir", "rtl");

    expect(resolveRegionDirection(inner.target)).toBe("rtl");
    expect(readRegionSettings(inner.target).direction).toBe("rtl");

    inner.target.setAttribute("dir", "ltr");

    expect(resolveRegionDirection(inner.target)).toBe("ltr");
  });

  it("reads uppercase dir values as their lowercase form", () => {
    const outer = createElement();
    const inner = createElement(outer);

    outer.target.setAttribute("dir", "RTL");

    expect(resolveRegionDirection(inner.target)).toBe("rtl");

    inner.target.setAttribute("dir", "LTR");

    expect(resolveRegionDirection(inner.target)).toBe("ltr");
  });

  it("treats dir auto as absent and keeps walking", () => {
    const outer = createElement();
    const inner = createElement(outer);

    outer.target.setAttribute("dir", "rtl");
    inner.target.setAttribute("dir", "auto");

    expect(resolveRegionDirection(inner.target)).toBe("rtl");
  });

  it("resolves locale from the nearest non-empty lang attribute", () => {
    const outer = createElement();
    const inner = createElement(outer);

    expect(resolveRegionLocale(inner.target)).toBeUndefined();

    outer.target.setAttribute("lang", "en-US");

    expect(resolveRegionLocale(inner.target)).toBe("en-US");
    expect(readRegionSettings(inner.target).locale).toBe("en-US");

    inner.target.setAttribute("lang", "fr-CA");

    expect(resolveRegionLocale(inner.target)).toBe("fr-CA");

    inner.target.setAttribute("lang", "");

    expect(resolveRegionLocale(inner.target)).toBe("en-US");
  });

  it("canonicalizes locale tags and ignores invalid ones", () => {
    const outer = createElement();
    const inner = createElement(outer);

    outer.target.setAttribute("lang", "en_us");

    expect(resolveRegionLocale(inner.target)).toBe("en-US");

    inner.target.setAttribute("lang", "not a locale");

    expect(resolveRegionLocale(inner.target)).toBe("en-US");
  });
});

describe("region application", () => {
  it("writes the full effective set on the target", () => {
    const element = createElement();

    applyRegionSettings(element.target, {
      override: { scheme: "dark", density: "-2" },
    });

    expect(attributeMap(element)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-2",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "dark",
    });
  });

  it("inherits the effective settings of ancestor regions", () => {
    const outer = createElement();
    const inner = createElement(outer);

    applyRegionSettings(outer.target, { override: { scheme: "dark" } });
    applyRegionSettings(inner.target, { override: { density: "-3" } });

    expect(attributeMap(inner)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-3",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "dark",
    });
  });

  it("applies the saved choice through ordinary html, body, and app ancestors", () => {
    const html = createElement();
    const body = createElement(html);
    const app = createElement(body);
    const region = createElement(app);

    applyRegionSettings(region.target, {
      saved: { density: "-2", scheme: "dark" },
    });

    expect(attributeMap(region)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-2",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "dark",
    });
  });

  it("keeps explicit ancestor attributes above the saved choice", () => {
    const html = createElement();
    const body = createElement(html);
    const app = createElement(body);
    const region = createElement(app);

    body.attributes.set("data-ui-m3e-scheme", "light");
    applyRegionSettings(region.target, {
      saved: { density: "-2", scheme: "dark" },
    });

    expect(attributeMap(region)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-2",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "light",
    });
  });

  it("removes the theme attribute when resolution has no theme", () => {
    const element = createElement();

    applyRegionSettings(element.target, { override: { theme: "brand" } });

    expect(element.attributes.get("data-ui-m3e-theme")).toBe("brand");

    applyRegionSettings(element.target, {});

    expect(element.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });

  it("marks only a repeated inherited theme while preserving the full effective set", () => {
    const outer = createElement();
    const inner = createElement(outer);

    applyRegionSettings(outer.target, { override: { theme: "brand" } });
    applyRegionSettings(inner.target, { override: { density: "-1" } });

    expect(attributeMap(inner)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "-1",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "auto",
      "data-ui-m3e-theme": "brand",
      "data-ui-m3e-theme-inherited": "true",
    });

    applyRegionSettings(inner.target, {
      override: { density: "-1", theme: "baseline" },
    });

    expect(inner.attributes.has("data-ui-m3e-theme-inherited")).toBeFalsy();
    expect(inner.attributes.get("data-ui-m3e-theme")).toBe("baseline");
  });

  it("returns the resolved settings", () => {
    const element = createElement();

    expect(
      applyRegionSettings(element.target, { override: { scheme: "dark" } })
        .scheme
    ).toBe("dark");
  });
});

describe("region binding", () => {
  it("applies saved choices from preferences and follows their changes", () => {
    const element = createElement();
    const preferences = createRegionSettingsPreferences({
      density: {},
      scheme: {},
    });
    const scheme = requireValue(preferences.scheme);
    const density = requireValue(preferences.density);
    const binding = bindRegionSettings(element.target, { preferences });

    expect(element.attributes.get("data-ui-m3e-scheme")).toBe("auto");

    scheme.set("dark");

    expect(element.attributes.get("data-ui-m3e-scheme")).toBe("dark");
    expect(element.attributes.get("data-ui-m3e-density")).toBe("0");

    density.set("-2");

    expect(element.attributes.get("data-ui-m3e-density")).toBe("-2");

    binding.unbind();
    scheme.set("light");

    expect(element.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("keeps the override above the saved choice as both change", () => {
    const element = createElement();
    const preferences = createRegionSettingsPreferences({ scheme: {} });

    bindRegionSettings(element.target, {
      override: { scheme: "light" },
      preferences,
    });
    requireValue(preferences.scheme).set("dark");

    expect(element.attributes.get("data-ui-m3e-scheme")).toBe("light");
  });

  it("validates a saved theme against the preference values", () => {
    const element = createElement();
    const preferences = createRegionSettingsPreferences({
      theme: { defaultValue: "baseline", values: ["baseline", "brand"] },
    });

    bindRegionSettings(element.target, { preferences });
    requireValue(preferences.theme).set("brand");

    expect(element.attributes.get("data-ui-m3e-theme")).toBe("brand");
  });

  it("omits the theme attribute until a choice exists when no default is configured", () => {
    const element = createElement();
    const preferences = createRegionSettingsPreferences({
      theme: { values: ["brand"] },
    });
    const theme = requireValue(preferences.theme);

    expect(theme.initialState.value).toBeUndefined();
    expect(theme.get().value).toBeUndefined();

    bindRegionSettings(element.target, { preferences });

    expect(element.attributes.has("data-ui-m3e-theme")).toBeFalsy();

    theme.set("brand");

    expect(element.attributes.get("data-ui-m3e-theme")).toBe("brand");

    theme.set(undefined);

    expect(element.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });

  it("delegates omission storage callbacks to receiver-backed implementations", () => {
    const storage = new ReceiverBackedStorage("brand");
    const preferences = createRegionSettingsPreferences({
      theme: { storage, values: ["brand"] },
    });
    const theme = requireValue(preferences.theme);
    const seen: (string | undefined)[] = [];
    const initialValue = theme.initialState.value;
    const lazyValue = theme.get().value;
    const unsubscribe = theme.subscribe((state) => {
      seen.push(state.value);
    });
    const restoredValue = theme.get().value;
    const firstClear = theme.set(undefined);
    const clearedValue = theme.get().value;
    const storageAfterClear = storage.get();
    const rewrite = theme.set("brand");
    const rewrittenValue = theme.get().value;
    const secondClear = theme.set(undefined);

    unsubscribe();

    expect({
      available: theme.storage?.available(),
      clearedValue,
      firstClear,
      initialValue,
      lazyValue,
      restoredValue,
      rewrite,
      rewrittenValue,
      script: theme.storage?.script({
        attribute: theme.attribute,
        values: theme.values,
      }),
      secondClear,
      seen,
      storageAfterClear,
    }).toStrictEqual({
      available: true,
      clearedValue: undefined,
      firstClear: true,
      initialValue: undefined,
      lazyValue: "brand",
      restoredValue: "brand",
      rewrite: true,
      rewrittenValue: "brand",
      script: "receiver:data-ui-m3e-theme",
      secondClear: true,
      seen: ["brand", undefined, "brand", undefined],
      storageAfterClear: null,
    });
  });

  it("never writes the omission sentinel to storage when clearing a choice", () => {
    const { operations, storage } = createRecordingStorage();
    const preferences = createRegionSettingsPreferences({
      theme: { storage, values: ["brand"] },
    });
    const theme = requireValue(preferences.theme);

    expect(theme.set("brand")).toBeTruthy();
    expect(theme.set(undefined)).toBeTruthy();
    expect(theme.get().value).toBeUndefined();
    expect(operations).toStrictEqual([
      ["set", "brand"],
      ["remove", null],
    ]);
  });

  it("keeps a reentrant replacement selected while clearing persisted and synchronized", () => {
    const { first, second } = createSynchronizedStorages();
    const preferences = createRegionSettingsPreferences({
      theme: { storage: first, values: ["brand", "replacement"] },
    });
    const peerPreferences = createRegionSettingsPreferences({
      theme: { storage: second, values: ["brand", "replacement"] },
    });
    const theme = requireValue(preferences.theme);
    const peerTheme = requireValue(peerPreferences.theme);
    let replacementAttempted = false;

    peerTheme.subscribe(() => {});
    theme.subscribe((state) => {
      if (state.value === undefined && !replacementAttempted) {
        replacementAttempted = true;
        theme.set("replacement");
      }
    });

    expect(theme.set("brand")).toBeTruthy();
    expect(theme.set(undefined)).toBeTruthy();
    expect({
      peer: peerTheme.get().value,
      replacementAttempted,
      storage: first.get(),
      value: theme.get().value,
    }).toStrictEqual({
      peer: "replacement",
      replacementAttempted: true,
      storage: "replacement",
      value: "replacement",
    });
  });

  it("keeps chained replacements synchronized across peers and later clears", () => {
    const { first, second } = createSynchronizedStorages();
    const preferences = createRegionSettingsPreferences({
      theme: { storage: first, values: ["brand", "second", "third"] },
    });
    const peerPreferences = createRegionSettingsPreferences({
      theme: { storage: second, values: ["brand", "second", "third"] },
    });
    const theme = requireValue(preferences.theme);
    const peerTheme = requireValue(peerPreferences.theme);
    const replacements = ["second", "third"];
    const firstRegion = createElement();
    const secondRegion = createElement();

    bindRegionSettings(firstRegion.target, { preferences });
    bindRegionSettings(secondRegion.target, { preferences: peerPreferences });
    peerTheme.subscribe((state) => {
      if (state.value === undefined && replacements.length > 0) {
        peerTheme.set(replacements.shift());
      }
    });
    theme.set("brand");

    const collect = () => ({
      peer: peerTheme.get().value,
      region: firstRegion.attributes.get("data-ui-m3e-theme"),
      storage: first.get(),
      value: theme.get().value,
    });

    const firstClear = theme.set(undefined);
    const afterFirst = collect();
    const secondClear = theme.set(undefined);
    const afterSecond = collect();
    const thirdClear = theme.set(undefined);
    const afterThird = collect();
    const clears = [firstClear, secondClear, thirdClear];
    const snapshots = [afterFirst, afterSecond, afterThird];

    expect(clears).toStrictEqual([true, true, true]);
    expect(snapshots).toStrictEqual([
      { peer: "second", region: "second", storage: "second", value: "second" },
      { peer: "third", region: "third", storage: "third", value: "third" },
      { peer: undefined, region: undefined, storage: null, value: undefined },
    ]);
  });

  it("returns true for an ordinary subscribed clear", () => {
    const { first } = createSynchronizedStorages();
    const preferences = createRegionSettingsPreferences({
      theme: { storage: first, values: ["brand"] },
    });
    const theme = requireValue(preferences.theme);

    theme.subscribe(() => {});
    theme.set("brand");

    expect(theme.set(undefined)).toBeTruthy();
    expect(theme.get().value).toBeUndefined();
    expect(first.get()).toBeNull();
  });

  it("rejects setting the omission sentinel directly", () => {
    const { operations, storage } = createRecordingStorage();
    const preferences = createRegionSettingsPreferences({
      theme: { storage, values: ["brand"] },
    });
    const theme = requireValue(preferences.theme);

    // The sentinel can never be a Theme name, so setting it directly is
    // rejected rather than accepted or persisted.
    expect(theme.set(" ")).toBeFalsy();
    expect(theme.get().value).toBeUndefined();
    expect(operations).toStrictEqual([]);
  });

  it("keeps the region theme attribute absent on a fresh load without a default", () => {
    const element = createElement();
    const preferences = createRegionSettingsPreferences({
      theme: { values: ["brand"] },
    });

    bindRegionSettings(element.target, { preferences });

    expect(readRegionSettings(element.target).theme).toBeUndefined();
  });

  it("propagates ancestor resolution changes to nested bindings", () => {
    const outer = createElement();
    const inner = createElement(outer);
    const preferences = createRegionSettingsPreferences({ scheme: {} });
    const outerBinding = bindRegionSettings(outer.target, {
      override: { scheme: "light" },
      preferences,
    });

    bindRegionSettings(inner.target, { preferences });

    expect(attributeMap(inner)).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "0",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "light",
    });

    requireValue(preferences.scheme).set("dark");

    expect(inner.attributes.get("data-ui-m3e-scheme")).toBe("light");

    outerBinding.update(undefined);

    expect(outer.attributes.get("data-ui-m3e-scheme")).toBe("dark");
    expect(inner.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("converges nested regions regardless of binding order", () => {
    const outer = createElement();
    const inner = createElement(outer);

    bindRegionSettings(inner.target, {});
    bindRegionSettings(outer.target, { override: { scheme: "dark" } });

    expect(inner.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("refreshes after unmanaged ancestor changes", () => {
    const outer = createElement();
    const inner = createElement(outer);
    const binding = bindRegionSettings(inner.target, {});

    expect(inner.attributes.get("data-ui-m3e-scheme")).toBe("auto");

    outer.attributes.set("data-ui-m3e-scheme", "dark");
    binding.refresh();

    expect(inner.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("supports imperative re-application outside bindings", () => {
    const outer = createElement();
    const inner = createElement(outer);

    bindRegionSettings(inner.target, {});
    applyRegionSettings(outer.target, { override: { motion: "reduced" } });

    expect(inner.attributes.get("data-ui-m3e-motion")).toBe("reduced");
  });
});
