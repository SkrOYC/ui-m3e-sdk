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

import { renderSwitch } from "../../../packages/web/src/switch/server.js";
import { frameworks } from "../../fixtures/shared.js";
import { alertsSetting, backupSetting, densities } from "./shared.js";

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const expectDuration = (values: readonly string[], expected: string): void => {
  expect(values.every((value) => value === expected)).toBe(true);
};

test("Switch Web fills a bare host and retains native form behavior across reconnects", async ({
  page,
}) => {
  await page.goto("/cases/switch/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "bare-switch-form";
    const host = document.createElement("ui-m3e-switch");
    host.setAttribute("aria-label", "Bare switch");
    host.setAttribute("name", "choice");
    host.setAttribute("value", "yes");
    host.setAttribute("default-checked", "");
    host.setAttribute("icons", "selected");
    host.hidden = true;
    const icon = document.createElement("span");
    icon.slot = "selected-icon";
    icon.textContent = "✓";
    host.append(icon);
    const inactive = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg"
    );
    inactive.setAttribute("slot", "unselected-icon");
    inactive.setAttribute("id", "inactive-switch-icon");
    const title = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "title"
    );
    title.textContent = "Inactive icon";
    inactive.append(title);
    host.append(inactive);
    form.append(host);
    document.body.append(form);
  });
  const form = page.locator("#bare-switch-form");
  const host = form.locator("ui-m3e-switch");
  const control = host.locator("button");
  await expect(control).toBeHidden();
  await expect(control).not.toHaveAttribute("hidden");
  await host.evaluate((element: HTMLElement) => {
    element.hidden = false;
  });
  await expect(control).toBeVisible();
  await expect(control).toHaveAccessibleName("Bare switch");
  await expect(control).toHaveAttribute("aria-checked", "true");
  await expect(control.locator(marker("switch-selected-icon"))).toHaveText("✓");
  await expect(control.locator(marker("switch-selected-icon"))).toBeVisible();
  const inactive = form.locator("#inactive-switch-icon");
  await expect(inactive).toBeHidden();
  await expect(inactive).toHaveAttribute("slot", "unselected-icon");
  await expect(page.getByRole("img", { name: "Inactive icon" })).toHaveCount(0);
  expect(
    await form.evaluate((element: HTMLFormElement) => [
      ...new FormData(element),
    ])
  ).toEqual([["choice", "yes"]]);
  await control.click();
  await expect(control).toHaveAttribute("aria-checked", "false");
  await form.evaluate((element: HTMLFormElement) => {
    element.reset();
  });
  await expect(control).toHaveAttribute("aria-checked", "true");
  await form.locator("ui-m3e-switch").evaluate((element) => {
    const parent = element.parentElement;
    element.remove();
    setTimeout(() => {
      parent?.append(element);
    }, 50);
  });
  await control.click();
  await expect(control).toHaveAttribute("aria-checked", "false");
  await expect(form.locator("button")).toHaveCount(1);
  await expect(form.locator("input")).toHaveCount(1);
});

test("Switch Web honors a checked property set before connection", async ({
  page,
}) => {
  await page.goto("/cases/switch/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "property-switch-form";
    const host = document.createElement("ui-m3e-switch");
    host.setAttribute("aria-label", "Property switch");
    host.setAttribute("name", "choice");
    Reflect.set(host, "checked", true);
    form.append(host);
    document.body.append(form);
  });
  const form = page.locator("#property-switch-form");
  const control = form.getByRole("switch", { name: "Property switch" });
  await expect(control).toHaveAttribute("aria-checked", "true");
  await expect(control).not.toHaveAttribute("data-unchecked");
  expect(
    await form.evaluate((element: HTMLFormElement) => [
      ...new FormData(element),
    ])
  ).toEqual([["choice", "on"]]);
  await form.evaluate((element: HTMLFormElement) => {
    element.reset();
  });
  await expect(control).toHaveAttribute("aria-checked", "false");
});

test("Switch Web preserves a checked property on prepared markup", async ({
  page,
}) => {
  await page.goto("/cases/switch/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  const markup = renderSwitch({
    attributes: { "aria-label": "Prepared property" },
    name: "prepared",
  });
  await page.evaluate((html) => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const original = parsed.querySelector("ui-m3e-switch");
    if (original === null) {
      throw new Error("Missing prepared Switch.");
    }
    const form = document.createElement("form");
    form.id = "prepared-property-form";
    const host = document.importNode(original, true);
    Reflect.set(host, "checked", true);
    form.append(host);
    document.body.append(form);
  }, markup);
  const form = page.locator("#prepared-property-form");
  const control = form.getByRole("switch", { name: "Prepared property" });
  await expect(control).toHaveAttribute("aria-checked", "true");
  await expect(control).not.toHaveAttribute("data-unchecked");
  await expect(control.locator(marker("switch-thumb"))).not.toHaveAttribute(
    "data-unchecked"
  );
  await form.evaluate((element: HTMLFormElement) => {
    element.reset();
  });
  await expect(control).toHaveAttribute("aria-checked", "false");
});

test("Switch Web server normalizes attributes and keeps component state authoritative", async ({
  page,
}) => {
  const markup = renderSwitch({
    attributes: {
      "ARIA-CHECKED": "true",
      DISABLED: "",
      ROLE: "button",
      TYPE: "submit",
    },
    defaultChecked: false,
    disabled: false,
  });
  await page.setContent(markup);
  const button = page.locator("button");
  await expect(button).toHaveAttribute("role", "switch");
  await expect(button).toHaveAttribute("aria-checked", "false");
  await expect(button).toHaveAttribute("type", "button");
  await expect(button).toBeEnabled();
});

test("Switch Web adopts prepared markup while the document is still loading", async ({
  page,
}) => {
  await page.goto("/cases/switch/web");
  const markup = renderSwitch({
    attributes: { "aria-label": "Streamed switch" },
    name: "streamed",
  });
  const adopted = await page.evaluate(async (html) => {
    const frame = document.createElement("iframe");
    frame.src = "/cases/switch/web";
    // The frame must finish loading before its document is reopened for parsing.
    // oxlint-disable-next-line promise/avoid-new
    const loaded = new Promise<void>((resolve) => {
      frame.addEventListener(
        "load",
        () => {
          resolve();
        },
        { once: true }
      );
    });
    document.body.append(frame);
    await loaded;
    const win = frame.contentWindow;
    if (win === null) {
      throw new Error("Missing frame.");
    }
    const doc = win.document;
    doc.open();
    // document.write keeps the parser open between the two chunks.
    // oxlint-disable-next-line typescript/no-deprecated
    doc.write(html.replace("</ui-m3e-switch>", ""));
    const button = doc.querySelector("ui-m3e-switch > button");
    const input = doc.querySelector("ui-m3e-switch > input");
    // oxlint-disable-next-line typescript/no-deprecated
    doc.write("</ui-m3e-switch>");
    doc.close();
    // oxlint-disable-next-line promise/avoid-new
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 50);
    });
    return (
      button !== null &&
      input !== null &&
      button === doc.querySelector("ui-m3e-switch > button") &&
      input === doc.querySelector("ui-m3e-switch > input")
    );
  }, markup);
  expect(adopted).toBe(true);
});

for (const framework of frameworks) {
  test(`Switch ${framework} honors Enter cancellation before toggling in a form`, async ({
    page,
  }) => {
    const response = await page.goto(
      `/cases/switch/${framework}?diagnostic=enter`
    );
    expect(await response?.text()).toContain('id="switch-enter-form"');
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    expect(
      await page.evaluate(() => window.switchFixture.equivalence())
    ).toMatchObject({ failures: [], pass: true });
    const form = page.locator("#switch-enter-form");
    const control = form.getByRole("switch", { name: "Enter cancellation" });
    await control.evaluate((element) => {
      element.dataset.cancelEnter = "";
      element.addEventListener("click", () => {
        element.dataset.clicked = "";
      });
    });

    await control.press("Enter");
    await expect(control).toHaveAttribute("data-entry-checked", "false");
    await expect(control).toHaveAttribute("data-entry-prevented", "false");
    await expect(control).toHaveAttribute("aria-checked", "false");
    await expect(control).not.toHaveAttribute("data-clicked");
    await expect(form).not.toHaveAttribute("data-submissions");

    await control.evaluate((element) => {
      delete element.dataset.cancelEnter;
    });
    await control.press("Enter");
    await expect(control).toHaveAttribute("data-entry-checked", "false");
    await expect(control).toHaveAttribute("data-entry-prevented", "false");
    await expect(control).toHaveAttribute("aria-checked", "true");
    await expect(control).not.toHaveAttribute("data-clicked");
    await expect(form).not.toHaveAttribute("data-submissions");

    await form.getByRole("button", { name: "Submit Enter form" }).click();
    await expect(form).toHaveAttribute("data-submissions", "1");
    await expect(form).toHaveAttribute(
      "data-values",
      '[["enter-choice","on"]]'
    );
    await form.getByRole("button", { name: "Reset Enter form" }).click();
    await expect(control).toHaveAttribute("aria-checked", "false");
    await control.press("Space");
    await expect(control).toHaveAttribute("aria-checked", "true");
  });

  test(`Switch ${framework} submits and resets with icons and a full hit target at each density`, async ({
    page,
  }) => {
    const response = await page.goto(`/cases/switch/${framework}`);
    expect(response?.ok()).toBe(true);
    expect(await response?.text()).not.toContain('id="switch-enter-form"');
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await expect(page.locator("#switch-enter-form")).toHaveCount(0);
    if (framework === "web") {
      const host = page.locator("ui-m3e-switch").first();
      await host.evaluate((element) => {
        element.setAttribute("hidden", "");
      });
      await expect(host.locator(marker("switch"))).toBeHidden();
      await host.evaluate((element) => {
        element.removeAttribute("hidden");
      });
      await expect(host.locator(marker("switch"))).toBeVisible();
    }
    const normalDensity = page.locator('[data-ui-m3e-density="0"]');
    const notifications = normalDensity.getByRole("switch", {
      name: "Notifications",
    });
    const location = normalDensity.getByRole("switch", { name: "Location" });
    const bluetooth = normalDensity.getByRole("switch", { name: "Bluetooth" });
    const wifi = normalDensity.getByRole("switch", { name: "Wi-Fi" });
    await expect(notifications).toHaveAttribute("aria-checked", "false");
    await expect(notifications.locator(marker("switch-thumb"))).toHaveCSS(
      "width",
      "16px"
    );
    await expect(bluetooth.locator(marker("switch-thumb"))).toHaveCSS(
      "width",
      "24px"
    );
    await expect(
      location.locator(marker("switch-selected-icon"))
    ).toBeVisible();
    await expect(
      location.locator(marker("switch-unselected-icon"))
    ).toHaveCount(0);
    await expect(
      bluetooth.locator(marker("switch-unselected-icon"))
    ).toBeVisible();
    await expect(wifi.locator(marker("switch-selected-icon"))).toBeVisible();
    await expect(wifi.locator(marker("switch-unselected-icon"))).toBeHidden();
    await expect(
      normalDensity.getByRole("switch", { name: "Backups" })
    ).toBeDisabled();
    await Promise.all(
      densities.map(async (density) => {
        const control = page
          .locator(`[data-ui-m3e-density="${density}"]`)
          .getByRole("switch", { name: "Notifications" });
        const box = await control.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(48);
        expect(box?.width).toBeGreaterThanOrEqual(48);
      })
    );
    expect(
      await page.evaluate(() => window.switchFixture.touchTargets())
    ).toMatchObject({ pass: true });
    expect(
      await page.evaluate(
        async () => await window.switchFixture.accessibility()
      )
    ).toMatchObject({ pass: true });

    const toggled = await page.evaluate(
      async () => await window.switchFixture.act("toggle")
    );
    expect(toggled.ok).toBe(true);
    await expect(notifications).toHaveAttribute("aria-checked", "true");
    const set = await page.evaluate(
      async () => await window.switchFixture.act("setChecked", [false])
    );
    expect(set.ok).toBe(true);
    await expect(notifications).toHaveAttribute("aria-checked", "false");
    const output = page.locator("#switch-result");
    await notifications.press("Enter");
    await expect(notifications).toHaveAttribute("aria-checked", "true");
    await notifications.press("Space");
    await expect(notifications).toHaveAttribute("aria-checked", "false");
    await notifications.press("Space");
    await expect(notifications).toHaveAttribute("aria-checked", "true");
    await expect(output).toBeEmpty();
    await expect(notifications).not.toHaveAttribute("data-unchecked");
    await wifi.click();
    await expect(wifi.locator(marker("switch-selected-icon"))).toBeHidden();
    await expect(wifi.locator(marker("switch-unselected-icon"))).toBeVisible();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(output).toHaveText(
      JSON.stringify([
        ["notifications", "enabled"],
        ["location", "on"],
        ["location", "on"],
        ["wifi", "on"],
        ["location", "on"],
        ["wifi", "on"],
        ["location", "on"],
        ["wifi", "on"],
      ])
    );
    await page.getByRole("button", { name: "Reset settings" }).click();
    await expect(notifications).toHaveAttribute("aria-checked", "false");
    await expect(wifi).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(output).toHaveText(
      JSON.stringify(
        densities.flatMap(() => [
          ["location", "on"],
          ["wifi", "on"],
        ])
      )
    );
  });

  test(`Switch ${framework} renders optional icons independently`, async ({
    page,
  }) => {
    await page.goto(`/cases/switch/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const unselected = page.getByRole("switch", {
      name: "Only unselected icon",
    });
    const selected = page.getByRole("switch", { name: "Only selected icon" });
    await expect(
      unselected.locator(marker("switch-unselected-icon"))
    ).toHaveCount(1);
    await expect(
      unselected.locator(marker("switch-selected-icon"))
    ).toHaveCount(0);
    await expect(
      selected.locator(marker("switch-unselected-icon"))
    ).toHaveCount(0);
    await expect(selected.locator(marker("switch-selected-icon"))).toHaveCount(
      1
    );
    await expect(unselected.locator(marker("switch-thumb"))).toHaveCSS(
      "width",
      "24px"
    );
    await expect(selected.locator(marker("switch-thumb"))).toHaveCSS(
      "width",
      "16px"
    );
  });

  test(`Switch ${framework} shows focus and visible settings in each color scheme`, async ({
    page,
  }) => {
    const response = await page.goto(
      `/cases/switch/${framework}?layout=stacked`
    );
    expect(await response?.text()).not.toContain('id="switch-enter-form"');
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await expect(page.locator("#switch-enter-form")).toHaveCount(0);
    const off = page.getByRole("switch", { name: "Notifications" }).first();
    const on = page.getByRole("switch", { name: "Location" }).first();
    const setting = page.getByRole("switch", { name: backupSetting.label });
    const disabled = page.getByRole("switch", { name: alertsSetting.label });

    const checkScheme = async (
      scheme: "light" | "dark" | "forced"
    ): Promise<void> => {
      await page.emulateMedia({
        forcedColors: scheme === "forced" ? "active" : "none",
      });
      await page.locator("html").evaluate(
        (element, mode) => {
          element.dataset.uiM3eScheme = mode;
        },
        scheme === "dark" ? "dark" : "light"
      );
      await expect(setting).toHaveAccessibleDescription(backupSetting.support);
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveAccessibleDescription(alertsSetting.support);
      await expect(
        disabled.locator(marker("switch-unselected-icon"))
      ).toBeVisible();

      await off.focus();
      await page.keyboard.press("Tab");
      await expect(on).toBeFocused();
      await expect(on.locator(marker("switch-track"))).toHaveCSS(
        "outline-style",
        "solid"
      );
      await expect(on.locator(marker("switch-track"))).toHaveCSS(
        "border-start-start-radius",
        /16px/u
      );
      await page.keyboard.press("Shift+Tab");
      await expect(off).toBeFocused();
      await expect(off.locator(marker("switch-track"))).toHaveCSS(
        "outline-style",
        "solid"
      );
    };
    await checkScheme("light");
    await checkScheme("dark");
    await checkScheme("forced");

    await page.getByText(backupSetting.label, { exact: true }).click();
    await expect(setting).toHaveAttribute("aria-checked", "true");
    await expect(setting).toHaveAccessibleName(backupSetting.label);
  });

  for (const direction of ["ltr", "rtl"] as const) {
    test(`Switch ${framework} follows a horizontal drag in ${direction} and commits on release`, async ({
      page,
    }) => {
      await page.goto(`/cases/switch/${framework}?dir=${direction}`);
      await expect(page.locator("main")).toHaveAttribute("data-ready", "");
      const control = page
        .getByRole("switch", { name: "Notifications" })
        .first();
      const thumb = control.locator(marker("switch-thumb"));
      const bounds = await control.boundingBox();
      if (bounds === null) {
        throw new Error("Missing Switch geometry.");
      }
      const x = bounds.x + bounds.width / 2;
      const y = bounds.y + bounds.height / 2;
      const sign = direction === "ltr" ? 1 : -1;
      const center = async (): Promise<number> =>
        await thumb.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return rect.x + rect.width / 2;
        });

      const initial = await center();
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + sign * 16, y, { steps: 4 });
      await expect
        .poll(async () => ((await center()) - initial) * sign)
        .toBeGreaterThan(10);
      await expect(thumb).toHaveCSS("width", "28px");
      await expect(control).toHaveAttribute("aria-checked", "false");
      await page.mouse.up();
      await expect(control).toHaveAttribute("aria-checked", "true");

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - sign * 16, y, { steps: 4 });
      await page.keyboard.press("Escape");
      await page.mouse.up();
      await expect(control).toHaveAttribute("aria-checked", "true");

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - sign * 16, y, { steps: 4 });
      await page.mouse.up();
      await expect(control).toHaveAttribute("aria-checked", "false");
    });
  }

  test(`Switch ${framework} retains press velocity and a capsule track on release`, async ({
    page,
  }) => {
    await page.goto(`/cases/switch/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const control = page.getByRole("switch", { name: "Notifications" }).first();
    const motion = await control.evaluate(async (element) => {
      const track = element.querySelector("[data-ui-m3e='switch-track']");
      const thumb = element.querySelector("[data-ui-m3e='switch-thumb']");
      if (track === null || thumb === null) {
        throw new Error("Missing Switch parts.");
      }
      const view = element.ownerDocument.defaultView;
      if (view === null) {
        throw new Error("Missing Switch fixture window.");
      }
      const nextFrame = async (): Promise<number> =>
        // oxlint-disable-next-line promise/avoid-new
        await new Promise((resolve) => {
          view.requestAnimationFrame(resolve);
        });
      const sample = () => ({
        progress: Number(
          getComputedStyle(element).getPropertyValue(
            "--ui-m3e-switch-press-progress"
          )
        ),
        radius: getComputedStyle(track).borderStartStartRadius,
        width: thumb.getBoundingClientRect().width,
      });
      const before = sample();
      element.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1 }));
      const deadline = performance.now() + 200;
      let turning = sample();
      while (turning.progress < 0.05 && performance.now() < deadline) {
        // Sampling needs each preceding frame.
        // oxlint-disable-next-line eslint/no-await-in-loop
        await nextFrame();
        turning = sample();
      }
      element.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
      await nextFrame();
      const after = sample();
      return { after, before, turning };
    });
    expect(motion.turning.progress).toBeGreaterThan(0.05);
    expect(motion.turning.progress).toBeLessThan(0.95);
    expect(motion.before.radius).toMatch(/16px/u);
    expect(motion.turning.radius).toBe(motion.before.radius);
    expect(motion.turning.width).toBeGreaterThan(motion.before.width);
    expect(motion.after.progress).toBeGreaterThan(motion.turning.progress);
    await expect(control).not.toHaveAttribute(
      "data-ui-m3e-switch-press-motion"
    );
    await expect(control.locator(marker("switch-thumb"))).toHaveCSS(
      "width",
      "16px"
    );
  });

  test(`Switch ${framework} displays the thumb state layer`, async ({
    page,
  }) => {
    await page.goto(`/cases/switch/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const control = page.getByRole("switch", { name: "Notifications" }).first();
    await control.hover();
    await expect(async () => {
      expect(
        await control.evaluate((element) => element.matches(":hover"))
      ).toBe(true);
      const layer = await control
        .locator(marker("switch-thumb"))
        .evaluate((thumb) => {
          const style = getComputedStyle(thumb, "::before");
          return {
            width: style.width,
            height: style.height,
            opacity: style.opacity,
          };
        });
      expect(layer.width).toBe("40px");
      expect(layer.height).toBe("40px");
      expect(Number(layer.opacity)).toBeGreaterThan(0);
    }).toPass({ timeout: 5000 });
  });

  test(`Switch ${framework} settles to its server parts and mirrors placement in RTL`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/cases/switch/${framework}?dir=rtl`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    expect(
      await page.evaluate(
        async () => await window.switchFixture.reducedMotion()
      )
    ).toMatchObject({ pass: true });
    const durations = await page
      .getByRole("switch", { name: "Notifications" })
      .first()
      .evaluate((control) => {
        const region = document.documentElement;
        region.style.setProperty(
          "--md-sys-motion-spring-fast-effects-duration",
          "1s"
        );
        const track = control.querySelector<HTMLElement>(
          '[data-ui-m3e="switch-track"]'
        );
        if (track === null) {
          throw new Error("Missing switch track.");
        }
        region.dataset.uiM3eMotion = "full";
        const full = getComputedStyle(track).transitionDuration;
        region.dataset.uiM3eMotion = "reduced";
        const reduced = getComputedStyle(track).transitionDuration;
        return { full, reduced };
      });
    expect(durations.full).toContain("1s");
    expect(durations.reduced.split(", ").every((value) => value === "0s")).toBe(
      true
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const explicitReduced = await page
      .getByRole("switch", { name: "Notifications" })
      .first()
      .locator(marker("switch-track"))
      .evaluate((track) => getComputedStyle(track).transitionDuration);
    expect(explicitReduced.split(", ").every((value) => value === "0s")).toBe(
      true
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    expect(
      await page.evaluate(() => window.switchFixture.equivalence())
    ).toMatchObject({ failures: [], pass: true });
    const control = page.getByRole("switch", { name: "Notifications" }).first();
    const thumb = control.locator(marker("switch-thumb"));
    const start = await thumb.boundingBox();
    await control.press("Space");
    await expect(control).toHaveAttribute("aria-checked", "true");
    const end = await thumb.boundingBox();
    expect(start?.x).toBeGreaterThan(end?.x ?? Number.POSITIVE_INFINITY);
  });

  test(`Switch ${framework} follows the nearest motion region`, async ({
    page,
  }) => {
    await page.goto(`/cases/switch/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const control = page.getByRole("switch", { name: "Notifications" }).first();
    await control.evaluate((element) => {
      delete document.documentElement.dataset.uiM3eMotion;
      const inner = element.closest<HTMLElement>("main");
      const theme = element.parentElement;
      if (inner === null || theme === null) {
        throw new Error("Missing motion regions.");
      }
      inner.dataset.testMotionInner = "";
      theme.style.setProperty(
        "--md-sys-motion-spring-fast-effects-duration",
        "2s"
      );
    });

    const checkDevice = async (
      device: "reduce" | "no-preference"
    ): Promise<void> => {
      await page.emulateMedia({ reducedMotion: device });
      const durations = await control.evaluate((element) => {
        const outer = document.documentElement;
        const inner = element.closest<HTMLElement>("[data-test-motion-inner]");
        if (inner === null) {
          throw new Error("Missing motion regions.");
        }
        const target = element.querySelector<HTMLElement>(
          '[data-ui-m3e="switch-track"]'
        );
        if (target === null) {
          throw new Error("Missing switch track.");
        }
        const duration = (
          outerMotion: string | null,
          innerMotion: string | null
        ) => {
          for (const [region, motion] of [
            [outer, outerMotion],
            [inner, innerMotion],
          ] as const) {
            if (motion === null) {
              delete region.dataset.uiM3eMotion;
            } else {
              region.dataset.uiM3eMotion = motion;
            }
          }
          return getComputedStyle(target).transitionDuration.split(", ");
        };
        const spatial = (
          outerMotion: string | null,
          innerMotion: string | null
        ) => {
          duration(outerMotion, innerMotion);
          return getComputedStyle(element).transitionDuration;
        };
        return {
          spatialNone: spatial(null, null),
          spatialFullReduced: spatial("full", "reduced"),
          spatialReducedFull: spatial("reduced", "full"),
          spatialFullAuto: spatial("full", "auto"),
          spatialReducedAuto: spatial("reduced", "auto"),
          none: duration(null, null),
          fullReduced: duration("full", "reduced"),
          reducedFull: duration("reduced", "full"),
          fullAuto: duration("full", "auto"),
          reducedAuto: duration("reduced", "auto"),
          autoFull: duration("auto", "full"),
          autoReduced: duration("auto", "reduced"),
        };
      });
      const deviceDuration = device === "reduce" ? "0s" : "2s";
      expect(durations.spatialFullReduced).toBe("0s");
      expect(durations.spatialReducedFull).not.toBe("0s");
      for (const value of [
        durations.spatialNone,
        durations.spatialFullAuto,
        durations.spatialReducedAuto,
      ]) {
        expect(value === "0s").toBe(device === "reduce");
      }
      expectDuration(durations.none, deviceDuration);
      expectDuration(durations.fullReduced, "0s");
      expectDuration(durations.reducedFull, "2s");
      expectDuration(durations.fullAuto, deviceDuration);
      expectDuration(durations.reducedAuto, deviceDuration);
      expectDuration(durations.autoFull, "2s");
      expectDuration(durations.autoReduced, "0s");
    };
    await checkDevice("reduce");
    await checkDevice("no-preference");
  });
}
