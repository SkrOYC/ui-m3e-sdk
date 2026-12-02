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

import { frameworks } from "../../fixtures/shared.js";
import { body, headline, triggerLabel } from "./shared.js";

const fixtureAt = (page: Page) => page.locator("[data-dialog-fixture]");
const triggerAt = (page: Page) =>
  page.getByRole("button", { name: triggerLabel });
const dialogAt = (page: Page) => page.getByRole("dialog", { name: headline });

test("Svelte directly composed DialogBody retains its Foundation ID", async ({
  baseURL,
  browser,
  page,
}) => {
  const path = "/cases/dialog/svelte?direct-body=true";
  const serverContext = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const serverPage = await serverContext.newPage();
    await serverPage.goto(path);
    const directBody = serverPage.locator('[data-ui-m3e="dialog-body"]');
    const id = await directBody.getAttribute("id");
    expect(id).toMatch(/-description$/u);
    await page.goto(path);
    await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
    await expect(page.locator('[data-ui-m3e="dialog-body"]')).toHaveAttribute(
      "id",
      id ?? ""
    );
  } finally {
    await serverContext.close();
  }
});

test("Web Dialog keeps focus inside a no-headline modal", async ({ page }) => {
  await page.goto("/cases/dialog/web?headline=false");
  await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
  await triggerAt(page).click();
  const content = page.getByRole("dialog", { name: triggerLabel });
  await expect(content).toBeVisible();
  const cancel = content.getByRole("button", { name: "Cancel" });
  const share = content.getByRole("button", { name: "Share" });
  await expect(cancel).toBeFocused();
  await page.locator("#outside").evaluate((element: HTMLElement) => {
    element.focus();
  });
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(share).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cancel).toBeFocused();
});

for (const framework of frameworks) {
  for (const headlineCase of ["false", "multiple"]) {
    for (const open of [false, true]) {
      test(`${framework} Dialog keeps a valid name with headline=${headlineCase} and open=${open}`, async ({
        baseURL,
        browser,
        page,
      }) => {
        const path = `/cases/dialog/${framework}?headline=${headlineCase}&body=multiple&open=${open}`;
        const expectedName =
          headlineCase === "false" ? triggerLabel : "Additional heading";
        const serverContext = await browser.newContext({
          baseURL,
          javaScriptEnabled: false,
        });
        try {
          const serverPage = await serverContext.newPage();
          await serverPage.goto(path);
          const check = async (target: Page) => {
            const content = target.locator('[data-ui-m3e="dialog-content"]');
            const labelId = await content.getAttribute("aria-labelledby");
            expect(labelId).toBeTruthy();
            const ids = await target
              .locator("[id]")
              .evaluateAll((elements) => elements.map((element) => element.id));
            expect(ids.filter((id) => id === labelId)).toHaveLength(1);
            expect(new Set(ids).size).toBe(ids.length);
            await expect(content).toHaveAccessibleName(expectedName);
            await expect(content).toHaveAccessibleDescription(
              "Additional context."
            );
          };
          if (open) {
            await check(serverPage);
          }
          await page.goto(path);
          await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
          expect(
            await page.evaluate(() => window.dialogFixture.keepsNodes())
          ).toBe(true);
          await expect
            .poll(async () => {
              const equivalence = await page.evaluate(() =>
                window.dialogFixture.equivalence()
              );
              return equivalence.failures;
            })
            .toEqual([]);
          if (!open) {
            await triggerAt(page).click();
          }
          await check(page);
          if (open) {
            expect(
              await page.locator('[data-ui-m3e="dialog-content"]').boundingBox()
            ).toEqual(
              await serverPage
                .locator('[data-ui-m3e="dialog-content"]')
                .boundingBox()
            );
          }
          if (headlineCase === "false") {
            await page
              .locator('[data-ui-m3e="dialog-trigger"]')
              .evaluate((element) => {
                if (element.closest("[inert]") === null) {
                  element.setAttribute("inert", "");
                }
              });
            await check(page);
          }
        } finally {
          await serverContext.close();
        }
      });
    }
  }

  test(`${framework} Dialog keeps distinct body IDs and a stable description`, async ({
    baseURL,
    browser,
    page,
  }) => {
    const path = `/cases/dialog/${framework}?body=multiple&open=true`;
    const serverContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
    });
    try {
      const serverPage = await serverContext.newPage();
      await serverPage.goto(path);
      const check = async (target: Page) => {
        const dialog = dialogAt(target);
        const bodies = dialog.locator('[data-ui-m3e="dialog-body"]');
        await expect(bodies).toHaveCount(2);
        const ids = await bodies.evaluateAll((elements) =>
          elements.map((element) => element.id)
        );
        expect(ids[0]).toBeTruthy();
        expect(ids[1]).toBeTruthy();
        expect(ids[0]).not.toBe(ids[1]);
        await expect(dialog).toHaveAttribute("aria-describedby", ids[1] ?? "");
        await expect(dialog).toHaveAccessibleDescription("Additional context.");
      };
      await check(serverPage);
      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      await check(page);
      expect(await page.evaluate(() => window.dialogFixture.keepsNodes())).toBe(
        true
      );
      const equivalence = await page.evaluate(() =>
        window.dialogFixture.equivalence()
      );
      expect(equivalence.failures).toEqual([]);
    } finally {
      await serverContext.close();
    }
  });

  test(`${framework} Dialog traps keyboard focus and restores it after both dismissal methods`, async ({
    page,
  }) => {
    await page.goto(`/cases/dialog/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const trigger = triggerAt(page);
    const dialog = dialogAt(page);
    await trigger.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    const share = dialog.getByRole("button", { name: "Share" });
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(share).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(fixture).toHaveAttribute("data-reason", "escape-key");

    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(12, 12);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(fixture).toHaveAttribute("data-reason", "outside-press");
  });

  test(`${framework} Dialog renders independently marked anatomy and returns the chosen action`, async ({
    page,
  }) => {
    await page.goto(`/cases/dialog/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const trigger = triggerAt(page);
    const dialog = dialogAt(page);
    await trigger.click();
    await expect(
      dialog.getByRole("heading", { name: headline })
    ).toHaveAttribute("data-ui-m3e", "dialog-headline");
    await expect(dialog).toHaveAccessibleDescription(body);
    await expect(dialog.getByText(body)).toHaveAttribute(
      "data-ui-m3e",
      "dialog-body"
    );
    const actions = dialog.locator('[data-ui-m3e="dialog-actions"]');
    const cancel = actions.getByRole("button", { name: "Cancel" });
    const share = actions.getByRole("button", { name: "Share" });
    await expect(cancel).toHaveCSS("min-block-size", "48px");
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(fixture).toHaveAttribute("data-returned", "cancel");
    await trigger.click();
    await share.click();
    await expect(dialog).toBeHidden();
    await expect(fixture).toHaveAttribute("data-returned", "share");
    await expect(trigger).toBeFocused();
  });

  test(`${framework} Dialog exposes approval and cancellable agent-origin changes`, async ({
    page,
  }) => {
    await page.goto(`/cases/dialog/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const invoke = async (approved: boolean, refused: boolean) =>
      await page.evaluate(
        async ({ approved: allow, refused: refuse, label }) => {
          const { agent, approve, refuseChange } = window.dialogFixture;
          approve(allow);
          refuseChange(refuse);
          const entry = agent
            .snapshot()
            .find(
              (item) => item.label === label && item.actions.includes("press")
            );
          if (entry === undefined) {
            throw new Error("Dialog agent surface is missing.");
          }
          return await agent.act({
            steps: [{ ref: entry.ref, action: "press", args: ["Share"] }],
          });
        },
        { approved, refused, label: headline }
      );

    const denied = await invoke(false, false);
    expect(denied.ok).toBe(false);
    await expect(dialogAt(page)).toBeHidden();
    await expect(fixture).not.toHaveAttribute("data-returned", "share");

    await invoke(true, true);
    await expect(fixture).toHaveAttribute("data-source", "agent");
    await expect(dialogAt(page)).toBeHidden();
    await expect(fixture).not.toHaveAttribute("data-returned", "share");

    const allowed = await invoke(true, false);
    expect(allowed.ok).toBe(true);
    await expect(dialogAt(page)).toBeHidden();
    await expect(fixture).toHaveAttribute("data-source", "agent");
    await expect(fixture).toHaveAttribute("data-returned", "share");
  });

  test(`${framework} activation adopts the server-rendered Dialog nodes`, async ({
    page,
  }) => {
    await page.goto(`/cases/dialog/${framework}`);
    const fixture = fixtureAt(page);
    await expect(fixture).toHaveAttribute("data-ready", "");
    const result = await page.evaluate(() => ({
      keepsNodes: window.dialogFixture.keepsNodes(),
      equivalence: window.dialogFixture.equivalence(),
    }));
    expect(result.keepsNodes).toBe(true);
    expect(result.equivalence.failures).toEqual([]);
  });

  test(`${framework} Dialog keeps its server-rendered name, description and visible parts after activation`, async ({
    baseURL,
    browser,
    page,
  }) => {
    const path = `/cases/dialog/${framework}?open=true`;
    const backdrop = '[data-ui-m3e="dialog-backdrop"]';
    const serverContext = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: page.viewportSize() ?? undefined,
    });
    try {
      const serverPage = await serverContext.newPage();
      await serverPage.goto(path);
      const serverDialog = dialogAt(serverPage);
      await expect(serverDialog).toBeVisible();
      await expect(serverDialog).toHaveAttribute("aria-modal", "true");
      await expect(serverDialog).toHaveAccessibleDescription(body);
      await expect(serverPage.locator(backdrop)).toBeVisible();
      await expect(
        serverDialog.getByRole("button", { name: "Share" })
      ).toBeVisible();
      const servedSnapshot = await serverDialog.ariaSnapshot();
      const servedBounds = await serverDialog.boundingBox();

      await page.goto(path);
      await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
      const active = dialogAt(page);
      await expect(active).toHaveAccessibleDescription(body);
      await expect(page.locator(backdrop)).toBeVisible();
      expect(await active.ariaSnapshot()).toBe(servedSnapshot);
      expect(await active.boundingBox()).toEqual(servedBounds);
      expect(await page.evaluate(() => window.dialogFixture.keepsNodes())).toBe(
        true
      );
    } finally {
      await serverContext.close();
    }
  });

  for (const open of [false, true]) {
    test(`${framework} Dialog omits its description relationship when no body is supplied (open=${open})`, async ({
      baseURL,
      browser,
      page,
    }) => {
      const path = `/cases/dialog/${framework}?body=false&open=${open}`;
      const serverContext = await browser.newContext({
        baseURL,
        javaScriptEnabled: false,
      });
      try {
        const serverPage = await serverContext.newPage();
        await serverPage.goto(path);
        const serverContent = serverPage.locator(
          '[data-ui-m3e="dialog-content"]'
        );
        await expect(serverContent).not.toHaveAttribute("aria-describedby");
        await expect(
          serverContent.locator('[data-ui-m3e="dialog-body"]')
        ).toHaveCount(0);
        await page.goto(path);
        await expect(fixtureAt(page)).toHaveAttribute("data-ready", "");
        const content = page.locator('[data-ui-m3e="dialog-content"]');
        await expect(content).not.toHaveAttribute("aria-describedby");
        await expect(
          content.locator('[data-ui-m3e="dialog-body"]')
        ).toHaveCount(0);
        expect(
          await page.evaluate(() => window.dialogFixture.keepsNodes())
        ).toBe(true);
        await expect
          .poll(async () => {
            const equivalence = await page.evaluate(() =>
              window.dialogFixture.equivalence()
            );
            return equivalence.failures;
          })
          .toEqual([]);
        if (!open) {
          await triggerAt(page).click();
          await expect(dialogAt(page)).toBeVisible();
          await expect(content).not.toHaveAttribute("aria-describedby");
        }
        await expect(dialogAt(page)).toHaveAccessibleDescription("");
        if (open) {
          expect(await dialogAt(page).ariaSnapshot()).toBe(
            await serverPage
              .getByRole("dialog", { name: headline })
              .ariaSnapshot()
          );
          expect(await dialogAt(page).boundingBox()).toEqual(
            await serverPage
              .getByRole("dialog", { name: headline })
              .boundingBox()
          );
        }
      } finally {
        await serverContext.close();
      }
    });
  }
}
