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

import { expect, test as base } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import {
  assertActionsReachable,
  compactViewport,
  fixtureAt,
  placementMedia,
  popupAt,
  supportsAnchoring,
} from "./initial-placement.js";

const test = base.extend({
  launchOptions: [
    async ({ launchOptions }, use, workerInfo) => {
      await use(
        workerInfo.project.name === "oldest-chromium"
          ? {
              ...launchOptions,
              args: [
                ...(launchOptions.args ?? []),
                "--disable-blink-features=CSSAnchorPositioning",
              ],
            }
          : launchOptions
      );
    },
    { scope: "worker" },
  ],
});

test.use({
  ...placementMedia,
  viewport: compactViewport,
  javaScriptEnabled: false,
});

test.beforeEach(({ browserName: _browserName }, testInfo) => {
  test.skip(
    testInfo.project.name !== "oldest-chromium",
    "Only Chromium 125 can disable anchor positioning at launch; Chromium 156 removed the CSSAnchorPositioning runtime flag."
  );
});

for (const framework of frameworks) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`${framework} initially open edge Menu without anchors in ${dir}`, async ({
      browser,
      page,
    }, testInfo) => {
      const version = browser.version();
      await testInfo.attach("Browser version", {
        body: version,
        contentType: "text/plain",
      });
      await page.goto(
        `/cases/menu/${framework}?case=edge&open=true&dir=${dir}`
      );
      expect(
        await page.evaluate(() => CSS.supports("anchor-name", "--a")),
        `Chromium ${version} must disable anchor positioning for this test to exercise the fallback.`
      ).toBe(false);
      expect(await supportsAnchoring(page)).toBe(false);
      await expect(fixtureAt(page)).not.toHaveAttribute("data-ready");
      await expect(popupAt(page)).not.toHaveAttribute("data-side");
      await assertActionsReachable(page, compactViewport);
    });
  }
}
