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

import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

test("SDK dialog fills native controls and retains authored content", async ({
  page,
}) => {
  await page.goto("/cases/dialog/web");
  await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const area = document.createElement("div");
    area.style.margin = "200px";
    area.innerHTML =
      "<ui-m3e-dialog><button><b>Open bare dialog</b></button><template><ui-dialog-backdrop></ui-dialog-backdrop><ui-dialog-content keep-mounted><ui-dialog-title>Heading</ui-dialog-title><ui-dialog-description>Body</ui-dialog-description><ui-dialog-close><button><em>Done</em></button></ui-dialog-close></ui-dialog-content></template></ui-m3e-dialog><ui-dialog id='unrelated-dialog'><ui-dialog-trigger><button>Other dialog</button></ui-dialog-trigger><ui-dialog-content keep-mounted><ui-dialog-title>Other title</ui-dialog-title></ui-dialog-content></ui-dialog>";
    const host = area.querySelector("ui-m3e-dialog");
    Reflect.set(window, "dialogAuthoredTrigger", host?.querySelector("button"));
    Reflect.set(
      window,
      "dialogAuthoredAction",
      area
        .querySelector("template")
        ?.content.querySelector("ui-dialog-close button")
    );
    host?.addEventListener("openchange", () => {
      area.dataset.openChange = String(
        Number(area.dataset.openChange ?? "0") + 1
      );
    });
    document.body.append(area);
  });
  const trigger = page.getByRole("button", { name: "Open bare dialog" });
  await expect(trigger).toHaveAttribute("data-ui-m3e", "dialog-trigger");
  await trigger.click();
  await expect(page.locator("[data-open-change]")).toHaveAttribute(
    "data-open-change",
    "1"
  );
  const dialog = page.getByRole("dialog", { name: "Heading" });
  await expect(dialog).toHaveAttribute("data-ui-m3e", "dialog-content");
  const close = dialog.getByRole("button", { name: "Done" });
  await expect(close).toHaveAttribute("data-ui-m3e", "dialog-action");
  const bounds = await close.boundingBox();
  expect(bounds?.height).toBeGreaterThanOrEqual(48);
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "dialogAuthoredTrigger") ===
        document.querySelector('[data-ui-m3e="dialog-trigger"]:has(b)')
    )
  ).toBe(true);
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "dialogAuthoredAction") ===
        document.querySelector('[data-ui-m3e="dialog-action"]:has(em)')
    )
  ).toBe(true);
  const result = await page.evaluate(async () => {
    const { agent } = window.dialogFixture;
    const entry = agent
      .snapshot()
      .find(
        (candidate) =>
          candidate.label === "Heading" && candidate.actions.includes("press")
      );
    if (entry === undefined) {
      throw new Error("Bare dialog is missing its agent action.");
    }
    return await agent.act({
      steps: [{ ref: entry.ref, action: "press", args: ["Done"] }],
    });
  });
  expect(result.ok).toBe(true);
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-open-change]")).toHaveAttribute(
    "data-open-change",
    "2"
  );
  await trigger.click();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-open-change]")).toHaveAttribute(
    "data-open-change",
    "4"
  );
  await expect(page.locator("#unrelated-dialog [data-ui-m3e]")).toHaveCount(0);
  expect(await page.evaluate(() => window.dialogFixture.keepsNodes())).toBe(
    true
  );
});

for (const property of ["defaultOpen", "open"]) {
  test(`staged overlay hosts retain pre-upgrade ${property}`, async ({
    page,
  }) => {
    await page.goto("/cases/dialog/web");
    const menuEntry = fileURLToPath(
      new URL("../../../packages/web/src/menu/index.ts", import.meta.url)
    );
    const dialogEntry = fileURLToPath(
      new URL("../../../packages/web/src/dialog/index.ts", import.meta.url)
    );
    const source = `<ui-m3e-menu><button>Staged menu</button><template><ui-menu-content keep-mounted><ui-menu-item value="save">Save</ui-menu-item></ui-menu-content></template></ui-m3e-menu><ui-m3e-dialog><button>Staged dialog</button><template><ui-dialog-backdrop></ui-dialog-backdrop><ui-dialog-content keep-mounted><ui-dialog-title>Staged title</ui-dialog-title><ui-dialog-close>Close</ui-dialog-close></ui-dialog-content></template></ui-m3e-dialog><script>document.querySelector("ui-m3e-menu").${property} = true; document.querySelector("ui-m3e-dialog").${property} = true; Promise.all([import("/@fs${menuEntry}"), import("/@fs${dialogEntry}")]).catch(error => document.body.dataset.error = String(error))</script>`;
    await page.evaluate((html) => {
      const frame = document.createElement("iframe");
      frame.id = "staged-defaults";
      frame.srcdoc = html;
      document.body.append(frame);
    }, source);
    const frame = page.frameLocator("#staged-defaults");
    await expect(
      frame.locator('ui-menu [data-ui-m3e="menu-trigger"]')
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      frame.locator('ui-dialog [data-ui-m3e="dialog-content"]')
    ).toHaveAttribute("data-open", "");
    await expect(frame.locator("body")).not.toHaveAttribute("data-error");
  });
}

test("bare dialog keeps host identity and forwards live open state", async ({
  page,
}) => {
  await page.goto("/cases/dialog/web");
  await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const area = document.createElement("div");
    area.innerHTML =
      '<ui-m3e-dialog id="state-dialog" hidden><button>State trigger</button><template><ui-dialog-content keep-mounted><ui-dialog-title>State dialog</ui-dialog-title><ui-dialog-close>Close</ui-dialog-close></ui-dialog-content></template></ui-m3e-dialog>';
    area.querySelector("ui-m3e-dialog")?.addEventListener("openchange", () => {
      area.dataset.changes = String(Number(area.dataset.changes ?? "0") + 1);
    });
    document.body.append(area);
  });
  const host = page.locator("ui-m3e-dialog#state-dialog");
  const state = host.locator("ui-dialog-content");
  const trigger = host.locator("ui-dialog-trigger button");
  await expect(trigger).toBeHidden();
  await host.evaluate((element) => {
    element.removeAttribute("hidden");
  });
  await expect(trigger).toBeVisible();
  await expect(state).not.toHaveAttribute("data-open");
  expect(
    await host.evaluate((element) => {
      // The public ID lookup must continue to resolve to the authored host.
      // oxlint-disable-next-line unicorn/prefer-query-selector
      const found = document.getElementById("state-dialog");
      return found === element;
    })
  ).toBe(true);
  await host.evaluate((element) => Reflect.set(element, "open", true));
  await expect(state).toHaveAttribute("data-open", "");
  await expect(host.locator("[id]")).not.toHaveCount(0);
  expect(
    await host.locator("[id]").evaluateAll((elements) => {
      const ids = elements.map((element) => element.id);
      return ids.every(
        (id) =>
          id !== "state-dialog" &&
          document.querySelectorAll(`[id="${id}"]`).length === 1
      );
    })
  ).toBe(true);
  expect(
    await host.evaluate((element) => Reflect.get(element, "open") === true)
  ).toBe(true);
  await host.evaluate((element) => Reflect.set(element, "open", false));
  await expect(state).not.toHaveAttribute("data-open");
  expect(
    await host.evaluate((element) => Reflect.get(element, "open") === true)
  ).toBe(false);
  await host.evaluate((element) => {
    element.setAttribute("open", "");
  });
  await expect(state).toHaveAttribute("data-open", "");
  await host.evaluate((element) => {
    element.setAttribute("open", "false");
  });
  await expect(state).not.toHaveAttribute("data-open");
  await host.evaluate((element) => {
    element.setAttribute("open", "true");
  });
  await expect(state).toHaveAttribute("data-open", "");
  await host.evaluate((element) => {
    element.removeAttribute("open");
  });
  await expect(state).not.toHaveAttribute("data-open");
  await expect(host.locator("..")).not.toHaveAttribute("data-changes");
});
