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
  expectImmediateFeedback,
  expectRtl,
  expectTouch,
  marker,
  registerCommonGates,
  visit,
} from "../navigation/gates.js";
import { menuLabel } from "./shared.js";

const trigger = marker("menu-trigger");
const content = marker("menu-content");
const family = {
  name: "menu",
  fixture: "[data-menu-fixture]",
  open: trigger,
  ariaRoot: content,
} as const;
const item = marker("menu-item");
const activeItems = `${item}:not([aria-disabled="true"])`;

registerCommonGates(family);

for (const framework of frameworks) {
  test(`${framework} Menu mirrors its icon placement and receives touch at every density`, async ({
    page,
  }) => {
    await visit(page, family, framework, "?dir=rtl");
    await expectTouch(page, trigger, 1);
    await page.getByRole("button", { name: menuLabel }).click();
    const popup = page.getByRole("menu", { name: menuLabel });
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("opacity", "1");
    await expect(popup).not.toHaveAttribute("data-starting-style");
    await expect(popup).not.toHaveAttribute("data-ending-style");
    await expectRtl(page, [
      [marker("menu-leading-icon"), marker("menu-trailing-icon")],
    ]);
    await expectTouch(page, activeItems, 5);
  });

  test(`${framework} Menu keeps its popup and selected item visible in forced colors with immediate opening`, async ({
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
      trigger,
      "aria-expanded",
      "true",
    ]);
    await expect(page.locator(content)).toHaveCSS(
      "transition-property",
      "none"
    );
    await expect(page.getByRole("menu", { name: menuLabel })).toBeVisible();
    await expectForcedColors(page, [
      { selector: content, property: "outline-color", value: "CanvasText" },
      {
        selector: `${item}[aria-checked="true"]`,
        property: "outline-color",
        value: "Highlight",
      },
      {
        selector: `${item}[aria-disabled="true"]`,
        property: "color",
        value: "GrayText",
      },
    ]);
  });

  test(`${framework} Menu app veto prevents an approved agent from opening or selecting an item`, async ({
    page,
  }) => {
    await visit(page, family, framework);
    const result = await page.evaluate(async (label) => {
      const { agent, approve, refuseChange } = window.menuFixture;
      approve(true);
      refuseChange(true);
      const entry = agent
        .snapshot()
        .find(
          (candidate) =>
            candidate.label === label && candidate.actions.includes("press")
        );
      if (entry === undefined) {
        throw new Error("Menu agent surface is missing.");
      }
      return await agent.act({
        steps: [{ ref: entry.ref, action: "press", args: ["Archive"] }],
      });
    }, menuLabel);
    const fixture = page.locator(family.fixture);
    expect(result.ok).toBe(false);
    await expect(fixture).toHaveAttribute("data-source", "agent");
    await expect(fixture).toHaveAttribute("data-open", "true");
    await expect(page.getByRole("menu", { name: menuLabel })).toBeHidden();
    await expect(fixture).not.toHaveAttribute("data-action");
  });
}

test("Menu touch measurement rejects undersized and nonresponsive rows", async ({
  page,
}) => {
  await visit(page, family, "svelte");
  await page.getByRole("button", { name: menuLabel }).click();
  const rename = page.getByRole("menuitem", { name: "Rename" });
  const results = await rename.evaluate((control) => {
    const { touch } = window.familyReleaseGates;
    const target = '[data-ui-m3e="menu-item"]:has([data-ui-m3e-symbol="edit"])';
    control.style.minBlockSize = "47px";
    const undersized = touch(target, 1);
    control.style.removeProperty("min-block-size");
    control.style.pointerEvents = "none";
    const nonresponsive = touch(target, 1);
    control.style.removeProperty("pointer-events");
    return { undersized, nonresponsive };
  });
  expect(results.undersized.flatMap(({ gate }) => gate.failures)).toEqual(
    Array.from({ length: 4 }, () =>
      expect.stringContaining("47 CSS px, expected at least 48 × 48.")
    )
  );
  expect(results.nonresponsive.flatMap(({ gate }) => gate.failures)).toEqual(
    Array.from({ length: 4 }, () =>
      expect.stringContaining("does not receive input")
    )
  );
});

for (const framework of frameworks) {
  test(`${framework} initially open Menu keeps its server-rendered placement and accessible tree`, async ({
    baseURL,
    browser,
    page,
  }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: page.viewportSize() ?? undefined,
    });
    try {
      const served = await context.newPage();
      const path = `/cases/menu/${framework}?open=true`;
      await served.goto(path);
      const servedMenu = served.getByRole("menu", { name: menuLabel });
      await expect(servedMenu).toBeVisible();
      const servedBounds = await servedMenu.boundingBox();
      const servedTree = await servedMenu.ariaSnapshot();

      await visit(page, family, framework, "?open=true");
      const menu = page.getByRole("menu", { name: menuLabel });
      await expect(menu).toBeVisible();
      await expect(menu).toHaveCSS("opacity", "1");
      await expect
        .poll(async () => await menu.boundingBox())
        .toEqual(servedBounds);
      expect(await menu.ariaSnapshot()).toBe(servedTree);
      expect(await page.evaluate(() => window.menuFixture.keepsNodes())).toBe(
        true
      );
    } finally {
      await context.close();
    }
  });
}
