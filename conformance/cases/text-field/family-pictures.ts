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

import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import type { Framework } from "../../fixtures/shared.js";

export const densityLevels = ["0", "-1", "-2", "-3"] as const;

export const families = [
  { name: "text-field", ready: "#fields" },
  { name: "switch", ready: "[data-switch-fixture]" },
  { name: "card", ready: "[data-card-fixture]" },
] as const;

export type Family = (typeof families)[number];

interface PictureCase {
  readonly name: string;
  readonly family: Family;
  readonly query?: string;
}

const [textField, switchFamily, card] = families;

export const familyPictures: readonly PictureCase[] = [
  ...densityLevels.map((density) => ({
    name: `expressive-density-${density.replace("-", "minus-")}`,
    family: textField,
    query: `?density=${density}`,
  })),
  { name: "densities-and-optional-icons", family: switchFamily },
  { name: "expressive-deterministic-composition", family: card },
];

export const pictureBaseline = (
  { name, family }: PictureCase,
  project: string
): URL =>
  new URL(
    `../${family.name}/baselines/${project}/${name}.png`,
    import.meta.url
  );

export const openFamily = async (
  page: Page,
  family: Family,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(
    `/cases/${family.name}/${framework}${query}`
  );
  expect(response?.ok()).toBe(true);
  await expect(page.locator(family.ready)).toHaveAttribute("data-ready", "");
};

export const captureFamilyPicture = async (
  page: Page,
  framework: Framework,
  { family, query }: PictureCase
): Promise<Buffer> => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await openFamily(page, family, framework, query);
  await page.addStyleTag({ url: "/fixtures/pilot-pictures.css" });
  await page.addStyleTag({
    content: 'body, main button { font-family: "Pilot Roboto"; }',
  });

  const picture = page.locator("main");
  const fonts = await picture.evaluate(async (element) => {
    const weights = await Promise.all([
      document.fonts.load('400 16px "Pilot Roboto"'),
      document.fonts.load('500 16px "Pilot Roboto"'),
    ]);
    await document.fonts.ready;
    return {
      weights: weights.map((faces) => faces.map((face) => face.weight)),
      text: [
        ...element.querySelectorAll<HTMLElement>(
          'button, [data-ui-m3e="text-field-input"], [data-ui-m3e="text-field-label"], [data-ui-m3e="text-field-supporting-text"], [data-ui-m3e="text-field-count"], [data-ui-m3e="switch-selected-icon"], [data-ui-m3e="switch-unselected-icon"], [data-ui-m3e="card"]'
        ),
      ].map((part) => ({
        part: part.dataset.uiM3e ?? part.localName,
        font: getComputedStyle(part).fontFamily.replaceAll('"', ""),
      })),
    };
  });
  expect(fonts.weights).toEqual([["400"], ["500"]]);
  expect(fonts.text.length).toBeGreaterThan(0);
  expect(fonts.text.filter(({ font }) => font !== "Pilot Roboto")).toEqual([]);

  const bounds = await picture.evaluate((element) => ({
    height: Math.max(
      window.innerHeight,
      Math.ceil(element.getBoundingClientRect().bottom)
    ),
    width: window.innerWidth,
    overflows:
      element.scrollWidth > element.clientWidth ||
      element.scrollHeight > element.clientHeight,
  }));
  expect(bounds.overflows).toBe(false);
  await page.setViewportSize({ width: bounds.width, height: bounds.height });
  await expect(picture).toBeInViewport({ ratio: 1 });
  return await picture.screenshot({ animations: "disabled", scale: "css" });
};
