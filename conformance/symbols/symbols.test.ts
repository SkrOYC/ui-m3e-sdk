/**
 * Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test as base } from "@playwright/test";
import type { Locator } from "@playwright/test";
import { materialSymbols } from "@ui-m3e-sdk/symbols";
import { PNG } from "pngjs";
import { build, preview } from "vite";

const root = fileURLToPath(new URL("app/", import.meta.url));
const subset = "/ui-m3e-symbols.woff2";
const favorite = '[data-ui-m3e-symbol="favorite"]';

const test = base.extend<object, { fixtureUrl: string }>({
  fixtureUrl: [
    async ({ browserName }, provide) => {
      const outDir = await mkdtemp(
        path.join(tmpdir(), `ui-m3e-conformance-symbols-${browserName}-`)
      );
      try {
        const config = {
          build: { emptyOutDir: false, outDir },
          configFile: false,
          root,
        } as const;
        await build({
          ...config,
          logLevel: "error",
          plugins: [materialSymbols()],
        });
        const server = await preview({
          ...config,
          preview: { host: "127.0.0.1", port: 0 },
        });
        try {
          const fixtureUrl = server.resolvedUrls?.local[0];
          if (fixtureUrl === undefined) {
            throw new Error("The built symbols fixture has no local URL.");
          }
          await provide(fixtureUrl);
        } finally {
          await server.close();
        }
      } finally {
        await rm(outDir, { recursive: true, force: true });
      }
    },
    { scope: "worker" },
  ],
});

test("keeps the fallback preload inside a fixed scrolling icon box", async ({
  fixtureUrl,
  page,
}) => {
  await page.goto(fixtureUrl);
  const dimensions = await page.evaluate(() => {
    const scroller = document.createElement("div");
    scroller.style.cssText =
      "display:flex;width:24px;height:24px;overflow:auto;font-size:24px";
    const icon = document.createElement("span");
    icon.dataset.uiM3eSymbol = "home";
    icon.setAttribute("aria-hidden", "true");
    scroller.append(icon);
    document.body.append(scroller);
    return [
      scroller.clientWidth,
      scroller.clientHeight,
      scroller.scrollWidth,
      scroller.scrollHeight,
    ];
  });
  expect(dimensions).toEqual([24, 24, 24, 24]);
});

const captureGlyph = async (symbol: Locator) =>
  PNG.sync.read(await symbol.screenshot()).data;

test("downloads only the small font subset for the used names", async ({
  fixtureUrl,
  page,
}) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font" && request.url().startsWith("http")) {
      fontRequests.push(request.url());
    }
  });

  const [response] = await Promise.all([
    page.waitForResponse((reply) => new URL(reply.url()).pathname === subset),
    page.goto(fixtureUrl),
  ]);
  await expect(
    page.getByRole("button", { name: "Save favorite" })
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  expect(response.ok()).toBe(true);
  const bytes = await response.body();
  expect(bytes.toString("ascii", 0, 4)).toBe("wOF2");
  expect(bytes.byteLength).toBeLessThan(4096);
  expect(fontRequests).toEqual([new URL(subset, fixtureUrl).href]);
});

test("interpolates and paints the Material Symbols fill axis", async ({
  fixtureUrl,
  page,
}) => {
  await page.goto(fixtureUrl);
  const symbol = page.locator("[data-fill-probe]");
  const outline = await captureGlyph(symbol);

  const transition = await symbol.evaluateHandle(async (element) => {
    if (!(element instanceof HTMLElement)) {
      throw new TypeError("The fill probe must be an HTML element.");
    }
    element.dataset.filled = "";
    const fill = element
      .getAnimations({ subtree: true })
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === "font-variation-settings"
      );
    if (fill === undefined) {
      throw new Error("The symbol did not start a font-variation transition.");
    }
    fill.pause();
    await fill.ready;
    return fill;
  });

  await transition.evaluate((fill) => {
    const duration = fill.effect?.getComputedTiming().activeDuration;
    if (typeof duration !== "number") {
      throw new TypeError(
        "The fill transition has no duration in milliseconds."
      );
    }
    fill.currentTime = duration / 2;
  });
  const midpointStyle = await symbol.evaluate(
    (element) => getComputedStyle(element, "::before").fontVariationSettings
  );
  expect(midpointStyle).toMatch(/^"FILL" 0\.5(?:,|$)/u);
  const midpoint = await captureGlyph(symbol);

  await transition.evaluate((fill) => {
    fill.finish();
  });
  const filled = await captureGlyph(symbol);

  await symbol.evaluate((element) => {
    if (!(element instanceof HTMLElement)) {
      throw new TypeError("The fill probe must be an HTML element.");
    }
    delete element.dataset.transition;
    element.style.setProperty("--ui-m3e-symbol-fill", "0.5");
  });
  const staticMidpoint = await captureGlyph(symbol);

  expect(midpoint.equals(outline)).toBe(false);
  expect(midpoint.equals(filled)).toBe(false);
  expect(outline.equals(filled)).toBe(false);
  expect(midpoint.equals(staticMidpoint)).toBe(true);
});

test("preserves the button name and the empty icon square when the font fails", async ({
  fixtureUrl,
  page,
}) => {
  await page.goto(fixtureUrl);
  const button = page.getByRole("button", {
    name: "Save favorite",
    exact: true,
  });
  const symbol = button.locator(favorite);
  const loaded = await symbol.boundingBox();
  const loadedGlyph = await captureGlyph(symbol);

  await page.route(`**${subset}`, async (route) => {
    await route.abort();
  });
  const [failed] = await Promise.all([
    page.waitForEvent("requestfailed", (request) =>
      request.url().endsWith(subset)
    ),
    page.reload(),
  ]);
  expect(failed.resourceType()).toBe("font");
  await expect(button).toHaveAccessibleName("Save favorite");
  expect(await symbol.boundingBox()).toEqual(loaded);
  expect(loaded).toMatchObject({ height: 24, width: 24 });

  const fallback = await captureGlyph(symbol);
  const blank = PNG.sync.read(
    await symbol.screenshot({
      style: `${favorite}::before { visibility: hidden; }`,
    })
  ).data;
  expect(loadedGlyph.equals(blank)).toBe(false);
  expect(fallback.equals(blank)).toBe(true);
});

test("preserves a custom SVG passed to the Icon Button icon position", async ({
  fixtureUrl,
  page,
}) => {
  await page.goto(fixtureUrl);
  const button = page.getByRole("button", {
    name: "Open project",
    exact: true,
  });
  const icon = button.locator('[data-ui-m3e="icon-button-icon"] > svg');
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute("viewBox", "0 0 24 24");
  await expect(icon).toHaveAttribute("width", "1em");
  await expect(icon).toHaveAttribute("height", "1em");
  await expect(icon).toHaveAttribute("fill", "currentColor");
  await expect(icon.locator("path")).toHaveAttribute("d", "M3 3h18v4H7v14H3z");
  await expect(button.locator("[data-ui-m3e-symbol]")).toHaveCount(0);
});
