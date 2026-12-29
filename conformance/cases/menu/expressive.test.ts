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
import type { Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";

import { luminance, ratio } from "../../fixtures/pilot-face.js";
import { frameworks } from "../../fixtures/shared.js";
import { menuLabel } from "./shared.js";

const marker = (name: string): string => `[data-ui-m3e="menu-${name}"]`;

const ready = async (page: Page, framework: string, search: string) => {
  await page.goto(`/cases/menu/${framework}?${search}`);
  await expect(page.locator("[data-menu-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
};

const popupAt = (page: Page) => page.getByRole("menu", { name: menuLabel });
const triggerAt = (page: Page) => page.getByRole("button", { name: menuLabel });

const hitsCenter = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return element.contains(
    document.elementFromPoint(x + width / 2, y + height / 2)
  );
};

const glyphContrast = async (glyph: Locator) => {
  const { data } = PNG.sync.read(await glyph.screenshot());
  const background = luminance(data);
  let peak = 1;
  for (let offset = 4; offset < data.length; offset += 4) {
    peak = Math.max(peak, ratio(background, luminance(data.subarray(offset))));
  }
  return peak;
};

const resolvedColor = async (page: Page, token: string) =>
  await page.evaluate((name) => {
    const sample = document.createElement("span");
    sample.style.color = `var(--md-sys-color-${name})`;
    document.body.append(sample);
    const { color } = getComputedStyle(sample);
    sample.remove();
    return color;
  }, token);

for (const framework of frameworks) {
  for (const variant of ["standard", "vibrant"] as const) {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`${framework} ${variant} vertical Menu in ${colorScheme}`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await ready(page, framework, `case=expressive&variant=${variant}`);
        await triggerAt(page).press("ArrowDown");
        const popup = popupAt(page);
        const rename = popup.getByRole("menuitem", { name: "Rename" });
        const duplicate = popup.getByRole("menuitem", { name: "Duplicate" });
        const selected = popup.getByRole("menuitemcheckbox", {
          name: "Show preview",
        });
        const unchecked = popup.getByRole("menuitemcheckbox", {
          name: "Show details",
        });
        await expect(popup).not.toHaveCSS("box-shadow", "none");
        await expect(popup).toHaveCSS(
          "background-color",
          await resolvedColor(
            page,
            variant === "standard"
              ? "surface-container-low"
              : "tertiary-container"
          )
        );
        await expect(selected).toHaveCSS(
          "background-color",
          await resolvedColor(
            page,
            variant === "standard" ? "tertiary-container" : "tertiary"
          )
        );
        await expect(selected).toHaveCSS(
          "color",
          await resolvedColor(
            page,
            variant === "standard" ? "on-tertiary-container" : "on-tertiary"
          )
        );
        await expect(rename).toHaveCSS("font-size", "16px");
        await expect(rename).toHaveCSS("line-height", "24px");
        await expect(rename).toHaveCSS("font-weight", "400");
        await expect(rename).toHaveCSS("min-block-size", "48px");
        await expect(rename.locator(marker("leading-icon"))).toHaveCSS(
          "inline-size",
          "20px"
        );
        await expect(rename.locator(marker("trailing-text"))).toHaveText("F2");
        await expect(rename).toBeFocused();
        await expect(rename).toHaveCSS("outline-style", "solid");
        await expect(rename).toHaveCSS("border-radius", "12px 12px 4px 4px");
        await expect(popup.getByRole("separator")).toHaveCSS(
          "margin-inline-start",
          "4px"
        );
        await expect(
          popup.getByRole("group", { name: "Manage file" })
        ).toBeVisible();
        await expect(popup.locator(marker("group-label"))).toHaveText([
          "Manage file",
          "Layout",
        ]);
        await expect(duplicate).toHaveAccessibleDescription(
          "Keep the original file. New"
        );
        await expect(duplicate.locator(marker("supporting-text"))).toHaveText(
          "Keep the original file"
        );
        await expect(duplicate.locator(marker("badge"))).toHaveText("New");
        await expect(
          popup.getByRole("menuitem", { name: "Restore" })
        ).toBeDisabled();
        await expect(selected.locator(marker("checkmark"))).toBeVisible();
        await expect(unchecked.locator(marker("checkmark"))).toBeHidden();
        await unchecked.press("Space");
        await expect(unchecked).toHaveAttribute("aria-checked", "true");
        await expect(unchecked.locator(marker("checkmark"))).toBeVisible();
        await expect(selected).toHaveAttribute("aria-checked", "true");
        await expect(
          popup.getByRole("menuitemradio", { name: "List" })
        ).toHaveAttribute("aria-checked", "true");
        await popup.getByRole("menuitemradio", { name: "Grid" }).press("Space");
        await expect(
          popup.getByRole("menuitemradio", { name: "List" })
        ).toHaveAttribute("aria-checked", "false");
        await expect(
          popup.getByRole("menuitemradio", { name: "Grid" })
        ).toHaveAttribute("aria-checked", "true");
      });

      test(`${framework} ${variant} ${colorScheme} Menu distinguishes selection and focus in forced colors`, async ({
        page,
      }) => {
        await page.emulateMedia({
          colorScheme,
          forcedColors: "active",
          reducedMotion: "reduce",
        });
        await ready(page, framework, `case=expressive&variant=${variant}`);
        await triggerAt(page).press("ArrowDown");
        const popup = popupAt(page);
        const selected = popup.getByRole("menuitemcheckbox", {
          name: "Show preview",
        });
        await expect(popup).toHaveCSS("outline-style", "solid");
        await expect(popup).toHaveCSS("box-shadow", "none");
        await expect(selected).toHaveCSS("outline-style", "solid");
        await expect(selected.locator(marker("checkmark"))).toBeVisible();
        const arrow = popup
          .getByRole("menuitem", { name: "Export" })
          .locator("[data-menu-submenu-arrow]");
        expect(
          await glyphContrast(selected.locator(marker("checkmark")))
        ).toBeGreaterThanOrEqual(3);
        expect(await glyphContrast(arrow)).toBeGreaterThanOrEqual(3);
        await popup.getByRole("menuitem", { name: "Rename" }).press("s");
        await expect(selected).toBeFocused();
        await expect(selected).toHaveCSS("outline-style", "double");
      });
    }
  }

  test(`${framework} localizes a touch ripple and clears it before reuse`, async ({
    browser,
  }) => {
    const page = await browser.newPage({ hasTouch: true });
    try {
      await ready(page, framework, "case=expressive&open=true");
      const popup = popupAt(page);
      const item = popup.getByRole("menuitemcheckbox", {
        name: "Show details",
      });
      const disabled = popup.getByRole("menuitem", { name: "Restore" });
      await page.locator("[data-menu-fixture]").evaluate((fixture) => {
        fixture.addEventListener("pointerdown", (event) => {
          if (
            event instanceof PointerEvent &&
            event.target instanceof Element
          ) {
            const row = event.target.closest<HTMLElement>('[role^="menuitem"]');
            if (row !== null) {
              row.dataset.touchClip = getComputedStyle(row, "::after").clipPath;
            }
          }
        });
      });
      await disabled.tap({ force: true });
      await expect(disabled).toHaveAttribute("data-touch-clip", "none");
      const box = await item.boundingBox();
      if (box === null) {
        throw new Error("Missing Menu checkbox bounds.");
      }
      await page.touchscreen.tap(box.x + box.width / 4, box.y + box.height / 2);
      await expect(item).toHaveAttribute(
        "data-touch-clip",
        /^circle\(.+ at 2[456](?:\.\d+)?% 50%\)$/u
      );
      await expect(item).toHaveAttribute("aria-checked", "true");
      await expect(item).not.toHaveAttribute("data-ui-m3e-menu-ripple");
      await item.press("Escape");
      await expect(popup).toBeHidden();
      await triggerAt(page).click();
      const canceledClip = await item.evaluate((row) => {
        const send = (type: string) =>
          row.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerId: 7,
              pointerType: "touch",
              isPrimary: true,
            })
          );
        send("pointerdown");
        send("pointercancel");
        return getComputedStyle(row, "::after").clipPath;
      });
      expect(canceledClip).toBe("none");
      await expect(item).toHaveAttribute("data-touch-clip", /^circle\(/u);
      await expect(item).not.toHaveAttribute("data-ui-m3e-menu-ripple");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await item.tap();
      await expect(item).toHaveAttribute("data-touch-clip", "none");
      await expect(item).toHaveAttribute("aria-checked", "false");
    } finally {
      await page.close();
    }
  });

  test(`${framework} renders distinct hover and press state layers on a grouped end row`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page, framework, "case=expressive");
    await triggerAt(page).click();
    const last = popupAt(page).getByRole("menuitemradio", { name: "Grid" });
    await last.hover();
    await expect(last).toHaveCSS("border-radius", "4px 4px 12px 12px");
    await expect(last).toHaveCSS("--ui-m3e-menu-state-opacity", "0.08");
    await page.mouse.down();
    await expect(last).toHaveCSS("--ui-m3e-menu-state-opacity", "0.1");
    await page.mouse.up();
    await expect(last).toHaveAttribute("aria-checked", "true");
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test.describe(`${framework} initially open Menu in ${dir}`, () => {
      test.use({ javaScriptEnabled: false });

      for (const width of [280, 324, 390]) {
        test(`wheel reveals all of Grid at ${width} × 540 before activation`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 540 });
          await page.goto(
            `/cases/menu/${framework}?case=expressive&open=true&dir=${dir}&variant=vibrant`
          );
          const popup = popupAt(page);
          const grid = popup.getByRole("menuitemradio", { name: "Grid" });
          await expect(popup).not.toHaveAttribute("data-side");
          await popup.hover();
          await page.mouse.wheel(0, 320);
          await expect(grid).toBeInViewport({ ratio: 1 });
          await expect(grid).toHaveCSS("min-block-size", "48px");
          expect(
            await grid.evaluate((row) => {
              const {
                x,
                y,
                width: rowWidth,
                height,
              } = row.getBoundingClientRect();
              return [y + 1, y + height - 1].every((edge) =>
                row.contains(document.elementFromPoint(x + rowWidth / 2, edge))
              );
            })
          ).toBe(true);
        });
      }

      for (const [width, height] of [
        [280, 600],
        [324, 580],
      ] as const) {
        test(`keeps Grid fully visible at ${width} × ${height} before activation`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height });
          await page.goto(
            `/cases/menu/${framework}?case=expressive&open=true&dir=${dir}&variant=vibrant`
          );
          await expect(
            popupAt(page).getByRole("menuitemradio", { name: "Grid" })
          ).toBeInViewport({ ratio: 1 });
        });
      }
    });

    for (const width of [280, 324, 390, 1000]) {
      test(`${framework} fits detailed Export labels in ${dir} at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 540 });
        await ready(page, framework, `case=detailed&dir=${dir}`);
        await triggerAt(page).press("ArrowDown");
        const trigger = popupAt(page).getByRole("menuitem", { name: "Export" });
        await page.keyboard.press("ArrowDown");
        await expect(trigger).toBeFocused();
        const before = await trigger.boundingBox();
        await trigger.press(dir === "ltr" ? "ArrowRight" : "ArrowLeft");
        const submenu = page.getByRole("menu", { name: "Export" });
        const item = submenu.getByRole("menuitem", {
          name: "Portable document format",
        });
        await expect(item).toBeFocused();
        await expect(submenu).toBeInViewport({ ratio: 1 });
        await expect(item.locator(marker("label"))).toBeInViewport({
          ratio: 1,
        });
        await expect(
          trigger.locator("[data-menu-submenu-arrow]")
        ).toBeInViewport({ ratio: 1 });
        expect(await trigger.boundingBox()).toEqual(before);
        expect(await trigger.evaluate(hitsCenter)).toBe(true);
        expect(await item.evaluate(hitsCenter)).toBe(true);
        expect(
          await submenu.evaluate(
            (element) => element.scrollWidth === element.clientWidth
          )
        ).toBe(true);
        await item.press("Escape");
        await expect(trigger).toBeFocused();
      });

      test(`${framework} moves focus into the adjacent submenu in ${dir} at ${width}px`, async ({
        page,
      }) => {
        await page.emulateMedia({
          colorScheme: dir === "rtl" ? "dark" : "light",
          reducedMotion: "reduce",
        });
        await page.setViewportSize({
          width,
          height: width === 1000 ? 800 : 540,
        });
        await ready(
          page,
          framework,
          `case=expressive&dir=${dir}&variant=${width === 1000 ? "standard" : "vibrant"}`
        );
        await triggerAt(page).press("ArrowDown");
        const trigger = popupAt(page).getByRole("menuitem", { name: "Export" });
        await popupAt(page)
          .getByRole("menuitem", { name: "Rename" })
          .press("ArrowDown");
        await expect(trigger).toBeFocused();
        await trigger.press(dir === "ltr" ? "ArrowRight" : "ArrowLeft");
        const submenu = page.getByRole("menu", { name: "Export" });
        await expect(submenu).not.toHaveCSS("box-shadow", "none");
        await expect(submenu).toHaveAttribute(
          "data-side",
          dir === "ltr" ? "right" : "left"
        );
        const pdf = submenu.getByRole("menuitem", { name: "PDF" });
        await expect(pdf).toBeFocused();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expect(popupAt(page)).toHaveCSS("border-radius", "8px");
        await expect(trigger).toHaveCSS(
          `border-top-${dir === "ltr" ? "right" : "left"}-radius`,
          "24px"
        );
        await expect(trigger).toHaveCSS(
          `border-top-${dir === "ltr" ? "left" : "right"}-radius`,
          "4px"
        );
        await pdf.press("ArrowDown");
        const plain = submenu.getByRole("menuitem", { name: "Plain text" });
        await expect(plain).toBeFocused();
        await expect(submenu).toBeInViewport({ ratio: 1 });
        const parentEdge = await trigger.evaluate(
          (element, rtl) =>
            rtl
              ? element.getBoundingClientRect().left
              : element.getBoundingClientRect().right,
          dir === "rtl"
        );
        const childEdge = await submenu.evaluate(
          (element, rtl) =>
            rtl
              ? element.getBoundingClientRect().right
              : element.getBoundingClientRect().left,
          dir === "rtl"
        );
        expect(Math.abs(childEdge - parentEdge)).toBeLessThan(1);
        await plain.press("Escape");
        await expect(submenu).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.press(dir === "ltr" ? "ArrowRight" : "ArrowLeft");
        await pdf.press("Enter");
        await expect(popupAt(page)).toBeHidden();
        await expect(page.locator("[data-menu-fixture]")).toHaveAttribute(
          "data-action",
          "pdf"
        );
      });
    }
  }

  test(`${framework} uses a focusable context invoker`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page, framework, "case=expressive&invoker=context");
    const trigger = page.locator(marker("context-trigger"));
    await trigger.click({ button: "right", position: { x: 20, y: 20 } });
    const popup = popupAt(page);
    await expect(popup).toBeVisible();
    const bounds = await popup.boundingBox();
    expect(bounds?.x).toBeCloseTo(44, 0);
    await popup.getByRole("menuitem", { name: "Rename" }).press("Escape");
    await expect(popup).toBeHidden();
    await trigger.focus();
    await trigger.press("Shift+F10");
    await expect(popup).toBeVisible();
    await expect(popup.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  });

  for (const density of [0, -1, -2, -3]) {
    test(`${framework} keeps targets reachable at density ${density}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await ready(page, framework, `case=expressive&density=${density}`);
      await triggerAt(page).press("ArrowDown");
      const popup = popupAt(page);
      await expect(popup).toHaveCSS(
        "padding-block-start",
        `${8 + density * 2}px`
      );
      const heights = await popup
        .getByRole("menuitem")
        .evaluateAll((rows) =>
          rows.map((row) => row.getBoundingClientRect().height)
        );
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(48);
    });
  }

  test(`${framework} wraps long labels and scrolls to keyboard focus`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 400 });
    await ready(page, framework, "case=long");
    await triggerAt(page).press("ArrowDown");
    const popup = popupAt(page);
    const first = popup.getByRole("menuitem").first();
    await expect(first).toBeFocused();
    const firstBounds = await first.boundingBox();
    expect(firstBounds?.height).toBeGreaterThan(48);
    await first.press("End");
    const last = popup.getByRole("menuitem").last();
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });
    expect(
      await popup.evaluate((element) => ({
        scrolled: element.scrollTop > 0,
        fitsInline: element.scrollWidth === element.clientWidth,
      }))
    ).toEqual({ scrolled: true, fitsInline: true });
    await last.press("Escape");
    await expect(triggerAt(page)).toBeFocused();
  });

  for (const [search, durations] of [
    ["region=full", [0.15, 0.408333, 0.408333]],
    ["region=reduced", [0.15, 0, 0]],
    ["motion=instant", [0, 0, 0]],
  ] as const) {
    test(`${framework} applies Menu motion setting ${search}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await ready(page, framework, search);
      await triggerAt(page).press("ArrowDown");
      const popup = popupAt(page);
      await expect(popup).toBeVisible();
      expect(
        await popup.evaluate((element) =>
          getComputedStyle(element)
            .transitionDuration.split(", ")
            .map(Number.parseFloat)
        )
      ).toEqual(durations);
    });
  }
}

test("Web composes a compact sheet for longer action labels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 540 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page, "web", "case=sheet");
  const trigger = page.getByRole("button", { name: "Download options" });
  await trigger.press("ArrowDown");
  const sheet = page.getByRole("menu", { name: "Download options" });
  await expect(sheet).toHaveAttribute("data-presentation", "sheet");
  const first = sheet.getByRole("menuitem").first();
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport({ ratio: 1 });
  const bounds = await sheet.boundingBox();
  expect(bounds?.width).toBe(360);
  expect((bounds?.y ?? 0) + (bounds?.height ?? 0)).toBeCloseTo(540, 0);
  await first.press("Escape");
  await expect(trigger).toBeFocused();
});

test("Web composes a searchable suggestion list with a combobox", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page, "web", "case=filter");
  const input = page.getByRole("combobox", { name: "Departure city" });
  await input.fill("San");
  const list = page.getByRole("listbox");
  await expect(list.getByRole("option")).toHaveText([
    "Santiago",
    "San Francisco",
    "San Jose",
  ]);
  await input.pressSequentially(" J");
  await expect(list.getByRole("option")).toHaveText(["San Jose"]);
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(input).toHaveValue("San Jose");
  await expect(input).toBeFocused();
  await expect(list).toBeHidden();
});

test.describe("initially open Menu with a late Theme change", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 280, height: 540 } });

  for (const framework of frameworks) {
    test(`${framework} preserves wheel scrolling when the popup corners change`, async ({
      page,
    }) => {
      await page.goto(
        `/cases/menu/${framework}?case=expressive&open=true&dir=ltr&variant=vibrant`
      );
      const popup = popupAt(page);
      await expect(popup).toHaveCSS("border-radius", "16px");
      await page.evaluate(() => {
        // In script-blocked Firefox, the anchored popup picks up changes to the loaded stylesheet.
        document.styleSheets[0]?.insertRule(
          "[role=menu] { --md-menu-container-shape: var(--md-sys-shape-corner-small) }"
        );
      });
      await popup.hover();
      await page.mouse.wheel(0, 320);
      await expect(popup).toHaveCSS("border-radius", "8px");
      await expect(
        popup.getByRole("menuitemradio", { name: "Grid" })
      ).toBeInViewport({ ratio: 1 });
    });
  }
});
