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

/* oxlint-disable no-await-in-loop */

import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { placements, sizeLabel, sizes } from "./shared.js";

const shapeOf = (indicator: Locator): Locator =>
  indicator.locator('[data-ui-m3e="loading-indicator-shape"]');

const boundsOf = async (item: Locator) => {
  const bounds = await item.boundingBox();
  if (bounds === null) {
    throw new Error("Missing Loading Indicator composition bounds.");
  }
  return {
    ...bounds,
    centerX: bounds.x + bounds.width / 2,
    centerY: bounds.y + bounds.height / 2,
  };
};

const linearChannel = (value: number): number => {
  const srgb = value / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

const luminance = ([red = 0, green = 0, blue = 0]: number[]): number =>
  0.2126 * linearChannel(red) +
  0.7152 * linearChannel(green) +
  0.0722 * linearChannel(blue);

const contrastOf = async (
  indicator: Locator,
  options: { contained: boolean; backdrop: string }
) => {
  const result = await shapeOf(indicator).evaluate(
    (shape, { contained, backdrop }) => {
      const root = shape.parentElement;
      const context = document.createElement("canvas").getContext("2d");
      const backingElement = document.querySelector(backdrop);
      if (root === null || context === null || backingElement === null) {
        throw new Error("Missing Loading Indicator color measurement target.");
      }

      const sample = (color: string): number[] => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };

      const probe = document.createElement("span");
      root.append(probe);
      const token = (role: string): string => {
        probe.style.color = `var(--md-sys-color-${role})`;
        return getComputedStyle(probe).color;
      };

      const glyph = sample(getComputedStyle(shape).backgroundColor);
      const fill = sample(getComputedStyle(root).backgroundColor);
      const expectedGlyph = sample(
        token(contained ? "on-primary-container" : "primary")
      );
      const expectedFill = sample(
        contained ? token("primary-container") : "transparent"
      );
      const backing = contained
        ? fill
        : sample(getComputedStyle(backingElement).backgroundColor);
      probe.remove();

      return { backing, expectedFill, expectedGlyph, fill, glyph };
    },
    options
  );
  const colors = [luminance(result.glyph), luminance(result.backing)];
  const contrast = (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
  return { ...result, contrast };
};

for (const framework of frameworks) {
  const path = `/cases/loading-indicator/${framework}?compositions`;

  for (const colorScheme of ["light", "dark"] as const) {
    test(`${framework} preserves scale, color, and contrast in ${colorScheme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      const fixture = page.locator("[data-loading-compositions]");
      await expect(fixture).toHaveAttribute("data-ready", "");
      const equivalence = await page.evaluate(() => ({
        sameParts: window.loadingIndicatorFixture.keepsNodes(),
        failures: window.loadingIndicatorFixture.equivalence().failures,
      }));
      expect(equivalence).toEqual({ sameParts: true, failures: [] });

      for (const size of sizes) {
        for (const contained of [false, true]) {
          const indicator = page.getByRole("progressbar", {
            exact: true,
            name: sizeLabel(size, contained),
          });
          const root = await boundsOf(indicator);
          const shape = await boundsOf(shapeOf(indicator));
          expect([root.width, root.height]).toEqual([size, size]);
          expect([shape.width, shape.height]).toEqual([
            (size * 38) / 48,
            (size * 38) / 48,
          ]);
          expect([shape.centerX, shape.centerY]).toEqual([
            root.centerX,
            root.centerY,
          ]);
          await expect(indicator).not.toHaveAttribute("aria-valuenow");
          const colors = await contrastOf(indicator, {
            backdrop: "[data-loading-compositions]",
            contained,
          });
          expect(colors.glyph).toEqual(colors.expectedGlyph);
          expect(colors.fill).toEqual(colors.expectedFill);
          expect(colors.contrast).toBeGreaterThanOrEqual(3);
        }
      }

      for (const [name, placement] of Object.entries(placements)) {
        const indicator = page.getByRole("progressbar", {
          name: placement.label,
        });
        await expect(indicator).not.toHaveAttribute("aria-valuenow");
        const colors = await contrastOf(indicator, {
          backdrop:
            name === "tab"
              ? '[data-loading-placement="tab"] a'
              : `[data-loading-placement="${name}"]`,
          contained: "contained" in placement && placement.contained,
        });
        expect(colors.glyph).toEqual(colors.expectedGlyph);
        expect(colors.fill).toEqual(colors.expectedFill);
        expect(colors.contrast).toBeGreaterThanOrEqual(3);
      }
    });
  }

  test(`${framework} embeds the indicator and centers it within content across width ranges`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${path}&dir=rtl`);
    await expect(page.locator("[data-loading-compositions]")).toHaveAttribute(
      "data-ready",
      ""
    );

    const action = page.getByRole("button", { name: "Scan device" });
    await expect(action).toBeDisabled();
    await expect(action).toHaveAttribute("aria-busy", "true");
    const actionBounds = await boundsOf(action);
    const actionIndicator = await boundsOf(
      page.getByRole("progressbar", {
        name: placements.action.label,
      })
    );
    expect(actionIndicator.width).toBe(24);
    expect([actionIndicator.centerX, actionIndicator.centerY]).toEqual([
      actionBounds.centerX,
      actionBounds.centerY,
    ]);
    expect(actionIndicator.width).toBeLessThan(actionBounds.width);

    const tabLink = page.getByRole("link", { name: "Library" });
    await tabLink.scrollIntoViewIfNeeded();
    const tab = await boundsOf(tabLink);
    const tabIndicator = await boundsOf(
      page.getByRole("progressbar", { name: placements.tab.label })
    );
    expect(tabIndicator.width).toBe(24);
    expect(tabIndicator.centerY).toBe(tab.centerY);
    expect(tabIndicator.x + tabIndicator.width).toBeLessThan(tab.x + tab.width);
    expect(tabIndicator.centerX).toBeGreaterThan(tab.centerX);
    await page.mouse.click(tabIndicator.centerX, tabIndicator.centerY);
    await expect(page).toHaveURL(/#library$/u);

    const overlay = page.getByRole("article");
    await expect(overlay).toHaveAttribute("aria-busy", "true");
    const overlayBounds = await boundsOf(overlay);
    const overlayIndicator = await boundsOf(
      page.getByRole("progressbar", { name: placements.overlay.label })
    );
    expect(overlayIndicator.width).toBe(48);
    expect([overlayIndicator.centerX, overlayIndicator.centerY]).toEqual([
      overlayBounds.centerX,
      overlayBounds.centerY,
    ]);

    for (const width of [360, 800, 2000]) {
      await page.setViewportSize({ width, height: 900 });
      const pane = await boundsOf(
        page.locator('[data-loading-placement="empty"]')
      );
      const indicator = await boundsOf(
        page.getByRole("progressbar", { name: placements.empty.label })
      );
      expect(indicator.width).toBe(Math.min(240, Math.max(48, width * 0.12)));
      expect([indicator.centerX, indicator.centerY]).toEqual([
        pane.centerX,
        pane.centerY,
      ]);
    }
  });
}
