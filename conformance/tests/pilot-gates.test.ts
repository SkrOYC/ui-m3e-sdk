/* oxlint-disable no-await-in-loop */
import { expect, test } from "@playwright/test";

import { frameworks } from "../fixtures/shared.js";

for (const framework of frameworks) {
  test.describe(framework, () => {
    test.use({ hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await page.goto(`/fixtures/buttons-${framework}`);
      await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
        "data-ready",
        ""
      );
    });

    test("actual families isolate host styles, mirror RTL, and retain touch areas at every density", async ({
      page,
    }) => {
      const results = await page.evaluate(async () => {
        const gates = await import("../fixtures/pilot-gates-client.js");
        return { host: await gates.hostIsolation(), rtl: gates.rtl() };
      });
      expect(results.host.failures).toEqual([]);
      expect(results.rtl.gate.failures).toEqual([]);
      expect(results.rtl.iconDirection).toBe("rtl");
      expect(results.rtl.iconCentered).toBe(true);
      for (const density of ["0", "-1", "-2", "-3"]) {
        for (const selector of ["#button-filled-x-small", "#primary-icon"]) {
          const result = await page.evaluate(
            async ({ density: level, selector: target }) => {
              const gates = await import("../fixtures/pilot-gates-client.js");
              gates.touch(level);
              return gates.touchGate(target);
            },
            { density, selector }
          );
          expect(result.failures, `${density} ${selector}`).toEqual([]);
        }
      }
      await expect(
        page.locator('#primary-icon [data-ui-m3e="icon-button-surface"]')
      ).toHaveCSS("block-size", "20px");
    });

    test("agent and standalone scripted presses animate both families exactly once", async ({
      page,
    }) => {
      for (const [selector, label] of [
        ["#primary-action", "Compose"],
        ["#primary-icon", "Add draft"],
      ]) {
        const control = page.locator(selector);
        const outcome = await page.evaluate(
          async ({ label: name, selector: target }) => {
            const node = document.querySelector(target);
            if (!(node instanceof HTMLElement)) {
              throw new TypeError("Missing control");
            }
            const observations: string[] = [];
            node.addEventListener("click", (event) => {
              observations.push(
                `${event.isTrusted}:${event.detail}:${Object.hasOwn(node.dataset, "uiM3ePressed")}:${Object.hasOwn(node.dataset, "uiM3ePressMotion")}`
              );
            });
            const gates = await import("../fixtures/pilot-gates-client.js");
            const result = await gates.agentPress(name);
            return { result, observations };
          },
          { label, selector }
        );
        expect(outcome.result.ok).toBe(true);
        expect(outcome.observations).toEqual(["false:0:true:true"]);
        await expect(control).toHaveAttribute("data-count", "1");
        await expect(control).not.toHaveAttribute("data-ui-m3e-press-motion");
        expect(
          await control.evaluate((node: HTMLButtonElement) => {
            node.click();
            return Object.hasOwn(node.dataset, "uiM3ePressed");
          })
        ).toBe(true);
        await expect(control).toHaveAttribute("data-count", "2");
        await expect(control).not.toHaveAttribute("data-ui-m3e-press-motion");
      }
    });

    test("agent discovers and operates both toggle families", async ({
      page,
    }) => {
      for (const [selector, label] of [
        ["#primary-toggle", "Keep draft"],
        ["#primary-icon-toggle", "Follow topic"],
      ]) {
        const outcome = await page.evaluate(async (name) => {
          const gates = await import("../fixtures/pilot-gates-client.js");
          return await gates.agentToggle(name);
        }, label);
        expect(outcome.entry?.pressed).toBe(false);
        expect(outcome.entry?.actions).toContain("setPressed");
        expect(outcome.result.ok).toBe(true);
        await expect(page.locator(selector)).toHaveAttribute(
          "aria-pressed",
          "true"
        );
      }
    });

    test("scripted press snaps with reduced motion and disabled controls stay inert", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const selector of ["#primary-action", "#primary-icon"]) {
        const result = await page.evaluate(async (target) => {
          const gates = await import("../fixtures/pilot-gates-client.js");
          return await gates.reducedMotion(target);
        }, selector);
        expect(result.failures).toEqual([]);
      }
      for (const selector of ["#disabled-toggle", "#disabled-icon-toggle"]) {
        const result = await page
          .locator(selector)
          .evaluate((control: HTMLButtonElement) => {
            control.click();
            return {
              pressed: Object.hasOwn(control.dataset, "uiM3ePressed"),
              motion: Object.hasOwn(control.dataset, "uiM3ePressMotion"),
            };
          });
        expect(result).toEqual({ pressed: false, motion: false });
      }
    });
  });
}

test("Svelte focusable disabled form controls are inert before and after hydration and toggles retain values", async ({
  browser,
  page,
}) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
  });
  try {
    const server = await context.newPage();
    await server.goto("/fixtures/buttons-svelte?broken");
    for (const id of [
      "disabled-submit",
      "disabled-reset",
      "disabled-button-reset",
      "disabled-icon-submit",
    ]) {
      await expect(server.locator(`#${id}`)).toHaveAttribute("type", "button");
    }
    await server.locator('[name="draft"]').fill("changed");
    await server.locator("#disabled-submit").click({ force: true });
    await server.locator("#disabled-reset").click({ force: true });
    await server.locator("#disabled-button-reset").click({ force: true });
    await server.locator("#disabled-icon-submit").click({ force: true });
    await expect(server.locator('[name="draft"]')).toHaveValue("changed");
    await expect(server.locator("#valued-toggle")).toHaveAttribute(
      "value",
      "42"
    );
    await expect(server.locator("#valued-icon-toggle")).toHaveAttribute(
      "value",
      "icon-value"
    );
  } finally {
    await context.close();
  }
  await page.goto("/fixtures/buttons-svelte?broken");
  await expect(page.locator("[data-button-pilot]")).toHaveAttribute(
    "data-ready",
    ""
  );
  const form = page.locator("#disabled-form");
  await form.evaluate((node) => {
    node.addEventListener("submit", (event) => {
      event.preventDefault();
      node.dataset.submitted = "";
    });
  });
  await page.locator('[name="draft"]').fill("changed");
  for (const id of [
    "disabled-submit",
    "disabled-reset",
    "disabled-button-reset",
    "disabled-icon-submit",
  ]) {
    const button = page.locator(`#${id}`);
    await expect(button).toHaveAttribute("type", "button");
    await button.click({ force: true });
    await button.press("Enter");
    await button.press("Space");
  }
  await expect(form).not.toHaveAttribute("data-submitted");
  await expect(page.locator('[name="draft"]')).toHaveValue("changed");
  await expect(page.locator("#valued-toggle")).toHaveAttribute("value", "42");
  await expect(page.locator("#valued-icon-toggle")).toHaveAttribute(
    "value",
    "icon-value"
  );
});
