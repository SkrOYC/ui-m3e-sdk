import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../fixtures/shared.js";
import { contentPixels, systemColor } from "./button-pixels.js";

const pilot = "[data-button-pilot]";
const pilotPath = (framework: string): string =>
  `/fixtures/buttons-${framework}`;
const buttonSurface = '[data-ui-m3e="button-surface"]';
const iconSurface = '[data-ui-m3e="icon-button-surface"]';
const pressed = "data-ui-m3e-pressed";

const open = async (page: Page, path: string, suffix = ""): Promise<void> => {
  const response = await page.goto(path + suffix);
  expect(response?.ok()).toBe(true);
  await expect(page.locator(pilot)).toHaveAttribute("data-ready", "");
};

const startRadius = async (surface: Locator): Promise<number> =>
  await surface.evaluate((element) => {
    const value = getComputedStyle(element).borderStartStartRadius;
    // Percentages in a computed radius retain their formula until layout.
    const probe = document.createElement("span");
    probe.style.position = "absolute";
    probe.style.insetInlineStart = "0";
    probe.style.inlineSize = value;
    element.append(probe);
    const radius = probe.getBoundingClientRect().width;
    probe.remove();
    return radius;
  });

const sizes = [
  { font: "14px", height: 32, icon: 20, name: "x-small", selected: 12 },
  { font: "14px", height: 40, icon: 24, name: "small", selected: 12 },
  { font: "16px", height: 56, icon: 24, name: "medium", selected: 16 },
  { font: "24px", height: 96, icon: 32, name: "large", selected: 28 },
  { font: "32px", height: 136, icon: 40, name: "x-large", selected: 28 },
] as const;

const palettes = [
  {
    idle: "surface-container-low",
    name: "elevated",
    off: "surface-container-low",
    on: "primary",
  },
  { idle: "primary", name: "filled", off: "surface-container", on: "primary" },
  {
    idle: "secondary-container",
    name: "tonal",
    off: "secondary-container",
    on: "secondary",
  },
  {
    idle: "transparent",
    name: "outlined",
    off: "transparent",
    on: "inverse-surface",
  },
  { idle: "transparent", name: "text" },
] as const;

const iconPalettes = [
  { idle: "transparent", name: "standard", on: "transparent" },
  { idle: "primary", name: "filled", on: "primary" },
  { idle: "secondary-container", name: "tonal", on: "secondary" },
  { idle: "transparent", name: "outlined", on: "inverse-surface" },
] as const;

const expectSurface = async (
  surface: Locator,
  height: number,
  role: string
): Promise<void> => {
  const actual = await surface.evaluate((part, colorRole) => {
    const colorProbe = document.createElement("span");
    colorProbe.style.backgroundColor =
      colorRole === "transparent"
        ? colorRole
        : `var(--md-sys-color-${colorRole})`;
    part.append(colorProbe);
    const expected = getComputedStyle(colorProbe).backgroundColor;
    const style = getComputedStyle(part);
    const properties = {
      background: style.backgroundColor,
      expected,
      height: style.blockSize,
    };
    colorProbe.remove();
    return properties;
  }, role);
  expect(actual.height).toBe(`${String(height)}px`);
  expect(actual.background).toBe(actual.expected);
};

for (const { fixture, effect, expectedPressed, pass } of [
  { fixture: "react", effect: "delayed", expectedPressed: "true", pass: true },
  { fixture: "mixed", effect: "delayed", expectedPressed: "true", pass: true },
  {
    fixture: "react",
    effect: "missing",
    expectedPressed: "false",
    pass: false,
  },
  { fixture: "react", effect: "wrong", expectedPressed: "mixed", pass: false },
] as const) {
  const suffix = fixture === "mixed" ? " in the mixed pilot" : "";

  test(`React agent gate checks ${effect} effects${suffix}`, async ({
    page,
  }) => {
    await open(page, pilotPath(fixture));
    const outcome = await page.evaluate(
      async ({ mode, mixed }) => {
        const control = document.querySelector(
          mixed ? "#mixed-review" : "#primary-toggle"
        );
        if (!(control instanceof HTMLButtonElement)) {
          throw new TypeError("Missing Button pilot toggle");
        }
        const setAttribute = control.setAttribute.bind(control);
        let attempts = 0;
        control.setAttribute = (name, value) => {
          if (name !== "aria-pressed") {
            setAttribute(name, value);
            return;
          }
          attempts += 1;
          if (mode === "delayed") {
            setTimeout(() => {
              setAttribute(name, value);
            }, 50);
          } else if (mode === "wrong") {
            setAttribute(name, "mixed");
          }
        };
        const gate = mixed
          ? await window.mixedPilotOperability("react", control.id)
          : await window.buttonPilot.operability();
        return {
          attempts,
          gate,
          pressed: control.getAttribute("aria-pressed"),
        };
      },
      { mode: effect, mixed: fixture === "mixed" }
    );
    expect(outcome.attempts, effect).toBe(1);
    expect(outcome.gate.pass, effect).toBe(pass);
    expect(outcome.pressed, effect).toBe(expectedPressed);
    if (!pass) {
      expect(outcome.gate.failures.join("\n")).toContain("did not update");
    }
  });
}

for (const framework of frameworks) {
  test.describe(framework, () => {
    const path = pilotPath(framework);

    test("Pilot matches server markup, accessibility, and Foundation agent actions", async ({
      browser,
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "warning" || message.type() === "error") {
          errors.push(message.text());
        }
      });
      const context = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        javaScriptEnabled: false,
      });
      try {
        const server = await context.newPage();
        const response = await server.goto(path);
        expect(response?.ok()).toBe(true);
        const serverPilot = server.locator(pilot);
        await expect(serverPilot).not.toHaveAttribute("data-ready");
        await expect(server.locator("#hidden-action")).toBeHidden();
        await expect(
          server.getByRole("button", { name: "Add draft" })
        ).toBeVisible();
        const markup = await serverPilot.innerHTML();

        await open(page, path);
        await expect(page.locator("#hidden-action")).toBeHidden();
        expect(await page.evaluate(() => window.buttonPilot.keepsNodes())).toBe(
          true
        );
        for (const gate of [
          await page.evaluate(
            (html) => window.buttonPilot.equivalence(html),
            markup
          ),
          await page.evaluate(
            async () => await window.buttonPilot.accessibility()
          ),
          await page.evaluate(
            async () => await window.buttonPilot.operability()
          ),
        ]) {
          expect(gate.failures, gate.name).toEqual([]);
          expect(gate.pass, gate.name).toBe(true);
        }
        await expect(
          page.getByRole("button", { name: "Keep draft" })
        ).toHaveAttribute("data-source", "agent");
        await expect(
          page
            .getByRole("button", { name: "Add draft" })
            .locator('[data-ui-m3e="icon-button-icon"] svg')
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Follow topic" })
        ).toHaveAttribute("aria-pressed", "false");
        expect(errors).toEqual([]);
      } finally {
        await context.close();
      }
    });

    test("every Material size, variant, and toggle state uses the pinned surfaces", async ({
      page,
    }) => {
      await open(page, path);
      await Promise.all(
        sizes.flatMap(({ font, height, icon, name, selected }) => [
          ...palettes.map(async (palette) => {
            const action = page.locator(`#button-${palette.name}-${name}`);
            await expectSurface(
              action.locator(buttonSurface),
              height,
              palette.idle
            );
            await expect(action).toHaveCSS("font-size", font);
            if (!("off" in palette)) {
              await expect(action).not.toHaveAttribute("aria-pressed");
              return;
            }
            const states = [
              ["off", palette.off],
              ["on", palette.on],
            ] as const;
            await Promise.all(
              states.map(async ([state, color]) => {
                const toggle = page.locator(
                  `#toggle-${palette.name}-${name}-${state}`
                );
                const surface = toggle.locator(buttonSurface);
                await expect(toggle).toHaveAttribute(
                  "aria-pressed",
                  String(state === "on")
                );
                await expectSurface(surface, height, color);
                expect(await startRadius(surface)).toBe(
                  state === "on" ? selected : height / 2
                );
              })
            );
          }),
          ...iconPalettes.map(async (palette) => {
            const control = page.locator(`#icon-${palette.name}-${name}`);
            await expectSurface(
              control.locator(iconSurface),
              height,
              palette.idle
            );
            await expect(
              control.locator('[data-ui-m3e="icon-button-icon"]')
            ).toHaveCSS("inline-size", `${String(icon)}px`);
            const toggle = page.locator(`#icon-toggle-${palette.name}-${name}`);
            await expect(toggle).toHaveAttribute("aria-pressed", "true");
            await expectSurface(
              toggle.locator(iconSurface),
              height,
              palette.on
            );
            expect(await startRadius(toggle.locator(iconSurface))).toBe(
              selected
            );
          }),
        ])
      );
    });

    test("native keyboard and pointer input play press motion and activate the Foundation controls", async ({
      page,
    }) => {
      await open(page, path);
      const action = page.getByRole("button", { name: "Compose" });
      const toggle = page.getByRole("button", { name: "Follow topic" });
      const surface = action.locator(buttonSurface);
      await action.focus();
      await page.keyboard.down("Space");
      await expect(action).toHaveAttribute(pressed, "");
      await expect.poll(async () => await startRadius(surface)).toBe(8);
      await expect(action).toHaveAttribute("data-count", "0");
      await page.keyboard.up("Space");
      await expect(action).not.toHaveAttribute(pressed);
      await expect(action).toHaveAttribute("data-count", "1");
      await expect.poll(async () => await startRadius(surface)).toBe(20);

      await action.hover();
      await page.mouse.down();
      await expect(action).toHaveAttribute(pressed, "");
      await expect.poll(async () => await startRadius(surface)).toBe(8);
      await page.mouse.up();
      await expect(action).toHaveAttribute("data-count", "2");
      await expect(action).not.toHaveAttribute(pressed);

      await toggle.focus();
      await page.keyboard.down("Enter");
      await expect(toggle).toHaveAttribute(pressed, "");
      await page.keyboard.up("Enter");
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      await expect(toggle).not.toHaveAttribute(pressed);
      await expect(
        page.getByRole("button", { name: "Publishing unavailable" })
      ).toBeDisabled();
      const focusable = page.getByRole("button", { name: "Retry unavailable" });
      await expect(focusable).toHaveAttribute("aria-disabled", "true");
      await focusable.focus();
      await expect(focusable).toBeFocused();
    });

    test("toggle bindings update their owners, controlled values stay controlled, and disabled toggles ignore activation", async ({
      page,
    }) => {
      await open(page, path);
      const bound = async (id: string): Promise<void> => {
        const control = page.locator(`#${id}`);
        await control.click();
        await expect(control).toHaveAttribute("aria-pressed", "true");
        await expect(control).toHaveAttribute("data-owner", "true");
        await control.press("Space");
        await expect(control).toHaveAttribute("aria-pressed", "false");
        await expect(control).toHaveAttribute("data-owner", "false");
      };
      const controlled = async (id: string): Promise<void> => {
        const control = page.locator(`#${id}`);
        await control.click();
        await expect(control).toHaveAttribute("aria-pressed", "false");
      };
      const disabled = async (id: string): Promise<void> => {
        const control = page.locator(`#${id}`);
        await control.focus();
        await expect(control).toBeFocused();
        await control.press("Space");
        await control.click({ force: true });
        await expect(control).toHaveAttribute("aria-pressed", "true");
        await expect(control).toHaveAttribute("data-clicks", "0");
        await expect(control).toHaveAttribute("data-changes", "0");
      };
      await bound("bound-button");
      await bound("bound-icon");
      await controlled("controlled-button");
      await controlled("controlled-icon");
      await disabled("disabled-toggle");
      await disabled("disabled-icon-toggle");
    });

    test("forced colors outline only the visible button surface", async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, path);
      const check = async (id: string, surface: string): Promise<void> => {
        const control = page.locator(id);
        await expect(control).toHaveCSS("outline-style", "none");
        await expect(control.locator(surface)).toHaveCSS(
          "outline-style",
          "solid"
        );
      };
      await check("#primary-toggle", buttonSurface);
      await check("#primary-icon-toggle", iconSurface);
    });

    test("forced colors paint selected labels and icons against the inverted surface", async ({
      page,
    }) => {
      await open(page, path);
      const toggle = page.locator("#primary-toggle");
      const iconToggle = page.locator("#primary-icon-toggle");
      await toggle.click();
      await iconToggle.click();
      await page.mouse.move(0, 0);
      await page.emulateMedia({
        forcedColors: "active",
        reducedMotion: "reduce",
      });
      const surface = await systemColor(page, "CanvasText");
      const foreground = await systemColor(page, "Canvas");
      const check = async (part: Locator): Promise<void> => {
        const pixels = await contentPixels(part, surface, foreground);
        expect(pixels.surfaceFraction).toBeGreaterThan(0.5);
        expect(pixels.glyphPixels).toBeGreaterThanOrEqual(20);
      };
      await check(toggle.locator('[data-ui-m3e="button-label"]'));
      const icon = iconToggle.locator('[data-ui-m3e="icon-button-icon"]');
      await check(icon);
      await icon.evaluate((part) => {
        part.replaceChildren("★");
      });
      await check(icon);
    });

    test("forced colors distinguish disabled selected controls", async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await open(page, path);
      await Promise.all(
        [
          "disabled-toggle",
          "disabled-icon-toggle",
          "native-disabled-toggle",
        ].map(async (id) => {
          const control = page.locator(`#${id}`);
          const styles = await control.evaluate((element) => {
            const surface = element.firstElementChild;
            if (surface === null) {
              throw new TypeError("Missing surface");
            }
            const probe = document.createElement("span");
            probe.style.color = "GrayText";
            element.append(probe);
            const result = {
              color: getComputedStyle(element).color,
              disabledColor: getComputedStyle(probe).color,
              adjustment: getComputedStyle(surface).getPropertyValue(
                "forced-color-adjust"
              ),
              supportsAdjustment: CSS.supports("forced-color-adjust", "none"),
            };
            probe.remove();
            return result;
          });
          expect(styles.color).toBe(styles.disabledColor);
          if (styles.supportsAdjustment) {
            expect(styles.adjustment).toBe("auto");
          }
        })
      );
      if (
        await page.evaluate(() => CSS.supports("forced-color-adjust", "none"))
      ) {
        await expect(
          page.locator("#toggle-filled-small-on").locator(buttonSurface)
        ).toHaveCSS("forced-color-adjust", "none");
      }
    });

    test("reduced motion removes selection and fallback press transitions while full overrides the preference", async ({
      browser,
    }) => {
      await Promise.all(
        (["auto", "reduced", "full"] as const).map(async (setting) => {
          const context = await browser.newContext({
            baseURL: test.info().project.use.baseURL,
            javaScriptEnabled: false,
            reducedMotion: setting === "reduced" ? "no-preference" : "reduce",
          });
          try {
            const page = await context.newPage();
            await page.goto(path);
            await page.locator("html").evaluate((root, value) => {
              root.dataset.uiM3eMotion = value;
            }, setting);
            const control = page.locator("#toggle-filled-small-on");
            const surface = control.locator(buttonSurface);
            const duration = setting === "full" ? "0.408333s" : "0s";
            await expect(control).toHaveCSS("transition-duration", duration);
            await expect(surface).toHaveCSS("transition-duration", duration);
            if (setting !== "full") {
              await control.hover();
              await page.mouse.down();
              expect(await startRadius(surface)).toBe(8);
              expect(
                await surface.evaluate(
                  (element) => element.getAnimations().length
                )
              ).toBe(0);
              await page.mouse.up();
              expect(await startRadius(surface)).toBe(12);
            }
            const fade = await surface.evaluate(
              (element) =>
                getComputedStyle(element, "::before").transitionDuration
            );
            expect(Number(fade.replace("s", ""))).toBeGreaterThan(0);
          } finally {
            await context.close();
          }
        })
      );
    });

    test("a scripted press keeps moving in its original direction immediately after release", async ({
      page,
    }) => {
      await page.clock.install({ time: 0 });
      await open(page, path);
      await page.clock.pauseAt(60_000);
      const control = page.getByRole("button", { name: "Compose" });
      const surface = control.locator(buttonSurface);
      const event = { button: 0, pointerId: 1, pointerType: "mouse" };
      await control.dispatchEvent("pointerdown", event);
      await page.clock.runFor(16);
      const moving = await startRadius(surface);
      expect(moving).toBeLessThan(20);
      expect(moving).toBeGreaterThan(8);

      await control.dispatchEvent("pointerup", event);
      const released = await startRadius(surface);
      expect(Math.abs(released - moving)).toBeLessThan(0.75);
      await page.clock.runFor(16);
      expect(await startRadius(surface)).toBeLessThan(released);
      await page.clock.runFor(750);
      expect(await startRadius(surface)).toBeCloseTo(20, 1);
      await expect(control).not.toHaveAttribute("data-ui-m3e-press-motion");
    });

    test("real touch activates a 48px target without enlarging the icon surface", async ({
      browser,
    }) => {
      const context = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        hasTouch: true,
        viewport: { height: 640, width: 420 },
      });
      try {
        const page = await context.newPage();
        await open(page, path);
        const target = page.getByRole("button", { name: "Add draft" });
        const gate = await page.evaluate(() =>
          window.buttonPilot.touchTarget()
        );
        expect(gate.failures, gate.name).toEqual([]);
        expect(gate.pass, gate.name).toBe(true);
        await expect(target).toHaveCSS("inline-size", "48px");
        await expect(target).toHaveCSS("block-size", "48px");
        await expect(target.locator(iconSurface)).toHaveCSS(
          "inline-size",
          "28px"
        );
        await expect(target.locator(iconSurface)).toHaveCSS(
          "block-size",
          "32px"
        );
        await target.evaluate((control) => {
          control.addEventListener(
            "pointerdown",
            (event) => {
              control.dataset.testTouch = String(
                event instanceof PointerEvent &&
                  event.pointerType === "touch" &&
                  Object.hasOwn(control.dataset, "uiM3ePressed")
              );
            },
            { once: true }
          );
        });
        await target.tap({ position: { x: 2, y: 2 } });
        await expect(target).toHaveAttribute("data-count", "1");
        await expect(target).toHaveAttribute("data-test-touch", "true");
        await expect(target).not.toHaveAttribute(pressed);
      } finally {
        await context.close();
      }
    });

    test("reduced motion snaps shape and the script-blocked page still provides pointer feedback", async ({
      browser,
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, path);
      const action = page.getByRole("button", { name: "Compose" });
      const surface = action.locator(buttonSurface);
      const pressedDuration = await action.evaluate((control) => {
        const face = control.querySelector('[data-ui-m3e="button-surface"]');
        if (face === null) {
          throw new TypeError("Missing Button surface");
        }
        const event = { button: 0, pointerId: 1, pointerType: "mouse" };
        control.dispatchEvent(new PointerEvent("pointerdown", event));
        return getComputedStyle(face).transitionDuration;
      });
      expect(pressedDuration).toBe("0s");
      expect(await startRadius(surface)).toBe(8);
      await action.dispatchEvent("pointerup", {
        button: 0,
        pointerId: 1,
        pointerType: "mouse",
      });
      await expect(action).not.toHaveAttribute(pressed);
      expect(await startRadius(surface)).toBe(20);

      const toggle = page.getByRole("button", { name: "Follow topic" });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(
        await toggle.evaluate((element) => ({
          animations: element.getAnimations().length,
          selection: getComputedStyle(element)
            .getPropertyValue("--ui-m3e-button-selection")
            .trim(),
        }))
      ).toEqual({ animations: 0, selection: "1" });

      const context = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        javaScriptEnabled: false,
      });
      try {
        const server = await context.newPage();
        const response = await server.goto(path);
        expect(response?.ok()).toBe(true);
        const control = server.getByRole("button", { name: "Compose" });
        const face = control.locator(buttonSurface);
        await expect.poll(async () => await startRadius(face)).toBe(20);
        await control.hover();
        await server.mouse.down();
        await expect.poll(async () => await startRadius(face)).toBe(8);
        await expect(control).not.toHaveAttribute(pressed);
        await server.mouse.up();
        await expect.poll(async () => await startRadius(face)).toBe(20);
      } finally {
        await context.close();
      }
    });

    test("an unnamed custom Icon Button emits the diagnostic and fails accessibility", async ({
      page,
    }) => {
      const reports: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "warning" && message.text().startsWith("[")) {
          reports.push(message.text());
        }
      });
      await open(page, path, "?broken");
      const gate = await page.evaluate(
        async () => await window.buttonPilot.accessibility()
      );
      expect(gate.name).toBe("accessibility");
      expect(gate.pass).toBe(false);
      expect(gate.failures.join("\n")).toContain("button-name");
      expect(
        reports.filter((report) =>
          report.includes("icon-button.missing-accessible-name")
        )
      ).toHaveLength(framework === "svelte" ? 2 : 1);
      if (framework === "svelte") {
        await expect(page.locator("#empty-labelled-icon")).toHaveAccessibleName(
          ""
        );
      }
      expect(
        reports.filter((report) => report.includes("button.text-toggle"))
      ).toHaveLength(1);
      await expect(
        page.getByRole("button", { name: "Text toggle request" })
      ).not.toHaveAttribute("aria-pressed");
    });
  });
}
