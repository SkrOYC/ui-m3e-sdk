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

import { renderDialog } from "../../../packages/web/src/dialog/server.js";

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

test("filled alerts preserve the template's named and described modal parts", async ({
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
      '<ui-m3e-dialog form="alert" id="filled-alert"><button>Hear status</button><template><ui-alert-dialog-backdrop></ui-alert-dialog-backdrop><ui-alert-dialog-content keep-mounted><ui-alert-dialog-title>Session expired</ui-alert-dialog-title><ui-alert-dialog-description>Sign in again to continue.</ui-alert-dialog-description><ui-alert-dialog-close>OK</ui-alert-dialog-close></ui-alert-dialog-content></template></ui-m3e-dialog>';
    document.body.append(area);
  });
  const host = page.locator("#filled-alert");
  const trigger = host.getByRole("button", { name: "Hear status" });
  await trigger.press("Enter");
  const alert = host.getByRole("alertdialog", { name: "Session expired" });
  await expect(alert).toHaveAccessibleDescription("Sign in again to continue.");
  const acknowledge = alert.getByRole("button", { name: "OK" });
  await expect(acknowledge).toBeFocused();
  await acknowledge.press("Enter");
  await expect(alert).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("filled alerts describe an authored scroll message without replacing it", async ({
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
      '<ui-m3e-dialog form="alert" id="scroll-alert"><button>Open scroll alert</button><template><ui-alert-dialog-content keep-mounted><ui-alert-dialog-title>Warning</ui-alert-dialog-title><section id="authored-message" data-ui-m3e="dialog-scroll-body" tabindex="0">Save your work.</section><ui-alert-dialog-close>Cancel</ui-alert-dialog-close></ui-alert-dialog-content></template></ui-m3e-dialog>';
    Reflect.set(
      window,
      "authoredScrollMessage",
      area.querySelector("template")?.content.querySelector("section")
    );
    document.body.append(area);
  });
  const host = page.locator("#scroll-alert");
  const trigger = host.getByRole("button", { name: "Open scroll alert" });
  await trigger.press("Enter");
  const alert = host.getByRole("alertdialog", { name: "Warning" });
  await expect(alert).toHaveAccessibleDescription("Save your work.");
  await expect(alert.getByRole("button", { name: "Cancel" })).toBeFocused();
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "authoredScrollMessage") ===
        document.querySelector("#authored-message")
    )
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("an initially open server Dialog clears its guard inside a shadow root", async ({
  page,
}) => {
  const markup = renderDialog({
    id: "shadow-alert",
    defaultOpen: true,
    form: "alert",
    trigger: "Open shadow alert",
    parts: [
      { part: "headline", text: "Shadow warning" },
      { part: "body", text: "Save first." },
      { part: "actions", actions: [{ label: "Cancel" }] },
    ],
  });
  await page.goto("/cases/dialog/web");
  await expect(page.locator("[data-dialog-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate((html) => {
    const host = document.createElement("div");
    host.id = "shadow-dialog-host";
    host.attachShadow({ mode: "open" }).innerHTML = html;
    document.body.append(host);
  }, markup);
  const root = page.locator("#shadow-dialog-host ui-alert-dialog");
  await expect(root).toHaveAttribute("data-ui-m3e-dialog-initial-open", "");
  await root.getByRole("button", { name: "Cancel" }).click();
  await expect(root).not.toHaveAttribute("data-ui-m3e-dialog-initial-open");
});

test("filled dialog assigns distinct IDs when authored IDs are unsafe", async ({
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
      '<div id="taken-part"></div><ui-m3e-dialog><button>Open ID test</button><template><ui-dialog-content keep-mounted><ui-dialog-title id="taken-part">First</ui-dialog-title><ui-dialog-description>First body</ui-dialog-description><ui-dialog-title>Last</ui-dialog-title><ui-dialog-description id="bad id">Last body</ui-dialog-description></ui-dialog-content></template></ui-m3e-dialog>';
    document.body.append(area);
  });
  const host = page
    .locator("ui-m3e-dialog")
    .filter({ hasText: "Open ID test" });
  await host.getByRole("button", { name: "Open ID test" }).click();
  const dialog = host.getByRole("dialog", { name: "Last" });
  await expect(dialog).toHaveAccessibleDescription("Last body");
  const ids = await dialog
    .locator("ui-dialog-title, ui-dialog-description")
    .evaluateAll((parts) => parts.map((part) => part.id));
  expect(ids.every((id) => id !== "" && !/\s/u.test(id))).toBe(true);
  expect(new Set(ids).size).toBe(4);
  expect(ids).not.toContain("taken-part");
  await expect(dialog).toHaveAttribute("aria-labelledby", ids[2]);
  await expect(dialog).toHaveAttribute("aria-describedby", ids[3]);
  const shadowIds = await page.evaluate(() => {
    const outside = document.createElement("div");
    outside.id = "shadow-unique";
    document.body.append(outside);
    const container = document.createElement("div");
    const shadow = container.attachShadow({ mode: "open" });
    shadow.innerHTML =
      '<div id="shadow-taken"></div><ui-m3e-dialog><button>Shadow</button><template><ui-dialog-content><ui-dialog-title id="shadow-unique">Title</ui-dialog-title><ui-dialog-description id="shadow-taken">Body</ui-dialog-description></ui-dialog-content></template></ui-m3e-dialog>';
    document.body.append(container);
    return [
      ...shadow.querySelectorAll("ui-dialog-title, ui-dialog-description"),
    ].map((part) => part.id);
  });
  expect(shadowIds[0]).toBe("shadow-unique");
  expect(shadowIds[1]).not.toBe("shadow-taken");
  expect(shadowIds[1]).toBeTruthy();
});

test("filled dialog preserves host boundaries, repeated labels and action order", async ({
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
      '<ui-m3e-dialog id="boundary-dialog" inert onclick="this.dataset.clicks = String(Number(this.dataset.clicks || 0) + 1)"><button>Boundary dialog</button><template><ui-dialog-content keep-mounted><ui-dialog-title id="first-title"><em>First title</em></ui-dialog-title><ui-dialog-description id="first-body">First body</ui-dialog-description><ui-dialog-close><button>First action</button></ui-dialog-close><ui-dialog-title id="last-title">Last title</ui-dialog-title><ui-dialog-description id="last-body">Last body</ui-dialog-description><ui-dialog-close><button>Last action</button></ui-dialog-close><ui-dialog id="nested-dialog"><ui-dialog-trigger><button>Nested</button></ui-dialog-trigger><ui-dialog-content><ui-dialog-title>Nested title</ui-dialog-title></ui-dialog-content></ui-dialog></ui-dialog-content></template></ui-m3e-dialog>';
    const host = area.querySelector("ui-m3e-dialog");
    const template = area.querySelector("template");
    const parts = template?.content.querySelectorAll(
      "ui-dialog-title, ui-dialog-description"
    );
    Reflect.set(window, "dialogBoundaryParts", [...(parts ?? [])]);
    parts?.[0]?.addEventListener("identity-check", () => {
      area.dataset.headlineEvents = String(
        Number(area.dataset.headlineEvents ?? "0") + 1
      );
    });
    Reflect.set(
      window,
      "dialogBoundaryText",
      template?.content.querySelector("em")
    );
    const events: string[] = [];
    for (const capture of [true, false]) {
      host?.addEventListener(
        "openchange",
        (event) => {
          if (
            !(event instanceof CustomEvent) ||
            !(event.target instanceof Element)
          ) {
            return;
          }
          const detail: unknown = event.detail;
          const reason: unknown =
            typeof detail === "object" && detail !== null
              ? Reflect.get(detail, "reason")
              : undefined;
          events.push(
            `${capture ? "capture" : "bubble"}:${event.target.localName}:${event.cancelable}:${String(reason)}`
          );
        },
        { capture }
      );
    }
    Reflect.set(window, "dialogBoundaryEvents", events);
    document.body.append(area);
  });
  const host = page.locator("#boundary-dialog");
  await expect(host.locator(":scope > ui-dialog")).not.toHaveAttribute("inert");
  await expect(host.locator(":scope > ui-dialog")).not.toHaveAttribute(
    "onclick"
  );
  await host.evaluate((element) => {
    element.removeAttribute("inert");
  });
  await host.getByRole("button", { name: "Boundary dialog" }).click();
  await expect(host).toHaveAttribute("data-clicks", "1");
  const dialog = host.getByRole("dialog", { name: "Last title" });
  await expect(dialog).toHaveAccessibleDescription("Last body");
  const details = await dialog.evaluate((element) => {
    const children = [...element.children];
    const parts = element.querySelectorAll(
      '[data-ui-m3e="dialog-headline"], [data-ui-m3e="dialog-body"]'
    );
    return {
      order: children.map((child) => child.textContent?.trim()),
      ids: [...parts].map((part) => part.id),
    };
  });
  expect(details.order.slice(0, 6)).toEqual([
    "First title",
    "First body",
    "First action",
    "Last title",
    "Last body",
    "Last action",
  ]);
  expect(details.ids).toEqual([
    "first-title",
    "first-body",
    "last-title",
    "last-body",
  ]);
  await expect(dialog).toHaveAttribute("aria-labelledby", "last-title");
  await expect(dialog).toHaveAttribute("aria-describedby", "last-body");
  expect(
    await dialog.evaluate((element) => {
      const originals: unknown = Reflect.get(window, "dialogBoundaryParts");
      const parts = [
        ...element.querySelectorAll(
          ":scope > ui-dialog-title, :scope > ui-dialog-description"
        ),
      ];
      if (
        !Array.isArray(originals) ||
        !parts.every((part, index) => part === originals[index])
      ) {
        return false;
      }
      parts[0]?.dispatchEvent(new Event("identity-check"));
      if (originals[1] instanceof Element) {
        originals[1].textContent = "Updated first body";
      }
      return true;
    })
  ).toBe(true);
  await expect(host.locator("..")).toHaveAttribute("data-headline-events", "1");
  await expect(host.locator("#first-body")).toHaveText("Updated first body");
  await expect(dialog).toHaveAccessibleDescription("Last body");
  expect(
    await page.evaluate(
      () =>
        Reflect.get(window, "dialogBoundaryText") ===
        document.querySelector("#boundary-dialog em")
    )
  ).toBe(true);
  await expect(host.locator("#nested-dialog [data-ui-m3e]")).toHaveCount(0);
  await host.evaluate((element) => {
    element.setAttribute("dismissible", "false");
  });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await host.getByRole("button", { name: "Last action" }).click();
  await expect(dialog).toBeHidden();
  expect(
    await page.evaluate(() => {
      const value: unknown = Reflect.get(window, "dialogBoundaryEvents");
      return value;
    })
  ).toEqual([
    "capture:ui-dialog:true:trigger-press",
    "bubble:ui-dialog:true:trigger-press",
    "capture:ui-dialog:true:close-press",
    "bubble:ui-dialog:true:close-press",
  ]);
  const canceledDispatch = await host
    .locator(":scope > ui-dialog")
    .evaluate((element) => {
      const detail = { source: "test" };
      const received: boolean[] = [];
      const listener = (event: Event): void => {
        received.push(
          event.defaultPrevented &&
            event.target === element &&
            event instanceof CustomEvent &&
            event.detail === detail
        );
      };
      document.addEventListener("openchange", listener, true);
      const event = new CustomEvent("openchange", { cancelable: true, detail });
      event.preventDefault();
      const result = element.dispatchEvent(event);
      document.removeEventListener("openchange", listener, true);
      return { result, canceled: event.defaultPrevented, received };
    });
  expect(canceledDispatch).toEqual({
    result: false,
    canceled: true,
    received: [true],
  });
  await host.evaluate((element) => {
    element.addEventListener(
      "openchange",
      (event) => {
        event.preventDefault();
      },
      {
        capture: true,
        once: true,
      }
    );
  });
  await host.getByRole("button", { name: "Boundary dialog" }).click();
  await expect(dialog).toBeHidden();
  await host.getByRole("button", { name: "Boundary dialog" }).click();
  await expect(dialog).toBeVisible();
});
