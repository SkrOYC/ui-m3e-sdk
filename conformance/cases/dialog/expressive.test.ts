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
import { widthRanges } from "@ui-m3e-sdk/core/settings";

import { frameworks } from "../../fixtures/shared.js";
import {
  alertBody,
  alertHeadline,
  alertTrigger,
  discardBody,
  discardHeadline,
  discardTrigger,
  editorHeadline,
  editorTrigger,
  joinLabel,
  leaveLabel,
  scrollHeadline,
  triggerLabel,
} from "./shared.js";

const ready = async (page: Page): Promise<void> => {
  await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
};

const expectServerAdoption = async (page: Page): Promise<void> => {
  await expect
    .poll(
      async () =>
        await page.evaluate(() => window.dialogFixture.equivalence().failures)
    )
    .toEqual([]);
  expect(await page.evaluate(() => window.dialogFixture.keepsNodes())).toBe(
    true
  );
};

const box = async (locator: ReturnType<Page["locator"]>) => {
  const bounds = await locator.boundingBox();
  if (bounds === null) {
    throw new Error("Expected visible dialog anatomy.");
  }
  return bounds;
};

const panel = '[data-ui-m3e="dialog-content"]';
const scrim = '[data-ui-m3e="dialog-backdrop"]';

for (const framework of frameworks) {
  for (const example of ["share", "scroll-alert"]) {
    test(`${framework} closed server ${example} stays hidden before activation`, async ({
      baseURL,
      browser,
    }) => {
      const context = await browser.newContext({
        baseURL,
        javaScriptEnabled: false,
      });
      try {
        const server = await context.newPage();
        await server.goto(`/cases/dialog/${framework}?case=${example}`);
        await expect(
          server.locator('[data-ui-m3e="dialog-content"]')
        ).toHaveAttribute("hidden", "");
        await expect(
          server.locator('[data-ui-m3e="dialog-content"]')
        ).toBeHidden();
        const backdrop = server.locator('[data-ui-m3e="dialog-backdrop"]');
        if ((await backdrop.count()) > 0) {
          await expect(backdrop).toBeHidden();
        }
      } finally {
        await context.close();
      }
    });
  }

  test(`${framework} interrupted controlled close retires the initial presentation`, async ({
    page,
  }) => {
    await page.goto(
      `/cases/dialog/${framework}?case=scroll-alert&open=true&controlled=true`
    );
    await ready(page);
    const root = page.locator('[data-ui-m3e="dialog"]');
    const content = page.locator('[data-ui-m3e="dialog-content"]');
    await page.waitForFunction(() => {
      const previous: unknown = Reflect.get(window, "dialogOpeningFrameCount");
      const count = typeof previous === "number" ? previous + 1 : 1;
      Reflect.set(window, "dialogOpeningFrameCount", count);
      return count >= 30;
    });
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent("dialog-fixture-controlled-open", { detail: false })
      );
    });
    await expect(content).toHaveAttribute("data-ending-style", "");
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent("dialog-fixture-controlled-open", { detail: true })
      );
    });
    await expect(content).toBeVisible();
    await expect(root).not.toHaveAttribute("data-ui-m3e-dialog-initial-open");
  });

  for (const example of ["acknowledge", "scroll"]) {
    test(`${framework} initially open ${example} stays visible during adoption`, async ({
      page,
    }) => {
      await page.addInitScript(() => {
        const samples: {
          opacity: number;
          backdropOpacity: number;
          clip: string;
          starting: boolean;
        }[] = [];
        Reflect.set(window, "dialogAdoptionFrames", samples);
        const sample = (): void => {
          const content = document.querySelector(
            '[data-ui-m3e="dialog-content"]'
          );
          const backdrop = document.querySelector(
            '[data-ui-m3e="dialog-backdrop"]'
          );
          if (
            content instanceof HTMLElement &&
            backdrop instanceof HTMLElement
          ) {
            samples.push({
              opacity: Number(getComputedStyle(content).opacity),
              backdropOpacity: Number(getComputedStyle(backdrop).opacity),
              clip: getComputedStyle(content).clipPath,
              starting: Object.hasOwn(content.dataset, "startingStyle"),
            });
          }
          if (samples.length < 40) {
            requestAnimationFrame(sample);
          }
        };
        requestAnimationFrame(sample);
      });
      await page.goto(`/cases/dialog/${framework}?case=${example}&open=true`);
      await ready(page);
      await page.waitForFunction(() => {
        const samples: unknown = Reflect.get(window, "dialogAdoptionFrames");
        return Array.isArray(samples) && samples.length >= 40;
      });
      const adoption = await page.evaluate(() => {
        const samples: unknown = Reflect.get(window, "dialogAdoptionFrames");
        const first: unknown = Array.isArray(samples) ? samples[0] : undefined;
        const initialBackdrop: unknown =
          typeof first === "object" && first !== null
            ? Reflect.get(first, "backdropOpacity")
            : undefined;
        const initialClip: unknown =
          typeof first === "object" && first !== null
            ? Reflect.get(first, "clip")
            : undefined;
        return {
          intact:
            Array.isArray(samples) &&
            samples.every(
              (sample: unknown) =>
                typeof sample === "object" &&
                sample !== null &&
                Reflect.get(sample, "opacity") === 1 &&
                Reflect.get(sample, "backdropOpacity") === initialBackdrop &&
                Reflect.get(sample, "clip") === initialClip
            ),
          details: JSON.stringify(samples),
        };
      });
      expect(adoption.intact, adoption.details).toBe(true);
      const root = page.locator('[data-ui-m3e="dialog"]');
      await page.evaluate(() => {
        window.dialogFixture.refuseChange(true);
      });
      await page.keyboard.press("Escape");
      await expect(root).toHaveAttribute("data-ui-m3e-dialog-initial-open", "");
      await page.evaluate(() => {
        window.dialogFixture.refuseChange(false);
      });
      await page.keyboard.press("Escape");
      await expect(root).not.toHaveAttribute("data-ui-m3e-dialog-initial-open");
      await page.evaluate(() => {
        const frames: number[] = [];
        Reflect.set(window, "dialogReopenFrames", frames);
        const sample = (): void => {
          const content = document.querySelector(
            '[data-ui-m3e="dialog-content"]'
          );
          if (
            content instanceof HTMLElement &&
            Object.hasOwn(content.dataset, "open")
          ) {
            frames.push(Number(getComputedStyle(content).opacity));
          }
          if (frames.length < 20) {
            requestAnimationFrame(sample);
          }
        };
        requestAnimationFrame(sample);
      });
      await page
        .getByRole("button", {
          name: example === "scroll" ? "Choose a network" : alertTrigger,
        })
        .press("Enter");
      await page.waitForFunction(() => {
        const frames: unknown = Reflect.get(window, "dialogReopenFrames");
        return Array.isArray(frames) && frames.length >= 20;
      });
      expect(
        await page.evaluate(() => {
          const frames: unknown = Reflect.get(window, "dialogReopenFrames");
          return (
            Array.isArray(frames) &&
            frames.some(
              (value: unknown) => typeof value === "number" && value < 1
            )
          );
        })
      ).toBe(true);
    });
  }

  test(`${framework} alert describes its scroll message and focuses the first action`, async ({
    baseURL,
    browser,
    page,
  }) => {
    const path = `/cases/dialog/${framework}?case=scroll-alert`;
    const serverContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    try {
      const server = await serverContext.newPage();
      await server.goto(`${path}&open=true`);
      await expect(
        server.getByRole("alertdialog", { name: alertHeadline })
      ).toHaveAccessibleDescription(alertBody);
      await page.goto(`${path}&open=true`);
      await ready(page);
      await expectServerAdoption(page);
    } finally {
      await serverContext.close();
    }
    await page.goto(path);
    await ready(page);
    const trigger = page.getByRole("button", { name: alertTrigger });
    const alert = page.getByRole("alertdialog", { name: alertHeadline });
    const message = page.locator('[data-ui-m3e="dialog-scroll-body"]');
    const cancel = alert.getByRole("button", { name: "Cancel" });
    await trigger.press("Enter");
    await expect(alert).toHaveAccessibleDescription(alertBody);
    await expect(cancel).toBeFocused();
    await cancel.press("Enter");
    await expect(trigger).toBeFocused();
    await message.evaluate((element) => {
      element.setAttribute("autofocus", "");
    });
    await trigger.press("Enter");
    await expect(message).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await message.evaluate((element) => {
      element.removeAttribute("autofocus");
    });
    await page.locator('[data-ui-m3e="dialog-action"]').evaluate((element) => {
      element.remove();
    });
    await trigger.press("Enter");
    await expect(message).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    const touchContext = await browser.newContext({ baseURL, hasTouch: true });
    try {
      const touchPage = await touchContext.newPage();
      await touchPage.goto(path);
      await ready(touchPage);
      await touchPage.getByRole("button", { name: alertTrigger }).tap();
      await expect(
        touchPage.getByRole("alertdialog", { name: alertHeadline })
      ).toBeFocused();
    } finally {
      await touchContext.close();
    }
  });

  test(`${framework} acknowledgment has named, described and dismissible alert semantics`, async ({
    baseURL,
    browser,
    page,
  }) => {
    const path = `/cases/dialog/${framework}?case=acknowledge`;
    const serverContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    try {
      const server = await serverContext.newPage();
      await server.goto(`${path}&open=true`);
      const serverDialog = server.getByRole("alertdialog", {
        name: alertHeadline,
      });
      await expect(serverDialog).toBeVisible();
      await expect(serverDialog).toHaveAccessibleDescription(alertBody);
      await page.goto(`${path}&open=true`);
      await ready(page);
      await expectServerAdoption(page);
    } finally {
      await serverContext.close();
    }

    await page.goto(path);
    await ready(page);
    const trigger = page.getByRole("button", { name: alertTrigger });
    const alert = page.getByRole("alertdialog", { name: alertHeadline });
    await trigger.press("Enter");
    await expect(alert).toHaveAccessibleDescription(alertBody);
    await expect(alert).toHaveAttribute("aria-modal", "true");
    await expect(alert).toMatchAriaSnapshot(`
      - alertdialog "${alertHeadline}":
        - heading "${alertHeadline}" [level=2]
        - paragraph: ${alertBody}
        - button "OK"
    `);
    const acknowledge = alert.getByRole("button", { name: "OK" });
    await expect(acknowledge).toBeFocused();
    await page.mouse.click(12, 12);
    await expect(alert).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(acknowledge).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(alert).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.press("Enter");
    await acknowledge.press("Space");
    await expect(alert).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
      "data-returned",
      "acknowledged"
    );
  });

  test(`${framework} basic scrolling keeps the heading and long stacked actions in view at 200% text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 512 });
    await page.goto(
      `/cases/dialog/${framework}?case=scroll&text=large&dir=rtl&open=true`
    );
    await ready(page);
    await expectServerAdoption(page);
    const dialog = page.getByRole("dialog", { name: scrollHeadline });
    const heading = dialog.getByRole("heading", { name: scrollHeadline });
    const body = dialog.getByRole("region", { name: scrollHeadline });
    const join = dialog.getByRole("button", { name: joinLabel });
    const leave = dialog.getByRole("button", { name: leaveLabel });
    await expect(dialog.locator('[data-ui-m3e="dialog-hero-icon"]')).toHaveCSS(
      "font-size",
      "24px"
    );
    await expect(heading).toHaveCSS("text-align", "center");
    await expect(heading).toHaveCSS("font-size", "48px");
    await expect(dialog.getByRole("separator")).toHaveCSS(
      "border-block-start-width",
      "1px"
    );
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(body.getByText("Studio", { exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(join).toBeInViewport({ ratio: 1 });
    await expect(leave).toBeInViewport({ ratio: 1 });
    const headingBefore = await box(heading);
    const joinBefore = await box(join);
    const leaveBefore = await box(leave);
    expect(joinBefore.y).toBeLessThan(leaveBefore.y);
    expect(joinBefore.x).toBe(leaveBefore.x);
    await body.focus();
    await page.keyboard.press("End");
    await expect
      .poll(async () => await body.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    expect(await box(heading)).toEqual(headingBefore);
    expect(await box(join)).toEqual(joinBefore);
    expect(await box(leave)).toEqual(leaveBefore);
    const workshop = body.getByRole("radio", { name: "Workshop" });
    await workshop.check();
    await expect(workshop).toBeChecked();
    await join.focus();
    await page.keyboard.press("Tab");
    await expect(leave).toBeFocused();
    await join.press("Enter");
    await expect(dialog).toBeHidden();
  });

  for (const direction of ["ltr", "rtl"]) {
    test(`${framework} editor adapts through the width ranges and supports discard in ${direction}`, async ({
      page,
    }) => {
      const medium = widthRanges[1].minWidth;
      const expanded = widthRanges[2].minWidth;
      const height = 460;
      await page.setViewportSize({ width: medium - 1, height });
      await page.goto(
        `/cases/dialog/${framework}?case=editor&placement=end&dir=${direction}&open=true`
      );
      await ready(page);
      const trigger = page.getByRole("button", { name: editorTrigger });
      await expectServerAdoption(page);
      const editor = page.getByRole("dialog", { name: editorHeadline });
      const close = editor.getByRole("button", { name: discardTrigger });
      await expect(close).toBeFocused();
      await expect(editor).toHaveCSS("border-radius", "0px");
      await expect(editor.locator('[data-ui-m3e="dialog-header"]')).toHaveCSS(
        "min-block-size",
        "56px"
      );
      expect(await box(editor)).toEqual({
        x: 0,
        y: 0,
        width: medium - 1,
        height,
      });
      const title = editor.getByRole("textbox", { name: "Title" });
      await title.fill("New schedule");
      await page.setViewportSize({ width: medium, height });
      await expect(editor).toHaveCSS("border-radius", "28px");
      await expect(title).toBeFocused();
      await expect(title).toHaveValue("New schedule");
      await page.setViewportSize({ width: expanded, height });
      const wide = await box(editor);
      expect(wide.width).toBeGreaterThanOrEqual(280);
      expect(wide.width).toBeLessThanOrEqual(560);
      expect(
        direction === "rtl" ? wide.x : expanded - wide.x - wide.width
      ).toBeCloseTo(56);
      await page.setViewportSize({ width: 360, height });

      await close.click();
      const alert = page.getByRole("alertdialog", { name: discardHeadline });
      await expect(alert).toHaveAccessibleDescription(discardBody);
      const keep = alert.getByRole("button", { name: "Keep editing" });
      await expect(keep).toBeFocused();
      await keep.press("Enter");
      await expect(alert).toBeHidden();
      await expect(title).toHaveValue("New schedule");
      await expect(close).toBeFocused();
      await close.press("Enter");
      await alert
        .getByRole("button", { name: "Discard", exact: true })
        .press("Enter");
      await expect(alert).toBeHidden();
      await expect(editor).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.press("Enter");
      await expect(title).toHaveValue("");
      await editor.getByRole("button", { name: "Save" }).press("Enter");
      await expect(editor).toBeHidden();
      await expect(alert).toBeHidden();
    });
  }

  for (const [device, region, moves] of [
    ["no-preference", "auto", true],
    ["reduce", "auto", false],
    ["no-preference", "reduced", false],
    ["reduce", "full", true],
  ] as const) {
    test(`${framework} Dialog follows the ${region} motion region with device ${device}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: device });
      await page.goto(`/cases/dialog/${framework}`);
      await ready(page);
      await page.locator("main").evaluate((element: HTMLElement, mode) => {
        element.ownerDocument.documentElement.dataset.uiM3eMotion =
          mode === "reduced" ? "full" : "reduced";
        element.dataset.uiM3eMotion = mode;
      }, region);
      const trigger = page.getByRole("button", { name: triggerLabel });
      await trigger.click();
      const content = page.locator(panel);
      const backdrop = page.locator(scrim);
      await expect(content).toHaveCSS("opacity", "1");
      await expect(backdrop).toHaveCSS("opacity", "0.32");
      const clip = await content.evaluate(
        (element) => getComputedStyle(element).clipPath
      );
      expect(clip.startsWith("inset(")).toBe(moves);
      await expect(content).toHaveCSS(
        "transition-duration",
        moves ? /^0\.1s,/u : "0.1s"
      );
      await expect(backdrop).toHaveCSS("transition-duration", "0.2s");
      await expect(backdrop).toHaveCSS(
        "transition-delay",
        moves ? "0.05s" : "0s"
      );
      await page.keyboard.press("Escape");
      await expect(content).toBeHidden();
      await expect(backdrop).toBeHidden();
    });
  }
}
