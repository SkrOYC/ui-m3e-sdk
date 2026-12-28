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
import type { Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import {
  expectForcedColors,
  expectImmediateFeedback,
  expectRtl,
  expectTouch,
  marker,
  registerCommonGates,
  visit,
} from "../navigation/gates.js";
import { headline, triggerLabel } from "./shared.js";

const trigger = marker("dialog-trigger");
const content = marker("dialog-content");
const actions = marker("dialog-action");
const backdrop = marker("dialog-backdrop");
const family = {
  name: "dialog",
  fixture: "[data-dialog-fixture]",
  open: trigger,
  ariaRoot: content,
} as const;

const settleDialog = async (page: Page) => {
  await expect
    .poll(
      async () =>
        await page.evaluate(() => {
          const panel = document.querySelector<HTMLElement>(
            '[data-ui-m3e="dialog-content"]'
          );
          if (panel === null) {
            throw new Error("Missing Dialog content.");
          }
          return {
            animations: panel
              .getAnimations({ subtree: true })
              .filter(
                (animation) =>
                  animation.pending || animation.playState === "running"
              ).length,
            starting: Object.hasOwn(panel.dataset, "startingStyle"),
          };
        })
    )
    .toEqual({ animations: 0, starting: false });
};

registerCommonGates(family);

for (const framework of frameworks) {
  test(`${framework} Dialog mirrors its action row and receives touch at every density`, async ({
    page,
  }) => {
    await visit(page, family, framework, "?dir=rtl");
    await expectTouch(page, trigger, 1);
    await page.getByRole("button", { name: triggerLabel }).click();
    const dialog = page.getByRole("dialog", { name: headline });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toHaveCSS("direction", "rtl");
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    const share = dialog.getByRole("button", { name: "Share" });
    await expect(cancel).toBeVisible();
    await expect(share).toBeVisible();
    await expectRtl(page, [
      [
        `${actions}:not([data-agent-confirm])`,
        `${actions}[data-agent-confirm]`,
      ],
    ]);
    await share.click({ trial: true });
    await settleDialog(page);
    await expectTouch(page, actions, 2);
  });

  test(`${framework} Dialog keeps its panel and actions perceivable in forced colors with fade-only opening`, async ({
    page,
  }) => {
    await page.emulateMedia({
      forcedColors: "active",
      reducedMotion: "reduce",
    });
    await visit(page, family, framework);
    await expectForcedColors(page, [
      { selector: trigger, property: "outline-color", value: "CanvasText" },
    ]);
    await expectImmediateFeedback(page, [
      family.fixture,
      trigger,
      content,
      "data-open",
      "",
    ]);
    await expect(page.getByRole("dialog", { name: headline })).toBeVisible();
    await expect(page.locator(content)).toHaveCSS(
      "transition-property",
      "opacity"
    );
    await expect(page.locator(backdrop)).toHaveCSS(
      "transition-property",
      "opacity"
    );
    await expect(page.locator(content)).toHaveCSS("opacity", "1");
    await expectForcedColors(page, [
      { selector: content, property: "outline-color", value: "CanvasText" },
      { selector: actions, property: "color", value: "ButtonText" },
    ]);
  });
}
