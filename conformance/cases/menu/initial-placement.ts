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
import type { Locator, Page } from "@playwright/test";

import { menuLabel } from "./shared.js";

export const compactViewport = { width: 280, height: 280 };
export const placementMedia = {
  colorScheme: "light",
  forcedColors: "none",
  reducedMotion: "reduce",
} as const;

export const fixtureAt = (page: Page) => page.locator("[data-menu-fixture]");
export const popupAt = (page: Page) =>
  page.getByRole("menu", { name: menuLabel });
export const triggerAt = (page: Page) =>
  page.getByRole("button", { name: menuLabel });

export const boundsInViewport = async (
  locator: Locator,
  viewport: { width: number; height: number }
) => {
  await expect(locator).toBeInViewport({ ratio: 1 });
  const bounds = await locator.boundingBox();
  if (bounds === null) {
    throw new Error("Expected visible Menu bounds.");
  }
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  return bounds;
};

export const assertActionsReachable = async (
  page: Page,
  viewport: { width: number; height: number }
) => {
  const popup = popupAt(page);
  const before = await boundsInViewport(popup, viewport);
  const triggerBefore = await boundsInViewport(triggerAt(page), viewport);
  const actions = popup
    .getByRole("menuitem")
    .or(popup.getByRole("menuitemcheckbox"))
    .or(popup.getByRole("menuitemradio"));
  await expect(actions).toHaveCount(6);
  await page.mouse.move(
    before.x + before.width / 2,
    before.y + before.height / 2
  );
  await page.mouse.wheel(0, viewport.height);
  await expect(actions.last()).toBeInViewport({ ratio: 1 });
  /* oxlint-disable no-await-in-loop -- Each action uses the same scrollport and pointer. */
  for (const action of await actions.all()) {
    await action.scrollIntoViewIfNeeded();
    await expect(action).toBeInViewport({ ratio: 1 });
    await action.hover();
  }
  /* oxlint-enable no-await-in-loop */
  expect(await popup.boundingBox()).toEqual(before);
  expect(await triggerAt(page).boundingBox()).toEqual(triggerBefore);
};

// The same condition as the anchored block in menu.css.
export const supportsAnchoring = async (page: Page) =>
  await page.evaluate(() =>
    CSS.supports(
      "(inset-block-start: anchor(self-end)) and (anchor-scope: all)"
    )
  );
