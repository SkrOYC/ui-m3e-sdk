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

import { frameworks } from "../../fixtures/shared.js";
import {
  expectForcedColors,
  marker,
  registerCommonGates,
  visit,
} from "../navigation/gates.js";
import { examples, labels } from "./shared.js";

const family = {
  name: "loading-indicator",
  fixture: "[data-loading-fixture]",
} as const;
const progress = marker("loading-indicator");
const contour = marker("loading-indicator-shape");

registerCommonGates(family);

for (const framework of frameworks) {
  test(`${framework} Loading Indicator retains names, exact read-only progress and visible contours in forced colors`, async ({
    page,
  }) => {
    await page.emulateMedia({
      forcedColors: "active",
      reducedMotion: "reduce",
    });
    await visit(page, family, framework);
    const entries = await page.evaluate(() =>
      window.loadingIndicatorFixture.agent.snapshot()
    );
    expect(
      entries.map(({ label, actions, value }) => ({ label, actions, value }))
    ).toEqual(
      examples.map(({ label, value }) => ({
        label,
        actions: [],
        value: value ?? null,
      }))
    );
    const indicators = page.getByRole("progressbar");
    await expect(indicators).toHaveCount(4);
    await expect(indicators.nth(0)).toHaveAccessibleName(labels.uncontained);
    await expect(indicators.nth(0)).not.toHaveAttribute("aria-valuenow");
    await expect(indicators.nth(1)).toHaveAccessibleName(labels.contained);
    await expect(indicators.nth(1)).not.toHaveAttribute("aria-valuenow");
    await expect(indicators.nth(2)).toHaveAccessibleName(labels.determinate);
    await expect(indicators.nth(2)).toHaveAttribute("aria-valuemin", "0");
    await expect(indicators.nth(2)).toHaveAttribute("aria-valuemax", "1");
    await expect(indicators.nth(2)).toHaveAttribute("aria-valuenow", "0.42");
    await expect(indicators.nth(3)).toHaveAccessibleName("Uploading photos");
    await expect(indicators.nth(3)).toHaveAttribute("aria-valuemin", "0");
    await expect(indicators.nth(3)).toHaveAttribute("aria-valuemax", "1");
    await expect(indicators.nth(3)).toHaveAttribute("aria-valuenow", "0.76");
    await expect(indicators.first().locator(contour)).toHaveCSS("opacity", "1");
    await expectForcedColors(page, [
      {
        selector: `${progress}[data-ui-m3e-contained="true"]`,
        property: "outline-color",
        value: "CanvasText",
      },
      {
        selector: `${progress}[data-ui-m3e-contained="true"] ${contour}`,
        property: "background-color",
        value: "CanvasText",
      },
      {
        selector: `${progress}[data-ui-m3e-contained="false"] ${contour}`,
        property: "background-color",
        value: "CanvasText",
      },
    ]);
  });
}
