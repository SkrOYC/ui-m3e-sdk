import { prepareRegionAttributes } from "@ui-m3e-sdk/core/settings";
import {
  applyTheme,
  baselineTheme,
  createTheme,
  markerAttributeName,
  prepareThemeCss,
} from "@ui-m3e-sdk/core/theme";
import { describe, expect, it } from "vitest";

const themedInput = () =>
  createTheme({
    components: { "--md-button-container-shape": "8px" },
    name: "brand theme",
    sourceColors: { primary: "#006874" },
    system: {
      "--md-sys-color-primary": "#123456",
      "--md-sys-shape-corner-small": "4px",
    },
  });

const createTarget = () => {
  const attributes = new Map<string, string>();
  const properties = new Map<string, string>();

  return {
    attributes,
    properties,
    target: {
      removeAttribute: (name: string): void => {
        attributes.delete(name);
      },
      setAttribute: (name: string, value: string): void => {
        attributes.set(name, value);
      },
      style: {
        removeProperty: (name: string): void => {
          properties.delete(name);
        },
        setProperty: (name: string, value: string): void => {
          properties.set(name, value);
        },
      },
    },
  };
};

describe("prepared theme CSS", () => {
  it("scopes every rule to the named theme region and uses light-dark values", () => {
    const css = prepareThemeCss(themedInput());

    expect({
      component: css.includes("--md-button-container-shape: 8px;"),
      pageWideSelector: /(?:^|\s)(?::root|html|body)\b/u.test(css),
      primary: css.includes(
        "--md-sys-color-primary: light-dark(#123456, #123456);"
      ),
      primaryDeclarationCount: (css.match(/--md-sys-color-primary:/gu) ?? [])
        .length,
      system: css.includes("--md-sys-shape-corner-small: 4px;"),
      themeSelector: css.includes('[data-ui-m3e-theme="brand theme"] {'),
    }).toStrictEqual({
      component: true,
      pageWideSelector: false,
      primary: true,
      primaryDeclarationCount: 4,
      system: true,
      themeSelector: true,
    });
  });

  it("never declares color-scheme, leaving scheme selection to the region cascade", () => {
    const css = prepareThemeCss(themedInput());

    expect(css).not.toContain("color-scheme");
    expect(css).not.toContain("data-ui-m3e-scheme");
  });

  it("prepares explicit contrast levels and automatic high contrast without page-wide selectors", () => {
    const theme = themedInput();
    const css = prepareThemeCss(theme);
    const highSecondary = `--md-sys-color-secondary: light-dark(${theme.colors.high.light.secondary}, ${theme.colors.high.dark.secondary});`;
    const mediumSecondary = `--md-sys-color-secondary: light-dark(${theme.colors.medium.light.secondary}, ${theme.colors.medium.dark.secondary});`;

    expect({
      automaticHighContrast: css.includes(
        '[data-ui-m3e-theme="brand theme"]:not([data-ui-m3e-contrast="standard"]):not([data-ui-m3e-contrast="medium"]):not([data-ui-m3e-contrast="high"])'
      ),
      balancedBraces:
        (css.match(/\{/gu) ?? []).length === (css.match(/\}/gu) ?? []).length,
      explicitHighContrast: css.includes(
        '[data-ui-m3e-theme="brand theme"][data-ui-m3e-contrast="high"]'
      ),
      explicitMediumContrast: css.includes(
        '[data-ui-m3e-theme="brand theme"][data-ui-m3e-contrast="medium"]'
      ),
      finalNewline: css.endsWith("\n"),
      highSecondaryCount: css.split(highSecondary).length - 1,
      media: css.includes("@media (prefers-contrast: more)"),
      mediumSecondaryCount: css.split(mediumSecondary).length - 1,
      rootSelector: css.includes(":root"),
    }).toStrictEqual({
      automaticHighContrast: true,
      balancedBraces: true,
      explicitHighContrast: true,
      explicitMediumContrast: true,
      finalNewline: true,
      highSecondaryCount: 2,
      media: true,
      mediumSecondaryCount: 1,
      rootSelector: false,
    });
  });

  it("applies automatic high contrast whether the contrast attribute is omitted or auto", () => {
    const mediaBlock =
      prepareThemeCss(themedInput()).split(
        "@media (prefers-contrast: more)"
      )[1] ?? "";
    const automaticSelector = /^\s*(?<selector>\S.*?) \{/mu.exec(mediaBlock)
      ?.groups?.selector;

    expect(automaticSelector).toBeDefined();

    const matches = (contrast: string | undefined): boolean => {
      if (automaticSelector === undefined) {
        return false;
      }

      const exclusions = [
        ...automaticSelector.matchAll(
          /:not\(\[data-ui-m3e-contrast="(?<level>\w+)"\]\)/gu
        ),
      ].map((match) => match.groups?.level);

      return (
        automaticSelector.startsWith('[data-ui-m3e-theme="brand theme"]') &&
        (contrast === undefined || !exclusions.includes(contrast))
      );
    };

    expect({
      auto: matches("auto"),
      high: matches("high"),
      medium: matches("medium"),
      omitted: matches(undefined),
      standard: matches("standard"),
    }).toStrictEqual({
      auto: true,
      high: false,
      medium: false,
      omitted: true,
      standard: false,
    });
  });
});

describe("runtime theme application", () => {
  it("writes the theme marker and values only to the target region", () => {
    const region = createTarget();
    const sibling = createTarget();

    applyTheme(region.target, themedInput());

    expect({
      colorScheme: region.properties.get("color-scheme"),
      component: region.properties.get("--md-button-container-shape"),
      marker: region.attributes.get("data-ui-m3e-theme"),
      primary: region.properties.get("--md-sys-color-primary"),
      propertyCount: region.properties.size,
      siblingAttributeCount: sibling.attributes.size,
      siblingPropertyCount: sibling.properties.size,
      system: region.properties.get("--md-sys-shape-corner-small"),
    }).toStrictEqual({
      colorScheme: undefined,
      component: "8px",
      marker: "brand theme",
      primary: "light-dark(#123456, #123456)",
      propertyCount: 50,
      siblingAttributeCount: 0,
      siblingPropertyCount: 0,
      system: "4px",
    });
  });

  it("marks runtime application as a genuine boundary rather than inherited repetition", () => {
    const region = createTarget();

    region.attributes.set("data-ui-m3e-theme-inherited", "true");
    applyTheme(region.target, themedInput());

    expect(region.attributes.get("data-ui-m3e-theme")).toBe("brand theme");
    expect(region.attributes.has("data-ui-m3e-theme-inherited")).toBeFalsy();
  });

  it("neutralizes a serialized inherited marker without requiring removeAttribute", () => {
    const region = createTarget();
    const target = {
      setAttribute: region.target.setAttribute,
      style: region.target.style,
    };

    for (const [name, value] of Object.entries(
      prepareRegionAttributes({ inherited: { theme: "outer" } })
    )) {
      if (value !== undefined) {
        target.setAttribute(markerAttributeName(name), value);
      }
    }

    expect(region.attributes.get("data-ui-m3e-theme-inherited")).toBe("true");

    applyTheme(target, baselineTheme);

    expect(region.attributes.get("data-ui-m3e-theme")).toBe("baseline");
    expect(region.attributes.get("data-ui-m3e-theme-inherited")).toBe("false");
  });

  it("uses the requested contrast level and removes stale owned values on reapplication", () => {
    const region = createTarget();
    const first = themedInput();
    const second = createTheme({
      name: "replacement",
      sourceColors: { primary: "#006874" },
    });

    applyTheme(region.target, first, { contrastLevel: "high" });
    const highValue = region.properties.get("--md-sys-color-secondary");
    applyTheme(region.target, second);

    expect(highValue).toBe(
      `light-dark(${first.colors.high.light.secondary}, ${first.colors.high.dark.secondary})`
    );
    expect(region.attributes.get("data-ui-m3e-theme")).toBe("replacement");
    expect(region.properties.has("--md-button-container-shape")).toBeFalsy();
    expect(region.properties.has("--md-sys-shape-corner-small")).toBeFalsy();
    expect(region.properties.size).toBe(48);
  });
});
