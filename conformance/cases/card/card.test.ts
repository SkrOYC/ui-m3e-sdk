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

import { renderCard } from "../../../packages/web/src/card/server.js";
import { frameworks } from "../../fixtures/shared.js";
import { approvalReason, label, variants } from "./shared.js";

const expectDuration = (values: readonly string[], expected: string): void => {
  expect(values.every((value) => value === expected)).toBe(true);
};

test("Card Web server normalizes attributes and keeps component state authoritative", async ({
  page,
}) => {
  const markup = renderCard({
    attributes: { DISABLED: "", TYPE: "submit" },
    children: ["Details"],
    clickable: true,
    disabled: false,
  });
  await page.setContent(markup);
  const button = page.locator("button");
  await expect(button).toHaveAttribute("type", "button");
  await expect(button).toBeEnabled();
});

for (const framework of frameworks) {
  test(`Card ${framework} renders the Material variants and settles to its server markup`, async ({
    page,
  }) => {
    const response = await page.goto(`/cases/card/${framework}`);
    expect(response?.ok()).toBe(true);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    if (framework === "web") {
      const host = page.locator("ui-m3e-card").first();
      await host.evaluate((element) => {
        element.setAttribute("hidden", "");
      });
      await expect(host.locator('[data-ui-m3e="card"]')).toBeHidden();
      await host.evaluate((element) => {
        element.removeAttribute("hidden");
      });
    }
    await Promise.all(
      variants.map(async (variant) => {
        const card = page.locator(`[data-static="${variant}"]`);
        await expect(card).toHaveAttribute("data-variant", variant);
        await expect(card).toHaveCSS("border-radius", "12px");
        await expect(card).toHaveCSS(
          "border-top-width",
          variant === "outlined" ? "1px" : "0px"
        );
        await expect(card).toHaveCSS(
          "box-shadow",
          variant === "elevated" ? /0px 1px 2px 0px/u : /0px 0px 0px 0px/u
        );
        await expect(card).toHaveCSS(
          "background-color",
          {
            elevated: "rgb(247, 242, 250)",
            filled: "rgb(230, 224, 233)",
            outlined: "rgb(254, 247, 255)",
          }[variant]
        );
        await expect(card).not.toHaveAttribute("tabindex");
      })
    );
    expect(
      await page.evaluate(() => window.cardFixture.equivalence())
    ).toMatchObject({ pass: true });
    expect(
      await page.evaluate(async () => await window.cardFixture.accessibility())
    ).toMatchObject({ pass: true });
  });

  test(`Card ${framework} routes native and approved agent activation through its behavior`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const card = page.getByRole("button", { name: label });
    const output = page.locator("#card-result");
    const unavailable = page.getByRole("button", { name: "Unavailable card" });

    await page.keyboard.press("Tab");
    await expect(card).toBeFocused();
    await card.press("Space");
    await expect(output).toHaveAttribute("data-count", "1");
    await expect(output).toHaveText(/^(?:keyboard|virtual)$/u);
    await card.click();
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(output).toHaveText("mouse");
    await expect(unavailable).toBeDisabled();

    const probes = await Promise.all(
      ["Unavailable card", "filled"].map(
        async (name) =>
          await page.evaluate(
            async (value) => await window.cardFixture.probe(value),
            name
          )
      )
    );
    for (const result of probes) {
      expect(result.ok).toBe(false);
      expect(result.actions).not.toContain("activate");
    }

    const denied = await page.evaluate(
      async () => await window.cardFixture.agent(false)
    );
    expect(denied).toMatchObject({
      actions: ["activate"],
      confirmation: approvalReason,
      ok: false,
    });
    await expect(output).toHaveAttribute("data-count", "2");
    await page.evaluate(() => {
      window.cardFixture.setVeto(true);
    });
    await page.evaluate(async () => await window.cardFixture.agent(true));
    await expect(output).toHaveAttribute("data-count", "2");
    await page.evaluate(() => {
      window.cardFixture.setVeto(false);
    });
    const accepted = await page.evaluate(
      async () => await window.cardFixture.agent(true)
    );
    expect(accepted).toMatchObject({
      actions: ["activate"],
      confirmation: approvalReason,
      ok: true,
    });
    await expect(output).toHaveAttribute("data-count", "3");
    await expect(output).toHaveText("agent");
  });

  test(`Card ${framework} provides reduced motion feedback`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await page.getByRole("button", { name: label }).hover();
    expect(
      await page.evaluate(async () => await window.cardFixture.reducedMotion())
    ).toMatchObject({ pass: true });
    const durations = await page
      .getByRole("button", { name: label })
      .evaluate((control) => {
        const region = document.documentElement;
        region.style.setProperty(
          "--md-sys-motion-spring-fast-effects-duration",
          "1s"
        );
        region.dataset.uiM3eMotion = "full";
        const full = getComputedStyle(control).transitionDuration;
        region.dataset.uiM3eMotion = "reduced";
        const reduced = getComputedStyle(control).transitionDuration;
        return { full, reduced };
      });
    expect(durations).toEqual({ full: "1s", reduced: "0s" });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.getByRole("button", { name: label })).toHaveCSS(
      "transition-duration",
      "0s"
    );
  });

  test(`Card ${framework} follows the nearest motion region`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const control = page.getByRole("button", { name: label });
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
          return getComputedStyle(element).transitionDuration.split(", ");
        };
        return {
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
