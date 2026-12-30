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

/* oxlint-disable no-await-in-loop */

import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import { closeLabel, navigationLabel, openLabel } from "./shared.js";
import type { NavigationScenario } from "./shared.js";

const part = (name: string): string => `[data-ui-m3e="navigation-${name}"]`;

const visit = async (
  page: Page,
  framework: Framework,
  scenario: NavigationScenario,
  width: number,
  direction = "ltr"
): Promise<Locator> => {
  await page.setViewportSize({ height: 560, width });
  await page.goto(
    `/cases/navigation/${framework}?scenario=${scenario}&dir=${direction}`
  );
  await expect(page.locator("[data-navigation-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  return page.getByRole("navigation", { name: navigationLabel });
};

const dimensions = async (locator: Locator) =>
  await locator.evaluate((element) => {
    const { width, height, x, y } = element.getBoundingClientRect();
    return { height, width, x, y };
  });

test("a vertical rail clips destination hits during expansion", async ({
  page,
}) => {
  const nav = await visit(page, "web", "standard", 740);
  await page.addStyleTag({
    content: `
      [data-navigation-shell] {
        writing-mode: vertical-rl;
        block-size: 600px;
        inline-size: 160px;
        --md-navigation-rail-expanded-container-width: 360px;
      }
      [data-navigation-shell] [data-ui-m3e="navigation"] { overflow: visible; }
      [data-main-content] { display: none; }
    `,
  });
  await expect(nav).toHaveCSS("height", "80px");
  const hits = await nav.evaluate(async (rail, selector) => {
    rail.querySelector<HTMLButtonElement>("[aria-expanded]")?.click();
    // oxlint-disable-next-line promise/avoid-new
    await new Promise<number>((resolve) => {
      requestAnimationFrame(resolve);
    });
    for (const animation of rail.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 50;
    }
    const item = rail.querySelector(selector);
    if (!item) {
      throw new Error("Missing destination");
    }
    const { left, width } = item.getBoundingClientRect();
    const { bottom } = rail.getBoundingClientRect();
    const hit = (y: number) =>
      item.contains(document.elementFromPoint(left + width / 2, y));
    return { inside: hit(bottom - 15), outside: hit(bottom + 15) };
  }, part("item"));
  expect(hits).toEqual({ inside: true, outside: false });
});

for (const framework of frameworks) {
  test(`${framework} expands a narrow rail at a fixed width beside independently scrolling content`, async ({
    page,
  }) => {
    const nav = await visit(page, framework, "standard", 740);
    const toggle = nav.getByRole("button", { name: "Toggle rail" });
    const home = nav.getByRole("button", { name: "Home" });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    const favorites = nav.getByRole("button", { name: "Favorites" });
    const content = page.locator("[data-main-content]");

    await expect(nav).toHaveCSS("width", "80px");
    await expect(home.locator(part("active-icon"))).toBeVisible();
    await expect(home.locator(part("icon"))).toBeHidden();
    await expect(search.locator(part("badge"))).toHaveText("3");
    await expect(favorites).toHaveCount(0);
    const compose = nav.getByRole("button", { name: "Compose" });
    await expect(compose).toBeVisible();
    await expect(compose.getByText("Compose")).toBeHidden();

    const original = await dimensions(nav);
    await content.evaluate((element) => {
      element.scrollTop = 180;
    });
    await expect
      .poll(async () => await content.evaluate((element) => element.scrollTop))
      .toBe(180);
    const scrolled = await dimensions(nav);
    expect(scrolled.y).toBe(original.y);

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toBeFocused();
    await expect(nav).toHaveCSS("width", "220px");
    await expect(nav.getByText("More destinations")).toBeVisible();
    await expect(compose.getByText("Compose")).toBeVisible();
    await expect(home).toHaveCSS("width", "220px");
    await expect(home.locator(part("indicator"))).toHaveCSS("height", "56px");
    const indicator = await dimensions(home.locator(part("indicator")));
    expect(indicator.width).toBeGreaterThan(56);
    expect(indicator.width).toBeLessThan(220);
    const hitArea = await dimensions(home);
    expect(indicator.x - hitArea.x).toBe(20);
    await search.click({
      position: { x: hitArea.width - 10, y: hitArea.height / 2 },
    });
    await expect(search).toHaveAttribute("aria-current", "page");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);

    await favorites.press("Enter");
    await expect(favorites).toHaveAttribute("aria-current", "page");
    await expect(content).toHaveAttribute("data-destination", "favorites");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);
    await toggle.press("Space");
    await expect(toggle).toBeFocused();
    await expect(nav).toHaveCSS("width", "80px");
    await expect(favorites).toHaveCount(0);
    await toggle.press("Space");
    await expect(favorites).toHaveAttribute("aria-current", "page");
    await expect(content).toHaveAttribute("data-destination", "favorites");
    expect(await content.evaluate((element) => element.scrollTop)).toBe(180);
    await expect(home).not.toHaveAttribute("aria-current");
    expect(
      await page.evaluate(() => window.navigationFixture.keepsNodes())
    ).toBe(true);
  });

  test(`${framework} centers horizontal destinations at medium widths and preserves the selected button across layouts`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const nav = await visit(page, framework, "medium", 599);
    const content = page.locator("[data-main-content]");
    await content.evaluate((element) => {
      element.scrollTop = 120;
    });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    await search.press("Space");

    for (const [width, direction, indicatorHeight] of [
      [599, "row", "32px"],
      [600, "row", "40px"],
      [839, "row", "40px"],
      [840, "column", "56px"],
      [600, "row", "40px"],
    ] as const) {
      await page.setViewportSize({ height: 560, width });
      await expect(search).toBeFocused();
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(nav).toHaveCSS("flex-direction", direction);
      expect(await content.evaluate((element) => element.scrollTop)).toBe(120);
      const bounds = await dimensions(nav);
      expect(direction === "row" ? bounds.y + bounds.height : bounds.y).toBe(
        direction === "row" ? 560 : 0
      );
      await expect(search.locator(part("indicator"))).toHaveCSS(
        "height",
        indicatorHeight
      );
      if (indicatorHeight === "40px") {
        const home = await dimensions(
          nav.getByRole("button", { name: "Home" })
        );
        const saved = await dimensions(
          nav.getByRole("button", { name: "Saved" })
        );
        expect(Math.abs(home.x - (width - saved.x - saved.width))).toBeLessThan(
          1
        );
        expect(
          Math.abs(saved.x + saved.width - home.x - width * 0.6)
        ).toBeLessThan(2);
      }
    }
  });

  test(`${framework} opens a hidden rail at desktop and compact widths with logical free corners and modal focus`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const [width, direction, panelWidth] of [
      [1024, "ltr", 220],
      [320, "rtl", 220],
      [240, "ltr", 192],
      [240, "rtl", 192],
    ] as const) {
      const nav = await visit(page, framework, "modal", width, direction);
      const opener = page.getByRole("button", { name: openLabel });
      const dialog = page.getByRole("dialog", { name: "Destinations" });
      const close = page.getByRole("button", { name: closeLabel });
      await expect(nav).toHaveCount(0);
      await opener.press("Enter");
      await expect(dialog).toBeVisible();
      await dialog.evaluate((element) => {
        element.style.setProperty(
          "--md-navigation-rail-expanded-modal-container-color",
          "rgb(12, 34, 56)"
        );
      });
      await dialog.locator("[data-navigation-fixture]").evaluate((element) => {
        element.style.display = "block";
      });
      await expect(dialog).toHaveCSS("background-color", "rgb(12, 34, 56)");
      await expect(nav).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(nav).toHaveCSS("transition-property", "none");
      await expect
        .poll(
          async () =>
            await dialog.evaluate(
              (element) => getComputedStyle(element, "::backdrop").opacity
            )
        )
        .toBe("0.32");
      await expect(close).toBeFocused();
      expect(
        await dialog.evaluate((element) => element.matches(":modal"))
      ).toBe(true);
      await page.locator("[data-main-content] button").last().focus();
      await expect(close).toBeFocused();
      await expect(dialog).toHaveCSS(
        direction === "rtl"
          ? "border-top-left-radius"
          : "border-top-right-radius",
        "16px"
      );
      await expect(dialog).toHaveCSS(
        direction === "rtl"
          ? "border-top-right-radius"
          : "border-top-left-radius",
        "0px"
      );
      await expect(
        nav.getByRole("button", { name: "Home" }).locator(part("indicator"))
      ).toHaveCSS("width", `${panelWidth}px`);
      const bounds = await dimensions(dialog);
      expect(bounds.width).toBe(panelWidth);
      const navBounds = await dimensions(nav);
      expect(navBounds.width).toBe(panelWidth);
      expect(navBounds.height).toBe(560);
      expect(direction === "rtl" ? bounds.x + bounds.width : bounds.x).toBe(
        direction === "rtl" ? width : 0
      );
      const search = nav.getByRole("button", { name: "Search, 3 new results" });
      await search.click({
        position: { x: direction === "rtl" ? 10 : panelWidth - 10, y: 28 },
      });
      await expect(search).toHaveAttribute("aria-current", "page");
      await expect(page.locator("[data-main-content]")).toHaveAttribute(
        "data-destination",
        "search"
      );
      const favorites = nav.getByRole("button", { name: "Favorites" });
      await favorites.press("Enter");
      await expect(favorites).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
      await opener.press("Enter");
      await expect(favorites).toHaveAttribute("aria-current", "page");
      await page.mouse.click(direction === "rtl" ? 10 : width - 10, 200);
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
  });

  test(`${framework} uses the nearest reduced-motion region for rail width and indicator entry`, async ({
    page,
  }) => {
    const nav = await visit(page, framework, "standard", 740);
    const toggle = nav.getByRole("button", { name: "Toggle rail" });
    const search = nav.getByRole("button", { name: "Search, 3 new results" });
    await expect(nav).not.toHaveCSS("transition-duration", "0s");
    await nav.evaluate((element) => {
      element.dataset.uiM3eMotion = "reduced";
    });
    await toggle.press("Enter");
    await expect(nav).toHaveCSS("width", "220px");
    await expect(nav).toHaveCSS("transition-duration", "0s");
    await search.press("Enter");
    await expect(search).toHaveAttribute("aria-current", "page");
    expect(
      await search
        .locator(part("indicator"))
        .evaluate(
          (element) => getComputedStyle(element, "::after").animationDuration
        )
    ).toBe("0s");
  });
}

const readableLabels = async (
  nav: Locator,
  count: number,
  singleLine: boolean
) => {
  const items = nav.locator(part("item"));
  await expect(items).toHaveCount(count);
  await expect
    .poll(
      async () =>
        await items.evaluateAll(
          (buttons, { oneLine, selector }) =>
            buttons
              .filter((button) => {
                const labels = button.querySelectorAll(selector);
                const [label] = labels;
                if (
                  labels.length !== 1 ||
                  !label?.textContent?.trim() ||
                  !label.checkVisibility({
                    opacityProperty: true,
                    visibilityProperty: true,
                  })
                ) {
                  return true;
                }
                const bounds = button.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(label);
                const lines = [...range.getClientRects()];
                return (
                  lines.length === 0 ||
                  (oneLine && lines.length !== 1) ||
                  lines.some(
                    (line) =>
                      line.width === 0 ||
                      line.left < bounds.left ||
                      line.right > bounds.right ||
                      line.top < bounds.top ||
                      line.bottom > bounds.bottom ||
                      line.left < 0 ||
                      line.right > innerWidth ||
                      line.top < 0 ||
                      line.bottom > innerHeight
                  ) ||
                  label.scrollWidth > label.clientWidth ||
                  label.scrollHeight > label.clientHeight
                );
              })
              .map((button) => button.textContent),
          { oneLine: singleLine, selector: part("label") }
        )
    )
    .toEqual([]);
};

const checkBadge = async (item: Locator, direction: string, size: number) => {
  const badge = item.locator(part("badge"));
  await expect(badge).toBeVisible();
  const { mark, icon, label } = await item.evaluate(
    (button, selectors) => {
      const bounds = (selector: string) => {
        const element = button.querySelector(selector);
        if (!element) {
          throw new Error(`Missing Navigation part ${selector}`);
        }
        const { height, width, x, y } = element.getBoundingClientRect();
        return { height, width, x, y };
      };
      return {
        mark: bounds(selectors.badge),
        icon: bounds(selectors.icon),
        label: bounds(selectors.label),
      };
    },
    { badge: part("badge"), icon: part("icon"), label: part("label") }
  );
  expect(mark.width).toBe(size);
  expect(mark.height).toBe(size);
  expect(mark.y).toBeLessThanOrEqual(icon.y);
  expect(mark.y + mark.height).toBeGreaterThan(icon.y);
  const center = mark.x + mark.width / 2;
  expect(
    direction === "rtl"
      ? center < icon.x + icon.width / 2
      : center > icon.x + icon.width / 2
  ).toBe(true);
  if (label.y < icon.y + icon.height) {
    expect(
      direction === "rtl"
        ? mark.x - label.x - label.width
        : label.x - mark.x - mark.width
    ).toBeGreaterThanOrEqual(0);
  }
};

for (const framework of frameworks) {
  for (const direction of ["ltr", "rtl"]) {
    test(`${framework} keeps expanded rows stable during rail motion in ${direction}`, async ({
      page,
    }) => {
      for (const reducedMotion of ["no-preference", "reduce"] as const) {
        await page.emulateMedia({ reducedMotion });
        const nav = await visit(page, framework, "standard", 740, direction);
        await expect(nav).toHaveCSS("width", "80px");
        const toggle = nav.getByRole("button", { name: "Toggle rail" });
        await toggle.focus();
        const frames = await nav.evaluate(
          async (rail, selectors) => {
            rail.querySelector<HTMLButtonElement>("[aria-expanded]")?.click();
            // oxlint-disable-next-line promise/avoid-new
            await new Promise<number>((resolve) => {
              requestAnimationFrame(resolve);
            });
            const animations = rail.getAnimations({ subtree: true });
            const resize = rail
              .getAnimations()
              .find((entry) => "transitionProperty" in entry);
            const duration = Number(
              resize?.effect?.getComputedTiming().duration ?? 0
            );
            return (duration ? [0, 0.1, 0.25, 0.5, 1] : [1]).map((progress) => {
              for (const animation of animations) {
                if (progress === 1) {
                  animation.finish();
                } else {
                  animation.pause();
                  animation.currentTime = duration * progress;
                }
              }
              const rows = [...rail.querySelectorAll(selectors.item)].map(
                (item) => {
                  const { top, height } = item.getBoundingClientRect();
                  const range = document.createRange();
                  const label = item.querySelector(selectors.label);
                  if (!label) {
                    throw new Error("Missing destination label");
                  }
                  range.selectNodeContents(label);
                  return { height, top, lines: range.getClientRects().length };
                }
              );
              return { rows, width: rail.getBoundingClientRect().width };
            });
          },
          { item: part("item"), label: part("label") }
        );
        const settled = frames.at(-1);
        expect(settled?.width).toBe(220);
        expect(settled?.rows).toHaveLength(5);
        if (reducedMotion === "reduce") {
          expect(frames).toHaveLength(1);
        } else {
          expect(frames.some(({ width }) => width > 80 && width < 220)).toBe(
            true
          );
          for (const frame of frames) {
            for (const [index, row] of frame.rows.entries()) {
              expect(row.lines).toBe(1);
              // The indicator spring can lift the next row by a fraction of a pixel.
              expect(
                Math.abs(row.top - (settled?.rows[index]?.top ?? Infinity))
              ).toBeLessThan(1);
              expect(row.top + row.height).toBeLessThanOrEqual(560);
            }
          }
        }
        await readableLabels(nav, 5, true);
        await expect(toggle).toBeFocused();
        await expect(nav.locator('[aria-current="page"]')).toHaveAccessibleName(
          "Home"
        );
      }
    });

    for (const [width, labelText] of [
      [160, "Account communication preferences"],
      [220, "Account communication preferences"],
      [280, "Manage your account and notification settings"],
    ] as const) {
      test(`${framework} wraps long labels within a ${width} px constrained expanded rail in ${direction}`, async ({
        page,
      }) => {
        const nav = await visit(page, framework, "standard", 740, direction);
        await page
          .locator("[data-navigation-shell]")
          .evaluate((shell, size) => {
            shell.style.inlineSize = `${size}px`;
            shell.style.setProperty(
              "--md-navigation-rail-expanded-container-width",
              "360px"
            );
          }, width);
        const toggle = nav.getByRole("button", { name: "Toggle rail" });
        await toggle.focus();
        const samples = await nav.evaluate(
          async (rail, { selector, text }) => {
            const label = rail.querySelector(selector);
            if (!label) {
              throw new Error("Missing destination label");
            }
            label.textContent = text;
            rail.querySelector<HTMLButtonElement>("[aria-expanded]")?.click();
            // oxlint-disable-next-line promise/avoid-new
            await new Promise<number>((resolve) => {
              requestAnimationFrame(resolve);
            });
            const sample = (element: Element) => {
              const animations = element.getAnimations({ subtree: true });
              return [300, 450].map((time) => {
                for (const animation of animations) {
                  animation.pause();
                  animation.currentTime = time;
                }
                const bounds = element.getBoundingClientRect();
                const target = element.querySelector(selector);
                if (!target) {
                  throw new Error("Missing expanded label");
                }
                const range = document.createRange();
                range.selectNodeContents(target);
                const lines = [...range.getClientRects()];
                return {
                  width: bounds.width,
                  wrapped: lines.length > 1,
                  visible: lines.every(
                    (line) =>
                      line.left >= bounds.left && line.right <= bounds.right
                  ),
                };
              });
            };
            const toggled = sample(rail);
            const mounted = rail.cloneNode(true);
            if (!(mounted instanceof Element)) {
              throw new TypeError("Expected a rail element");
            }
            rail.after(mounted);
            const initial = sample(mounted);
            mounted.remove();
            return [...toggled, ...initial];
          },
          { selector: part("label"), text: labelText }
        );
        for (const sample of samples) {
          expect(sample).toEqual({ width, wrapped: true, visible: true });
        }
        await expect(toggle).toBeFocused();
      });
    }

    test(`${framework} shares selection between a centered narrow rail and its expanded modal in ${direction}`, async ({
      page,
    }) => {
      const rail = await visit(page, framework, "paired", 740, direction);
      const opener = rail.getByRole("button", { name: openLabel });
      const search = rail.getByRole("button", {
        name: "Recent finds, New results",
      });
      await expect(rail).toHaveCSS("width", "80px");
      await search.press("Enter");
      await expect(search).toBeFocused();
      await expect(search).toHaveAttribute("aria-current", "page");
      await checkBadge(search, direction, 6);
      await readableLabels(rail, 3, false);
      const label = await dimensions(search.locator(part("label")));
      const home = await dimensions(rail.getByRole("button", { name: "Home" }));
      const saved = await dimensions(
        rail.getByRole("button", { name: "Saved" })
      );
      const header = await dimensions(opener);
      expect(label.height).toBe(32);
      // The space before the group includes the header's extra row gap.
      await expect(rail).toHaveCSS("row-gap", "4px");
      const gap = home.y - header.y - header.height - 4;
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeCloseTo(560 - saved.y - saved.height, 0);

      const dialog = page.locator("dialog");
      await dialog.evaluate((element) => {
        element.style.setProperty(
          "--md-navigation-rail-expanded-container-width",
          "360px"
        );
      });
      await opener.press("Enter");
      const expanded = dialog.getByRole("navigation", {
        name: "All destinations",
      });
      await expect(expanded).toHaveCSS("width", "360px");
      await expect(
        dialog.getByRole("button", { name: closeLabel })
      ).toBeFocused();
      const current = expanded.getByRole("button", {
        name: "Recent finds, New results",
      });
      await expect(current).toHaveAttribute("aria-current", "page");
      await checkBadge(current, direction, 6);
      await readableLabels(expanded, 3, true);
      const next = expanded.getByRole("button", { name: "Saved" });
      await expect(next).toHaveCSS("width", "360px");
      const pill = await dimensions(next.locator(part("indicator")));
      expect(pill.width).toBeLessThan(360);
      await next.click({
        position: { x: direction === "rtl" ? 10 : 350, y: 28 },
      });
      await expect(next).toHaveAttribute("aria-current", "page");
      await expect(page.locator("[data-main-content]")).toHaveAttribute(
        "data-destination",
        "saved"
      );
      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
      await expect(rail.locator('[aria-current="page"]')).toHaveAccessibleName(
        "Saved"
      );
      await opener.press("Enter");
      await expect(next).toHaveAttribute("aria-current", "page");
      await dialog.getByRole("button", { name: closeLabel }).click();
      await expect(opener).toBeFocused();
    });

    test(`${framework} fits four to six destinations in tall bars and keeps focus across layouts in ${direction}`, async ({
      page,
    }) => {
      for (const [scenario, count, inset] of [
        ["four", 4, 0.15],
        ["five", 5, 0.1],
        ["six", 6, 0.05],
      ] as const) {
        await page.emulateMedia({
          reducedMotion: scenario === "five" ? "reduce" : "no-preference",
        });
        const nav = await visit(page, framework, scenario, 599, direction);
        const items = nav.getByRole("button");
        await expect(items).toHaveCount(count);
        const first = items.first();
        const last = items.last();
        await last.press("Enter");
        const indicator = last.locator(part("indicator"));
        const motion = await indicator.evaluate((element) => ({
          entry: getComputedStyle(element, "::after").animationDuration,
          resize: getComputedStyle(element).transitionDuration,
        }));
        expect(motion.entry === "0s").toBe(scenario === "five");
        expect(motion.resize === "0s").toBe(scenario === "five");
        for (const [width, height] of [
          [599, "32px"],
          [600, "40px"],
          [839, "40px"],
          [840, "56px"],
        ] as const) {
          await page.setViewportSize({ height: 560, width });
          await expect(nav).toHaveCSS(
            "width",
            width === 840 ? "220px" : `${width}px`
          );
          await expect(last).toBeFocused();
          await expect(last).toHaveAttribute("aria-current", "page");
          await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
          await expect(indicator).toHaveCSS("height", height);
          await checkBadge(first, direction, 6);
          await readableLabels(nav, count, true);
          if (width !== 840) {
            const bar = await dimensions(nav);
            expect(bar.height).toBe(80);
            expect(bar.y + bar.height).toBe(560);
            const margin = width === 599 ? 0 : width * inset;
            const left = await dimensions(direction === "rtl" ? last : first);
            const right = await dimensions(direction === "rtl" ? first : last);
            expect(left.x).toBeCloseTo(margin, 0);
            expect(width - right.x - right.width).toBeCloseTo(margin, 0);
            expect(left.width).toBeCloseTo((width - 2 * margin) / count, 0);
            expect(right.width).toBeCloseTo(left.width, 0);
          }
        }
        await first.click();
        await expect(first).toHaveAttribute("aria-current", "page");
      }
    });

    test(`${framework} keeps the count badge beside its icon in responsive layouts in ${direction}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const nav = await visit(page, framework, "medium", 599, direction);
      const search = nav.getByRole("button", { name: "Search, 3 new results" });
      await search.press("Space");
      for (const width of [599, 740, 840]) {
        await page.setViewportSize({ height: 560, width });
        await expect(nav).toHaveCSS(
          "width",
          width === 840 ? "220px" : `${width}px`
        );
        await checkBadge(search, direction, 16);
      }
    });
  }
}
