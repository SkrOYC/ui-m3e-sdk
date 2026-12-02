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
import { approvalReason, label, variants } from "./shared.js";

for (const framework of frameworks) {
  test(`Card ${framework} renders the Material variants and settles to its server markup`, async ({
    page,
  }) => {
    const response = await page.goto(`/cases/card/${framework}`);
    expect(response?.ok()).toBe(true);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await Promise.all(
      variants.map(async (variant) => {
        const card = page.locator(`[data-static="${variant}"]`);
        await expect(card).toHaveAttribute("data-variant", variant);
        await expect(card).toHaveCSS("border-radius", "12px");
        await expect(card).toHaveCSS(
          "border-top-width",
          variant === "outlined" ? "1px" : "0px"
        );
        await expect(card).toHaveCSS(
          "box-shadow",
          variant === "elevated" ? /0px 1px 2px 0px/u : /0px 0px 0px 0px/u
        );
        await expect(card).toHaveCSS(
          "background-color",
          {
            elevated: "rgb(247, 242, 250)",
            filled: "rgb(230, 224, 233)",
            outlined: "rgb(254, 247, 255)",
          }[variant]
        );
        await expect(card).not.toHaveAttribute("tabindex");
      })
    );
    expect(
      await page.evaluate(() => window.cardFixture.equivalence())
    ).toMatchObject({ pass: true });
    expect(
      await page.evaluate(async () => await window.cardFixture.accessibility())
    ).toMatchObject({ pass: true });
  });

  test(`Card ${framework} routes native and approved agent activation through its behavior`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const card = page.getByRole("button", { name: label });
    const output = page.locator("#card-result");
    const unavailable = page.getByRole("button", { name: "Unavailable card" });

    await page.keyboard.press("Tab");
    await expect(card).toBeFocused();
    await card.press("Space");
    await expect(output).toHaveAttribute("data-count", "1");
    await expect(output).toHaveText(/^(?:keyboard|virtual)$/u);
    await card.click();
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(output).toHaveText("mouse");
    await expect(unavailable).toBeDisabled();

    const denied = await page.evaluate(
      async () => await window.cardFixture.agent(false)
    );
    expect(denied).toMatchObject({
      actions: ["activate"],
      confirmation: approvalReason,
      ok: false,
    });
    await expect(output).toHaveAttribute("data-count", "2");
    const accepted = await page.evaluate(
      async () => await window.cardFixture.agent(true)
    );
    expect(accepted).toMatchObject({
      actions: ["activate"],
      confirmation: approvalReason,
      ok: true,
    });
    await expect(output).toHaveAttribute("data-count", "3");
    await expect(output).toHaveText("agent");
  });
}
