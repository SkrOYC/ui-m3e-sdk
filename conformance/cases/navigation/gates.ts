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
import type { Page } from "@playwright/test";
import type { ReleaseGateResult } from "@ui-m3e-sdk/testing";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";

type BrowserGates = Window["familyReleaseGates"];

interface FamilyCase {
  readonly name: Parameters<BrowserGates["isolation"]>[0];
  readonly fixture: string;
  readonly ariaRoot?: string;
  readonly open?: string;
}

export const marker = (part: string): string => `[data-ui-m3e="${part}"]`;

export const visit = async (
  page: Page,
  family: FamilyCase,
  framework: Framework,
  query = ""
): Promise<void> => {
  await page.goto(`/cases/${family.name}/${framework}${query}`);
  await expect(page.locator(family.fixture)).toHaveAttribute("data-ready", "");
  await page.addScriptTag({
    type: "module",
    url: "/cases/navigation/gates-client.ts",
  });
};

const expectGate = (gate: ReleaseGateResult, detail?: string): void => {
  expect(gate.failures, detail ?? gate.name).toEqual([]);
  expect(gate.pass).toBe(true);
};

export const expectTouch = async (
  page: Page,
  selector: string,
  count: number
): Promise<void> => {
  const results = await page.evaluate(
    ({ target, total }) => window.familyReleaseGates.touch(target, total),
    { target: selector, total: count }
  );
  expect(results.map(({ density }) => density)).toEqual([
    "0",
    "-1",
    "-2",
    "-3",
  ]);
  for (const { density, gate } of results) {
    expectGate(gate, `Density ${density} for ${selector}`);
  }
};

export const expectRtl = async (
  page: Page,
  pairs: readonly (readonly [string, string])[]
): Promise<void> => {
  expectGate(
    await page.evaluate(
      (directionPairs) => window.familyReleaseGates.rtl(directionPairs),
      pairs
    )
  );
};

export const expectForcedColors = async (
  page: Page,
  controls: Parameters<BrowserGates["forcedColors"]>[0]
): Promise<void> => {
  expectGate(
    await page.evaluate(
      (expected) => window.familyReleaseGates.forcedColors(expected),
      controls
    )
  );
};

export const expectImmediateFeedback = async (
  page: Page,
  action: Parameters<BrowserGates["reducedAction"]>
): Promise<void> => {
  expectGate(
    await page.evaluate(
      async (args) => await window.familyReleaseGates.reducedAction(...args),
      action
    )
  );
};

export const registerCommonGates = (family: FamilyCase): void => {
  const { name, fixture, open, ariaRoot = fixture } = family;

  test(`${name} renders the same Parts and accessibility tree across adapters`, async ({
    page,
  }) => {
    const snapshots = [];
    for (const framework of frameworks) {
      await visit(page, family, framework);
      const closedTree = await page.locator(fixture).ariaSnapshot();
      let tree = closedTree;
      if (open !== undefined) {
        await page.locator(open).click();
        const popup = page.locator(ariaRoot);
        await expect(popup).toBeVisible();
        await expect(popup).toHaveCSS("opacity", "1");
        await expect(popup).not.toHaveAttribute("data-starting-style");
        await expect(popup).not.toHaveAttribute("data-ending-style");
        if (name === "dialog") {
          const backdrop = page.locator(marker("dialog-backdrop"));
          await expect(backdrop).toBeVisible();
          await expect(backdrop).not.toHaveAttribute("data-starting-style");
          await expect(backdrop).not.toHaveAttribute("data-ending-style");
          await expect
            .poll(
              async () =>
                await page
                  .locator(open)
                  .evaluate((trigger) => trigger.closest("[inert]") !== null)
            )
            .toBe(true);
        }
        tree = `${closedTree}\n\n${await popup.ariaSnapshot()}`;
      }
      const partSnapshot = await page.evaluate(
        ({ adapter, selector, accessibleTree }) =>
          window.familyReleaseGates.snapshot(adapter, selector, accessibleTree),
        { adapter: framework, selector: fixture, accessibleTree: tree }
      );
      snapshots.push(partSnapshot);
    }
    const result = await page.evaluate(
      (parts) => window.familyReleaseGates.parity(parts),
      snapshots
    );
    const [svelte, ...others] = snapshots;
    for (const { name: adapter, ...publicSurface } of others) {
      expect(publicSurface, adapter).toEqual({
        accessibilityTree: svelte.accessibilityTree,
        parts: svelte.parts,
      });
    }
    expectGate(result);
  });

  for (const framework of frameworks) {
    test(`${framework} ${name} passes WCAG checks and preserves host styles`, async ({
      page,
    }) => {
      await visit(page, family, framework);
      const inspect = async () =>
        await page.evaluate(
          async (selector) =>
            await window.familyReleaseGates.accessibility(selector),
          fixture
        );
      expectGate(await inspect());
      if (open !== undefined) {
        await page.locator(open).click();
        await expect(page.locator(ariaRoot)).toBeVisible();
        expectGate(await inspect());
      }
      expectGate(
        await page.evaluate(
          async ({ selector, familyName }) =>
            await window.familyReleaseGates.isolation(familyName, selector),
          { selector: fixture, familyName: name }
        )
      );
    });
  }
};
