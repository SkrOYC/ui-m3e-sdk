import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { prepareRegionAttributes } from "@ui-m3e-sdk/core/settings";
import type { ResolveRegionSettingsInput } from "@ui-m3e-sdk/core/settings";
import {
  baselineTheme,
  createTheme,
  prepareThemeCss,
} from "@ui-m3e-sdk/core/theme";
import type {
  Theme,
  ThemeContrastLevel,
  ThemeScheme,
} from "@ui-m3e-sdk/core/theme";

const baseCss = fileURLToPath(
  import.meta.resolve("@ui-m3e-sdk/core/css/base.css")
);
const cardCss = fileURLToPath(
  import.meta.resolve("@ui-m3e-sdk/core/css/components/card.css")
);
const role = "primary-container";
const colorProperty = `--md-sys-color-${role}`;
const brandInput = {
  name: "workspace",
  sourceColors: { primary: "#006874" },
} as const;
const brand = createTheme({
  ...brandInput,
  components: {
    "--md-button-container-shape": "8px",
    "--md-filled-card-container-color": "var(--md-sys-color-primary-container)",
  },
});
const activatedBrand = createTheme({
  ...brandInput,
  components: { "--md-button-container-shape": "16px" },
});
const nested = createTheme({
  components: {
    "--md-button-container-shape": "24px",
    "--md-filled-card-container-color": "var(--md-sys-color-primary-container)",
  },
  name: "editor",
  sourceColors: { primary: "#8a3355" },
});
const runtimeOnly = createTheme({
  name: "runtime-only",
  sourceColors: { primary: "#644200" },
});
const rootSettings = {
  contrast: "auto",
  scheme: "dark",
  theme: brand.name,
} as const;
const settings = {
  root: rootSettings,
  medium: { contrast: "medium" },
  standard: { contrast: "standard" },
  automatic: { contrast: "auto" },
  nested: { contrast: "auto", scheme: "auto", theme: nested.name },
  standalone: { contrast: "high", scheme: "light", theme: runtimeOnly.name },
  inherited: { contrast: "medium" },
} as const;

const attrs = (input: ResolveRegionSettingsInput): string =>
  Object.entries(prepareRegionAttributes(input))
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");

const expectRegion = async (
  page: Page,
  id: string,
  {
    colors,
    scheme,
    shape = "",
    inline = false,
    inherited = null,
  }: {
    colors: Theme["colors"][ThemeContrastLevel];
    scheme: ThemeScheme;
    shape?: string;
    inline?: boolean;
    inherited?: "true" | null;
  }
): Promise<void> => {
  const { expected, ...state } = await page.locator(`#${id}`).evaluate(
    (element, { swatch, property }) => {
      const shapeProperty = "--md-button-container-shape";
      const style = getComputedStyle(element);
      const sample = document.createElement("span");
      sample.style.color = swatch;
      element.append(sample);
      const expectedColor = getComputedStyle(sample).color;
      sample.remove();
      return {
        color: style.color,
        expected: expectedColor,
        inherited: element.dataset.uiM3eThemeInherited ?? null,
        inlineColor: element.style.getPropertyValue(property),
        inlineScheme: element.style.getPropertyValue("color-scheme"),
        inlineShape: element.style.getPropertyValue(shapeProperty),
        resolvedColor: style.getPropertyValue(property).trim(),
        shape: style.getPropertyValue(shapeProperty).trim(),
      };
    },
    { swatch: colors[scheme][role], property: colorProperty }
  );
  const declaration = `light-dark(${colors.light[role]}, ${colors.dark[role]})`;
  expect(state).toEqual({
    color: expected,
    inherited,
    inlineColor: inline ? declaration : "",
    inlineScheme: "",
    inlineShape: inline ? shape : "",
    resolvedColor: declaration,
    shape,
  });
};

const expectCard = async (
  page: Page,
  id: string,
  color: string
): Promise<void> => {
  const actual = await page.locator(`#${id}`).evaluate((element, swatch) => {
    const sample = document.createElement("span");
    sample.style.color = swatch;
    element.append(sample);
    const expected = getComputedStyle(sample).color;
    sample.remove();
    return { background: getComputedStyle(element).backgroundColor, expected };
  }, color);
  expect(actual.background).toBe(actual.expected);
};

for (const deviceContrast of ["no-preference", "more"] as const) {
  test(`prepared and activated Theme regions compose with device contrast ${deviceContrast}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", contrast: deviceContrast });
    await page.route("**/theme-regions", async (route) => {
      await route.fulfill({
        contentType: "text/html",
        body: `<!doctype html>
<html lang="en">
<head>
  <link rel="stylesheet" href="/@fs${baseCss}" />
  <link rel="stylesheet" href="/@fs${cardCss}" />
  <style>
    ${prepareThemeCss(brand)}
    ${prepareThemeCss(nested)}
    section { color: var(${colorProperty}); }
  </style>
</head>
<body>
  <section id="root" ${attrs({ override: settings.root })}>
    <div id="root-card" data-ui-m3e="card"></div>
    <section id="medium" ${attrs({ inherited: rootSettings, override: settings.medium })}>
      <section id="standard" ${attrs({ inherited: { ...rootSettings, contrast: "medium" }, override: settings.standard })}>
        <div id="standard-card" data-ui-m3e="card"></div>
        <section id="automatic" ${attrs({ inherited: { ...rootSettings, contrast: "standard" }, override: settings.automatic })}><div id="automatic-card" data-ui-m3e="card"></div></section>
      </section>
      <section id="nested" ${attrs({ inherited: rootSettings, override: settings.nested })}><div id="nested-card" data-ui-m3e="card"></div></section>
    </section>
    <section id="bare" data-ui-m3e-contrast="high"></section>
  </section>
  <section id="standalone" data-ui-m3e-scheme="light" data-ui-m3e-contrast="high">
    <section id="inherited"></section>
  </section>
</body>
</html>`,
      });
    });
    await page.goto("/tests/theme-regions");

    const deviceLevel = deviceContrast === "more" ? "high" : "standard";
    const beforeRoot = {
      colors: brand.colors[deviceLevel],
      scheme: "dark",
      shape: "8px",
    } as const;

    const preparedDescendants = async (): Promise<void> => {
      await expectRegion(page, "medium", {
        colors: brand.colors.medium,
        scheme: "dark",
        shape: "8px",
        inherited: "true",
      });
      await expectRegion(page, "standard", {
        colors: brand.colors.standard,
        scheme: "dark",
        shape: "8px",
        inherited: "true",
      });
      await expectRegion(page, "automatic", {
        ...beforeRoot,
        shape: "8px",
        inherited: "true",
      });
      await expectRegion(page, "nested", {
        colors: nested.colors[deviceLevel],
        scheme: "light",
        shape: "24px",
      });
    };

    await expectRegion(page, "root", beforeRoot);
    await expectRegion(page, "bare", beforeRoot);
    await preparedDescendants();
    await expectCard(page, "root-card", brand.colors[deviceLevel].dark[role]);
    await expectCard(page, "standard-card", brand.colors.standard.dark[role]);
    await expectCard(
      page,
      "automatic-card",
      brand.colors[deviceLevel].dark[role]
    );
    await expectCard(
      page,
      "nested-card",
      nested.colors[deviceLevel].light[role]
    );
    const beforeRuntime = {
      colors: baselineTheme.colors.high,
      scheme: "light",
    } as const;
    await expectRegion(page, "standalone", beforeRuntime);
    await expectRegion(page, "inherited", beforeRuntime);

    await page.evaluate(
      async ({ overrides, themes }) => {
        const { activateThemeRegions } =
          await import("./theme-regions-client.js");
        activateThemeRegions(overrides, themes);
      },
      {
        overrides: settings,
        themes: {
          root: { theme: activatedBrand },
          standalone: {
            theme: runtimeOnly,
            options: { contrastLevel: settings.standalone.contrast },
          },
        },
      }
    );
    const standard = {
      colors: brand.colors.standard,
      scheme: "dark",
      shape: "16px",
    } as const;
    await expectRegion(page, "root", { ...standard, inline: true });
    await expectRegion(page, "bare", standard);
    await preparedDescendants();
    await expectCard(page, "root-card", brand.colors.standard.dark[role]);
    await expectCard(page, "standard-card", brand.colors.standard.dark[role]);
    await expectCard(
      page,
      "automatic-card",
      brand.colors[deviceLevel].dark[role]
    );
    await expectCard(
      page,
      "nested-card",
      nested.colors[deviceLevel].light[role]
    );

    const high = {
      colors: runtimeOnly.colors.high,
      scheme: "light",
    } as const;
    await expectRegion(page, "standalone", { ...high, inline: true });
    await expectRegion(page, "inherited", { ...high, inherited: "true" });
  });
}
