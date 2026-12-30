/* oxlint-disable no-await-in-loop */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import {
  boundsInViewport,
  fixtureAt,
  placementMedia,
  popupAt,
  supportsAnchoring,
  triggerAt,
} from "./initial-placement.js";

const layouts = [
  {
    name: "translated ancestor",
    style:
      "body { position: fixed; inset: 10px; transform: translate(4px, -3px); }",
    viewport: { width: 320, height: 312 },
  },
  {
    name: "paint containment",
    style: "body { position: fixed; inset: 8px; contain: paint; }",
    viewport: { width: 340, height: 360 },
  },
  {
    name: "vertical-rl",
    style: "html { writing-mode: vertical-rl; }",
    viewport: { width: 390, height: 380 },
  },
  {
    name: "vertical-lr",
    style: "html { writing-mode: vertical-lr; }",
    viewport: { width: 400, height: 390 },
  },
] as const;

const reachGrid = async (
  page: Page,
  layout: (typeof layouts)[number],
  active: boolean
) => {
  const popup = popupAt(page);
  const grid = popup.getByRole("menuitemradio", { name: "Grid" });
  const mode = layout.name.startsWith("vertical")
    ? layout.name
    : "horizontal-tb";
  await expect(popup).toHaveCSS("writing-mode", mode);
  const trigger = await boundsInViewport(triggerAt(page), layout.viewport);
  const box = await boundsInViewport(popup, layout.viewport);
  // Firefox can report an intersection ratio of 1 when the popover clips a row.
  const insidePopup = async () =>
    await grid.evaluate((element, bounds) => {
      const row = element.getBoundingClientRect();
      return (
        row.x >= bounds.x &&
        row.y >= bounds.y &&
        row.right <= bounds.x + bounds.width &&
        row.bottom <= bounds.y + bounds.height
      );
    }, box);
  if (mode === "horizontal-tb") {
    expect(box.y + box.height).toBeLessThan(trigger.y);
  }
  if (active || mode === "horizontal-tb") {
    expect(await insidePopup()).toBe(false);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const delta = mode === "vertical-rl" ? -box.width : box.width;
    await page.mouse.wheel(
      mode === "horizontal-tb" ? 0 : delta,
      mode === "horizontal-tb" ? layout.viewport.height : 0
    );
  }
  await expect.poll(insidePopup).toBe(true);
  await expect(grid).toBeInViewport({ ratio: 1 });
  expect(
    await grid.evaluate((element) => {
      const row = element.getBoundingClientRect();
      return element.contains(
        document.elementFromPoint(row.x + row.width / 2, row.y + row.height / 2)
      );
    })
  ).toBe(true);
  expect(await popup.boundingBox()).toEqual(box);
  expect(await triggerAt(page).boundingBox()).toEqual(trigger);
};

test.use(placementMedia);

for (const framework of frameworks) {
  for (const direction of ["ltr", "rtl"]) {
    test(`${framework} Menu reaches Grid across containing blocks and writing modes in ${direction}`, async ({
      page,
      browser,
      baseURL,
    }) => {
      test.slow();

      const path = `/cases/menu/${framework}?case=edge&dir=${direction}`;
      const blocked = await browser.newPage({
        baseURL,
        javaScriptEnabled: false,
        ...placementMedia,
      });
      try {
        const anchors = await supportsAnchoring(page);
        for (const layout of layouts) {
          await test.step(layout.name, async () => {
            // The generated fallback only covers a compact viewport before activation.
            if (anchors || layout.viewport.height <= 320) {
              await blocked.setViewportSize(layout.viewport);
              await blocked.route(
                `**${path}&open=true`,
                async (route) => {
                  const response = await route.fetch();
                  const html = await response.text();
                  await route.fulfill({
                    response,
                    body: html.replace(
                      "</head>",
                      `<style>${layout.style}</style></head>`
                    ),
                  });
                },
                { times: 1 }
              );
              await blocked.goto(`${path}&open=true`);
              await expect(fixtureAt(blocked)).not.toHaveAttribute(
                "data-ready"
              );
              await reachGrid(blocked, layout, false);
            }
            await page.setViewportSize(layout.viewport);
            await page.goto(path);
            await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
            await page.addStyleTag({ content: layout.style });
            const trigger = triggerAt(page);
            await trigger.press("ArrowDown");
            await expect(
              popupAt(page).getByRole("menuitem", { name: "Rename" })
            ).toBeFocused();
            await reachGrid(page, layout, true);
            await page.keyboard.press("End");
            const grid = popupAt(page).getByRole("menuitemradio", {
              name: "Grid",
            });
            await expect(grid).toBeFocused();
            await page.keyboard.press("Escape");
            await expect(trigger).toBeFocused();
          });
        }
      } finally {
        await blocked.close();
      }
    });
  }
}
