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
import type { ParitySnapshot } from "@ui-m3e-sdk/testing";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import {
  densityLevels,
  families,
  familyPictures,
  openFamily,
} from "./family-pictures.js";

const [textField, , card] = families;
const root = "main";

const capture = async (
  page: Page,
  framework: Framework,
  ready: string
): Promise<ParitySnapshot> => {
  const accessibilityTree = await page.locator(root).ariaSnapshot();
  return await page.locator(ready).evaluate(
    async (element, { name, tree }) => {
      const { captureParts } =
        await import("../text-field/family-parity-client.js");
      return captureParts(name, element, tree);
    },
    { name: framework, tree: accessibilityTree }
  );
};

for (const { family, name, query = "" } of familyPictures) {
  test(`${family.name} ${name} preserves settled SSR and has parity across adapters`, async ({
    browser,
    context,
  }, testInfo) => {
    const { baseURL, locale, timezoneId, viewport } = testInfo.project.use;
    const beforeContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      locale,
      timezoneId,
      viewport,
    });
    try {
      const snapshots = await Promise.all(
        frameworks.map(async (framework) => {
          const before = await beforeContext.newPage();
          const after = await context.newPage();
          try {
            const [response] = await Promise.all([
              before.goto(`/cases/${family.name}/${framework}${query}`),
              openFamily(after, family, framework, query),
            ]);
            expect(response?.ok()).toBe(true);
            const early = before.locator(family.ready);
            await expect(early).not.toHaveAttribute("data-ready");
            const markup = await early.innerHTML();
            const result = await after
              .locator(family.ready)
              .evaluate(async (element, source) => {
                const { serverEquivalence } =
                  await import("../text-field/family-parity-client.js");
                return serverEquivalence(source, element);
              }, markup);
            expect
              .soft(result.failures, `${framework}: ${result.name}`)
              .toEqual([]);
            const snapshot = await capture(after, framework, family.ready);
            const earlyTree = await before.locator(root).ariaSnapshot();
            expect
              .soft(
                snapshot.accessibilityTree,
                `${framework}: pre-activation accessibility tree`
              )
              .toBe(earlyTree.trim());
            return snapshot;
          } finally {
            await Promise.all([before.close(), after.close()]);
          }
        })
      );

      const page = await context.newPage();
      await openFamily(page, family, "svelte", query);
      const parity = await page.evaluate(async (candidates) => {
        const { compareParity } =
          await import("../text-field/family-parity-client.js");
        return compareParity(candidates);
      }, snapshots);
      if (!parity.pass) {
        await testInfo.attach("adapter-parity", {
          body: JSON.stringify(snapshots, null, 2),
          contentType: "application/json",
        });
      }
      expect(parity.failures, parity.name).toEqual([]);
    } finally {
      await beforeContext.close();
    }
  });
}

for (const family of families) {
  for (const framework of frameworks) {
    test(`${family.name} ${framework} preserves host styles and Theme contrast`, async ({
      page,
    }) => {
      await openFamily(page, family, framework);
      const results = await page.evaluate(async (name) => {
        const { hostIsolation, themeContrast } =
          await import("../text-field/family-release-client.js");
        return [await hostIsolation(name), themeContrast()];
      }, family.name);
      for (const result of results) {
        expect(result.failures, result.name).toEqual([]);
      }
    });

    test(`${family.name} ${framework} renders identifiable forced color states`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFamily(page, family, framework);
      if (family.name === "card" || family.name === "text-field") {
        await page.keyboard.press("Tab");
        const focused =
          family.name === "card"
            ? page.getByRole("button", { name: "Open details" })
            : page.getByRole("textbox", { name: "Display name" });
        await expect(focused).toBeFocused();
        await expect(focused).toHaveCSS("outline-style", "solid");
      }
      const result = await page.evaluate(async (name) => {
        const { forcedColors } =
          await import("../text-field/family-release-client.js");
        return forcedColors(name);
      }, family.name);
      expect(result.failures, result.name).toEqual([]);
    });

    test.describe(`${family.name} ${framework} with touch input`, () => {
      test.use({ hasTouch: true });

      const densities = family.name === "switch" ? ["0"] : densityLevels;
      for (const density of densities) {
        test(`keeps reachable 48 px targets at ${family.name === "switch" ? "every density" : `density ${density}`}`, async ({
          page,
        }) => {
          await openFamily(page, family, framework, `?density=${density}`);
          const result = await page.evaluate(
            async ({ name, level }) => {
              if (name === "card") {
                document.documentElement.dataset.uiM3eDensity = level;
              }
              const { touchTargets } =
                await import("../text-field/family-release-client.js");
              return touchTargets(name);
            },
            { name: family.name, level: density }
          );
          expect(result.failures, result.name).toEqual([]);
        });
      }
    });
  }
}

for (const framework of frameworks) {
  test(`Text Field ${framework} exposes both variants to the Agent Bridge`, async ({
    page,
  }) => {
    await openFamily(page, textField, framework);
    const results = await page.evaluate(async () => {
      const { textFieldAgent } =
        await import("../text-field/family-release-client.js");
      return await textFieldAgent();
    });
    for (const result of results) {
      expect(result.failures, result.name).toEqual([]);
    }
  });

  test(`Text Field ${framework} mirrors icons, supporting text and count`, async ({
    page,
  }) => {
    await openFamily(page, textField, framework, "?dir=rtl");
    const result = await page.evaluate(async () => {
      const { textFieldRtl } =
        await import("../text-field/family-release-client.js");
      return textFieldRtl();
    });
    expect(result.failures, result.name).toEqual([]);
  });

  test(`Text Field ${framework} floats each label immediately under reduced motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openFamily(page, textField, framework);
    const controls = [
      page.getByRole("textbox", { name: "Display name" }),
      page.getByRole("textbox", { name: "Email address" }),
    ];
    for (const control of controls) {
      // Focus changes must run one field at a time.
      // oxlint-disable-next-line no-await-in-loop
      await test.step("Float the label on focus", async () => {
        await control.fill("");
        await control.blur();
        const result = await control.evaluate(async (input: HTMLElement) => {
          const { textFieldReducedMotion } =
            await import("../text-field/family-release-client.js");
          return await textFieldReducedMotion(input);
        });
        expect(result.failures, result.name).toEqual([]);
      });
    }
  });

  test(`Card ${framework} mirrors the inline start of all fixtures`, async ({
    page,
  }) => {
    const alignments = async () =>
      await page.evaluate(async () => {
        const { cardInlineAlignment } =
          await import("../text-field/family-release-client.js");
        return cardInlineAlignment();
      });
    await openFamily(page, card, framework);
    await expect(
      page.locator('[data-ui-m3e="card"]:not([hidden])')
    ).toHaveCount(28);
    const ltr = await alignments();
    await openFamily(page, card, framework, "?dir=rtl");
    await expect(
      page.locator('[data-ui-m3e="card"]:not([hidden])')
    ).toHaveCount(28);
    const rtl = await alignments();
    expect(ltr).toHaveLength(29);
    expect(rtl).toEqual(
      ltr.map(({ left, right }) => ({
        direction: "rtl",
        left: right,
        right: left,
      }))
    );
    expect(rtl.every(({ left, right }) => right < left)).toBe(true);
  });
}
