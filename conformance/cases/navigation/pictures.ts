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
import type { Locator, Page } from "@playwright/test";
import { widthRanges } from "@ui-m3e-sdk/core/settings";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { assertMatchesPicture } from "../../pictures/compare.js";
import { headline, triggerLabel } from "../dialog/shared.js";
import { labels } from "../loading-indicator/shared.js";
import { menuLabel } from "../menu/shared.js";
import { destinations, navigationLabel } from "./shared.js";

const medium = widthRanges[1].minWidth;
const expanded = widthRanges[2].minWidth;

export const pictureCases = {
  navigation: [
    { name: "bar", width: medium - 1 },
    { name: "rail", width: medium },
    { name: "expressive-expanded-rail", width: expanded },
  ],
  menu: [{ name: "file-actions-expressive", width: 640 }],
  dialog: [{ name: "share-project", width: 640 }],
  "loading-indicator": [
    { name: "uncontained-resting-soft-burst", width: 640 },
    { name: "contained-resting-soft-burst", width: 640 },
    { colorScheme: "light", name: "large-light", width: 960 },
    { colorScheme: "dark", name: "large-dark", width: 960 },
  ],
} as const;

type Family = keyof typeof pictureCases;
type PictureCase = (typeof pictureCases)[Family][number];

const fixtureAttribute = (family: Family): string =>
  family === "loading-indicator"
    ? "data-loading-fixture"
    : `data-${family}-fixture`;

const waitForFonts = async (page: Page): Promise<void> => {
  await page.addStyleTag({ url: "/cases/navigation/picture-fixture.css" });
  const weights = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('400 16px "Fixture Roboto"'),
      document.fonts.load('500 16px "Fixture Roboto"'),
    ]);
    await document.fonts.ready;
    return faces.map((entries) =>
      entries.map(({ weight, status }) => [weight, status])
    );
  });
  expect(weights).toEqual([[["400", "loaded"]], [["500", "loaded"]]]);
};

const assertBounds = async (locator: Locator): Promise<void> => {
  await expect(locator).toBeInViewport({ ratio: 1 });
  expect(
    await locator.evaluate(
      (element) =>
        element.scrollWidth > element.clientWidth ||
        element.scrollHeight > element.clientHeight
    )
  ).toBe(false);
};

const assertFonts = async (text: Locator): Promise<void> => {
  const fonts = await text.evaluateAll((elements) =>
    elements.map((element) =>
      getComputedStyle(element).fontFamily.replaceAll('"', "")
    )
  );
  expect(fonts.length).toBeGreaterThan(0);
  expect([...new Set(fonts)]).toEqual(["Fixture Roboto"]);
};

export const baselineDirectory = (family: Family, browser: string): URL =>
  new URL(`../${family}/baselines/${browser}/`, import.meta.url);

export const capturePicture = async (
  page: Page,
  framework: Framework,
  family: Family,
  pictureCase: PictureCase
): Promise<Buffer> => {
  const { name, width } = pictureCase;
  const largeLoadingIndicator =
    family === "loading-indicator" && "colorScheme" in pictureCase;
  const height = largeLoadingIndicator ? 900 : 420;
  await page.setViewportSize({ width, height });
  await page.emulateMedia({
    colorScheme: largeLoadingIndicator ? pictureCase.colorScheme : "light",
    forcedColors: "none",
    reducedMotion: "reduce",
  });
  const composition = largeLoadingIndicator ? "?compositions" : "";
  await page.goto(`/cases/${family}/${framework}${composition}`);
  await expect(page.locator(`[${fixtureAttribute(family)}]`)).toHaveAttribute(
    "data-ready",
    ""
  );
  await waitForFonts(page);
  await page.mouse.move(width - 1, height - 1);

  if (family === "navigation") {
    const navigation = page.getByRole("navigation", { name: navigationLabel });
    const icons = navigation.locator('[data-ui-m3e="navigation-icon"]');
    expect(
      await icons.evaluateAll((elements) =>
        elements.map((element) =>
          element instanceof HTMLElement
            ? element.dataset.uiM3eSymbol
            : undefined
        )
      )
    ).toEqual(destinations.map(({ icon }) => icon));
    await assertFonts(navigation.getByRole("button"));
    await assertBounds(navigation);
    return await navigation.screenshot({
      animations: "disabled",
      scale: "css",
    });
  }

  if (family === "loading-indicator") {
    if (largeLoadingIndicator) {
      const pair = page.locator('[data-loading-size="240"]');
      await assertBounds(pair);
      return await pair.screenshot({ animations: "disabled", scale: "css" });
    }
    const contained = name === "contained-resting-soft-burst";
    const indicator = page.getByRole("progressbar", {
      name: contained ? labels.contained : labels.uncontained,
    });
    const contour = indicator.locator(
      '[data-ui-m3e="loading-indicator-shape"]'
    );
    await expect(indicator).toHaveAttribute(
      "data-ui-m3e-contained",
      String(contained)
    );
    await expect(contour).not.toHaveCSS("clip-path", "none");
    await assertBounds(indicator);
    return await indicator.screenshot({ animations: "disabled", scale: "css" });
  }

  if (family === "dialog") {
    await page.addStyleTag({ url: "/cases/menu/overlay-picture.css" });
  }
  const outside = page.locator("#outside");
  await assertFonts(outside);
  await assertBounds(outside);

  if (family === "menu") {
    const trigger = page.getByRole("button", { name: menuLabel });
    await trigger.click();
    await page.mouse.move(width - 1, 419);
    const popup = page.getByRole("menu", { name: menuLabel });
    const rename = popup.getByRole("menuitem", { name: "Rename" });
    const leading = rename.locator('[data-ui-m3e="menu-leading-icon"]');
    const trailing = rename.locator('[data-ui-m3e="menu-trailing-icon"]');
    const archive = popup
      .getByRole("menuitem", { name: "Archive" })
      .locator('[data-ui-m3e="menu-leading-icon"]');
    await expect(leading).toHaveAttribute("data-ui-m3e-symbol", "edit");
    await expect(trailing).toHaveAttribute(
      "data-ui-m3e-symbol",
      "arrow_forward"
    );
    await expect(archive).toHaveAttribute("data-ui-m3e-symbol", "archive");
    await Promise.all(
      [leading, trailing, archive].map(async (icon) => {
        await expect(icon).toHaveAttribute("aria-hidden", "true");
        await expect(icon.locator("svg path")).toBeVisible();
      })
    );
    await assertFonts(trigger.or(popup.locator('[data-ui-m3e="menu-label"]')));
    await assertBounds(trigger);
    await assertBounds(popup);
  } else {
    const trigger = page.getByRole("button", { name: triggerLabel });
    await assertFonts(trigger);
    await assertBounds(trigger);
    await trigger.click();
    await page.mouse.move(width - 1, 419);
    const dialog = page.getByRole("dialog", { name: headline });
    await assertFonts(
      dialog.locator(
        '[data-ui-m3e="dialog-headline"], [data-ui-m3e="dialog-body"], [data-ui-m3e="dialog-action"]'
      )
    );
    await assertBounds(dialog);
  }

  return await page.screenshot({ animations: "disabled", scale: "css" });
};

export const registerPictureTests = (family: Family): void => {
  for (const pictureCase of pictureCases[family]) {
    for (const framework of frameworks) {
      test(`${framework} ${family} ${pictureCase.name} matches the Svelte picture`, async ({
        page,
      }, testInfo) => {
        const actual = await capturePicture(
          page,
          framework,
          family,
          pictureCase
        );
        await assertMatchesPicture(
          actual,
          new URL(
            `${pictureCase.name}.png`,
            baselineDirectory(family, testInfo.project.name)
          )
        );
      });
    }
  }
};
