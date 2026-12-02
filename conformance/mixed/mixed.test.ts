import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test as base } from "@playwright/test";
import type { Page } from "@playwright/test";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { materialSymbols } from "@ui-m3e-sdk/symbols";
import { build, createServer, preview } from "vite";

import { destinations } from "./app/specimens.js";

const root = fileURLToPath(new URL("app/", import.meta.url));
const frameworks = ["react", "svelte", "web"] as const;
const componentExports = [
  "Button",
  "Card",
  "Dialog",
  "IconButton",
  "LoadingIndicator",
  "Menu",
  "Navigation",
  "Switch",
  "TextField",
];
const families = [
  "button",
  "icon-button",
  "card",
  "dialog",
  "loading-indicator",
  "menu",
  "navigation",
  "switch",
  "text-field",
] as const;
const stylesheet = "/ui-m3e-symbols.css";
const font = "/ui-m3e-symbols.woff2";

const prerender = async (html: string, cacheDir: string): Promise<string> => {
  const server = await createServer({
    cacheDir,
    configFile: false,
    mode: "production",
    optimizeDeps: { noDiscovery: true },
    plugins: [svelte()],
    root,
    server: { middlewareMode: true, ws: false },
    ssr: { noExternal: ["@ui-sdk/svelte", "@ui-m3e-sdk/svelte"] },
  });
  try {
    const renderer: unknown = await server.ssrLoadModule("/server.ts");
    if (
      typeof renderer !== "object" ||
      renderer === null ||
      !("renderMixedFixture" in renderer) ||
      typeof renderer.renderMixedFixture !== "function"
    ) {
      throw new TypeError("The mixed fixture server renderer is missing.");
    }
    const rendered: unknown = Reflect.apply(
      renderer.renderMixedFixture,
      undefined,
      [html]
    );
    if (typeof rendered !== "string") {
      throw new TypeError(
        "The mixed fixture server renderer must return HTML."
      );
    }
    return rendered;
  } finally {
    await server.close();
  }
};

const test = base.extend<object, { fixtureUrl: string }>({
  fixtureUrl: [
    async ({ browserName }, provide) => {
      const fixtureDir = await mkdtemp(
        path.join(tmpdir(), `ui-m3e-conformance-mixed-${browserName}-`)
      );
      const outDir = path.join(fixtureDir, "build");
      try {
        const config = {
          build: { emptyOutDir: false, outDir },
          configFile: false,
          root,
        } as const;
        await build({
          ...config,
          logLevel: "error",
          plugins: [
            svelte(),
            materialSymbols({ manual: destinations.map(({ icon }) => icon) }),
          ],
          resolve: { dedupe: ["@ui-sdk/core", "react", "react-dom", "svelte"] },
        });
        const index = path.join(outDir, "index.html");
        await writeFile(
          index,
          await prerender(
            await readFile(index, "utf-8"),
            path.join(fixtureDir, "vite-cache")
          )
        );
        const server = await preview({
          ...config,
          preview: { host: "127.0.0.1", port: 0 },
        });
        try {
          const fixtureUrl = server.resolvedUrls?.local[0];
          if (fixtureUrl === undefined) {
            throw new Error("The built mixed fixture has no local URL.");
          }
          await provide(fixtureUrl);
        } finally {
          await server.close();
        }
      } finally {
        await rm(fixtureDir, { recursive: true, force: true });
      }
    },
    { scope: "worker" },
  ],
});

const expectFamilies = async (page: Page): Promise<void> => {
  await Promise.all(
    frameworks.flatMap((framework) =>
      families.map(async (family) => {
        await expect(
          page.locator(`#${framework} [data-ui-m3e="${family}"]`)
        ).toHaveCount(1);
      })
    )
  );
};

test("renders every family in every framework with scripts disabled", async ({
  browser,
  fixtureUrl,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(fixtureUrl);
    await expectFamilies(page);
  } finally {
    await context.close();
  }
});

const checkInteractions = async (
  page: Page,
  framework: (typeof frameworks)[number]
): Promise<void> => {
  const section = page.locator(`#${framework}`);
  await expect(section).toHaveAttribute("data-ready", "");
  const button = section.getByRole("button", { name: "Pin project" });
  await button.press("Space");
  await expect(button).toHaveAttribute("aria-pressed", "true");

  const icon = section.getByRole("button", { name: "Add to favorites" });
  await icon.press("Space");
  await expect(icon).toHaveAttribute("aria-pressed", "true");

  const toggle = section.getByRole("switch", { name: "Notifications" });
  await toggle.press("Space");
  await expect(toggle).toBeChecked();

  const textField = section.getByRole("textbox", { name: "Project name" });
  await textField.fill("Conformance");
  await expect(textField).toHaveValue("Conformance");

  await expect(section.getByText("Project summary")).toBeVisible();
  await expect(
    section.getByRole("progressbar", { name: "Uploading" })
  ).toBeVisible();

  const dialogTrigger = section.getByRole("button", { name: "Share" });
  await dialogTrigger.press("Enter");
  const dialog = section.getByRole("dialog", { name: "Share project" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(dialogTrigger).toBeFocused();

  const menuTrigger = section.getByRole("button", {
    name: "Project actions",
  });
  await menuTrigger.press("ArrowDown");
  const copy = section.getByRole("menuitem", { name: "Copy" });
  await expect(copy).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menuTrigger).toBeFocused();

  const search = section.getByRole("button", { name: "Search" });
  await search.press("Enter");
  await expect(search).toHaveAttribute("aria-current", "page");

  const favorite = icon.locator('[data-ui-m3e-symbol="favorite"]');
  await expect(favorite).toHaveAttribute("aria-hidden", "true");
  const glyph = await favorite.evaluate(async (element) => {
    await document.fonts.ready;
    return getComputedStyle(element, "::before").content;
  });
  expect(glyph).not.toBe("none");
  expect(glyph).not.toBe("normal");
};

test("activates the mixed page with aggregate styles and an application symbol subset", async ({
  fixtureUrl,
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const [fontResponse, cssResponse] = await Promise.all([
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === font
    ),
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === stylesheet
    ),
    page.goto(fixtureUrl),
  ]);
  expect(fontResponse.ok()).toBe(true);
  const fontBytes = await fontResponse.body();
  expect(fontBytes.toString("ascii", 0, 4)).toBe("wOF2");
  expect(fontBytes.byteLength).toBeLessThan(4096);
  expect(cssResponse.ok()).toBe(true);
  const symbolRules = await cssResponse.text();
  const subsetNames = [
    ...symbolRules.matchAll(/data-ui-m3e-symbol="(?<symbol>[^"]+)"/gu),
  ]
    .map(({ groups }) => groups?.symbol)
    .filter((name) => name !== undefined);
  expect([...new Set(subsetNames)].toSorted()).toEqual([
    "favorite",
    "home",
    "search",
  ]);

  await expectFamilies(page);
  await expect(page.locator("#web")).toHaveAttribute(
    "data-isolated-switch",
    "true"
  );
  await expect(page.locator("#web")).toHaveAttribute("data-barrel", "true");
  const svelteSection = page.locator("#svelte");
  await expect(svelteSection).toHaveAttribute("data-ready", "");
  const exports = await svelteSection.getAttribute("data-exports");
  expect(exports?.split(" ")).toEqual(expect.arrayContaining(componentExports));
  for (const framework of frameworks) {
    // Each keyboard sequence moves focus in the same document.
    // oxlint-disable-next-line eslint/no-await-in-loop
    await checkInteractions(page, framework);
  }

  const componentRules = await page.evaluate(() =>
    [...document.styleSheets]
      .filter(({ href }) => href?.endsWith(".css") === true)
      .flatMap(({ cssRules }) => [...cssRules].map(({ cssText }) => cssText))
      .join("\n")
  );
  for (const family of families) {
    expect(componentRules).toContain(`[data-ui-m3e="${family}"]`);
  }

  const accessibility = await page.evaluate(
    async () => await window.checkMixedAccessibility()
  );
  expect(accessibility.failures).toEqual([]);
  expect(pageErrors).toEqual([]);
});
