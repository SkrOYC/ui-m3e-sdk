/// <reference types="node" />

import vm from "node:vm";

import {
  createRegionSettingsPreferences,
  prepareRegionAttributes,
  prepareSavedChoiceScript,
  regionAttributes,
} from "@ui-m3e-sdk/core/settings";
import { createCookieStorage, createLocalStorage } from "@ui-sdk/core";
import { describe, expect, it } from "vitest";

interface FakeScriptTarget {
  readonly attributes: Map<string, string>;
  readonly removeAttribute: (name: string) => void;
  readonly setAttribute: (name: string, value: string) => void;
}

const createScriptTarget = (): FakeScriptTarget => {
  const attributes = new Map<string, string>();

  return {
    attributes,
    removeAttribute: (name: string): void => {
      attributes.delete(name);
    },
    setAttribute: (name: string, value: string): void => {
      attributes.set(name, value);
    },
  };
};

interface ScriptSandbox {
  readonly documentElement: FakeScriptTarget;
  readonly region: FakeScriptTarget;
}

const storageArea = (values: Readonly<Record<string, string>>) => ({
  getItem: (key: string): string | null => values[key] ?? null,
});

// The generated script must run with nothing but the globals a browser
// parser provides: executing it here with only those globals proves the
// inline script is self-contained and synchronous, so it finishes before
// the parser reaches the region's remaining content and before first paint.
const runInlineScript = (
  script: string,
  seeds: {
    readonly cookie?: string;
    readonly local?: Readonly<Record<string, string>>;
    readonly session?: Readonly<Record<string, string>>;
  } = {}
): ScriptSandbox => {
  const region = createScriptTarget();
  const documentElement = createScriptTarget();
  const sandbox = {
    document: {
      cookie: seeds.cookie ?? "",
      currentScript: { parentElement: region },
      documentElement,
    },
    localStorage: storageArea(seeds.local ?? {}),
    sessionStorage: storageArea(seeds.session ?? {}),
    window: {},
  };

  vm.runInNewContext(script, sandbox);

  return { documentElement, region };
};

const requireScript = (script: string | undefined): string => {
  if (script === undefined) {
    throw new Error("expected a script");
  }

  return script;
};

describe("saved choice script preparation", () => {
  it("returns undefined when no preference exists or every dimension is excluded", () => {
    expect(prepareSavedChoiceScript({})).toBeUndefined();
    expect(
      prepareSavedChoiceScript(
        createRegionSettingsPreferences({
          density: {},
          scheme: {},
          theme: { defaultValue: "baseline", values: ["baseline", "brand"] },
        }),
        { excluding: ["theme", "scheme", "density"] }
      )
    ).toBeUndefined();
  });

  it("embeds the contract attributes, values, and defaults in a self-executing script", () => {
    const script = requireScript(
      prepareSavedChoiceScript(
        createRegionSettingsPreferences({
          density: { storage: createLocalStorage("m3e-test-density") },
          scheme: { storage: createLocalStorage("m3e-test-scheme") },
          theme: {
            defaultValue: "baseline",
            storage: createLocalStorage("m3e-test-theme"),
            values: ["baseline", "brand"],
          },
        })
      )
    );

    expect({
      contractAttributes:
        script.includes("data-ui-m3e-scheme") &&
        script.includes("data-ui-m3e-density") &&
        script.includes("data-ui-m3e-theme"),
      externalReferences:
        script.includes("import") || script.includes("require"),
      selfExecuting: script.startsWith("(function("),
      storageKeys: script.includes("m3e-test-scheme"),
    }).toStrictEqual({
      contractAttributes: true,
      externalReferences: false,
      selfExecuting: true,
      storageKeys: true,
    });
  });

  it("excludes dimensions the region or its ancestors override", () => {
    const script = requireScript(
      prepareSavedChoiceScript(
        createRegionSettingsPreferences({
          density: {},
          scheme: {},
        }),
        { excluding: ["scheme"] }
      )
    );

    expect(script).not.toContain("data-ui-m3e-scheme");
    expect(script).toContain("data-ui-m3e-density");
  });
});

describe("inline script execution", () => {
  it("applies the saved choice on the surrounding element", () => {
    const preferences = createRegionSettingsPreferences({
      scheme: { storage: createLocalStorage("m3e-test-scheme") },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script, {
      local: { "m3e-test-scheme": "dark" },
    });

    expect(region.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("writes the default when nothing is saved, matching the static render", () => {
    const preferences = createRegionSettingsPreferences({
      density: { storage: createLocalStorage("m3e-test-density") },
      scheme: { storage: createLocalStorage("m3e-test-scheme") },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script);

    expect(region.attributes.get("data-ui-m3e-scheme")).toBe("auto");
    expect(region.attributes.get("data-ui-m3e-density")).toBe("0");
  });

  it("never writes a value outside the contract", () => {
    const preferences = createRegionSettingsPreferences({
      scheme: { storage: createLocalStorage("m3e-test-scheme") },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script, {
      local: { "m3e-test-scheme": "neon" },
    });

    expect(region.attributes.get("data-ui-m3e-scheme")).toBe("auto");
  });

  it("ignores a saved theme the application no longer provides", () => {
    const preferences = createRegionSettingsPreferences({
      theme: {
        defaultValue: "baseline",
        storage: createLocalStorage("m3e-test-theme"),
        values: ["baseline", "brand"],
      },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const provided = runInlineScript(script, {
      local: { "m3e-test-theme": "brand" },
    });
    const removed = runInlineScript(script, {
      local: { "m3e-test-theme": "removed-brand" },
    });

    expect(provided.region.attributes.get("data-ui-m3e-theme")).toBe("brand");
    expect(removed.region.attributes.get("data-ui-m3e-theme")).toBe("baseline");
  });

  it("reads cookie storage when area storage is absent", () => {
    const preferences = createRegionSettingsPreferences({
      scheme: { storage: createCookieStorage("m3e-test-scheme") },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script, {
      cookie: "m3e-test-scheme=dark",
    });

    expect(region.attributes.get("data-ui-m3e-scheme")).toBe("dark");
  });

  it("writes global preferences on the document element instead", () => {
    const preferences = createRegionSettingsPreferences({
      scheme: { global: true, storage: createLocalStorage("m3e-test-scheme") },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { documentElement, region } = runInlineScript(script, {
      local: { "m3e-test-scheme": "dark" },
    });

    expect(documentElement.attributes.get("data-ui-m3e-scheme")).toBe("dark");
    expect(region.attributes.has("data-ui-m3e-scheme")).toBeFalsy();
  });
});

const omissionPreferences = () =>
  createRegionSettingsPreferences({
    theme: {
      storage: createLocalStorage("m3e-test-theme"),
      values: ["brand"],
    },
  });

describe("inline script execution without a default theme", () => {
  it("leaves the theme attribute absent when nothing is saved", () => {
    const script = requireScript(
      prepareSavedChoiceScript(omissionPreferences())
    );
    const { region } = runInlineScript(script);

    expect(region.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });

  it("writes the saved theme choice and nothing else", () => {
    const script = requireScript(
      prepareSavedChoiceScript(omissionPreferences())
    );
    const { region } = runInlineScript(script, {
      local: { "m3e-test-theme": "brand" },
    });

    expect(region.attributes.get("data-ui-m3e-theme")).toBe("brand");
  });

  it("removes the attribute when the saved value is no longer provided", () => {
    const script = requireScript(
      prepareSavedChoiceScript(omissionPreferences())
    );
    const { region } = runInlineScript(script, {
      local: { "m3e-test-theme": "removed-brand" },
    });

    expect(region.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });

  it("clears a stale theme attribute the server render left behind", () => {
    const script = requireScript(
      prepareSavedChoiceScript(omissionPreferences())
    );
    const region = createScriptTarget();
    const documentElement = createScriptTarget();
    region.attributes.set("data-ui-m3e-theme", "brand");

    vm.runInNewContext(script, {
      document: {
        cookie: "",
        currentScript: { parentElement: region },
        documentElement,
      },
      localStorage: storageArea({}),
      sessionStorage: storageArea({}),
      window: {},
    });

    expect(region.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });

  it("combines with the other dimensions in one self-executing script", () => {
    const preferences = createRegionSettingsPreferences({
      scheme: { storage: createLocalStorage("m3e-test-scheme") },
      theme: {
        storage: createLocalStorage("m3e-test-theme"),
        values: ["brand"],
      },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script, {
      local: { "m3e-test-scheme": "dark", "m3e-test-theme": "brand" },
    });

    expect(region.attributes.get("data-ui-m3e-scheme")).toBe("dark");
    expect(region.attributes.get("data-ui-m3e-theme")).toBe("brand");
  });

  it("reads a cookie-saved theme when area storage is absent", () => {
    const preferences = createRegionSettingsPreferences({
      theme: {
        storage: createCookieStorage("m3e-test-theme"),
        values: ["brand"],
      },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { region } = runInlineScript(script, {
      cookie: "m3e-test-theme=brand",
    });

    expect(region.attributes.get("data-ui-m3e-theme")).toBe("brand");
  });

  it("writes a global theme on the document element", () => {
    const preferences = createRegionSettingsPreferences({
      theme: {
        global: true,
        storage: createLocalStorage("m3e-test-theme"),
        values: ["brand"],
      },
    });
    const script = requireScript(prepareSavedChoiceScript(preferences));
    const { documentElement, region } = runInlineScript(script, {
      local: { "m3e-test-theme": "brand" },
    });

    expect(documentElement.attributes.get("data-ui-m3e-theme")).toBe("brand");
    expect(region.attributes.has("data-ui-m3e-theme")).toBeFalsy();
  });
});

describe("server render with a saved choice", () => {
  it("reflects a cookie-saved choice in the rendered attributes", () => {
    const storage = createCookieStorage("m3e-test-scheme", {
      cookie: "m3e-test-scheme=dark",
    });
    const preferences = createRegionSettingsPreferences({
      density: {},
      scheme: { storage },
    });

    expect(preferences.scheme?.initialState.value).toBe("dark");

    const attributes = prepareRegionAttributes({
      saved: {
        density: preferences.density?.initialState.value,
        scheme: preferences.scheme?.initialState.value,
      },
    });

    expect(attributes).toStrictEqual({
      "data-ui-m3e-contrast": "auto",
      "data-ui-m3e-density": "0",
      "data-ui-m3e-motion": "auto",
      "data-ui-m3e-scheme": "dark",
    });
  });

  it("ignores a cookie value outside the contract during server render", () => {
    const storage = createCookieStorage("m3e-test-scheme", {
      cookie: "m3e-test-scheme=neon",
    });
    const preferences = createRegionSettingsPreferences({
      scheme: { storage },
    });

    expect(preferences.scheme?.initialState.value).toBe("auto");
  });

  it("omits the theme attribute on the server until a choice exists", () => {
    const storage = createCookieStorage("m3e-test-theme", { cookie: "" });
    const preferences = createRegionSettingsPreferences({
      theme: { storage, values: ["brand"] },
    });

    expect(preferences.theme?.initialState.value).toBeUndefined();

    const attributes = prepareRegionAttributes({
      providedThemes: preferences.theme?.values,
      saved: { theme: preferences.theme?.initialState.value },
    });

    expect("data-ui-m3e-theme" in attributes).toBeFalsy();
  });

  it("reflects a cookie-saved theme on the server without a default", () => {
    const storage = createCookieStorage("m3e-test-theme", {
      cookie: "m3e-test-theme=brand",
    });
    const preferences = createRegionSettingsPreferences({
      theme: { storage, values: ["brand"] },
    });

    expect(preferences.theme?.initialState.value).toBe("brand");

    const attributes = prepareRegionAttributes({
      providedThemes: preferences.theme?.values,
      saved: { theme: preferences.theme?.initialState.value },
    });

    expect(attributes[regionAttributes.theme]).toBe("brand");
  });

  it("keeps the application override above the cookie-saved choice", () => {
    const storage = createCookieStorage("m3e-test-scheme", {
      cookie: "m3e-test-scheme=dark",
    });
    const preferences = createRegionSettingsPreferences({
      scheme: { storage },
    });
    const attributes = prepareRegionAttributes({
      override: { scheme: "light" },
      saved: { scheme: preferences.scheme?.initialState.value },
    });

    expect(attributes[regionAttributes.scheme]).toBe("light");
  });
});
