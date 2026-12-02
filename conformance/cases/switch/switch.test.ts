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
import { densities } from "./shared.js";

const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const expectDuration = (values: readonly string[], expected: string): void => {
  expect(values.every((value) => value === expected)).toBe(true);
};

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

for (const framework of frameworks) {
  test(`Switch ${framework} submits and resets with icons and a full hit target at each density`, async ({
    page,
  }) => {
    const response = await page.goto(`/cases/switch/${framework}`);
    expect(response?.ok()).toBe(true);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    if (framework === "web") {
      const host = page.locator("ui-m3e-switch").first();
      await host.evaluate((element) => {
        element.setAttribute("hidden", "");
      });
      await expect(host.locator(marker("switch"))).toBeHidden();
      await host.evaluate((element) => {
        element.removeAttribute("hidden");
      });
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
    await notifications.press("Space");
    await expect(notifications).toHaveAttribute("aria-checked", "true");
    await wifi.click();
    await expect(wifi.locator(marker("switch-selected-icon"))).toBeHidden();
    await expect(wifi.locator(marker("switch-unselected-icon"))).toBeVisible();
    await page.getByRole("button", { name: "Save settings" }).click();
    const output = page.locator("#switch-result");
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
  });

  test(`Switch ${framework} retains press velocity on release and moves both parts`, async ({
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
    expect(motion.turning.radius).not.toBe(motion.before.radius);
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
          return getComputedStyle(target)
            .transitionDuration.split(", ")
            .slice(1);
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
