/* oxlint-disable no-await-in-loop */
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import {
  expressiveButtonRows,
  expressiveIconRows,
  namedTooltip,
} from "../fixtures/pilot-cases.js";
import { frameworks } from "../fixtures/shared.js";

const buttonFace = '[data-ui-m3e="button-surface"]';
const iconFace = '[data-ui-m3e="icon-button-surface"]';

const open = async (page: Page, framework: string): Promise<void> => {
  const response = await page.goto(`/fixtures/buttons-${framework}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
};

const readCorners = async (face: Locator) =>
  await face.evaluate(async (element) => {
    const { usedFaceRadius } = await import("../fixtures/pilot-face.js");
    return {
      face: usedFaceRadius(element),
      ring: usedFaceRadius(element, "::after"),
    };
  });

for (const framework of frameworks) {
  test.describe(framework, () => {
    test("square Button variants use the pinned rest, pressed and selected shapes", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, framework);
      const cases = expressiveButtonRows.flat();
      const expected = cases.map(({ id, size, toggle }) => {
        const radii = {
          "x-small": { press: 8, rest: 12, selected: 16 },
          small: { press: 8, rest: 12, selected: 20 },
          medium: { press: 12, rest: 16, selected: 28 },
          large: { press: 16, rest: 28, selected: 48 },
          "x-large": { press: 16, rest: 28, selected: 68 },
        };
        const { press, rest, selected } = radii[size ?? "small"];
        return { id, press, rest, selected: toggle === true ? selected : rest };
      });
      const measured = await page.evaluate(async (matrix) => {
        const { usedFaceRadius } = await import("../fixtures/pilot-face.js");
        const pressed = matrix.map(({ id }) => {
          const control = document.querySelector<HTMLButtonElement>(`#${id}`);
          const face = control?.firstElementChild;
          if (control === null || face === null || face === undefined) {
            throw new TypeError(`Missing square Button fixture ${id}.`);
          }
          const corner = (): number => usedFaceRadius(face);
          const rest = corner();
          control.dispatchEvent(
            new PointerEvent("pointerdown", {
              button: 0,
              pointerId: 1,
              pointerType: "mouse",
            })
          );
          const press = corner();
          control.dispatchEvent(
            new PointerEvent("pointerup", {
              button: 0,
              pointerId: 1,
              pointerType: "mouse",
            })
          );
          if (control.getAttribute("aria-pressed") === "false") {
            control.click();
          }
          return { id, press, rest };
        });
        // oxlint-disable-next-line promise/avoid-new
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve();
            });
          });
        });
        return pressed.map((item) => {
          const face = document.querySelector(`#${item.id}`)?.firstElementChild;
          if (face === undefined || face === null) {
            throw new TypeError(`Missing selected Button fixture ${item.id}.`);
          }
          return {
            ...item,
            selected: usedFaceRadius(face),
          };
        });
      }, expected);
      expect(measured).toEqual(expected);
    });

    test("a stretched Button keeps the leading glyph and enlarged label centered", async ({
      page,
    }) => {
      await open(page, framework);
      const control = page.locator("#button-stretched");
      const off = control.locator('[data-pilot-glyph="off"]');
      const on = control.locator('[data-pilot-glyph="on"]');
      await expect(off).toBeVisible();
      await expect(on).toBeHidden();
      await control.press("Space");
      await expect(on).toBeVisible();
      await expect(off).toBeHidden();
      await expect(control).toHaveAccessibleName("Save this draft for later");

      for (const [width, dir] of [
        [320, "ltr"],
        [1050, "rtl"],
      ] as const) {
        await page.setViewportSize({ height: 700, width });
        await control.evaluate((element, direction) => {
          element.style.setProperty(
            "--md-button-label-text-font",
            "500 28px/40px sans-serif"
          );
          element.setAttribute("dir", direction);
        }, dir);
        const geometry = await control.evaluate((element) => {
          const surface = element.querySelector(
            '[data-ui-m3e="button-surface"]'
          );
          const icon = element.querySelector(
            '[data-ui-m3e="button-leading-icon"]'
          );
          const label = element.querySelector('[data-ui-m3e="button-label"]');
          if (surface === null || icon === null || label === null) {
            throw new TypeError("Missing stretched Button fixture Parts.");
          }
          const controlBox = element.getBoundingClientRect();
          const face = surface.getBoundingClientRect();
          const glyph = icon.getBoundingClientRect();
          const text = label.getBoundingClientRect();
          const groupCenter =
            (Math.min(glyph.left, text.left) +
              Math.max(glyph.right, text.right)) /
            2;
          return {
            centered: Math.abs(groupCenter - (face.left + face.right) / 2) < 1,
            faceWidth: face.width,
            font: getComputedStyle(label).fontSize,
            leading: glyph.left < text.left ? "ltr" : "rtl",
            overflow:
              label.scrollWidth > label.clientWidth ||
              label.scrollHeight > label.clientHeight,
            targetWidth: controlBox.width,
          };
        });
        expect(geometry).toEqual({
          centered: true,
          faceWidth: geometry.targetWidth,
          font: "28px",
          leading: dir,
          overflow: false,
          targetWidth: width === 320 ? 304 : 672,
        });
      }
    });

    test("real mouse presses activate the 48 CSS px box beyond both small faces", async ({
      page,
    }) => {
      await open(page, framework);
      const action = page.locator("#primary-action");
      const icon = page.locator("#primary-icon");
      for (const [control, selector, height] of [
        [action, buttonFace, 40],
        [icon, iconFace, 32],
      ] as const) {
        const face = control.locator(selector);
        await expect(control).toHaveCSS("block-size", "48px");
        await expect(face).toHaveCSS("block-size", `${String(height)}px`);
        const box = await control.boundingBox();
        if (box === null) {
          throw new TypeError("Missing fine-pointer target.");
        }
        expect(box.width).toBeGreaterThanOrEqual(48);
        await page.mouse.click(box.x + 2, box.y + 2);
        await expect(control).toHaveAttribute("data-count", "1");
      }
    });

    test("the focus ring follows both resting shapes and their pressed and selected morphs", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, framework);
      const cases = [
        {
          control: page.locator("#primary-toggle"),
          face: buttonFace,
          selected: 12,
          unselected: 20,
        },
        {
          control: page.locator("#button-square-toggle-filled-small"),
          face: buttonFace,
          selected: 20,
          unselected: 12,
        },
        {
          control: page.locator("#primary-icon-toggle"),
          face: iconFace,
          selected: 12,
          unselected: 20,
        },
        {
          control: page.locator("#icon-bookmark"),
          face: iconFace,
          selected: 20,
          unselected: 12,
        },
      ];
      await page.keyboard.press("Tab");
      for (const { control, face, selected, unselected } of cases) {
        await control.focus();
        await expect(control).toBeFocused();
        const surface = control.locator(face);
        expect(await readCorners(surface)).toEqual({
          face: unselected,
          ring: unselected + 5,
        });
        await page.keyboard.down("Space");
        expect(await readCorners(surface)).toEqual({ face: 8, ring: 13 });
        await page.keyboard.up("Space");
        await expect(control).toHaveAttribute("aria-pressed", "true");
        expect(await readCorners(surface)).toEqual({
          face: selected,
          ring: selected + 5,
        });
      }
    });

    test("repeated pointer presses activate exactly once each and spring back to rest", async ({
      page,
    }) => {
      await open(page, framework);
      const control = page.locator("#primary-action");
      await control.hover();
      const position = await control.boundingBox();
      if (position === null) {
        throw new TypeError("Missing repeated-press target.");
      }
      await page.mouse.move(
        position.x + position.width / 2,
        position.y + position.height / 2
      );
      for (const _ of [1, 2, 3, 4]) {
        await page.mouse.down();
        await page.mouse.up();
      }
      await expect(control).toHaveAttribute("data-count", "4");
      await expect(control).not.toHaveAttribute("data-ui-m3e-pressed");
      await expect(control).not.toHaveAttribute("data-ui-m3e-press-motion");
      const face = control.locator(buttonFace);
      await expect
        .poll(async () => {
          const corner = await readCorners(face);
          return corner.face;
        })
        .toBe(20);
    });
  });
}

const iconSizes = {
  "x-small": { height: 32, narrow: 28, wide: 40, rest: 12, press: 8 },
  small: { height: 40, narrow: 32, wide: 52, rest: 12, press: 8 },
  medium: { height: 56, narrow: 48, wide: 72, rest: 16, press: 12 },
  large: { height: 96, narrow: 64, wide: 128, rest: 28, press: 16 },
  "x-large": { height: 136, narrow: 104, wide: 184, rest: 28, press: 16 },
} as const;

for (const framework of frameworks) {
  test.describe(framework, () => {
    test("Icon Button uses filled by default and selected artwork preserves its name", async ({
      page,
    }) => {
      await open(page, framework);
      const control = page.getByRole("button", { name: "Bookmark draft" });
      await expect(control).toHaveAttribute("data-variant", "filled");
      await expect(control).toHaveAttribute("data-size", "small");
      await expect(control).toHaveAttribute("data-width", "uniform");
      await expect(page.locator("#primary-icon-toggle")).toHaveAttribute(
        "data-shape",
        "round"
      );
      await expect(page.locator("#icon-standard-small")).toHaveAttribute(
        "data-variant",
        "standard"
      );
      await expect(
        page.locator("#icon-standard-small").locator(iconFace)
      ).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      const outlined = control.locator('[data-pilot-glyph="off"]');
      const filled = control.locator('[data-pilot-glyph="on"]');
      await expect(outlined).toBeVisible();
      await expect(filled).toBeHidden();
      await control.press("Space");
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await expect(outlined).toBeHidden();
      await expect(filled).toBeVisible();
      await expect(control).toHaveAccessibleName("Bookmark draft");
      await control.click();
      await expect(control).toHaveAttribute("aria-pressed", "false");
      await expect(outlined).toBeVisible();
      await expect(filled).toBeHidden();
    });

    test("Icon Button narrows or widens the face independently of the hit target", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, framework);
      const matrix = expressiveIconRows.flat().map(({ id, size, width }) => {
        const metrics = iconSizes[size ?? "small"];
        const faceWidth = width === "narrow" ? metrics.narrow : metrics.wide;
        return {
          id,
          faceHeight: metrics.height,
          faceWidth,
          press: metrics.press,
          rest: metrics.rest,
          targetHeight: Math.max(48, metrics.height),
          targetWidth: Math.max(48, faceWidth),
        };
      });
      const actual = await page.evaluate(async (cases) => {
        const { usedFaceRadius } = await import("../fixtures/pilot-face.js");
        return cases.map(({ id }) => {
          const control = document.querySelector<HTMLButtonElement>(`#${id}`);
          const face = control?.firstElementChild;
          if (control === null || face === null || face === undefined) {
            throw new TypeError(`Missing Icon Button fixture ${id}.`);
          }
          const box = control.getBoundingClientRect();
          const faceBox = face.getBoundingClientRect();
          const rest = usedFaceRadius(face);
          const input = { button: 0, pointerId: 1, pointerType: "mouse" };
          control.dispatchEvent(new PointerEvent("pointerdown", input));
          const press = usedFaceRadius(face);
          control.dispatchEvent(new PointerEvent("pointerup", input));
          return {
            id,
            faceHeight: faceBox.height,
            faceWidth: faceBox.width,
            press,
            rest,
            targetHeight: box.height,
            targetWidth: box.width,
          };
        });
      }, matrix);
      expect(actual).toEqual(matrix);
    });

    test("an Icon Button tooltip describes the trigger, stays open on hover, and dismisses with Escape", async ({
      page,
    }) => {
      await page.goto(`/fixtures/buttons-${framework}?tooltip`);
      await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
        "data-ready",
        ""
      );
      const region = page.getByRole("region", { name: "Icon Button tooltip" });
      const control = region.getByRole("button", { name: namedTooltip.label });
      const tip = region.getByRole("tooltip", { includeHidden: true });
      await expect(control).toHaveAccessibleDescription(namedTooltip.text);
      await expect(tip).toBeHidden();
      await control.hover();
      await expect(tip).toBeVisible();
      await expect(tip).toHaveText(namedTooltip.text);
      await tip.hover();
      await expect(tip).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
      await page.mouse.move(0, 0);
      await page.keyboard.press("Tab");
      await control.focus();
      await expect(tip).toBeVisible();
      await expect(control).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
      await expect(control).toBeFocused();
    });
  });
}

for (const framework of frameworks) {
  for (const scheme of ["light", "dark", "forced"] as const) {
    test(`${framework} ${scheme} Button and Icon Button text, glyphs and focus colors retain contrast`, async ({
      page,
    }) => {
      await page.emulateMedia({
        colorScheme: scheme === "dark" ? "dark" : "light",
        forcedColors: scheme === "forced" ? "active" : "none",
        reducedMotion: "reduce",
      });
      await open(page, framework);
      await page.keyboard.press("Tab");
      const results = await page.evaluate(
        async ({ forced }) => {
          const { measureFaceContrast } =
            await import("../fixtures/pilot-face.js");
          const controls = [
            ...document.querySelectorAll<HTMLButtonElement>(
              '[id^="button-"][data-size="small"]:not([data-toggle="true"]), [id^="toggle-"][data-size="small"], [id^="icon-"][data-size="small"]:not([id^="icon-square"], [id="icon-bookmark"])'
            ),
          ];
          if (forced && !matchMedia("(forced-colors: active)").matches) {
            return null;
          }
          return controls.map((control) => {
            const face = control.firstElementChild;
            if (face === null) {
              throw new TypeError(`Missing contrast fixture ${control.id}.`);
            }
            const unmodified = measureFaceContrast(face);
            control.focus({ preventScroll: true });
            const focused = measureFaceContrast(face);
            return {
              content: unmodified.content,
              focus: focused.focus,
              focused: control.matches(":focus-visible"),
              id: control.id,
              minimum: control.dataset.uiM3e === "icon-button" ? 3 : 4.5,
            };
          });
        },
        { forced: scheme === "forced" }
      );

      test.skip(results === null, "The engine does not enable forced colors.");

      expect(results).not.toHaveLength(0);
      for (const result of results ?? []) {
        expect(result.focused, result.id).toBe(true);
        expect(result.content, result.id).toBeGreaterThanOrEqual(
          result.minimum
        );
        expect(result.focus, result.id).toBeGreaterThanOrEqual(3);
      }
    });
  }
}
