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

import { writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";

import { luminance } from "../../fixtures/pilot-face.js";
import { frameworks } from "../../fixtures/shared.js";
import { menuLabel } from "./shared.js";

declare global {
  interface Window {
    menuActivationFrames: { opacity: string; maskSize: string }[];
    menuRevealMask: string;
    menuReopenFrames: string[];
  }
}

const fixtureAt = (page: Page) => page.locator("[data-menu-fixture]");
const triggerAt = (page: Page) => page.getByRole("button", { name: menuLabel });
const popupAt = (page: Page) => page.getByRole("menu", { name: menuLabel });
const settlePresentation = async (page: Page) => {
  await expect
    .poll(
      async () =>
        await page.evaluate(() => {
          const popup = document.querySelector<HTMLElement>(
            '[data-ui-m3e="menu-content"]'
          );
          if (popup === null) {
            throw new Error("Missing Menu content.");
          }
          const style = getComputedStyle(popup);
          return {
            animations: popup
              .getAnimations({ subtree: true })
              .filter(
                (animation) =>
                  animation.pending || animation.playState === "running"
              ).length,
            fonts: document.fonts.status,
            radius: style.borderRadius,
          };
        })
    )
    .toEqual({ animations: 0, fonts: "loaded", radius: "16px" });
};
const presentationState = async (page: Page) =>
  await page.evaluate(() => {
    const popup = document.querySelector<HTMLElement>(
      '[data-ui-m3e="menu-content"]'
    );
    if (popup === null) {
      throw new Error("Missing Menu content.");
    }
    const style = getComputedStyle(popup);
    const bounds = popup.getBoundingClientRect();
    return {
      bounds: {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
      },
      opacity: style.opacity,
      maskSize: style.maskSize,
      maskImage: style.maskImage,
      active: document.activeElement?.outerHTML,
      hovered: [...document.querySelectorAll(":hover")].map(
        (element) => element.tagName
      ),
      fonts: document.fonts.status,
      viewport: [window.innerWidth, window.innerHeight],
    };
  });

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
    await expect(selected).toHaveCSS("background-clip", "padding-box");
    await expect(selected).toHaveCSS("border-block-start-width", "2px");
    await expect(selected).toHaveCSS("border-block-end-width", "2px");
    expect(await selected.evaluate((item) => item.clientHeight)).toBe(44);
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

  test(`${framework} Menu shadow follows the Theme color, opacity and elevation`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    const menu = popupAt(page);
    const original = await menu.evaluate(
      (element) => getComputedStyle(element).boxShadow
    );
    expect(original).not.toBe("none");
    await menu.evaluate((element) => {
      element.style.setProperty("--md-sys-color-shadow", "red");
    });
    const tinted = await menu.evaluate(
      (element) => getComputedStyle(element).boxShadow
    );
    expect(tinted).not.toBe(original);
    await menu.evaluate((element) => {
      element.style.setProperty(
        "--md-sys-state-pressed-state-layer-opacity",
        "1"
      );
    });
    const overridden = await menu.evaluate(
      (element) => getComputedStyle(element).boxShadow
    );
    expect(overridden).not.toBe(tinted);
    await menu.evaluate((element) => {
      element.style.setProperty(
        "--md-menu-container-elevation",
        "var(--md-sys-elevation-level3)"
      );
    });
    await expect(menu).toHaveCSS("box-shadow", /0px 6px 12px/u);
    await menu.evaluate((element) => {
      element.style.removeProperty("--md-sys-color-shadow");
      element.style.removeProperty("--md-menu-container-elevation");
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
  }, testInfo) => {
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
      await settlePresentation(served);
      const beforeState = await presentationState(served);
      const before = await served.screenshot();
      const tree = await popupAt(served).ariaSnapshot();

      await page.addInitScript(() => {
        const frames: { opacity: string; maskSize: string }[] = [];
        Object.assign(window, { menuActivationFrames: frames });
        const sample = () => {
          const popup = document.querySelector('[data-ui-m3e="menu-content"]');
          if (popup instanceof HTMLElement) {
            const style = getComputedStyle(popup);
            if (style.maskSize !== "auto") {
              frames.push({ opacity: style.opacity, maskSize: style.maskSize });
            }
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      });
      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      await expect(popupAt(page)).toHaveCSS("opacity", "1");
      await settlePresentation(page);
      const afterState = await presentationState(page);
      const after = await page.screenshot();
      if (!after.equals(before)) {
        const beforePath = testInfo.outputPath("before-activation.png");
        const afterPath = testInfo.outputPath("after-activation.png");
        const statePath = testInfo.outputPath("presentation-state.json");
        await writeFile(beforePath, before);
        await writeFile(afterPath, after);
        await writeFile(
          statePath,
          JSON.stringify({ before: beforeState, after: afterState }, null, 2)
        );
        await testInfo.attach("Menu before activation", {
          path: beforePath,
          contentType: "image/png",
        });
        await testInfo.attach("Menu after activation", {
          path: afterPath,
          contentType: "image/png",
        });
        await testInfo.attach("Menu presentation state", {
          path: statePath,
          contentType: "application/json",
        });
      }
      const frameCount = await page.evaluate(
        () => window.menuActivationFrames.length
      );
      await expect
        .poll(
          async () =>
            await page.evaluate(() => window.menuActivationFrames.length)
        )
        .toBeGreaterThan(frameCount + 1);
      const frames = await page.evaluate(() => window.menuActivationFrames);
      expect(frames.length).toBeGreaterThan(0);
      expect(new Set(frames.map(({ opacity }) => opacity))).toEqual(
        new Set(["1"])
      );
      expect(new Set(frames.map(({ maskSize }) => maskSize)).size).toBe(1);
      expect(after).toEqual(before);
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

  test(`${framework} initially open Menu retains its later opening motion`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true`);
    const fixture = fixtureAt(page);
    const popup = popupAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    await page.evaluate(() => {
      window.menuFixture.refuseChange(true);
    });
    await page.keyboard.press("Escape");
    await expect(fixture).toHaveAttribute("data-open", "false");
    await expect(popup).toBeVisible();
    await expect(page.locator('[data-ui-m3e="menu"]')).toHaveAttribute(
      "data-ui-m3e-menu-initial-open",
      ""
    );

    await page.evaluate(() => {
      window.menuFixture.refuseChange(false);
    });
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
    await expect(page.locator('[data-ui-m3e="menu"]')).not.toHaveAttribute(
      "data-ui-m3e-menu-initial-open"
    );

    await page.evaluate(() => {
      const frames: string[] = [];
      Object.assign(window, { menuReopenFrames: frames });
      const sample = () => {
        const content = document.querySelector('[data-ui-m3e="menu-content"]');
        if (
          content instanceof HTMLElement &&
          Object.hasOwn(content.dataset, "open")
        ) {
          frames.push(getComputedStyle(content).opacity);
        }
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await triggerAt(page).click();
    await expect(popup).toHaveCSS("opacity", "1");
    const frames = await page.evaluate(() => window.menuReopenFrames);
    expect(frames.some((opacity) => Number(opacity) < 1)).toBe(true);
  });

  test(`${framework} controlled initially open Menu follows committed changes`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true&controlled=true`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    const popup = popupAt(page);
    const root = page.locator('[data-ui-m3e="menu"]');
    if (framework === "react") {
      await page.keyboard.press("Escape");
      await expect(fixtureAt(page)).toHaveAttribute("data-open", "false");
      await expect(popup).toBeVisible();
    }
    await expect(root).toHaveAttribute("data-ui-m3e-menu-initial-open", "");
    const setOpen = async (value: boolean) => {
      await page.evaluate((next) => {
        window.dispatchEvent(
          new CustomEvent("menu-fixture-controlled-open", { detail: next })
        );
      }, value);
    };
    await setOpen(false);
    await expect(popup).toBeHidden();
    await expect(root).not.toHaveAttribute("data-ui-m3e-menu-initial-open");
    await setOpen(true);
    await expect(popup).toBeVisible();
  });

  test(`${framework} interrupted initial close retires the initial presentation`, async ({
    page,
  }) => {
    await page.goto(`/cases/menu/${framework}?open=true&controlled=true`);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent("menu-fixture-controlled-open", { detail: false })
      );
    });
    await expect(popupAt(page)).toHaveAttribute("data-ending-style", "");
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent("menu-fixture-controlled-open", { detail: true })
      );
    });
    await expect(popupAt(page)).toBeVisible();
    await expect(page.locator('[data-ui-m3e="menu"]')).not.toHaveAttribute(
      "data-ui-m3e-menu-initial-open"
    );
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

test("Web Menu retires its initial guard after a same-task committed close and reopen", async ({
  page,
}) => {
  await page.goto("/cases/menu/web?open=true&controlled=true");
  await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
  const root = page.locator('[data-ui-m3e="menu"]');
  const popup = popupAt(page);
  await expect(root).toHaveAttribute("data-ui-m3e-menu-initial-open", "");

  const mutations = await page.evaluate(() => {
    const content = document.querySelector('[data-ui-m3e="menu-content"]');
    if (!(content instanceof HTMLElement)) {
      throw new TypeError("Missing Menu content.");
    }
    const observer = new MutationObserver(() => {});
    observer.observe(content, {
      attributes: true,
      attributeFilter: ["data-closed"],
      attributeOldValue: true,
    });
    for (const open of [false, true]) {
      window.dispatchEvent(
        new CustomEvent("menu-fixture-controlled-open", { detail: open })
      );
    }
    const oldValues = observer.takeRecords().map((record) => record.oldValue);
    observer.disconnect();
    return { oldValues, closed: Object.hasOwn(content.dataset, "closed") };
  });
  expect(mutations.oldValues).toContain("");
  expect(mutations.closed).toBe(false);
  await expect(root).not.toHaveAttribute("data-ui-m3e-menu-initial-open");
  await expect(popup).toBeVisible();

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent("menu-fixture-controlled-open", { detail: false })
    );
  });
  await expect(popup).toBeHidden();
  await page.evaluate(() => {
    const frames: string[] = [];
    Object.assign(window, { menuReopenFrames: frames });
    const sample = () => {
      const content = document.querySelector('[data-ui-m3e="menu-content"]');
      if (
        content instanceof HTMLElement &&
        Object.hasOwn(content.dataset, "open")
      ) {
        frames.push(getComputedStyle(content).opacity);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    window.dispatchEvent(
      new CustomEvent("menu-fixture-controlled-open", { detail: true })
    );
  });
  await expect
    .poll(
      async () =>
        await page.evaluate(() =>
          window.menuReopenFrames.some((opacity) => Number(opacity) < 1)
        )
    )
    .toBe(true);
  await expect(popup).toHaveCSS("opacity", "1");
});

test.describe("Menu reveal and elevation", () => {
  test.use({ hasTouch: true });

  for (const framework of frameworks) {
    test(`${framework} keeps the shadow after a tap and a keyboard reopen without mask overflow`, async ({
      page,
    }) => {
      await page.goto(`/cases/menu/${framework}?open=true`);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      // Older WebKit clips masks to the border box even with no-clip specified.
      await page.addStyleTag({
        content: '[role="menu"] { mask-clip: border-box !important; }',
      });
      const menu = popupAt(page);
      const expectShadow = async () => {
        await settlePresentation(page);
        const clip = await menu.evaluate((element) => {
          const { x, width, bottom } = element.getBoundingClientRect();
          return {
            x: Math.floor(x + width / 2),
            y: Math.ceil(bottom) + 1,
            width: 1,
            height: 24,
          };
        });
        const { data } = PNG.sync.read(await page.screenshot({ clip }));
        expect(luminance(data)).toBeLessThan(luminance(data.subarray(-4)));
      };
      await expectShadow();
      const preview = menu.getByRole("menuitemcheckbox", {
        name: "Show preview",
      });
      await preview.tap();
      await expect(preview).not.toBeChecked();
      await expectShadow();

      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await page.evaluate(() => {
        window.menuRevealMask = "none";
        document.addEventListener("transitionrun", (event) => {
          if (
            event.propertyName === "mask-size" &&
            event.target instanceof HTMLElement &&
            event.target.matches('[role="menu"]')
          ) {
            window.menuRevealMask = getComputedStyle(event.target).maskImage;
          }
        });
      });
      await triggerAt(page).press("ArrowDown");
      await expect(menu).toBeVisible();
      await expectShadow();
      expect(await page.evaluate(() => window.menuRevealMask)).not.toBe("none");
    });
  }
});
