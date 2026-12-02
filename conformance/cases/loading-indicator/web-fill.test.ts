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

test("bare loading indicator paints a single accessible shape", async ({
  page,
}) => {
  await page.goto("/cases/loading-indicator/web");
  await expect(page.locator("[data-loading-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const indicator = document.createElement("ui-m3e-loading-indicator");
    indicator.setAttribute("label", "Bare progress");
    indicator.setAttribute("contained", "");
    indicator.setAttribute("value", "0.42");
    document.body.append(indicator);
  });
  const indicator = page.getByRole("progressbar", { name: "Bare progress" });
  await expect(indicator).toHaveAttribute("aria-valuenow", "0.42");
  await expect(indicator).toHaveCSS("width", "48px");
  const shape = indicator.locator('[data-ui-m3e="loading-indicator-shape"]');
  await expect(shape).toHaveCount(1);
  await expect(shape).toHaveAttribute("aria-hidden", "true");
  await expect(shape).toHaveCSS("width", "38px");
});
