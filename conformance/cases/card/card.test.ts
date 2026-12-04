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
import {
  albumDestination,
  albumLabel,
  approvalReason,
  label,
  variants,
} from "./shared.js";

const expectDuration = (values: readonly string[], expected: string): void => {
  expect(values.every((value) => value === expected)).toBe(true);
};

test("Card Web fills bare hosts and changes native elements with clickable", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => {
    const host = document.createElement("ui-m3e-card");
    host.id = "bare-card";
    host.hidden = true;
    const child = document.createElement("span");
    child.textContent = "Bare details";
    child.id = "bare-card-content";
    host.append(child);
    host.addEventListener("activate", () => {
      host.dataset.activations = String(
        Number(host.dataset.activations ?? 0) + 1
      );
    });
    document.body.append(host);
  });
  const host = page.locator("ui-m3e-card").filter({ hasText: "Bare details" });
  await expect(host.locator(':scope > div[data-ui-m3e="card"]')).toHaveText(
    "Bare details"
  );
  const initialControl = host.locator(':scope > div[data-ui-m3e="card"]');
  await expect(initialControl).toBeHidden();
  await expect(initialControl).not.toHaveAttribute("hidden");
  await host.evaluate((element: HTMLElement) => {
    element.hidden = false;
  });
  await expect(initialControl).toBeVisible();
  await expect(page.locator("#bare-card")).toHaveCount(1);
  await host.evaluate((element) => {
    element.setAttribute("clickable", "");
  });
  const button = host.getByRole("button", { name: "Bare details" });
  await expect(button).toHaveAttribute("type", "button");
  await button.click();
  await expect(host).toHaveAttribute("data-activations", "1");
  await host.evaluate((element) => {
    element.setAttribute("clickable", "false");
  });
  await expect(host.locator(':scope > div[data-ui-m3e="card"]')).toHaveText(
    "Bare details"
  );
  await expect(host.getByRole("button")).toHaveCount(0);
  await expect(
    host.locator(':scope > div[data-ui-m3e="card"]')
  ).not.toHaveAttribute("type");
  await host.evaluate((element) => {
    element.setAttribute("clickable", "true");
  });
  await button.click();
  await expect(host).toHaveAttribute("data-activations", "2");
  await expect(page.locator("#bare-card-content")).toHaveCount(1);
  await host.evaluate((element) => {
    element.setAttribute("disabled", "");
  });
  await expect(button).toBeDisabled();
  await host.evaluate((element) => {
    element.removeAttribute("disabled");
    element.addEventListener(
      "activate",
      (event) => {
        event.preventDefault();
      },
      {
        once: true,
      }
    );
    element.remove();
    setTimeout(() => {
      document.body.append(element);
    }, 50);
  });
  await button.click();
  await expect(host).toHaveAttribute("data-activations", "3");
  await button.click();
  await expect(host).toHaveAttribute("data-activations", "4");
});

test("Card Web changes a prepared server control without replacing its content", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  const host = page
    .locator("ui-m3e-card")
    .filter({ hasText: "filled" })
    .first();
  await host.evaluate((element) => {
    const control = element.querySelector<HTMLElement>('[data-ui-m3e="card"]');
    if (control === null) {
      throw new Error("Missing Card control.");
    }
    control.dataset.testPrepared = "";
    element.setAttribute("clickable", "");
  });
  const button = host.getByRole("button", { name: "filled" });
  await expect(button).toHaveAttribute("data-test-prepared", "");
  await expect(button).toHaveAttribute("type", "button");
  await host.evaluate((element) => {
    element.removeAttribute("clickable");
  });
  await expect(
    host.locator(':scope > div[data-ui-m3e="card"]')
  ).toHaveAttribute("data-test-prepared", "");
  await expect(host.getByRole("button")).toHaveCount(0);
});

test("Card Web preserves authored disabled state on a bare link", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  await page.evaluate(() => {
    const host = document.createElement("ui-m3e-card");
    host.setAttribute("href", "#bare-details");
    host.setAttribute("aria-disabled", "true");
    host.textContent = "Bare unavailable";
    document.body.append(host);
  });
  const link = page.getByRole("link", { name: "Bare unavailable" });
  await expect(link).toHaveAttribute("aria-disabled", "true");
  await expect(link).toHaveAttribute("tabindex", "-1");
  await expect(link).not.toHaveAttribute("href");
  await link.locator("..").evaluate((element) => {
    element.removeAttribute("aria-disabled");
  });
  await link.evaluate((element) => {
    element.setAttribute("aria-disabled", "false");
  });
  await expect(link).toHaveAttribute("href", "#bare-details");
  await expect(link).not.toHaveAttribute("tabindex");
  await expect(link).toBeEnabled();
});

test("Card Web keeps native link attributes current through element changes", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  const host = page
    .locator("ui-m3e-card")
    .filter({ has: page.getByText(albumLabel, { exact: true }) });
  const link = host.getByRole("link", { name: albumLabel });
  await expect(link).toHaveAttribute("href", albumDestination);
  await host.evaluate((element) => {
    element.setAttribute("disabled", "");
  });
  await expect(link).toBeDisabled();
  await expect(link).not.toHaveAttribute("href");
  await host.evaluate((element) => {
    element.setAttribute("href", "#next");
    element.removeAttribute("disabled");
  });
  await expect(link).toHaveAttribute("href", "#next");
  await host.evaluate((element) => {
    element.setAttribute("clickable", "");
    element.removeAttribute("href");
  });
  const button = host.getByRole("button", { name: albumLabel });
  await expect(button).toHaveAttribute("type", "button");
  await expect(button).not.toHaveAttribute("href");
  await host.evaluate((element) => {
    element.setAttribute("href", "");
  });
  await expect(link).toHaveAttribute("href", "");
  await expect(link).not.toHaveAttribute("type");
});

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

test("Card Web adopts prepared markup while the document is still loading", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  const markup = renderCard({ children: ["Streamed card"], clickable: true });
  const adopted = await page.evaluate(async (html) => {
    const frame = document.createElement("iframe");
    frame.src = "/cases/card/web";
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
    doc.write(html.replace("</ui-m3e-card>", ""));
    const original = doc.querySelector("ui-m3e-card > button");
    // oxlint-disable-next-line typescript/no-deprecated
    doc.write("</ui-m3e-card>");
    doc.close();
    // oxlint-disable-next-line promise/avoid-new
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 50);
    });
    return (
      original !== null &&
      original === doc.querySelector("ui-m3e-card > button")
    );
  }, markup);
  expect(adopted).toBe(true);
});

for (const framework of frameworks) {
  test(`Card ${framework} suppresses an authored disabled link in server markup`, async ({
    page,
  }) => {
    await page.route("**/cases/card/client.ts", async (route) => {
      await route.abort();
    });
    await page.goto(`/cases/card/${framework}`);
    const link = page.locator("a").filter({ hasText: "Authored unavailable" });
    await expect(link).toHaveAttribute("aria-disabled", "true");
    await expect(link).toHaveAttribute("role", "link");
    await expect(link).toHaveAttribute("tabindex", "-1");
    await expect(link).not.toHaveAttribute("href");
    await page.unroute("**/cases/card/client.ts");
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await expect(link).toHaveAttribute("aria-disabled", "true");
    await expect(link).toHaveAttribute("role", "link");
    await expect(link).toHaveAttribute("tabindex", "-1");
    await expect(link).not.toHaveAttribute("href");
    if (framework === "web") {
      await link.evaluate((element) => {
        element.setAttribute("aria-disabled", "false");
      });
      await expect(link).toHaveAttribute("href", "#aria-details");
      await expect(link).not.toHaveAttribute("tabindex");
    }
  });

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
      await expect(host.locator('[data-ui-m3e="card"]')).toBeVisible();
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
