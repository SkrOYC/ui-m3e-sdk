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
  const { keepsNodes, failures } = await page.evaluate(() => ({
    keepsNodes: window.dialogFixture.keepsNodes(),
    failures: window.dialogFixture.equivalence().failures,
  }));
  expect(keepsNodes).toBe(true);
  expect(failures).toEqual([]);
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
