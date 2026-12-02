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
    const fonts = await document.fonts.load('16px "Pilot Sans"');
    await document.fonts.ready;
    if (fonts.length === 0) {
      throw new Error("The pinned pilot fixture font did not load.");
    }
  });

  const locator = page.getByRole("region", { name: region });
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
