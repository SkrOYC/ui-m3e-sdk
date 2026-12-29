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
import type { Locator } from "@playwright/test";

const checkPressLifecycle = async (item: Locator) => {
  const clips = await item.evaluate((row) => {
    const root = row.closest('[data-ui-m3e="menu"]');
    const helper = root?.querySelector("ui-m3e-menu-press");
    if (root === null || !helper) {
      throw new Error("Missing local Menu press helper.");
    }
    const press = () => {
      row.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          pointerType: "touch",
          isPrimary: true,
        })
      );
      return getComputedStyle(row, "::after").clipPath;
    };
    const connected = press();
    helper.remove();
    const disconnected = getComputedStyle(row, "::after").clipPath;
    const detached = press();
    root.append(helper);
    const reconnected = press();
    return { connected, disconnected, detached, reconnected };
  });
  expect(clips.connected).toMatch(/^circle\(/u);
  expect(clips.disconnected).toBe("none");
  expect(clips.detached).toBe("none");
  expect(clips.reconnected).toMatch(/^circle\(/u);
  await expect(item).not.toHaveAttribute("data-ui-m3e-menu-ripple");
};

test("server Menu clears its initial presentation guard in a shadow root", async ({
  page,
  request,
}) => {
  const response = await request.get("/cases/menu/web?open=true");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  await page.goto("/cases/menu/web");
  await expect(page.locator("[data-menu-fixture]")).toHaveAttribute(
    "data-ready",
    ""
  );
  await page.evaluate((markup) => {
    const documentFromServer = new DOMParser().parseFromString(
      markup,
      "text/html"
    );
    const menu = documentFromServer.querySelector('[data-ui-m3e="menu"]');
    if (menu === null) {
      throw new Error("Missing server Menu.");
    }
    const host = document.createElement("div");
    host.id = "shadow-menu";
    const shadow = host.attachShadow({ mode: "open" });
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/cases/menu/fixture.css";
    shadow.append(stylesheet, menu);
    document.body.append(host);
  }, html);
  const menu = page.locator('#shadow-menu [data-ui-m3e="menu"]');
  await expect(menu).toHaveAttribute("data-ui-m3e-menu-initial-open", "");
  await menu.evaluate((element) => {
    Reflect.set(element, "open", false);
  });
  await expect(menu).not.toHaveAttribute("data-ui-m3e-menu-initial-open");
  await expect(menu.locator("ui-m3e-menu-adoption")).toHaveCount(0);
  await menu.evaluate((element) => {
    Reflect.set(element, "open", true);
  });
  await expect(menu.getByRole("menu", { name: "File actions" })).toBeVisible();
  await checkPressLifecycle(menu.getByRole("menuitem", { name: "Rename" }));
});

test("declarative submenus fill their parts and retain authored content", async ({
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
      '<ui-m3e-menu id="declarative-submenus"><button>Submenu actions</button><template><ui-menu-content keep-mounted><ui-menu-sub><ui-menu-sub-trigger leading-icon="folder"><em>More actions</em></ui-menu-sub-trigger><ui-menu-sub-content keep-mounted><ui-menu-item value="nested">Nested action</ui-menu-item></ui-menu-sub-content></ui-menu-sub><ui-menu-group><ui-menu-group-label>Group heading</ui-menu-group-label><ui-menu-item value="grouped">Grouped action</ui-menu-item></ui-menu-group><ui-menu-sub><ui-menu-sub-trigger trailing-icon="custom"><b>Custom action</b><span data-ui-m3e="menu-trailing-icon" data-ui-m3e-symbol="custom" aria-hidden="true"></span></ui-menu-sub-trigger><ui-menu-sub-content keep-mounted><ui-menu-item value="custom">Custom nested action</ui-menu-item></ui-menu-sub-content></ui-menu-sub></ui-menu-content></template></ui-m3e-menu>';
    const template = area.querySelector("template");
    Reflect.set(
      window,
      "authoredSubmenuLabel",
      template?.content.querySelector("em")
    );
    Reflect.set(
      window,
      "authoredCustomLabel",
      template?.content.querySelector("b")
    );
    document.body.append(area);
  });

  const host = page.locator("#declarative-submenus");
  await host.getByRole("button", { name: "Submenu actions" }).click();
  const trigger = host.getByRole("menuitem", { name: "More actions" });
  await expect(trigger).toHaveAttribute("data-ui-m3e", "menu-submenu-trigger");
  await expect(trigger).toHaveCSS("border-radius", "4px 4px 12px 12px");
  await expect(trigger.locator('[data-ui-m3e="menu-label"] em')).toHaveText(
    "More actions"
  );
  await expect(
    trigger.locator('[data-ui-m3e="menu-leading-icon"]')
  ).toHaveAttribute("data-ui-m3e-symbol", "folder");
  const arrow = trigger.locator("[data-menu-submenu-arrow]");
  await expect(arrow).toHaveAttribute("aria-hidden", "true");
  await expect(host.locator("ui-menu-group-label")).toHaveAttribute(
    "data-ui-m3e",
    "menu-group-label"
  );
  const custom = host.getByRole("menuitem", { name: "Custom action" });
  await expect(
    custom.locator(':scope > [data-ui-m3e="menu-trailing-icon"]')
  ).toHaveAttribute("data-ui-m3e-symbol", "custom");
  await expect(custom.locator("[data-menu-submenu-arrow]")).toHaveCount(0);
  expect(
    await host.evaluate((element) => ({
      label:
        Reflect.get(window, "authoredSubmenuLabel") ===
        element.querySelector("em"),
      custom:
        Reflect.get(window, "authoredCustomLabel") ===
        element.querySelector("b"),
    }))
  ).toEqual({ label: true, custom: true });

  await trigger.hover();
  await expect(trigger).toHaveAttribute("data-highlighted", "");
  await expect
    .poll(
      async () =>
        await arrow.evaluate(
          (element) => getComputedStyle(element, "::before").transform
        )
    )
    .toBe("none");
  await host.evaluate((element) => {
    element.setAttribute("dir", "rtl");
  });
  await expect
    .poll(
      async () =>
        await arrow.evaluate(
          (element) => getComputedStyle(element, "::before").transform
        )
    )
    .toBe("matrix(-1, 0, 0, 1, 0, 0)");
  await trigger.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(
    host.getByRole("menuitem", { name: "Nested action" })
  ).toBeVisible();
});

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
  const host = page.locator("#bare-menu");
  await checkPressLifecycle(item);
  await expect(page.locator("#unrelated-menu ui-m3e-menu-press")).toHaveCount(
    0
  );
  await host.evaluate((element) => {
    element.setAttribute("variant", "vibrant");
    element.setAttribute("motion", "instant");
  });
  await expect(host.locator(":scope > ui-menu")).toHaveAttribute(
    "data-variant",
    "vibrant"
  );
  await expect(host.locator(":scope > ui-menu")).toHaveAttribute(
    "data-motion",
    "instant"
  );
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

test("filled menu keeps host attributes and emits each owned event once", async ({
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
      '<ui-m3e-menu id="events-menu" inert onclick="this.dataset.clicks = String(Number(this.dataset.clicks || 0) + 1)"><button>Events menu</button><template><ui-menu-content keep-mounted><ui-menu-checkbox-item value="check">Check</ui-menu-checkbox-item><ui-menu-radio-group name="choice"><ui-menu-radio-item value="a">Choice A</ui-menu-radio-item></ui-menu-radio-group><ui-menu-item value="act">Act</ui-menu-item><ui-menu id="nested-menu"><ui-menu-trigger><button>Nested</button></ui-menu-trigger><ui-menu-content><ui-menu-item value="nested">Nested item</ui-menu-item></ui-menu-content></ui-menu></ui-menu-content></template></ui-m3e-menu>';
    document.body.append(area);
    const host = area.querySelector("ui-m3e-menu");
    if (!host) {
      throw new Error("Missing menu host");
    }
    const events: string[] = [];
    const captured = new Map<string, Event>();
    const direct: string[] = [];
    for (const [selector, type] of [
      [":scope > ui-menu", "openchange"],
      [":scope > ui-menu", "action"],
      ["ui-menu-checkbox-item", "checkedchange"],
      ["ui-menu-radio-group", "valuechange"],
    ] as const) {
      host.querySelector(selector)?.addEventListener(type, (event) => {
        if (!(event instanceof CustomEvent)) {
          return;
        }
        const detail: unknown = event.detail;
        const source: unknown =
          typeof detail === "object" && detail !== null
            ? Reflect.get(detail, "source")
            : undefined;
        direct.push(
          `${type}:${captured.get(type) === event}:${typeof source === "string" ? source : ""}:${event.defaultPrevented}`
        );
      });
    }
    Reflect.set(window, "menuBoundaryDirect", direct);
    for (const type of [
      "openchange",
      "action",
      "checkedchange",
      "valuechange",
    ]) {
      for (const capture of [true, false]) {
        host.addEventListener(
          type,
          (event) => {
            if (
              !(event instanceof CustomEvent) ||
              !(event.target instanceof Element)
            ) {
              return;
            }
            if (capture) {
              captured.set(type, event);
            } else if (captured.get(type) !== event) {
              throw new Error("Event identity changed between phases.");
            }
            const detail: unknown = event.detail;
            const reason: unknown =
              typeof detail === "object" && detail !== null
                ? Reflect.get(detail, "reason")
                : undefined;
            events.push(
              `${type}:${capture ? "capture" : "bubble"}:${event.target.localName}:${event.cancelable}:${typeof reason === "string" ? reason : ""}`
            );
            if (type === "checkedchange" || type === "valuechange") {
              event.preventDefault();
            }
          },
          { capture }
        );
      }
    }
    Reflect.set(window, "menuBoundaryEvents", events);
  });
  const host = page.locator("#events-menu");
  await expect(host.locator(":scope > ui-menu")).not.toHaveAttribute("inert");
  await expect(host.locator(":scope > ui-menu")).not.toHaveAttribute("onclick");
  await host.evaluate((element) => {
    element.removeAttribute("inert");
  });
  await host.getByRole("button", { name: "Events menu" }).click();
  await expect(host).toHaveAttribute("data-clicks", "1");
  await host.getByRole("menuitemcheckbox", { name: "Check" }).click();
  await host.getByRole("menuitemradio", { name: "Choice A" }).click();
  await expect(
    host.getByRole("menuitemcheckbox", { name: "Check" })
  ).toHaveAttribute("aria-checked", "false");
  await expect(
    host.getByRole("menuitemradio", { name: "Choice A" })
  ).toHaveAttribute("aria-checked", "false");
  await host.getByRole("menuitem", { name: "Act", exact: true }).click();
  const events: unknown = await page.evaluate(() => {
    const value: unknown = Reflect.get(window, "menuBoundaryEvents");
    return value;
  });
  if (
    !Array.isArray(events) ||
    !events.every((event: unknown) => typeof event === "string")
  ) {
    throw new Error("Missing event log.");
  }
  expect(
    events.filter((event) => event.startsWith("openchange:"))
  ).toHaveLength(4);
  expect(events.filter((event) => event.startsWith("action:"))).toHaveLength(2);
  expect(events.filter((event) => event.startsWith("checkedchange:"))).toEqual([
    "checkedchange:capture:ui-menu-checkbox-item:true:item-press",
    "checkedchange:bubble:ui-menu-checkbox-item:true:item-press",
  ]);
  expect(events.filter((event) => event.startsWith("valuechange:"))).toEqual([
    "valuechange:capture:ui-menu-radio-group:true:item-press",
    "valuechange:bubble:ui-menu-radio-group:true:item-press",
  ]);
  expect(
    await page.evaluate(() => {
      const value: unknown = Reflect.get(window, "menuBoundaryDirect");
      return value;
    })
  ).toEqual([
    "openchange:true:mouse:false",
    "checkedchange:true:mouse:true",
    "valuechange:true:mouse:true",
    "action:true::false",
    "openchange:true:mouse:false",
  ]);
  const dispatch = await host
    .locator("ui-menu-checkbox-item")
    .evaluate((element) => {
      const event = new CustomEvent("checkedchange", {
        cancelable: true,
        detail: {},
      });
      return {
        result: element.dispatchEvent(event),
        canceled: event.defaultPrevented,
      };
    });
  expect(dispatch).toEqual({ result: false, canceled: true });
  const canceledDispatch = await host
    .locator("ui-menu-checkbox-item")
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
      document.addEventListener("checkedchange", listener, true);
      const event = new CustomEvent("checkedchange", {
        cancelable: true,
        detail,
      });
      event.preventDefault();
      const result = element.dispatchEvent(event);
      document.removeEventListener("checkedchange", listener, true);
      return { result, canceled: event.defaultPrevented, received };
    });
  expect(canceledDispatch).toEqual({
    result: false,
    canceled: true,
    received: [true],
  });
  await expect(host.locator("#nested-menu [data-ui-m3e]")).toHaveCount(0);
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
  await host.getByRole("button", { name: "Events menu" }).click();
  await expect(
    host.getByRole("menuitemcheckbox", { name: "Check", includeHidden: true })
  ).toBeHidden();
  await host.getByRole("button", { name: "Events menu" }).click();
  await expect(
    host.getByRole("menuitemcheckbox", { name: "Check" })
  ).toBeVisible();
});
