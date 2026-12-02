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

test("SDK menu fills and activates its authored parts without styling an unrelated Foundation menu", async ({
  page,
}) => {
  await page.goto("/cases/menu/web");
  await expect(page.locator("[data-menu-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const area = document.createElement("div");
    area.style.margin = "200px";
    area.innerHTML =
      '<ui-m3e-menu id="bare-menu"><button><b>Actions</b></button><template><ui-menu-content keep-mounted><ui-menu-item value="save" label="Save" leading-icon="save"><em>Save</em></ui-menu-item></ui-menu-content></template></ui-m3e-menu><ui-menu id="unrelated-menu"><ui-menu-trigger><button>Other</button></ui-menu-trigger><ui-menu-content keep-mounted><ui-menu-item value="other">Other action</ui-menu-item></ui-menu-content></ui-menu>';
    const host = area.querySelector("ui-m3e-menu");
    Reflect.set(window, "menuAuthoredTrigger", host?.querySelector("button"));
    Reflect.set(
      window,
      "menuAuthoredLabel",
      area.querySelector("template")?.content.querySelector("em")
    );
    host?.addEventListener("action", () => {
      area.dataset.action = String(Number(area.dataset.action ?? "0") + 1);
    });
    document.body.append(area);
  });
  const trigger = page.getByRole("button", { name: "Actions", exact: true });
  await expect(trigger).toHaveAttribute("data-ui-m3e", "menu-trigger");
  await trigger.click();
  const item = page.getByRole("menuitem", { name: "Save" });
  await expect(item).toHaveAttribute("data-ui-m3e", "menu-item");
  await expect(
    item.locator('[data-ui-m3e="menu-leading-icon"]')
  ).toHaveAttribute("data-ui-m3e-symbol", "save");
  const bounds = await item.boundingBox();
  expect(bounds?.height).toBeGreaterThanOrEqual(48);
  await item.click();
  await expect(page.locator("[data-action]")).toHaveAttribute(
    "data-action",
    "1"
  );
  const result = await page.evaluate(async () => {
    const { agent } = window.menuFixture;
    const entry = agent
      .snapshot()
      .find(
        (candidate) =>
          candidate.label === "Actions" && candidate.actions.includes("press")
      );
    if (entry === undefined) {
      throw new Error("Bare menu is missing its agent action.");
    }
    return await agent.act({
      steps: [{ ref: entry.ref, action: "press", args: ["Save"] }],
    });
  });
  expect(result.ok).toBe(true);
  await expect(page.locator("[data-action]")).toHaveAttribute(
    "data-action",
    "2"
  );
  await expect(page.locator("#unrelated-menu [data-ui-m3e]")).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "menuAuthoredTrigger") ===
        document.querySelector('[data-ui-m3e="menu-trigger"]:has(b)')
    )
  ).toBe(true);
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "menuAuthoredLabel") ===
        document.querySelector('[data-ui-m3e="menu-label"] em')
    )
  ).toBe(true);
  expect(await page.evaluate(() => window.menuFixture.keepsNodes())).toBe(true);
});

test("bare menu keeps host identity and forwards live open state", async ({
  page,
}) => {
  await page.goto("/cases/menu/web");
  await expect(page.locator("[data-menu-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate(() => {
    const area = document.createElement("div");
    area.innerHTML =
      '<ui-m3e-menu id="state-menu" hidden><button>State trigger</button><template><ui-menu-content keep-mounted><ui-menu-item value="save">Save</ui-menu-item></ui-menu-content></template></ui-m3e-menu>';
    area.querySelector("ui-m3e-menu")?.addEventListener("openchange", () => {
      area.dataset.changes = String(Number(area.dataset.changes ?? "0") + 1);
    });
    document.body.append(area);
  });
  const host = page.locator("ui-m3e-menu#state-menu");
  const state = host.locator("ui-menu-trigger button");
  const trigger = host.locator("ui-menu-trigger button");
  await expect(trigger).toBeHidden();
  await host.evaluate((element) => {
    element.removeAttribute("hidden");
  });
  await expect(trigger).toBeVisible();
  await expect(state).toHaveAttribute("aria-expanded", "false");
  expect(
    await host.evaluate((element) => {
      // The public ID lookup must continue to resolve to the authored host.
      // oxlint-disable-next-line unicorn/prefer-query-selector
      const found = document.getElementById("state-menu");
      return found === element;
    })
  ).toBe(true);
  await host.evaluate((element) => Reflect.set(element, "open", true));
  await expect(state).toHaveAttribute("aria-expanded", "true");
  await expect(host.locator("[id]")).not.toHaveCount(0);
  expect(
    await host.locator("[id]").evaluateAll((elements) => {
      const ids = elements.map((element) => element.id);
      return ids.every(
        (id) =>
          id !== "state-menu" &&
          document.querySelectorAll(`[id="${id}"]`).length === 1
      );
    })
  ).toBe(true);
  expect(
    await host.evaluate((element) => Reflect.get(element, "open") === true)
  ).toBe(true);
  await host.evaluate((element) => Reflect.set(element, "open", false));
  await expect(state).toHaveAttribute("aria-expanded", "false");
  expect(
    await host.evaluate((element) => Reflect.get(element, "open") === true)
  ).toBe(false);
  await host.evaluate((element) => {
    element.setAttribute("open", "");
  });
  await expect(state).toHaveAttribute("aria-expanded", "true");
  await host.evaluate((element) => {
    element.setAttribute("open", "false");
  });
  await expect(state).toHaveAttribute("aria-expanded", "false");
  await host.evaluate((element) => {
    element.setAttribute("open", "true");
  });
  await expect(state).toHaveAttribute("aria-expanded", "true");
  await host.evaluate((element) => {
    element.removeAttribute("open");
  });
  await expect(state).toHaveAttribute("aria-expanded", "false");
  await expect(host.locator("..")).not.toHaveAttribute("data-changes");
});
