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

import { frameworks } from "../../fixtures/shared.js";
import {
  albumDestination,
  albumLabel,
  label,
  schemes,
  unavailableAlbumLabel,
  variants,
} from "./shared.js";

const checkInterruptedPress = async (
  card: Locator,
  attribute: string,
  value: string,
  mode: "no-release" | "release" | "rapid-toggle"
): Promise<void> => {
  await card.evaluate((element) => {
    element.setAttribute("style", "color: red");
    element.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        clientX: 10,
        clientY: 10,
        pointerId: 1,
      })
    );
  });
  await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
  await card.evaluate(
    (element, options) => {
      element.setAttribute(options.attribute, options.value);
      if (options.mode === "release") {
        element.dispatchEvent(
          new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })
        );
      }
      if (options.mode === "rapid-toggle") {
        element.removeAttribute(options.attribute);
      }
    },
    { attribute, mode, value }
  );
  await expect(card).not.toHaveAttribute("data-ui-m3e-card-ripple");
  await expect(card).not.toHaveAttribute("data-ui-m3e-pressed");
  expect(
    await card.evaluate((element: HTMLElement) => ({
      color: element.style.color,
      origin: element.style.getPropertyValue("--ui-m3e-card-ripple-origin"),
    }))
  ).toEqual({ color: "red", origin: "" });
  await card.evaluate((element, attributeName) => {
    element.removeAttribute(attributeName);
  }, attribute);
  await card.evaluate((element) => {
    element.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 2 })
    );
  });
  await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
  await card.evaluate((element) => {
    element.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, pointerId: 2 })
    );
  });
  await expect(card).not.toHaveAttribute("data-ui-m3e-card-ripple");
};

test("Card Web clears an interrupted press when its host becomes disabled", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  const card = page.getByRole("button", { name: label, exact: true });
  const host = card.locator("..");
  await card.evaluate((element) => {
    element.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })
    );
  });
  await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
  await host.evaluate((element) => {
    element.setAttribute("disabled", "");
  });
  await expect(card).toBeDisabled();
  await expect(card).not.toHaveAttribute("data-ui-m3e-card-ripple");
  await expect(card).not.toHaveAttribute("data-ui-m3e-pressed");
  await host.evaluate((element) => {
    element.removeAttribute("disabled");
  });
  await card.evaluate((element) => {
    element.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 2 })
    );
  });
  await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
});

test("Card Web keeps a managed disabled link disabled after a native ARIA write", async ({
  page,
}) => {
  await page.goto("/cases/card/web");
  await expect(page.locator("main")).toHaveAttribute("data-ready", "");
  const link = page.getByRole("link", { name: albumLabel, exact: true });
  const host = link.locator("..");
  await link.evaluate((element) => {
    element.setAttribute("aria-disabled", "true");
  });
  await expect(link).not.toHaveAttribute("href");
  await host.evaluate((element) => {
    element.setAttribute("disabled", "");
  });
  await expect(link).toBeDisabled();
  const canceled = await link.evaluate((element) => {
    element.setAttribute("aria-disabled", "false");
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    element.dispatchEvent(click);
    return click.defaultPrevented;
  });
  expect(canceled).toBe(true);
  await expect(link).not.toHaveAttribute("data-ui-m3e-card-ripple");
  await expect(page.locator("#card-result")).toHaveAttribute("data-count", "0");
  await expect(link).toHaveAttribute("aria-disabled", "true");
  await expect(link).toHaveAttribute("role", "link");
  await expect(link).toHaveAttribute("tabindex", "-1");
  await expect(link).not.toHaveAttribute("href");
  await host.evaluate((element) => {
    element.removeAttribute("disabled");
  });
  await expect(link).toHaveAttribute("href", albumDestination);
});

for (const framework of frameworks) {
  test(`Card ${framework} suppresses activation while a native link is aria-disabled`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const link = page.getByRole("link", { name: albumLabel, exact: true });
    const output = page.locator("#card-result");

    await link.evaluate((element: HTMLElement) => {
      element.setAttribute("aria-disabled", "true");
      element.click();
    });
    await expect(output).toHaveAttribute("data-count", "0");
    await expect(page).toHaveURL(new RegExp(`/cases/card/${framework}$`, "u"));
    await expect(link).toHaveAttribute("role", "link");
    await expect(link).toHaveAttribute("tabindex", "-1");
    await expect(link).not.toHaveAttribute("href");

    await link.focus();
    await page.keyboard.press("Enter");
    await link.click({ force: true });
    await link.click({ button: "middle", force: true });
    await page.evaluate(async (name) => {
      await window.cardFixture.agent(true, name);
    }, albumLabel);
    await expect(output).toHaveAttribute("data-count", "0");
    await expect(page).toHaveURL(new RegExp(`/cases/card/${framework}$`, "u"));

    await link.evaluate((element) => {
      element.setAttribute("href", "#changed-destination");
    });
    await expect(link).not.toHaveAttribute("href");
    await link.evaluate((element) => {
      element.removeAttribute("aria-disabled");
    });
    await expect(link).toHaveAttribute("href", "#changed-destination");
    await expect(link).not.toHaveAttribute("role");
    await expect(link).not.toHaveAttribute("tabindex");
    await link.evaluate((element, href) => {
      element.setAttribute("href", href);
    }, albumDestination);
    const enabledAgent = await page.evaluate(
      async (name) => await window.cardFixture.agent(true, name),
      albumLabel
    );
    expect(enabledAgent).toMatchObject({ actions: ["activate"], ok: true });
    await expect(output).toHaveAttribute("data-count", "1");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
    await page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
    });
    await link.press("Enter");
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
  });

  test(`Card ${framework} exposes native link and independent nested actions before and after activation`, async ({
    page,
  }) => {
    const fixture = `/cases/card/${framework}`;
    await page.route("**/cases/card/client.ts", async (route) => {
      await route.abort();
    });
    await page.goto(fixture);
    const link = page.getByRole("link", { name: albumLabel, exact: true });
    const disabledLink = page.getByRole("link", {
      name: unavailableAlbumLabel,
    });
    const credits = page.getByText("Show credits");
    const details = page.getByText("Written and recorded by the band.");
    await expect(link).toHaveAttribute("href", albumDestination);
    await expect(disabledLink).toBeDisabled();
    await expect(disabledLink).not.toHaveAttribute("href");
    await expect(disabledLink).toMatchAriaSnapshot(
      `- link "${unavailableAlbumLabel}" [disabled]`
    );
    await disabledLink.evaluate((element) => {
      if (element instanceof HTMLElement) {
        element.click();
      }
    });
    await expect(page).toHaveURL(new RegExp(`${fixture}$`, "u"));
    await expect(details).toBeHidden();
    await credits.press("Enter");
    await expect(details).toBeVisible();
    await link.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));

    await page.unroute("**/cases/card/client.ts");
    await page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
    });
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await expect(disabledLink).toBeDisabled();
    expect(
      await page.evaluate(
        async (name) => await window.cardFixture.probe(name),
        unavailableAlbumLabel
      )
    ).toEqual({ actions: [], ok: false });
    await link.focus();
    await page.keyboard.press("Tab");
    await expect(credits).toBeFocused();
    await page.keyboard.press("Space");
    await expect(details).toBeVisible();
    await page.keyboard.press("Tab");
    const nestedLink = page.getByRole("link", { name: "Read liner notes" });
    await expect(nestedLink).toBeFocused();
    await nestedLink.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
    const output = page.locator("#card-result");
    await expect(output).toHaveAttribute("data-count", "0");

    await page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
    });
    await link.press("Space");
    await expect(page).toHaveURL(new RegExp(`${fixture}$`, "u"));
    await expect(output).toHaveAttribute("data-count", "0");
    await page.evaluate(() => {
      window.cardFixture.setVeto(true);
    });
    await link.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${fixture}$`, "u"));
    await page.evaluate(() => {
      window.cardFixture.setVeto(false);
    });
    await link.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
    await expect(output).toHaveAttribute("data-count", "1");
    await page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
    });
    expect(
      await page.evaluate(
        async (name) => await window.cardFixture.agent(true, name),
        albumLabel
      )
    ).toMatchObject({
      actions: ["activate"],
      ok: true,
    });
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
    await page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
    });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${albumDestination}$`, "u"));
    await expect(output).toHaveAttribute("data-count", "3");
  });

  test(`Card ${framework} applies disabled and dragged emphasis in both schemes`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}?dir=rtl`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const checkVariant = async (
      scheme: (typeof schemes)[number],
      variant: (typeof variants)[number]
    ): Promise<void> => {
      const region = page.getByRole("region", { name: scheme });
      const active = region.getByRole("button", {
        name: `${variant} action`,
      });
      const disabled = region.getByRole("button", {
        name: `${variant} unavailable`,
      });
      const restingOutline = await active.evaluate(
        (element) => getComputedStyle(element).borderTopColor
      );
      await expect(disabled).toBeDisabled();
      await expect(disabled).toHaveCSS("color", /color\(srgb .* \/ 0\.38\)/u);
      await expect(disabled).toHaveCSS("text-align", "start");
      if (variant === "elevated") {
        const fill = await disabled.evaluate((element) => {
          const context = document.createElement("canvas").getContext("2d");
          if (context === null) {
            throw new Error("Missing canvas context.");
          }
          context.fillStyle = getComputedStyle(element).backgroundColor;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data];
        });
        expect(fill).toEqual(
          scheme === "light" ? [247, 242, 250, 255] : [29, 27, 32, 255]
        );
      }
      await active.hover();
      await expect(active).toHaveCSS(
        "box-shadow",
        variant === "elevated" ? /0px 3px 6px 0px/u : /0px 1px 2px 0px/u
      );
      await page.mouse.move(2, 2);
      await page.keyboard.press("Tab");
      await active.focus();
      await expect(active).toHaveCSS("outline-style", "solid");
      await expect(active).toHaveCSS("outline-width", "3px");
      await expect(active).toHaveCSS("outline-offset", "2px");
      await expect(active).toHaveCSS("border-top-color", restingOutline);
      await expect
        .poll(
          async () =>
            await active.evaluate(
              (element) => getComputedStyle(element, "::before").opacity
            )
        )
        .toBe("0");
      const dragged = region.getByText(`${variant} dragged`).locator("..");
      await expect(dragged).toHaveCSS(
        "box-shadow",
        variant === "elevated" ? /0px 8px 16px 0px/u : /0px 6px 12px 0px/u
      );
    };
    for (const scheme of schemes) {
      for (const variant of variants) {
        // The cases share one pointer and focus position.
        // oxlint-disable-next-line eslint/no-await-in-loop
        await checkVariant(scheme, variant);
      }
    }
  });

  test(`Card ${framework} starts a clipped ripple at the pointer and fades it on release`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const card = page.getByRole("button", { name: label });
    const box = await card.boundingBox();
    if (box === null) {
      throw new Error("Missing Card bounds.");
    }
    const press = async (): Promise<void> => {
      await page.mouse.move(
        box.x + box.width * 0.75,
        box.y + box.height * 0.25
      );
      await page.mouse.down();
    };
    const ripple = async () =>
      await card.evaluate((element) => {
        const style = getComputedStyle(element, "::after");
        return {
          clip: style.clipPath,
          duration: style.animationDuration,
          opacity: style.opacity,
          radius: style.borderRadius,
        };
      });
    const waitForRippleEnd = async (): Promise<void> => {
      await expect
        .poll(async () => {
          const { clip } = await ripple();
          return clip;
        })
        .toBe("none");
    };
    await press();
    const full = await ripple();
    expect(full).toMatchObject({
      clip: /^circle\(.+ at 75% 25%\)$/u,
      duration: "0.25s",
      radius: "12px",
    });
    await page.mouse.up();
    await waitForRippleEnd();
    await expect(card).not.toHaveAttribute("style");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await press();
    expect(await ripple()).toMatchObject({
      clip: /^circle\(.+ at 75% 25%\)$/u,
      duration: "0s",
      opacity: "0.1",
    });
    await page.mouse.up();
    await waitForRippleEnd();

    await card.evaluate((element) => {
      const region = element.closest<HTMLElement>("main");
      if (region !== null) {
        region.dataset.uiM3eMotion = "full";
      }
    });
    await press();
    const overridden = await ripple();
    expect(overridden.duration).toBe("0.25s");
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await waitForRippleEnd();
  });

  test(`Card ${framework} clears an interrupted press when disabled`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    for (const [role, name, attribute, value] of [
      ["button", label, "disabled", ""],
      ["link", albumLabel, "aria-disabled", "true"],
    ] as const) {
      const card = page.getByRole(role, { name, exact: true });
      for (const mode of ["no-release", "release", "rapid-toggle"] as const) {
        // Each case reuses the same mounted control.
        // oxlint-disable-next-line eslint/no-await-in-loop
        await checkInterruptedPress(card, attribute, value, mode);
      }
    }
  });

  test(`Card ${framework} clears an interrupted press when a fieldset is disabled`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const card = page.getByRole("button", { name: label, exact: true });
    await card.evaluate((element) => {
      const fieldset = document.createElement("fieldset");
      const target = element.closest("ui-m3e-card") ?? element;
      target.before(fieldset);
      fieldset.append(target);
    });
    await card.evaluate((element) => {
      element.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })
      );
    });
    await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
    await card.evaluate((element) => {
      element.closest("fieldset")?.setAttribute("disabled", "");
    });
    await expect(card).not.toHaveAttribute("data-ui-m3e-card-ripple");
    await expect(card).not.toHaveAttribute("data-ui-m3e-pressed");
    await card.evaluate((element) => {
      element.closest("fieldset")?.removeAttribute("disabled");
    });
    await card.evaluate((element) => {
      element.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, pointerId: 2 })
      );
    });
    await expect(card).toHaveAttribute("data-ui-m3e-card-ripple", "held");
  });

  test(`Card ${framework} localizes a touch tap and activates only the Card`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ hasTouch: true });
    try {
      const page = await context.newPage();
      await page.goto(`/cases/card/${framework}`);
      await expect(page.locator("main")).toHaveAttribute("data-ready", "");
      const card = page.getByRole("button", { name: label });
      const box = await card.boundingBox();
      if (box === null) {
        throw new Error("Missing Card bounds.");
      }
      await card.evaluate((element) => {
        element.addEventListener(
          "pointerdown",
          (event) => {
            const listener =
              event instanceof PointerEvent && event.pointerType === "touch";
            if (listener) {
              element.dataset.touchClipPath = getComputedStyle(
                element,
                "::after"
              ).clipPath;
            }
          },
          { once: true }
        );
      });
      await page.touchscreen.tap(
        box.x + box.width * 0.25,
        box.y + box.height * 0.75
      );
      await expect(card).toHaveAttribute(
        "data-touch-clip-path",
        /^circle\(.+ at 25% 75%\)$/u
      );
      await expect(page.locator("#card-result")).toHaveAttribute(
        "data-count",
        "1"
      );
      const staticCard = page.locator('[data-static="filled"]');
      await staticCard.tap();
      expect(
        await staticCard.evaluate(
          (element) => getComputedStyle(element, "::after").clipPath
        )
      ).toBe("none");
      await expect(page.locator("#card-result")).toHaveAttribute(
        "data-count",
        "1"
      );
    } finally {
      await context.close();
    }
  });

  test(`Card ${framework} lets the collection drive pickup feedback and reordering`, async ({
    page,
  }) => {
    await page.goto(`/cases/card/${framework}`);
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const order = page.getByRole("list", { name: "Album order" });
    const items = order.getByRole("listitem");
    await expect(items).toHaveText(["First album", "Second album"]);
    await items.nth(1).dragTo(items.first());
    await expect(items).toHaveText(["Second album", "First album"]);
    await expect(order.locator("[data-ui-m3e-card-dragged]")).toHaveCount(0);
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    const reorder = page.getByRole("button", {
      name: "Swap album order",
    });
    await reorder.press("Enter");
    await expect(items).toHaveText(["Second album", "First album"]);
    await expect(reorder).toBeFocused();
    await page.reload();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "");
    await reorder.click();
    await expect(items).toHaveText(["Second album", "First album"]);
  });
}
