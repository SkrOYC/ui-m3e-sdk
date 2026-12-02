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
import { widthRanges } from "@ui-m3e-sdk/core/settings";

import { frameworks } from "../../fixtures/shared.js";
import {
  expectForcedColors,
  expectImmediateFeedback,
  expectRtl,
  expectTouch,
  marker,
  registerCommonGates,
  visit,
} from "./gates.js";

const family = {
  name: "navigation",
  fixture: "[data-navigation-fixture]",
} as const;
const nav = marker("navigation");
const destination = marker("navigation-item");
const selected = `${destination}[aria-current="page"]`;
const indicator = marker("navigation-indicator");
const icon = marker("navigation-icon");
const label = marker("navigation-label");
const [compact, medium, expanded] = [
  widthRanges[1].minWidth - 1,
  widthRanges[1].minWidth,
  widthRanges[2].minWidth,
];

registerCommonGates(family);

for (const framework of frameworks) {
  test(`${framework} Navigation mirrors the bar and expanded rail and receives touch in every form`, async ({
    page,
  }) => {
    await visit(page, family, framework, "?dir=rtl");
    for (const width of [compact, medium, expanded]) {
      await page.setViewportSize({ width, height: 800 });
      const items = page.locator(destination);
      await expect(items).toHaveCount(3);
      await expect(items.first()).toHaveCSS("direction", "rtl");
      if (width === compact) {
        await expectRtl(page, [
          [
            `${destination}:has(${icon}[data-ui-m3e-symbol="home"])`,
            `${destination}:has(${icon}[data-ui-m3e-symbol="bookmark"])`,
          ],
        ]);
      } else if (width === expanded) {
        await expectRtl(page, [
          [`${selected} ${icon}`, `${selected} ${label}`],
        ]);
      } else {
        const [first, last] = await Promise.all([
          items.first().boundingBox(),
          items.last().boundingBox(),
        ]);
        expect(first?.x).toBe(last?.x);
        expect(first?.y ?? Infinity).toBeLessThan(last?.y ?? -Infinity);
      }
      await expectTouch(page, destination, 3);
    }
  });

  test(`${framework} Navigation retains its selected indicator under forced colors and gives immediate reduced-motion feedback`, async ({
    page,
  }) => {
    await page.emulateMedia({
      forcedColors: "active",
      reducedMotion: "reduce",
    });
    await visit(page, family, framework);
    await expectForcedColors(page, [
      {
        selector: `${selected} ${indicator}`,
        property: "outline-color",
        value: "Highlight",
      },
    ]);
    const search = `${destination}:has(${icon}[data-ui-m3e-symbol="search"])`;
    await expectImmediateFeedback(page, [
      nav,
      search,
      search,
      "aria-current",
      "page",
    ]);
    await expect(page.locator(search)).toHaveAttribute("aria-current", "page");
    await expectForcedColors(page, [
      {
        selector: `${selected} ${indicator}`,
        property: "outline-color",
        value: "Highlight",
      },
    ]);
  });
}
