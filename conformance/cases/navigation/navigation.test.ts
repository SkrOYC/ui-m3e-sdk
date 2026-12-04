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

// Each Width Range shares the same page and selected destination.
/* oxlint-disable no-await-in-loop */

import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { widthRangeForWidth, widthRanges } from "@ui-m3e-sdk/core/settings";
import { PNG } from "pngjs";

import { navigationDescription } from "../../../packages/core/src/descriptions/navigation/description.js";
import { frameworks } from "../../fixtures/shared.js";
import { navigationLabel } from "./shared.js";

const measuredWidths = { bar: "599px", rail: "96px", "expanded-rail": "220px" };
const [medium, expanded] = widthRanges.map(({ minWidth }) => minWidth).slice(1);
const samples = [medium - 1, medium, expanded - 1, expanded, medium - 1];
const navigationAt = (page: Page): Locator =>
  page.getByRole("navigation", { name: navigationLabel });

const expectForm = async (nav: Locator, width: number): Promise<void> => {
  const range = widthRangeForWidth(width);
  const form = navigationDescription.forms[range];
  const home = nav.getByRole("button", { name: "Home" });
  await expect(nav).toHaveAttribute(`data-ui-m3e-${range}-form`, form);
  await expect(nav).toHaveCSS(
    "flex-direction",
    form === "bar" ? "row" : "column"
  );
  await expect(nav).toHaveCSS("width", measuredWidths[form]);
  const icon = home.locator('[data-ui-m3e="navigation-icon"]');
  await expect(icon).toHaveAttribute("data-ui-m3e-symbol", "home");
  await expect(icon).toHaveCSS("width", "24px");
  await expect(home).toHaveCSS(
    "grid-template-areas",
    form === "expanded-rail" ? '"icon label ."' : '"icon" "label"'
  );
};

const selectAsAgent = async (page: Page, label: string) =>
  await page.evaluate(
    async ({ destinationName, componentName }) => {
      const { agent } = window.navigationFixture;
      const entry = agent
        .snapshot()
        .find((item) => item.label === componentName);
      const value = entry?.items?.find(
        (item) => item.label === destinationName
      )?.value;
      if (
        entry === undefined ||
        !entry.actions.includes("setValue") ||
        typeof value !== "string"
      ) {
        throw new Error(
          `Destination "${destinationName}" is missing from the navigation agent surface.`
        );
      }
      return await agent.act({
        steps: [{ ref: entry.ref, action: "setValue", args: [value] }],
      });
    },
    { destinationName: label, componentName: navigationLabel }
  );

for (const framework of frameworks) {
  test(`${framework} adapts at both Width Range boundaries and preserves the active destination and focus`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 800, width: samples[0] });
    await page.goto(`/cases/navigation/${framework}`);
    const nav = navigationAt(page);
    await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
      "data-ready",
      ""
    );

    const initial = await page.evaluate(() => ({
      equivalence: window.navigationFixture.equivalence(),
      keepsNodes: window.navigationFixture.keepsNodes(),
    }));
    expect(initial.equivalence.failures).toEqual([]);
    expect(initial.keepsNodes).toBe(true);

    const home = nav.getByRole("button", { name: "Home" });
    const search = nav.getByRole("button", { name: "Search" });
    await expect(home).toHaveAttribute("aria-current", "page");
    await home.focus();
    await page.keyboard.press("Tab");
    await expect(search).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(search).toHaveAttribute("aria-current", "page");

    for (const width of samples) {
      await page.setViewportSize({ height: 800, width });
      await expectForm(nav, width);
      await expect(search).toBeFocused();
      await expect(search).toHaveAttribute("aria-current", "page");
    }

    expect(
      await page.evaluate(() => window.navigationFixture.keepsNodes())
    ).toBe(true);
  });

  test(`${framework} exposes native activation and cancellable Agent Bridge actions in every form`, async ({
    page,
  }) => {
    const fixture = page.locator("[data-navigation-fixture]");
    await page.goto(`/cases/navigation/${framework}`);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const nav = navigationAt(page);
    const home = nav.getByRole("button", { name: "Home" });
    const search = nav.getByRole("button", { name: "Search" });
    const saved = nav.getByRole("button", { name: "Saved" });

    for (const width of [samples[0], medium, expanded]) {
      await page.setViewportSize({ height: 800, width });
      await expectForm(nav, width);

      await search.click();
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(fixture).toHaveAttribute("data-source", "mouse");
      await home.press("Space");
      await expect(home).toHaveAttribute("aria-current", "page");
      await expect(fixture).toHaveAttribute("data-source", "keyboard");
      await search.press("Enter");
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(fixture).toHaveAttribute("data-source", "keyboard");

      await page.evaluate(() => {
        window.navigationFixture.approve(false);
      });
      const refused = await selectAsAgent(page, "Saved");
      expect(refused.ok).toBe(false);
      await expect(search).toHaveAttribute("aria-current", "page");

      await page.evaluate(() => {
        window.navigationFixture.approve(true);
        window.navigationFixture.refuseChange(true);
      });
      await selectAsAgent(page, "Saved");
      await expect(fixture).toHaveAttribute("data-requested", "saved");
      await expect(fixture).toHaveAttribute("data-source", "agent");
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(saved).not.toHaveAttribute("aria-current", "page");

      await page.evaluate(() => {
        window.navigationFixture.refuseChange(false);
      });
      const allowed = await selectAsAgent(page, "Saved");
      expect(allowed.ok).toBe(true);
      await expect(saved).toHaveAttribute("aria-current", "page");
      await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    }
  });

  test(`${framework} renders stadium indicators and respects shape overrides`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/cases/navigation/${framework}`);
    const nav = navigationAt(page);
    await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
      "data-ready",
      ""
    );
    const home = nav.getByRole("button", { name: "Home" });
    const indicator = home.locator('[data-ui-m3e="navigation-indicator"]');

    for (const width of [samples[0], medium, expanded]) {
      await page.setViewportSize({ height: 800, width });
      const image = PNG.sync.read(await indicator.screenshot());
      const point = (x: number, y: number): number[] => {
        const offset = (y * image.width + x) * 4;
        return [...image.data.subarray(offset, offset + 3)];
      };
      const { height } = image;
      expect(
        point(Math.round(height * 0.31), Math.round(height * 0.1))
      ).toEqual(point(Math.round(height * 0.31), Math.round(height * 0.5)));
      await home.hover();
      await expect(indicator).toHaveCSS(
        "border-top-left-radius",
        await indicator.evaluate(
          (element) => getComputedStyle(element, "::before").borderTopLeftRadius
        )
      );

      await nav.evaluate((element) => {
        element.style.setProperty(
          "--md-navigation-bar-item-active-indicator-shape",
          "6px"
        );
        element.style.setProperty(
          "--md-navigation-rail-baseline-item-active-indicator-shape",
          "6px"
        );
      });
      await expect(indicator).toHaveCSS("border-top-left-radius", "6px");
      await nav.evaluate((element) => {
        element.style.removeProperty(
          "--md-navigation-bar-item-active-indicator-shape"
        );
        element.style.removeProperty(
          "--md-navigation-rail-baseline-item-active-indicator-shape"
        );
      });
    }
  });

  test.describe(`${framework} server HTML`, () => {
    test.use({ javaScriptEnabled: false });

    test("renders the correct navigation form before activation", async ({
      page,
    }) => {
      await page.setViewportSize({ height: 800, width: samples[0] });
      await page.goto(`/cases/navigation/${framework}`);
      const nav = navigationAt(page);
      await expect(nav.getByRole("button")).toHaveCount(3);
      await expect(nav.getByRole("button", { name: "Home" })).toHaveAttribute(
        "aria-current",
        "page"
      );

      for (const width of [samples[0], medium, expanded]) {
        await page.setViewportSize({ height: 800, width });
        await expectForm(nav, width);
      }
    });
  });
}
