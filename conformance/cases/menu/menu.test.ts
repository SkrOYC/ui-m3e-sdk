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
import { menuLabel } from "./shared.js";

const fixtureAt = (page: Page) => page.locator("[data-menu-fixture]");
const triggerAt = (page: Page) => page.getByRole("button", { name: menuLabel });
const popupAt = (page: Page) => page.getByRole("menu", { name: menuLabel });

for (const framework of frameworks) {
  test(`${framework} Menu insets rounded item surfaces without shrinking their touch height`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    const popup = popupAt(page);
    const selected = popup.getByRole("menuitemcheckbox", {
      name: "Show preview",
    });
    const popupBounds = await popup.boundingBox();
    const itemBounds = await selected.boundingBox();
    if (popupBounds === null || itemBounds === null) {
      throw new Error("Expected Menu and selected item bounds.");
    }
    expect(itemBounds.x).toBeGreaterThan(popupBounds.x);
    expect(itemBounds.x + itemBounds.width).toBeLessThan(
      popupBounds.x + popupBounds.width
    );
    expect(itemBounds.height).toBeGreaterThanOrEqual(48);
    await expect(selected).toHaveCSS("border-radius", "12px");
    await expect(popup).toHaveCSS("border-radius", "16px");
  });

  for (const display of ["block", "flex"] as const) {
    test(`${framework} initially open Menu preserves ${display} layout on activation`, async ({
      baseURL,
      browser,
    }) => {
      const measure = async (javaScriptEnabled: boolean) => {
        const context = await browser.newContext({
          baseURL,
          javaScriptEnabled,
          viewport: { width: 1000, height: 800 },
        });
        try {
          const page = await context.newPage();
          const path = `/cases/menu/${framework}?open=true`;
          await page.route(`**${path}`, async (route) => {
            const response = await route.fetch();
            const body = await response.text();
            const html = body.replace(
              "</head>",
              `<style>main { display: ${display}; align-items: start; position: static; margin: 24px; } #outside { position: static; }</style><script>document.documentElement.dataset.scriptCanary = 'executed';</script></head>`
            );
            await route.fulfill({ response, body: html });
          });
          await page.goto(path);
          const fixture = fixtureAt(page);
          if (javaScriptEnabled) {
            await expect(page.locator("html")).toHaveAttribute(
              "data-script-canary",
              "executed"
            );
            await expect(fixture).toHaveAttribute("data-ready", "");
          } else {
            await expect(page.locator("html")).not.toHaveAttribute(
              "data-script-canary"
            );
            await expect(fixture).not.toHaveAttribute("data-ready");
          }
          await expect(fixture).toHaveCSS("display", display);
          await expect(fixture).toHaveCSS("position", "static");
          await expect(popupAt(page)).toBeVisible();
          await expect(popupAt(page)).toHaveCSS("opacity", "1");
          const popup = await popupAt(page).boundingBox();
          const trigger = await triggerAt(page).boundingBox();
          const neighbor = await page
            .getByRole("button", { name: "Outside control" })
            .boundingBox();
          if (popup === null || trigger === null || neighbor === null) {
            throw new Error("Expected Menu and neighboring control bounds.");
          }
          return { popup, trigger, neighbor };
        } finally {
          await context.close();
        }
      };
      const [served, activated] = await Promise.all([
        measure(false),
        measure(true),
      ]);
      for (const part of ["popup", "trigger", "neighbor"] as const) {
        for (const dimension of ["x", "y", "width", "height"] as const) {
          expect(activated[part][dimension]).toBeCloseTo(
            served[part][dimension],
            1
          );
        }
      }
    });
  }

  test(`${framework} Menu shadow follows the Theme opacity`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    const menu = popupAt(page);
    await menu.evaluate((element) => {
      element.style.setProperty("--md-sys-color-shadow", "black");
    });
    const original = await menu.evaluate(
      (element) => getComputedStyle(element).boxShadow
    );
    expect(original).not.toBe("none");
    await menu.evaluate((element) => {
      element.style.setProperty(
        "--md-sys-state-pressed-state-layer-opacity",
        "1"
      );
    });
    const overridden = await menu.evaluate(
      (element) => getComputedStyle(element).boxShadow
    );
    expect(overridden).not.toBe(original);
    await menu.evaluate((element) => {
      element.style.removeProperty(
        "--md-sys-state-pressed-state-layer-opacity"
      );
    });
    await expect(menu).toHaveCSS("box-shadow", original);
  });

  test(`${framework} opens its Menu at the invoker and flips into the viewport at the edge in RTL`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 280, height: 280 });
    await page.goto(`/cases/menu/${framework}?case=edge&dir=rtl`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    const trigger = triggerAt(page);
    const menu = popupAt(page);
    await trigger.press("ArrowDown");
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute("data-side", "top");
    // The Foundation Library places in two batches, so wait for the settled bounds.
    await expect(async () => {
      const target = await trigger.boundingBox();
      const popup = await menu.boundingBox();
      if (target === null || popup === null) {
        throw new Error("Expected the Menu and its invoker to have bounds.");
      }
      expect(popup.x).toBeGreaterThanOrEqual(0);
      expect(popup.y).toBeGreaterThanOrEqual(0);
      expect(popup.x + popup.width).toBeLessThanOrEqual(280);
      expect(popup.y + popup.height).toBeLessThanOrEqual(target.y + 1);
      expect(popup.x).toBeLessThan(target.x + target.width);
      expect(popup.x + popup.width).toBeGreaterThan(target.x);
    }).toPass();
    await expect(menu.getByRole("menuitem", { name: "Rename" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${framework} Menu exposes keyboard actions, selection states, icons and dividers`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const trigger = triggerAt(page);
    const menu = popupAt(page);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const rename = menu.getByRole("menuitem", { name: "Rename" });
    const archive = menu.getByRole("menuitem", { name: "Archive" });
    const restore = menu.getByRole("menuitem", { name: "Restore" });
    const preview = menu.getByRole("menuitemcheckbox", {
      name: "Show preview",
    });
    const list = menu.getByRole("menuitemradio", { name: "List" });
    const grid = menu.getByRole("menuitemradio", { name: "Grid" });

    await expect(rename).toBeFocused();
    await expect(rename).toHaveCSS("min-block-size", "48px");
    const leading = rename.locator('[data-ui-m3e="menu-leading-icon"]');
    const trailing = rename.locator('[data-ui-m3e="menu-trailing-icon"]');
    await expect(leading).toHaveAttribute("data-ui-m3e-symbol", "edit");
    await expect(trailing).toHaveAttribute(
      "data-ui-m3e-symbol",
      "arrow_forward"
    );
    await expect(leading).toHaveCSS("width", "20px");
    await expect(trailing).toHaveCSS("width", "20px");
    await expect(menu.getByRole("separator")).toHaveCSS(
      "border-block-start-width",
      "1px"
    );
    await expect(preview).toHaveAttribute("aria-checked", "true");
    await expect(list).toHaveAttribute("aria-checked", "true");

    await page.keyboard.press("ArrowDown");
    await expect(archive).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(restore).toBeFocused();
    await expect(restore).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(fixture).not.toHaveAttribute("data-action");
    await page.keyboard.press("ArrowDown");
    await expect(preview).toBeFocused();
    await page.keyboard.press("Space");
    await expect(preview).toHaveAttribute("aria-checked", "false");
    await expect(fixture).toHaveAttribute("data-checked", "false");
    await page.keyboard.press("End");
    await expect(grid).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(grid).toHaveAttribute("aria-checked", "true");
    await expect(list).toHaveAttribute("aria-checked", "false");
    await expect(fixture).toHaveAttribute("data-value", "grid");
    await page.keyboard.press("Home");
    await expect(rename).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(grid).toBeFocused();
    await page.keyboard.press("a");
    await expect(archive).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(fixture).toHaveAttribute("data-action", "archive");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${framework} Menu lets an agent discover and invoke items after approval`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const menu = popupAt(page);
    const invoke = async (approved: boolean) =>
      await page.evaluate(
        async ({ approved: allow, label }) => {
          const { agent, approve } = window.menuFixture;
          approve(allow);
          const entry = agent
            .snapshot()
            .find(
              (item) => item.label === label && item.actions.includes("press")
            );
          if (entry === undefined) {
            throw new Error("Menu agent surface is missing.");
          }
          const result = await agent.query({ within: label, closed: true });
          if (!Array.isArray(result)) {
            throw new TypeError(JSON.stringify(result));
          }
          const archive = result
            .flatMap((item) => item.items ?? [])
            .find((item) => item.label === "Archive");
          if (archive === undefined) {
            throw new Error(
              `Menu agent items are missing: ${JSON.stringify(result)}`
            );
          }
          return await agent.act({
            steps: [{ ref: entry.ref, action: "press", args: [archive.label] }],
          });
        },
        { approved, label: menuLabel }
      );
    const denied = await invoke(false);
    expect(denied.ok).toBe(false);
    await expect(menu).toBeHidden();
    await expect(fixture).not.toHaveAttribute("data-action");
    const allowed = await invoke(true);
    expect(allowed.ok).toBe(true);
    await expect(fixture).toHaveAttribute("data-action", "archive");
    await expect(fixture).toHaveAttribute("data-source", "agent");
    await expect(menu).toBeHidden();
  });

  test(`${framework} activation adopts the server-rendered Menu nodes`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const result = await page.evaluate(() => ({
      keepsNodes: window.menuFixture.keepsNodes(),
      equivalence: window.menuFixture.equivalence(),
    }));
    expect(result.keepsNodes).toBe(true);
    expect(result.equivalence.failures).toEqual([]);
  });

  test(`${framework} activation preserves initially open Menu markup`, async ({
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
      await expect(popupAt(served)).toBeVisible();
      const before = await served.screenshot();
      const tree = await popupAt(served).ariaSnapshot();

      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      await expect(popupAt(page)).toHaveCSS("opacity", "1");
      expect(await page.screenshot()).toEqual(before);
      expect(await popupAt(page).ariaSnapshot()).toBe(tree);
      const result = await page.evaluate(() => ({
        keepsNodes: window.menuFixture.keepsNodes(),
        equivalence: window.menuFixture.equivalence(),
      }));
      expect(result.keepsNodes).toBe(true);
      expect(result.equivalence.failures).toEqual([]);

      const rejectsPlacementChange = await page.evaluate(() => {
        const content = document.querySelector<HTMLElement>(
          '[data-ui-m3e="menu-content"]'
        );
        if (content === null) {
          throw new Error("Missing Menu content.");
        }
        content.style.translate = "1px";
        return window.menuFixture.equivalence().failures.length > 0;
      });
      expect(rejectsPlacementChange).toBe(true);
      const rejectsMissingPart = await page.evaluate(() => {
        const content = document.querySelector<HTMLElement>(
          '[data-ui-m3e="menu-content"]'
        );
        const item = content?.querySelector('[data-ui-m3e="menu-item"]');
        if (content === null || item === undefined || item === null) {
          throw new Error("Missing Menu content or item.");
        }
        content.style.removeProperty("translate");
        item.remove();
        return window.menuFixture.equivalence().failures.length > 0;
      });
      expect(rejectsMissingPart).toBe(true);
    } finally {
      await context.close();
    }
  });

  test.describe(`${framework} Menu server HTML`, () => {
    test.use({ javaScriptEnabled: false });

    test("includes the visible items and their initial semantics", async ({
      page,
    }) => {
      await page.goto(`/cases/menu/${framework}?open=true`);
      const menu = popupAt(page);
      await expect(triggerAt(page)).toHaveAttribute("aria-expanded", "true");
      await expect(
        menu.getByRole("menuitem", { name: "Rename" })
      ).toBeVisible();
      await expect(
        menu.getByRole("menuitemcheckbox", { name: "Show preview" })
      ).toHaveAttribute("aria-checked", "true");
      await expect(
        menu.getByRole("menuitemradio", { name: "List" })
      ).toHaveAttribute("aria-checked", "true");
    });
  });
}
