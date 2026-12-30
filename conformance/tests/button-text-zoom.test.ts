/* oxlint-disable no-await-in-loop */
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { expect, firefox, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../fixtures/shared.js";

// Firefox reads its global zoom from the closed profile's content preferences.
// Let the pinned browser create its own schema during the normal-size run.
const doubleText = (profile: string): void => {
  const database = new DatabaseSync(path.join(profile, "content-prefs.sqlite"));
  try {
    database.exec(`
      INSERT INTO settings (name) VALUES ('browser.content.full-zoom');
      INSERT INTO prefs (groupID, settingID, value, timestamp)
      VALUES (NULL, last_insert_rowid(), 2, unixepoch());
    `);
  } finally {
    database.close();
  }
};

const checkBounds = async (
  control: Locator,
  width: number,
  zoom: number,
  direction: string,
  state: "on" | "off"
): Promise<void> => {
  await expect(control.locator(`[data-pilot-glyph="${state}"]`)).toBeVisible();
  const geometry = await control.evaluate((element, activeGlyph) => {
    const surface = element.querySelector('[data-ui-m3e="button-surface"]');
    const icon = element.querySelector('[data-ui-m3e="button-leading-icon"]');
    const text = element.querySelector('[data-ui-m3e="button-label"]');
    if (!(surface && icon && text)) {
      throw new TypeError("Missing stretched Button Parts.");
    }
    const face = surface.getBoundingClientRect();
    const glyph = icon.getBoundingClientRect();
    const bookmark = icon
      .querySelector(`[data-pilot-glyph="${activeGlyph}"]`)
      ?.getBoundingClientRect();
    const labelBox = text.getBoundingClientRect();
    const range = new Range();
    range.selectNodeContents(text);
    const lines = [...range.getClientRects()];
    return {
      viewport: innerWidth,
      iconWidth: glyph.width,
      bookmarkWidth: bookmark?.width,
      bookmarkHeight: bookmark?.height,
      contained:
        bookmark?.left === glyph.left &&
        bookmark.top === glyph.top &&
        bookmark.right === glyph.right &&
        bookmark.bottom === glyph.bottom &&
        glyph.left >= face.left &&
        glyph.right <= face.right &&
        glyph.top >= face.top &&
        glyph.bottom <= face.bottom,
      faceWidth: face.width,
      lines: lines.length,
      visible: lines.every(
        (line) =>
          line.width > 0 &&
          line.left >= face.left &&
          line.right <= face.right &&
          line.top >= face.top &&
          line.bottom <= face.bottom &&
          element.contains(
            document.elementFromPoint(
              line.left + line.width / 2,
              line.top + line.height / 2
            )
          )
      ),
      lineHeight: lines[0]?.height,
      overflow:
        text.scrollWidth > text.clientWidth ||
        text.scrollHeight > text.clientHeight,
      leading: glyph.left < labelBox.left ? "ltr" : "rtl",
      separate: glyph.right <= labelBox.left || glyph.left >= labelBox.right,
    };
  }, state);
  expect(geometry).toMatchObject({
    viewport: width,
    iconWidth: 20,
    bookmarkWidth: 20,
    bookmarkHeight: 20,
    contained: true,
    faceWidth: Math.min(width - 16, 672 * zoom),
    lines: width === 320 && zoom === 2 ? 2 : 1,
    visible: true,
    overflow: false,
    leading: direction,
    separate: true,
  });
  expect(geometry.lineHeight).toBeGreaterThan(14 * zoom);
};

const checkToggle = async (
  page: Page,
  width: number,
  zoom: number,
  direction: string
): Promise<void> => {
  await page.setViewportSize({ height: 700, width });
  await page.evaluate((dir) => {
    document.documentElement.dir = dir;
  }, direction);
  const control = page.locator("#button-stretched");
  await control.scrollIntoViewIfNeeded();
  await expect(control).toHaveAccessibleName("Save this draft for later");
  const label = control.locator('[data-ui-m3e="button-label"]');
  await expect(label).toHaveCSS("font-size", `${14 * zoom}px`);
  await checkBounds(control, width, zoom, direction, "off");
  await control.click();
  await expect(control).toHaveAttribute("aria-pressed", "true");
  await checkBounds(control, width, zoom, direction, "on");
  await control.press("Space");
  await expect(control).toHaveAttribute("aria-pressed", "false");
};

test("Firefox text zoom preserves the stretched Button label and activation", async ({
  browserName,
  baseURL,
}, info) => {
  test.skip(browserName !== "firefox", "Uses Firefox text-only zoom.");

  test.slow();

  const profile = info.outputPath("firefox");
  for (const zoom of [1, 2]) {
    if (zoom === 2) {
      doubleText(profile);
    }
    const context = await firefox.launchPersistentContext(profile, {
      baseURL,
      firefoxUserPrefs: { "browser.zoom.full": false },
    });
    try {
      const page = await context.newPage();
      for (const framework of frameworks) {
        await page.goto(`/fixtures/buttons-${framework}`);
        await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
          "data-ready",
          ""
        );
        for (const width of [320, 1050]) {
          for (const direction of ["ltr", "rtl"]) {
            await test.step(`${framework} at ${zoom * 100}% in ${width}px ${direction}`, async () => {
              await checkToggle(page, width, zoom, direction);
            });
          }
        }
      }
    } finally {
      await context.close();
    }
  }
});

for (const framework of frameworks) {
  test(`${framework} Button preserves caller SVG dimensions in both icon slots`, async ({
    page,
  }) => {
    await page.goto(`/fixtures/buttons-${framework}`);
    await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
      "data-ready",
      ""
    );
    const button = page.locator("#icon-and-label");
    for (const slot of ["leading", "trailing"]) {
      const icon = button.locator(`[data-ui-m3e="button-${slot}-icon"] > svg`);
      for (const size of [12, 32]) {
        const bounds = await icon.evaluate((svg, pixels) => {
          svg.setAttribute("width", String(pixels));
          svg.setAttribute("height", String(pixels));
          const { width, height } = svg.getBoundingClientRect();
          return { width, height };
        }, size);
        expect(bounds).toEqual({ width: size, height: size });
      }
    }
  });
}
