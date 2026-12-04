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
import type { Locator } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { families, openFamily } from "./family-pictures.js";

const [family] = families;
const surface = '[data-ui-m3e="text-field-surface"]';
const label = '[data-ui-m3e="text-field-label"]';
const editor = '[data-ui-m3e="text-field-editor"]';
const outline = '[data-ui-m3e="text-field-outline"]';

const checkSpacing = async (
  control: Locator,
  multiline: boolean
): Promise<void> => {
  const measure = async (): Promise<void> => {
    const metrics = await control.evaluate((input) => {
      const field = input.closest('[data-ui-m3e="text-field"]');
      const fieldSurface = field?.querySelector(
        '[data-ui-m3e="text-field-surface"]'
      );
      const labelPart = field?.querySelector(
        '[data-ui-m3e="text-field-label"]'
      );
      const editorPart = field?.querySelector(
        '[data-ui-m3e="text-field-editor"]'
      );
      if (!fieldSurface || !labelPart || !editorPart) {
        throw new Error("Missing field parts.");
      }
      return {
        padding: getComputedStyle(editorPart).paddingBlockStart,
        inputTop: input.getBoundingClientRect().top,
        labelBottom: labelPart.getBoundingClientRect().bottom,
        surfaceCenter:
          (fieldSurface.getBoundingClientRect().top +
            fieldSurface.getBoundingClientRect().bottom) /
          2,
        inputCenter:
          (input.getBoundingClientRect().top +
            input.getBoundingClientRect().bottom) /
          2,
      };
    });
    if (multiline) {
      expect(metrics.padding).toBe("24px");
      expect(metrics.inputTop).toBeGreaterThanOrEqual(metrics.labelBottom);
    } else {
      expect(metrics.padding).toBe("0px");
      expect(
        Math.abs(metrics.inputCenter - metrics.surfaceCenter)
      ).toBeLessThan(1);
    }
  };
  await measure();
  await control.focus();
  await measure();
  await control.fill("");
  await measure();
};

for (const framework of frameworks) {
  test(`Text Field ${framework} settles label motion by region and Device Preference`, async ({
    page,
  }) => {
    await openFamily(page, family, framework, "?probe=expressive");
    const filled = page.getByRole("textbox", {
      name: "Empty filled",
      exact: true,
    });
    const outlined = page.getByRole("textbox", {
      name: "Empty outlined",
      exact: true,
    });
    for (const control of [filled, outlined]) {
      // Measure each focus transition before moving focus to the next control.
      // oxlint-disable-next-line no-await-in-loop
      const motion = await control.evaluate((input, selector) => {
        const labelPart = input
          .closest('[data-ui-m3e="text-field-surface"]')
          ?.querySelector(selector);
        if (labelPart === null || labelPart === undefined) {
          throw new Error("Missing Text Field label.");
        }
        const resting = labelPart.getBoundingClientRect().top;
        if (!(input instanceof HTMLElement)) {
          throw new TypeError("Expected a native textbox.");
        }
        input.focus();
        const active = labelPart.getAnimations();
        for (const transition of active) {
          transition.pause();
          transition.currentTime = 34;
        }
        const intermediate = labelPart.getBoundingClientRect().top;
        for (const transition of active) {
          transition.finish();
        }
        const floating = labelPart.getBoundingClientRect().top;
        input.blur();
        return { floating, intermediate, resting };
      }, label);
      expect(motion.intermediate).toBeLessThan(motion.resting);
      expect(motion.intermediate).toBeGreaterThan(motion.floating);
    }
    await page.evaluate(() => {
      document.documentElement.dataset.uiM3eMotion = "reduced";
    });
    await filled.focus();
    const filledLabel = page
      .locator(label)
      .filter({ hasText: /^Empty filled$/u });
    await expect(filledLabel).toHaveCSS("font-size", "12px");
    await expect(filledLabel).toHaveCSS(
      "transition-duration",
      "0s, 0s, 0s, 0s, 0s"
    );

    await page.evaluate(() => {
      document.documentElement.dataset.uiM3eMotion = "auto";
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await outlined.focus();
    await expect(
      page.locator(label).filter({ hasText: /^Empty outlined$/u })
    ).toHaveCSS("font-size", "12px");
  });

  test(`Text Field ${framework} matches logical shape and outlined metrics in LTR and RTL`, async ({
    page,
  }) => {
    for (const dir of ["ltr", "rtl"]) {
      // Direction is set on the public fixture before activation.
      // oxlint-disable-next-line no-await-in-loop
      await test.step(dir, async () => {
        await openFamily(page, family, framework, `?dir=${dir}`);
        const filled = page.locator(surface).first();
        const outlined = page.locator(surface).last();
        const topCorners = await filled.evaluate((element) => {
          const style = getComputedStyle(element);
          return [
            style.borderStartStartRadius,
            style.borderStartEndRadius,
            style.borderEndStartRadius,
            style.borderEndEndRadius,
          ];
        });
        expect(topCorners).toEqual(["4px", "4px", "0px", "0px"]);

        const metrics = await outlined.evaluate(
          (element, { editorSelector, outlineSelector }) => {
            const bounds = element.getBoundingClientRect();
            const input = element
              .querySelector(editorSelector)
              ?.getBoundingClientRect();
            const stroke = element
              .querySelector(outlineSelector)
              ?.getBoundingClientRect();
            const leading = element
              .querySelector('[data-ui-m3e="text-field-leading-icon"]')
              ?.getBoundingClientRect();
            const trailing = element
              .querySelector('[data-ui-m3e="text-field-trailing-icon"]')
              ?.getBoundingClientRect();
            if (!input || !stroke || !leading || !trailing) {
              throw new Error("Missing outlined field Part.");
            }
            const rtl = getComputedStyle(element).direction === "rtl";
            return {
              height: bounds.height,
              leadingGap: rtl
                ? leading.left - input.right
                : input.left - leading.right,
              leadingInset: rtl
                ? bounds.right - leading.right
                : leading.left - bounds.left,
              outlineHeight: stroke.height,
              outlineOffset: stroke.top - bounds.top,
              trailingGap: rtl
                ? input.left - trailing.right
                : trailing.left - input.right,
            };
          },
          { editorSelector: editor, outlineSelector: outline }
        );
        expect(metrics).toEqual({
          height: 56,
          leadingGap: 16,
          leadingInset: 12,
          outlineHeight: 56,
          outlineOffset: 0,
          trailingGap: 16,
        });
        await expect(
          page.locator('[data-ui-m3e="text-field-details"]').last()
        ).toHaveCSS("column-gap", "16px");
      });
    }
  });

  test(`Text Field ${framework} supports affixes, keyboard actions, and descriptive counts`, async ({
    page,
  }) => {
    await openFamily(page, family, framework, "?probe=expressive");
    const amount = page.getByRole("textbox", { name: "Amount", exact: true });
    const clear = page.getByRole("button", { name: "Clear amount" });
    const support = page.getByText("Enter a whole amount.");
    await expect(support).toBeHidden();
    await expect(clear).toBeHidden();
    await amount.focus();
    await expect(
      amount
        .locator("xpath=ancestor::*[@data-ui-m3e='text-field']")
        .locator('[data-ui-m3e="text-field-prefix"]')
    ).toHaveText("$");
    await expect(
      amount
        .locator("xpath=ancestor::*[@data-ui-m3e='text-field']")
        .locator('[data-ui-m3e="text-field-suffix"]')
    ).toHaveText("USD");
    await expect(support).toBeVisible();
    await amount.fill("123");
    await expect(clear).toBeVisible();
    await expect(amount).toHaveAccessibleDescription(/\$ USD/u);
    await expect(amount).toHaveAccessibleDescription(
      /Amount character count.*3 \/ 20/u
    );
    await amount.press("Tab");
    await expect(clear).toBeFocused();
    await clear.press("Enter");
    await expect(amount).toBeFocused();
    await expect(amount).toHaveValue("");
    await expect(clear).toBeHidden();
    await expect(amount).toHaveAccessibleDescription(
      /Amount character count.*0 \/ 20/u
    );

    const adjacent = page.getByRole("textbox", {
      name: "Title shown on your profile",
    });
    await expect(adjacent).toHaveValue("A title");
    const labels = await adjacent.evaluate((input: HTMLInputElement) =>
      [...(input.labels ?? [])].map(({ textContent }) => textContent)
    );
    expect(labels).toEqual(["Title shown on your profile"]);

    const long = page.getByRole("textbox", {
      name: /^A long outlined label/u,
    });
    await long.focus();
    await long.press("End");
    await expect
      .poll(async () => await long.evaluate((input) => input.scrollLeft))
      .toBeGreaterThan(0);
    await long.press("Home");
    await expect
      .poll(async () => await long.evaluate((input) => input.scrollLeft))
      .toBe(0);
  });

  test(`Text Field ${framework} preserves filled editor spacing and disabled affix emphasis`, async ({
    page,
  }) => {
    await openFamily(page, family, framework, "?probe=expressive");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const area = page.getByRole("textbox", { name: "Notes filled" });
    const adjacent = page.getByRole("textbox", {
      name: "Title shown on your profile",
    });
    await checkSpacing(area, true);
    await checkSpacing(adjacent, false);
    const disabled = page.getByRole("textbox", { name: "Disabled amount" });
    const colors = await disabled.evaluate((input) => {
      const field = input.closest('[data-ui-m3e="text-field"]');
      const prefix = field?.querySelector('[data-ui-m3e="text-field-prefix"]');
      const suffix = field?.querySelector('[data-ui-m3e="text-field-suffix"]');
      if (!prefix || !suffix) {
        throw new Error("Missing affixes.");
      }
      return [
        getComputedStyle(input).color,
        getComputedStyle(prefix).color,
        getComputedStyle(suffix).color,
      ];
    });
    expect(colors[1]).toBe(colors[0]);
    expect(colors[2]).toBe(colors[0]);
  });

  test(`Text Field ${framework} keeps a long count description accessible without page overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 720, width: 290 });
    await openFamily(page, family, framework, "?probe=expressive");
    const amount = page.getByRole("textbox", { name: "Amount", exact: true });
    await expect(amount).toHaveAccessibleDescription(
      /Amount character count.*0 \/ 20/u
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(290);
  });

  test(`Text Field ${framework} keeps both text areas fixed and scrolls inside them`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 720, width: 290 });
    await openFamily(
      page,
      family,
      framework,
      "?probe=expressive&dir=rtl&scheme=dark"
    );
    for (const variant of ["filled", "outlined"]) {
      // Exercise scrolling, escaping, and reset using the native text area.
      // oxlint-disable-next-line no-await-in-loop
      await test.step(variant, async () => {
        const area = page.getByRole("textbox", { name: `Notes ${variant}` });
        await expect(area).toHaveAttribute("rows", "3");
        await expect(area).toHaveAccessibleDescription(/Character count/u);
        const size = await area.evaluate((control) => control.clientHeight);
        await area.fill("A first line\n".repeat(18));
        await area.press("End");
        await expect
          .poll(
            async () =>
              await area.evaluate((control) => {
                control.scrollTop = control.scrollHeight;
                return control.scrollTop;
              })
          )
          .toBeGreaterThan(0);
        expect(await area.evaluate((control) => control.clientHeight)).toBe(
          size
        );
        await page.getByRole("button", { name: "Reset profile" }).click();
        await expect(area).toHaveValue(/^First line/u);
      });
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(290);
  });
}
