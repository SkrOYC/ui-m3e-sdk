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
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { closeLabel, navigationLabel, openLabel } from "./shared.js";
import type { NavigationScenario } from "./shared.js";

const part = (name: string): string => `[data-ui-m3e="navigation-${name}"]`;

const visit = async (
  page: Page,
  framework: Framework,
  scenario: NavigationScenario,
  width: number,
  direction = "ltr"
): Promise<Locator> => {
  await page.setViewportSize({ height: 560, width });
  await page.goto(
    `/cases/navigation/${framework}?scenario=${scenario}&dir=${direction}`
  );
  await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  return page.getByRole("navigation", { name: navigationLabel });
};

const dimensions = async (locator: Locator) =>
  await locator.evaluate((element) => {
    const { width, height, x, y } = element.getBoundingClientRect();
    return { height, width, x, y };
  });

for (const framework of frameworks) {
  test(`${framework} expands a narrow rail at a fixed width beside independently scrolling content`, async ({
    page,
  }) => {
    const nav = await visit(page, framework, "standard", 740);
    const toggle = nav.getByRole("button", { name: "Toggle rail" });
    const home = nav.getByRole("button", { name: "Home" });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    const favorites = nav.getByRole("button", { name: "Favorites" });
    const content = page.locator("[data-main-content]");

    await expect(nav).toHaveCSS("width", "80px");
    await expect(home.locator(part("active-icon"))).toBeVisible();
    await expect(home.locator(part("icon"))).toBeHidden();
    await expect(search.locator(part("badge"))).toHaveText("3");
    await expect(favorites).toHaveCount(0);
    const compose = nav.getByRole("button", { name: "Compose" });
    await expect(compose).toBeVisible();
    await expect(compose.getByText("Compose")).toBeHidden();

    const original = await dimensions(nav);
    await content.evaluate((element) => {
      element.scrollTop = 180;
    });
    await expect
      .poll(async () => await content.evaluate((element) => element.scrollTop))
      .toBe(180);
    const scrolled = await dimensions(nav);
    expect(scrolled.y).toBe(original.y);

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toBeFocused();
    await expect(nav).toHaveCSS("width", "220px");
    await expect(nav.getByText("More destinations")).toBeVisible();
    await expect(compose.getByText("Compose")).toBeVisible();
    await expect(home).toHaveCSS("width", "220px");
    await expect(home.locator(part("indicator"))).toHaveCSS("height", "56px");
    const indicator = await dimensions(home.locator(part("indicator")));
    expect(indicator.width).toBeGreaterThan(56);
    expect(indicator.width).toBeLessThan(220);
    const hitArea = await dimensions(home);
    expect(indicator.x - hitArea.x).toBe(20);
    await search.click({
      position: { x: hitArea.width - 10, y: hitArea.height / 2 },
    });
    await expect(search).toHaveAttribute("aria-current", "page");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);

    await favorites.press("Enter");
    await expect(favorites).toHaveAttribute("aria-current", "page");
    await expect(content).toHaveAttribute("data-destination", "favorites");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);
    await toggle.press("Space");
    await expect(toggle).toBeFocused();
    await expect(nav).toHaveCSS("width", "80px");
    await expect(favorites).toHaveCount(0);
    await toggle.press("Space");
    await expect(favorites).toHaveAttribute("aria-current", "page");
    await expect(content).toHaveAttribute("data-destination", "favorites");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);
    await expect(home).not.toHaveAttribute("aria-current");
    expect(
      await page.evaluate(() => window.navigationFixture.keepsNodes())
    ).toBe(true);
  });

  test(`${framework} centers horizontal destinations at medium widths and preserves the selected button across layouts`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const nav = await visit(page, framework, "medium", 599);
    const content = page.locator("[data-main-content]");
    await content.evaluate((element) => {
      element.scrollTop = 120;
    });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    await search.press("Space");

    for (const [width, direction, indicatorHeight] of [
      [599, "row", "32px"],
      [600, "row", "40px"],
      [839, "row", "40px"],
      [840, "column", "56px"],
      [600, "row", "40px"],
    ] as const) {
      await page.setViewportSize({ height: 560, width });
      await expect(search).toBeFocused();
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(nav).toHaveCSS("flex-direction", direction);
      expect(await content.evaluate((element) => element.scrollTop)).toBe(120);
      const bounds = await dimensions(nav);
      expect(direction === "row" ? bounds.y + bounds.height : bounds.y).toBe(
        direction === "row" ? 560 : 0
      );
      await expect(search.locator(part("indicator"))).toHaveCSS(
        "height",
        indicatorHeight
      );
      if (indicatorHeight === "40px") {
        const home = await dimensions(
          nav.getByRole("button", { name: "Home" })
        );
        const saved = await dimensions(
          nav.getByRole("button", { name: "Saved" })
        );
        expect(Math.abs(home.x - (width - saved.x - saved.width))).toBeLessThan(
          1
        );
        expect(
          Math.abs(saved.x + saved.width - home.x - width * 0.6)
        ).toBeLessThan(2);
      }
    }
  });

  test(`${framework} opens a hidden rail at desktop and compact widths with logical free corners and modal focus`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const [width, direction, panelWidth] of [
      [1024, "ltr", 220],
      [320, "rtl", 220],
      [240, "ltr", 192],
      [240, "rtl", 192],
    ] as const) {
      const nav = await visit(page, framework, "modal", width, direction);
      const opener = page.getByRole("button", { name: openLabel });
      const dialog = page.getByRole("dialog", { name: "Destinations" });
      const close = page.getByRole("button", { name: closeLabel });
      await expect(nav).toHaveCount(0);
      await opener.press("Enter");
      await expect(dialog).toBeVisible();
      await dialog.evaluate((element) => {
        element.style.setProperty(
          "--md-navigation-rail-expanded-modal-container-color",
          "rgb(12, 34, 56)"
        );
      });
      await dialog.locator("[data-navigation-fixture]").evaluate((element) => {
        element.style.display = "block";
      });
      await expect(dialog).toHaveCSS("background-color", "rgb(12, 34, 56)");
      await expect(nav).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(nav).toHaveCSS("transition-property", "none");
      await expect
        .poll(
          async () =>
            await dialog.evaluate(
              (element) => getComputedStyle(element, "::backdrop").opacity
            )
        )
        .toBe("0.32");
      await expect(close).toBeFocused();
      expect(
        await dialog.evaluate((element) => element.matches(":modal"))
      ).toBe(true);
      await page.locator("[data-main-content] button").last().focus();
      await expect(close).toBeFocused();
      await expect(dialog).toHaveCSS(
        direction === "rtl"
          ? "border-top-left-radius"
          : "border-top-right-radius",
        "16px"
      );
      await expect(dialog).toHaveCSS(
        direction === "rtl"
          ? "border-top-right-radius"
          : "border-top-left-radius",
        "0px"
      );
      await expect(
        nav.getByRole("button", { name: "Home" }).locator(part("indicator"))
      ).toHaveCSS("width", `${panelWidth}px`);
      const bounds = await dimensions(dialog);
      expect(bounds.width).toBe(panelWidth);
      const navBounds = await dimensions(nav);
      expect(navBounds.width).toBe(panelWidth);
      expect(navBounds.height).toBe(560);
      expect(direction === "rtl" ? bounds.x + bounds.width : bounds.x).toBe(
        direction === "rtl" ? width : 0
      );
      const search = nav.getByRole("button", { name: "Search, 3 new results" });
      await search.click({
        position: { x: direction === "rtl" ? 10 : panelWidth - 10, y: 28 },
      });
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(page.locator("[data-main-content]")).toHaveAttribute(
        "data-destination",
        "search"
      );
      const favorites = nav.getByRole("button", { name: "Favorites" });
      await favorites.press("Enter");
      await expect(favorites).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
      await opener.press("Enter");
      await expect(favorites).toHaveAttribute("aria-current", "page");
      await page.mouse.click(direction === "rtl" ? 10 : width - 10, 200);
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
  });

  test(`${framework} uses the nearest reduced-motion region for rail width and indicator entry`, async ({
    page,
  }) => {
    const nav = await visit(page, framework, "standard", 740);
    const toggle = nav.getByRole("button", { name: "Toggle rail" });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    await expect(nav).not.toHaveCSS("transition-duration", "0s");
    await nav.evaluate((element) => {
      element.dataset.uiM3eMotion = "reduced";
    });
    await toggle.press("Enter");
    await expect(nav).toHaveCSS("width", "220px");
    await expect(nav).toHaveCSS("transition-duration", "0s");
    await search.press("Enter");
    await expect(search).toHaveAttribute("aria-current", "page");
    expect(
      await search
        .locator(part("indicator"))
        .evaluate(
          (element) => getComputedStyle(element, "::after").animationDuration
        )
    ).toBe("0s");
  });
}
