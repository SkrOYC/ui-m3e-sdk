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

import { writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import { assertMatchesPicture } from "../../pictures/compare.js";
import { baselineDirectory } from "../navigation/pictures.js";
import {
  assertActionsReachable,
  boundsInViewport,
  compactViewport,
  fixtureAt,
  placementMedia,
  popupAt,
  supportsAnchoring,
  triggerAt,
} from "./initial-placement.js";

const largerViewport = { width: 360, height: 640 };
const tallViewport = { width: 360, height: 900 };

// The block side is the Foundation Library's choice after activation.
const placements = [
  {
    name: "block-end inline-end corner",
    param: "edge",
    side: "top",
    viewports: [compactViewport, largerViewport],
  },
  {
    name: "block-end inline-start corner",
    param: "edge-start",
    side: "top",
    viewports: [compactViewport, largerViewport],
  },
  {
    name: "block-start inline-end corner",
    param: "top-end",
    side: "bottom",
    viewports: [compactViewport, largerViewport],
  },
  {
    name: "mid-height inline-end edge with room on both sides",
    param: "mid-end",
    side: "bottom",
    viewports: [tallViewport],
  },
] as const;
const screenshotOptions = { animations: "disabled", scale: "css" } as const;
// Chromium 125 has anchor positioning but no `anchor-scope`, so it takes the
// generated fallback natively.
const fallbackProject = "oldest-chromium";

const openPicture = async (page: Page, path: string) => {
  await page.route(`**${path}`, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const html = body.replace(
      "</head>",
      '<link rel="stylesheet" href="/cases/navigation/picture-fixture.css"><link rel="stylesheet" href="/cases/menu/overlay-picture.css"></head>'
    );
    await route.fulfill({ response, body: html });
  });
  await page.goto(path);
  await expect
    .poll(
      async () =>
        await page.evaluate(() =>
          [...document.fonts]
            .filter(
              ({ family, status }) =>
                family.replaceAll('"', "") === "Fixture Roboto" &&
                status === "loaded"
            )
            .map(({ weight }) => weight)
            .toSorted()
        )
    )
    .toEqual(["400", "500"]);
  await page.mouse.move(compactViewport.width / 2, compactViewport.height - 1);
};

const withBlockedScripts = async <T>(
  browser: Browser,
  baseURL: string | undefined,
  viewport: { width: number; height: number },
  read: (page: Page) => Promise<T>
): Promise<T> => {
  const context = await browser.newContext({
    baseURL,
    viewport,
    javaScriptEnabled: false,
    ...placementMedia,
  });
  try {
    return await read(await context.newPage());
  } finally {
    await context.close();
  }
};

const injectSubtreeDirection = async (
  page: Page,
  path: string,
  dir: "ltr" | "rtl"
) => {
  await page.route(`**${path}`, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body.replace("<main ", `<main dir="${dir}" `),
    });
  });
};

test.use(placementMedia);

for (const framework of frameworks) {
  for (const dir of ["ltr", "rtl"] as const) {
    for (const placement of placements) {
      for (const viewport of placement.viewports) {
        test(`${framework} initially open Menu at the ${placement.name} at ${viewport.width} × ${viewport.height} stays reachable in ${dir}`, async ({
          baseURL,
          browser,
          page,
        }, testInfo) => {
          await page.setViewportSize(viewport);
          const path = `/cases/menu/${framework}?case=${placement.param}&open=true&dir=${dir}`;
          const withPictures =
            placement.param === "edge" && viewport === compactViewport;
          const served = await withBlockedScripts(
            browser,
            baseURL,
            viewport,
            async (blocked) => {
              await (withPictures
                ? openPicture(blocked, path)
                : blocked.goto(path));
              const anchored = await supportsAnchoring(blocked);
              expect(anchored).toBe(testInfo.project.name !== fallbackProject);

              test.skip(
                !anchored && viewport !== compactViewport,
                "The generated fallback only keeps the Menu reachable at 280 × 280 and doesn't reproduce the activated placement elsewhere."
              );

              await expect(fixtureAt(blocked)).not.toHaveAttribute(
                "data-ready"
              );
              await expect(popupAt(blocked)).not.toHaveAttribute("data-side");
              const before = await boundsInViewport(popupAt(blocked), viewport);
              const trigger = await boundsInViewport(
                triggerAt(blocked),
                viewport
              );
              if (anchored) {
                if (placement.side === "top") {
                  expect(before.y + before.height).toBeLessThan(trigger.y);
                } else {
                  expect(before.y).toBeGreaterThan(trigger.y + trigger.height);
                }
              }
              const blockedPicture = withPictures
                ? await blocked.screenshot(screenshotOptions)
                : undefined;
              await assertActionsReachable(blocked, viewport);
              return { anchored, before, trigger, blockedPicture };
            }
          );
          const { anchored, before, trigger, blockedPicture } = served;

          await (withPictures ? openPicture(page, path) : page.goto(path));
          await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
          const popup = popupAt(page);
          await expect(popup).toHaveAttribute("data-side", placement.side);
          await expect(popup).toHaveCSS("opacity", "1");
          const after = await boundsInViewport(popup, viewport);
          expect(await boundsInViewport(triggerAt(page), viewport)).toEqual(
            trigger
          );
          await testInfo.attach("Menu placement", {
            body: JSON.stringify(
              { browser: browser.version(), before, after, trigger },
              null,
              2
            ),
            contentType: "application/json",
          });
          if (anchored) {
            for (const dimension of ["x", "y", "width", "height"] as const) {
              expect(
                Math.abs(before[dimension] - after[dimension])
              ).toBeLessThanOrEqual(1);
            }
          }

          if (blockedPicture !== undefined) {
            const directory = baselineDirectory("menu", testInfo.project.name);
            const baseline = new URL(
              `edge-vertical-script-blocked-${dir}.png`,
              directory
            );
            try {
              await assertMatchesPicture(blockedPicture, baseline);
            } catch (error) {
              const picturePath = testInfo.outputPath("script-blocked.png");
              await writeFile(picturePath, blockedPicture);
              await testInfo.attach("Script-blocked Menu picture", {
                path: picturePath,
                contentType: "image/png",
              });
              throw error;
            }
            await assertMatchesPicture(
              await page.screenshot(screenshotOptions),
              new URL(`edge-vertical-activated-${dir}.png`, directory)
            );
          }
        });
      }
    }

    test(`${framework} ordinary compact Menu preserves bounds in ${dir}`, async ({
      baseURL,
      browser,
      page,
    }, testInfo) => {
      await page.setViewportSize(compactViewport);
      const path = `/cases/menu/${framework}?open=true&dir=${dir}`;
      const { anchored, before } = await withBlockedScripts(
        browser,
        baseURL,
        compactViewport,
        async (blocked) => {
          await blocked.goto(path);
          await expect(fixtureAt(blocked)).not.toHaveAttribute("data-ready");
          return {
            anchored: await supportsAnchoring(blocked),
            before: await boundsInViewport(popupAt(blocked), compactViewport),
          };
        }
      );

      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      await expect(popupAt(page)).toHaveAttribute("data-side", "bottom");
      const after = await boundsInViewport(popupAt(page), compactViewport);
      // The generated fallback is viewport-relative at this height, so only
      // the anchored path reproduces the activated bounds.
      if (anchored) {
        for (const dimension of ["x", "y", "width", "height"] as const) {
          expect(
            Math.abs(before[dimension] - after[dimension])
          ).toBeLessThanOrEqual(1);
        }
      }
      await testInfo.attach("Menu placement", {
        body: JSON.stringify(
          { browser: browser.version(), before, after },
          null,
          2
        ),
        contentType: "application/json",
      });
    });
  }

  for (const [documentDir, subtreeDir] of [
    ["ltr", "rtl"],
    ["rtl", "ltr"],
  ] as const) {
    test(`${framework} ordinary Menu in a ${subtreeDir} subtree of a ${documentDir} document preserves bounds`, async ({
      baseURL,
      browser,
      page,
    }, testInfo) => {
      const viewport = { width: 1000, height: 800 };
      await page.setViewportSize(viewport);
      const path = `/cases/menu/${framework}?open=true&dir=${documentDir}`;
      const before = await withBlockedScripts(
        browser,
        baseURL,
        viewport,
        async (blocked) => {
          await injectSubtreeDirection(blocked, path, subtreeDir);
          await blocked.goto(path);
          await expect(fixtureAt(blocked)).not.toHaveAttribute("data-ready");
          return await boundsInViewport(popupAt(blocked), viewport);
        }
      );

      await injectSubtreeDirection(page, path, subtreeDir);
      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      await expect(popupAt(page)).toHaveAttribute("data-side", "bottom");
      const after = await boundsInViewport(popupAt(page), viewport);
      for (const dimension of ["x", "y", "width", "height"] as const) {
        expect(
          Math.abs(before[dimension] - after[dimension])
        ).toBeLessThanOrEqual(1);
      }
      await testInfo.attach("Menu placement", {
        body: JSON.stringify(
          { browser: browser.version(), before, after },
          null,
          2
        ),
        contentType: "application/json",
      });
    });
  }
}
