import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import type { Framework } from "../fixtures/shared.js";

export const pictureCases = [
  { name: "controls", region: "Pilot controls" },
  { name: "scales-and-variants", region: "Button scales and variants" },
] as const;

export const baselineDirectory = (browser: string): URL =>
  new URL(`../baselines/${browser}/`, import.meta.url);

export const capturePilotPicture = async (
  page: Page,
  framework: Framework,
  region: string
): Promise<Buffer> => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(`/fixtures/buttons-${framework}?picture`);
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(async () => {
    const fonts = await Promise.all([
      document.fonts.load('400 16px "Pilot Sans"'),
      document.fonts.load('500 16px "Pilot Sans"'),
    ]);
    await document.fonts.ready;
    if (fonts.some((faces) => faces.length === 0)) {
      throw new Error("The pinned pilot fixture font did not load.");
    }
  });

  const locator = page.getByRole("region", { name: region });
  const controlFonts = await locator
    .getByRole("button", { includeHidden: true })
    .evaluateAll((controls) =>
      controls.map((control) => ({
        id: control.id,
        family: getComputedStyle(control).fontFamily.replaceAll('"', ""),
      }))
    );
  expect(controlFonts.length).toBeGreaterThan(0);
  expect(controlFonts.filter(({ family }) => family !== "Pilot Sans")).toEqual(
    []
  );
  const { viewport, overflows } = await locator.evaluate((element) => ({
    viewport: {
      width: window.innerWidth,
      height: Math.max(
        window.innerHeight,
        Math.ceil(element.getBoundingClientRect().bottom)
      ),
    },
    overflows:
      element.scrollWidth > element.clientWidth ||
      element.scrollHeight > element.clientHeight,
  }));
  expect(
    overflows,
    `The "${region}" picture must fit all of its contents.`
  ).toBe(false);
  await page.setViewportSize(viewport);
  await expect(locator).toBeInViewport({ ratio: 1 });
  return await locator.screenshot({ animations: "disabled", scale: "css" });
};
