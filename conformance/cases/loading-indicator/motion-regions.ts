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

import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { labels } from "./shared.js";

const fade = "ui-m3e-loading-indicator-fade";
const morph = /ui-m3e-loading-indicator-morph/u;

const setMotion = async (
  region: Locator,
  motion: "full" | "reduced" | "auto"
): Promise<void> => {
  await region.evaluate((element, value) => {
    element.dataset.uiM3eMotion = value;
  }, motion);
};

const animationName = async (shape: Locator): Promise<string> =>
  await shape.evaluate((element) => getComputedStyle(element).animationName);

export const testMotionRegions = (requireNoScope: boolean): void => {
  for (const framework of frameworks) {
    test(`${framework} follows the nearest motion region and restores morphing`, async ({
      browser,
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(`/cases/loading-indicator/${framework}?motion=full`);

      const scopeRuleCount = await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync("@scope (body) { body { color: inherit; } }");
        return sheet.cssRules.length;
      });
      if (requireNoScope) {
        expect(scopeRuleCount).toBe(0);
      }

      const fixture = page.locator("[data-loading-fixture]");
      await expect(fixture).toHaveAttribute("data-ready", "");

      const shape = page
        .getByRole("progressbar", { name: labels.uncontained })
        .locator('[data-ui-m3e="loading-indicator-shape"]');

      await expect(shape).toHaveCSS("animation-name", morph);
      await setMotion(page.locator("body"), "reduced");
      await expect(shape).toHaveCSS("animation-name", fade);

      await fixture.evaluate((element) => {
        const region = document.createElement("div");
        region.dataset.uiM3eMotion = "full";
        element.before(region);
        region.append(element);
      });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(shape).toHaveCSS("animation-name", morph);

      await page.emulateMedia({ reducedMotion: "no-preference" });
      await setMotion(fixture, "full");
      const full = await animationName(shape);
      expect(full).toMatch(morph);
      await setMotion(fixture, "reduced");
      const reduced = await animationName(shape);
      expect(reduced).toBe(fade);
      await setMotion(fixture, "full");
      const restored = await animationName(shape);
      expect(restored).toMatch(morph);

      await setMotion(fixture, "auto");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(shape).toHaveCSS("animation-name", fade);
      await setMotion(fixture.locator(".."), "reduced");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(shape).toHaveCSS("animation-name", morph);

      await page.locator("[data-ui-m3e-motion]").evaluateAll((regions) => {
        for (const region of regions) {
          delete region.dataset.uiM3eMotion;
        }
      });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(shape).toHaveCSS("animation-name", fade);

      await testInfo.attach("motion-regions", {
        body: JSON.stringify({
          browserVersion: browser.version(),
          scopeRuleCount,
          full,
          reduced,
          restored,
        }),
        contentType: "application/json",
      });
    });
  }
};
