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

/* oxlint-disable no-await-in-loop */

import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import {
  adaptiveSpecimens,
  allSpecimens,
  colorSpecimens,
  extendedSpecimens,
  fabColorRoles,
  fabFocusRole,
  pinnedExtendedMetrics,
  pinnedFabElevation,
  pinnedSquareMetrics,
  pinnedStateLayerOpacity,
  sizeSpecimens,
} from "./shared.js";
import type { FabColor, FabExtendedSize, FabSquareSize } from "./shared.js";

const fixtureRoot = "[data-fab-fixture]";

const visit = async (
  page: Page,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(`/cases/fab/${framework}${query}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator(fixtureRoot)).toHaveAttribute("data-ready", "");
};

const fabByName = (page: Page, name: string): Locator =>
  page.getByRole("button", { name, exact: true });

const expectNear = (
  actual: number | undefined,
  expected: number,
  tolerance = 0.75
): void => {
  expect(actual).toBeDefined();
  if (actual === undefined) {
    return;
  }
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

const shadowElevation = (boxShadow: string): number => {
  const lengths = [...boxShadow.matchAll(/(?<length>-?\d*\.?\d+)px/gu)].map(
    (match) => Number(match[1])
  );
  return lengths.length >= 2 ? lengths[1] : Number.NaN;
};

const tokenColor = async (page: Page, role: string): Promise<string> =>
  await page.evaluate((name) => {
    const probe = document.createElement("span");
    document.body.append(probe);
    probe.style.color = `var(--md-sys-color-${name})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, role);

const readGeometry = async (fab: Locator) =>
  await fab.evaluate((button) => {
    const container = button.querySelector('[data-ui-m3e="fab-container"]');
    const icon = button.querySelector('[data-ui-m3e="fab-icon"]');
    const label = button.querySelector('[data-ui-m3e="fab-label"]');
    if (!(container instanceof HTMLElement)) {
      throw new TypeError("Missing FAB container.");
    }
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const box = (element: Element | null) => {
      if (element === null) {
        return null;
      }
      const rect = element.getBoundingClientRect();
      return {
        bottom: rect.bottom,
        height: rect.height,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        width: rect.width,
      };
    };
    const style = getComputedStyle(container);
    const labelStyle =
      label instanceof HTMLElement ? getComputedStyle(label) : null;
    return {
      button: box(button),
      container: box(container),
      gap: Number(style.getPropertyValue("column-gap").replace(/px$/u, "")),
      icon: box(icon),
      label: box(label),
      labelText: label?.textContent ?? null,
      labelStyle:
        labelStyle === null
          ? null
          : {
              fontSize: Number(labelStyle.fontSize.replace(/px$/u, "")),
              fontWeight: Number(labelStyle.fontWeight),
              lineHeight: Number(labelStyle.lineHeight.replace(/px$/u, "")),
            },
      paddingEnd: Number(
        style.getPropertyValue("padding-inline-end").replace(/px$/u, "")
      ),
      paddingStart: Number(
        style.getPropertyValue("padding-inline-start").replace(/px$/u, "")
      ),
      radii: [
        "border-start-start-radius",
        "border-start-end-radius",
        "border-end-start-radius",
        "border-end-end-radius",
      ].map((property) =>
        Number(style.getPropertyValue(property).replace(/px$/u, ""))
      ),
    };
  });

const containerState = async (fab: Locator) => {
  const state = await fab.evaluate((button) => {
    const container = button.querySelector('[data-ui-m3e="fab-container"]');
    if (!(container instanceof HTMLElement)) {
      throw new TypeError("Missing FAB container.");
    }
    const style = getComputedStyle(container);
    const pseudo = getComputedStyle(container, "::before");
    return {
      boxShadow: style.boxShadow,
      opacity: Number(
        style.getPropertyValue("--ui-m3e-fab-state-opacity").trim()
      ),
      pseudoOpacity: Number(pseudo.opacity),
    };
  });
  return { ...state, elevation: shadowElevation(state.boxShadow) };
};

type ContainerState = Awaited<ReturnType<typeof containerState>>;

const stateValue = async <Key extends keyof ContainerState>(
  fab: Locator,
  key: Key
): Promise<ContainerState[Key]> => {
  const state = await containerState(fab);
  return state[key];
};

const sampleHoverMotion = async (page: Page, fab: Locator) => {
  const bounds = await fab.boundingBox();
  if (bounds === null) {
    throw new TypeError("Missing FAB bounds.");
  }
  const restShadow = await fab.evaluate((button) => {
    const container = button.querySelector('[data-ui-m3e="fab-container"]');
    if (!(container instanceof HTMLElement)) {
      throw new TypeError("Missing FAB container.");
    }
    return getComputedStyle(container).boxShadow;
  });
  await page.mouse.move(
    bounds.x + bounds.width / 2,
    bounds.y + bounds.height / 2
  );
  const sampled = await fab.evaluate(async (button) => {
    const container = button.querySelector('[data-ui-m3e="fab-container"]');
    if (!(container instanceof HTMLElement)) {
      throw new TypeError("Missing FAB container.");
    }
    const animations = document.getAnimations().flatMap((animation) => {
      const { effect } = animation;
      if (!(effect instanceof KeyframeEffect) || effect.target !== container) {
        return [];
      }
      const property =
        animation instanceof CSSTransition ? animation.transitionProperty : "";
      const { duration } = effect.getComputedTiming();
      return [
        {
          animation,
          duration: typeof duration === "number" ? duration : 0,
          property,
        },
      ];
    });
    const opacity = animations.find(({ property }) => property === "opacity");
    const shadow = animations.find(({ property }) => property === "box-shadow");
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const sample = async (
      entry: (typeof animations)[number],
      read: () => number | string
    ): Promise<number | string> => {
      entry.animation.pause();
      await entry.animation.ready;
      entry.animation.currentTime = entry.duration * 0.25;
      return read();
    };
    const midOpacity =
      opacity === undefined
        ? undefined
        : await sample(opacity, () =>
            Number(getComputedStyle(container, "::before").opacity)
          );
    const midShadow =
      shadow === undefined
        ? undefined
        : await sample(shadow, () => getComputedStyle(container).boxShadow);
    for (const { animation } of animations) {
      animation.cancel();
    }
    return {
      opacityDuration: opacity?.duration,
      properties: animations.map(({ property }) => property),
      shadowDuration: shadow?.duration,
      midOpacity,
      midShadow,
    };
  });
  await page.mouse.move(0, 0);
  return { ...sampled, restShadow };
};

const assertSquareSpecimen = async (
  page: Page,
  label: string,
  size: FabSquareSize
): Promise<void> => {
  const fab = fabByName(page, label);
  await expect(fab).toBeVisible();
  await expect(fab).toHaveAttribute("data-size", size);
  await expect(fab).toHaveAttribute("data-extended", "false");
  await expect(fab.locator('[data-ui-m3e="fab-container"]')).toHaveCount(1);
  await expect(fab.locator('[data-ui-m3e="fab-icon"]')).toHaveCount(1);
  await expect(fab.locator('[data-ui-m3e="fab-label"]')).toHaveCount(0);

  const metrics = pinnedSquareMetrics[size];
  const { button, container, icon, radii } = await readGeometry(fab);
  if (container === null || icon === null || button === null) {
    throw new TypeError(`Missing ${label} geometry.`);
  }
  expectNear(container.width, metrics.width);
  expectNear(container.height, metrics.height);
  expectNear(icon.width, metrics.icon);
  expectNear(icon.height, metrics.icon);
  for (const radius of radii) {
    expectNear(radius, metrics.shape);
  }
  expectNear(icon.left + icon.width / 2, container.left + container.width / 2);
  expectNear(icon.top + icon.height / 2, container.top + container.height / 2);
  expectNear(button.width, Math.max(metrics.width, 48));
  expectNear(button.height, Math.max(metrics.height, 48));
};

const assertExtendedSpecimen = async (
  page: Page,
  label: string,
  size: FabExtendedSize,
  hasIcon: boolean
): Promise<void> => {
  const fab = fabByName(page, label);
  await expect(fab).toBeVisible();
  await expect(fab).toHaveAttribute("data-size", size);
  await expect(fab).toHaveAttribute("data-extended", "true");
  await expect(fab.locator('[data-ui-m3e="fab-container"]')).toHaveCount(1);
  await expect(fab.locator('[data-ui-m3e="fab-label"]')).toHaveText(label);
  await expect(fab.locator('[data-ui-m3e="fab-label"]')).toHaveCount(1);
  await expect(fab.locator('[data-ui-m3e="fab-icon"]')).toHaveCount(
    hasIcon ? 1 : 0
  );

  const metrics = pinnedExtendedMetrics[size];
  const {
    button,
    container,
    gap,
    icon,
    label: labelBox,
    labelStyle,
    labelText,
    paddingEnd,
    paddingStart,
    radii,
  } = await readGeometry(fab);
  if (
    button === null ||
    container === null ||
    labelBox === null ||
    labelStyle === null
  ) {
    throw new TypeError(`Missing ${label} geometry.`);
  }
  expectNear(container.height, metrics.height);
  expectNear(paddingStart, metrics.leading);
  expectNear(paddingEnd, metrics.trailing);
  for (const radius of radii) {
    expectNear(radius, metrics.shape);
  }
  expect(labelText).toBe(label);
  expectNear(labelStyle.fontSize, metrics.labelFontSize);
  expectNear(labelStyle.lineHeight, metrics.labelLineHeight);
  expectNear(labelStyle.fontWeight, metrics.labelWeight, 0);
  expect(container.width).toBeGreaterThanOrEqual(metrics.height - 0.75);
  expectNear(button.height, metrics.height);
  expectNear(button.width, container.width);

  if (hasIcon) {
    if (icon === null) {
      throw new TypeError(`Missing ${label} icon.`);
    }
    expectNear(icon.width, metrics.icon);
    expectNear(icon.height, metrics.icon);
    expectNear(icon.left - container.left, metrics.leading);
    expectNear(gap, metrics.gap);
    expectNear(labelBox.left - icon.right, metrics.gap);
    expectNear(container.right - labelBox.right, metrics.trailing);
    expectNear(
      container.width,
      metrics.leading +
        icon.width +
        metrics.gap +
        labelBox.width +
        metrics.trailing
    );
  } else {
    expectNear(labelBox.left - container.left, metrics.leading);
    expectNear(container.right - labelBox.right, metrics.trailing);
    expectNear(
      container.width,
      metrics.leading + labelBox.width + metrics.trailing
    );
  }
};

test("FAB Web fills a bare custom element host", async ({ page }) => {
  await visit(page, "web");
  const result = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-fab");
    host.setAttribute("label", "Bare extended FAB");
    host.setAttribute("size", "medium");
    host.setAttribute("extended", "");
    host.setAttribute("color", "secondary-container");
    document.body.append(host);
    const control = host.querySelector("button");
    const container =
      control?.querySelector('[data-ui-m3e="fab-container"]') ?? null;
    if (
      !(control instanceof HTMLButtonElement) ||
      !(container instanceof HTMLElement)
    ) {
      throw new TypeError("Missing bare FAB control.");
    }
    const bounds = container.getBoundingClientRect();
    return {
      height: bounds.height,
      marker: control.dataset.uiM3e,
      text: control.textContent?.trim(),
      width: bounds.width,
    };
  });
  expect(result.height).toBe(pinnedExtendedMetrics.medium.height);
  expect(result.marker).toBe("fab");
  expect(result.text).toBe("Bare extended FAB");
  expect(result.width).toBeGreaterThanOrEqual(
    pinnedExtendedMetrics.medium.height
  );
  const bare = page.getByRole("button", { name: "Bare extended FAB" });
  await expect(bare).toBeVisible();
  await expect(bare).toHaveAttribute("data-extended", "true");
  await expect(bare).toHaveAttribute("data-color", "secondary-container");
});

test("FAB server markup is usable before hydration in every framework", async ({
  browser,
}) => {
  const expectedCount =
    allSpecimens.length + Object.keys(adaptiveSpecimens).length;
  for (const framework of frameworks) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const response = await page.goto(`/cases/fab/${framework}`);
      expect(response?.ok()).toBe(true);
      await expect(page.getByRole("button")).toHaveCount(expectedCount);
      for (const specimen of allSpecimens) {
        await expect(fabByName(page, specimen.label)).toBeVisible();
      }
      await expect(
        fabByName(page, adaptiveSpecimens.compact.label)
      ).toBeVisible();
      await expect(
        fabByName(page, adaptiveSpecimens.expanded.label)
      ).toBeVisible();
    } finally {
      await context.close();
    }
  }
});

test("FAB exposes the same Parts and accessibility tree across Launch Frameworks", async ({
  page,
}) => {
  const snapshots = [];
  for (const framework of frameworks) {
    await visit(page, framework);
    const tree = await page.locator(fixtureRoot).ariaSnapshot();
    const snapshot = await page.evaluate(
      ({ name, accessibilityTree }) =>
        window.fabFixture.snapshot(name, accessibilityTree),
      { accessibilityTree: tree, name: framework }
    );
    snapshots.push(snapshot);
  }
  const parity = await page.evaluate(
    (items) => window.fabFixture.parity(items),
    snapshots
  );
  expect(parity.failures).toEqual([]);
  expect(parity.pass).toBe(true);
  const [baseline, ...candidates] = snapshots;
  for (const candidate of candidates) {
    expect(candidate.parts).toEqual(baseline.parts);
    expect(candidate.accessibilityTree).toEqual(baseline.accessibilityTree);
  }
});

for (const framework of frameworks) {
  test(`${framework} renders pinned square FAB sizes, shapes and icons`, async ({
    page,
  }) => {
    await visit(page, framework);
    for (const specimen of sizeSpecimens) {
      await assertSquareSpecimen(page, specimen.label, specimen.size);
    }
  });

  test(`${framework} renders pinned Extended FAB content and optional icons`, async ({
    page,
  }) => {
    await visit(page, framework);
    for (const specimen of extendedSpecimens) {
      await assertExtendedSpecimen(
        page,
        specimen.label,
        specimen.size,
        specimen.icon
      );
    }
    for (const specimen of colorSpecimens) {
      await expect(fabByName(page, specimen.label)).toBeVisible();
    }
  });

  test(`${framework} renders pinned color roles in light, dark and forced colors`, async ({
    page,
  }) => {
    await visit(page, framework);
    const checks: readonly {
      color: FabColor;
      name: string;
      extended: boolean;
    }[] = [
      {
        color: "primary-container",
        extended: false,
        name: "Compose message",
      },
      {
        color: "secondary-container",
        extended: false,
        name: "Create secondary item",
      },
      {
        color: "primary-container",
        extended: true,
        name: "Compose email",
      },
      {
        color: "secondary-container",
        extended: true,
        name: "Share update",
      },
    ];
    const measurements: Record<string, string> = {};
    for (const scheme of ["light", "dark"] as const) {
      await page.locator("html").evaluate((element, value) => {
        element.dataset.uiM3eScheme = value;
      }, scheme);
      for (const check of checks) {
        const roles = fabColorRoles[check.color];
        const expectedContainer = await tokenColor(page, roles.container);
        const expectedContent = await tokenColor(page, roles.content);
        const actual = await fabByName(page, check.name).evaluate((button) => {
          const container = button.querySelector(
            '[data-ui-m3e="fab-container"]'
          );
          if (!(container instanceof HTMLElement)) {
            throw new TypeError("Missing FAB container.");
          }
          const label = container.querySelector('[data-ui-m3e="fab-label"]');
          const content = getComputedStyle(container).color;
          const probe = document.createElement("span");
          probe.style.color = content;
          probe.style.backgroundColor = "currentColor";
          document.body.append(probe);
          const expectedStateLayer = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return {
            container: getComputedStyle(container).backgroundColor,
            content,
            expectedStateLayer,
            label:
              label instanceof HTMLElement
                ? getComputedStyle(label).color
                : null,
            stateLayer: getComputedStyle(container, "::before").backgroundColor,
          };
        });
        expect(actual.container).toBe(expectedContainer);
        expect(actual.content).toBe(expectedContent);
        if (check.extended) {
          expect(actual.label).toBe(expectedContent);
        } else {
          expect(actual.label).toBeNull();
        }
        expect(actual.expectedStateLayer).toBe(expectedContent);
        expect(actual.stateLayer).toBe(actual.expectedStateLayer);
        measurements[`${scheme}:${check.name}:container`] = actual.container;
        measurements[`${scheme}:${check.name}:content`] = actual.content;
      }
    }
    for (const check of checks) {
      expect(measurements[`light:${check.name}:container`]).not.toBe(
        measurements[`dark:${check.name}:container`]
      );
      expect(measurements[`light:${check.name}:content`]).not.toBe(
        measurements[`dark:${check.name}:content`]
      );
    }

    await page.emulateMedia({ forcedColors: "active" });
    const forced = await page.evaluate(() => window.fabFixture.forcedColors());
    expect(forced.failures).toEqual([]);
    expect(forced.pass).toBe(true);
  });

  test(`${framework} prioritizes FABs in focus order and activates with Space and Enter`, async ({
    page,
  }) => {
    await visit(page, framework);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.keyboard.press("Tab");
    const first = fabByName(page, "Add small note");
    await expect(first).toBeFocused();
    const firstRingState = await first.evaluate((button) => {
      const container = button.querySelector('[data-ui-m3e="fab-container"]');
      if (!(container instanceof HTMLElement)) {
        throw new TypeError("Missing FAB container.");
      }
      const style = getComputedStyle(container, "::after");
      return {
        borderRadius: Number(style.borderTopLeftRadius.replace(/px$/u, "")),
        borderStyle: style.borderTopStyle,
        borderWidth: Number(style.borderTopWidth.replace(/px$/u, "")),
        boxShadow: getComputedStyle(container).boxShadow,
        color: style.borderTopColor,
        focusElevation: Number(
          getComputedStyle(button)
            .getPropertyValue("--ui-m3e-fab-focus-elevation")
            .trim()
            .replace(/px$/u, "")
        ),
        focusVisible: button.matches(":focus-visible"),
      };
    });
    const firstRing = {
      ...firstRingState,
      elevation: shadowElevation(firstRingState.boxShadow),
    };
    expect(firstRing.focusVisible).toBe(true);
    expect(firstRing.borderStyle).toBe("solid");
    expect(firstRing.borderWidth).toBe(3);
    expect(firstRing.color).toBe(await tokenColor(page, fabFocusRole));
    expectNear(firstRing.borderRadius, pinnedSquareMetrics.small.shape + 5);
    expectNear(firstRing.focusElevation, pinnedFabElevation.focus);
    expectNear(firstRing.elevation, firstRing.focusElevation);

    await page.keyboard.press("Tab");
    await expect(fabByName(page, "Compose message")).toBeFocused();
    await page.keyboard.press("Tab");
    const scan = fabByName(page, "Scan document");
    await expect(scan).toBeFocused();
    const scanRing = await scan.evaluate((button) => {
      const container = button.querySelector('[data-ui-m3e="fab-container"]');
      if (!(container instanceof HTMLElement)) {
        throw new TypeError("Missing FAB container.");
      }
      const style = getComputedStyle(container, "::after");
      return {
        borderRadius: Number(style.borderTopLeftRadius.replace(/px$/u, "")),
        focusVisible: button.matches(":focus-visible"),
      };
    });
    expect(scanRing.focusVisible).toBe(true);
    expectNear(scanRing.borderRadius, pinnedSquareMetrics.medium.shape + 5);
    await expect
      .poll(async () => await stateValue(scan, "pseudoOpacity"))
      .toBeCloseTo(pinnedStateLayerOpacity.focus, 2);

    await page.keyboard.down("Space");
    await expect(scan).toHaveAttribute("data-ui-m3e-pressed", "");
    expect(await stateValue(scan, "opacity")).toBeCloseTo(
      pinnedStateLayerOpacity.pressed,
      2
    );
    await page.keyboard.up("Space");
    await expect(scan).not.toHaveAttribute("data-ui-m3e-pressed", "");
    const output = page.locator("#fab-result");
    await expect(output).toHaveAttribute("data-count", "1");
    await expect(output).toHaveAttribute("data-last", "Scan document");
    await page.keyboard.press("Enter");
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(scan).toBeFocused();
    expect(
      await scan.evaluate((button) => button.matches(":focus-visible"))
    ).toBe(true);
  });

  test(`${framework} shows hover, pressed and elevation states`, async ({
    page,
  }) => {
    await visit(page, framework);
    const scan = fabByName(page, "Scan document");
    const rest = await containerState(scan);
    expect(rest.elevation).toBeCloseTo(pinnedFabElevation.rest, 0);
    expect(rest.opacity).toBeCloseTo(0, 2);
    expect(rest.boxShadow).not.toBe("none");

    await scan.hover();
    await expect
      .poll(async () => await stateValue(scan, "opacity"))
      .toBeCloseTo(pinnedStateLayerOpacity.hover, 2);
    await expect
      .poll(async () => await stateValue(scan, "pseudoOpacity"))
      .toBeCloseTo(pinnedStateLayerOpacity.hover, 2);
    await expect
      .poll(async () => await stateValue(scan, "elevation"))
      .toBeCloseTo(pinnedFabElevation.hover, 0);
    await expect
      .poll(async () => {
        const state = await containerState(scan);
        return state.boxShadow !== rest.boxShadow;
      })
      .toBe(true);
    expect(await scan.evaluate((button) => button.matches(":hover"))).toBe(
      true
    );

    const bounds = await scan.boundingBox();
    if (bounds === null) {
      throw new TypeError("Missing FAB bounds.");
    }
    await page.mouse.move(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2
    );
    await page.mouse.down();
    await expect(scan).toHaveAttribute("data-ui-m3e-pressed", "");
    await expect
      .poll(async () => await stateValue(scan, "elevation"))
      .toBeCloseTo(pinnedFabElevation.rest, 0);
    expect(await stateValue(scan, "opacity")).toBeCloseTo(
      pinnedStateLayerOpacity.pressed,
      2
    );
    await expect
      .poll(async () => await stateValue(scan, "pseudoOpacity"))
      .toBeCloseTo(pinnedStateLayerOpacity.pressed, 2);
    await page.mouse.up();
    await expect(scan).not.toHaveAttribute("data-ui-m3e-pressed", "");
    await page.mouse.move(0, 0);
    await expect
      .poll(async () => await stateValue(scan, "opacity"))
      .toBeCloseTo(0, 2);
    await expect
      .poll(async () => await stateValue(scan, "elevation"))
      .toBeCloseTo(pinnedFabElevation.rest, 0);
  });

  test(`${framework} animates state and elevation in full motion and keeps only a short fade with reduced motion`, async ({
    page,
  }) => {
    await visit(page, framework);
    const scan = fabByName(page, "Scan document");
    const full = await sampleHoverMotion(page, scan);
    expect(full.properties).toEqual(
      expect.arrayContaining(["opacity", "box-shadow"])
    );
    expect(full.opacityDuration).toBeCloseTo(183.33, 1);
    expect(full.shadowDuration).toBeCloseTo(408.33, 1);
    expect(full.midOpacity).toBeGreaterThan(0);
    expect(full.midOpacity).toBeLessThan(pinnedStateLayerOpacity.hover);
    expect(full.midShadow).not.toBe(full.restShadow);
    expect(full.midShadow).toBeDefined();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework);
    const reduced = await sampleHoverMotion(
      page,
      fabByName(page, "Scan document")
    );
    expect(reduced.properties).toEqual(["opacity"]);
    expect(reduced.opacityDuration).toBeCloseTo(183.33, 1);
    expect(reduced.midOpacity).toBeGreaterThan(0);
    expect(reduced.midOpacity).toBeLessThan(pinnedStateLayerOpacity.hover);
    const gate = await page.evaluate(
      async () => await window.fabFixture.reducedMotion()
    );
    expect(gate.failures).toEqual([]);
    expect(gate.pass).toBe(true);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, framework, "?motion=reduced");
    const explicit = await sampleHoverMotion(
      page,
      fabByName(page, "Scan document")
    );
    expect(explicit.properties).toEqual(["opacity"]);
    expect(explicit.shadowDuration).toBeUndefined();
  });

  test(`${framework} mirrors extended FAB content and adaptive placement in RTL`, async ({
    page,
  }) => {
    const order = async (): Promise<
      { iconLeft: number; labelLeft: number }[]
    > =>
      await page.evaluate(() => {
        const buttons = [
          ...document.querySelectorAll(
            '[data-ui-m3e="fab"][data-extended="true"]'
          ),
        ];
        return buttons.flatMap((button) => {
          const icon = button.querySelector('[data-ui-m3e="fab-icon"]');
          const label = button.querySelector('[data-ui-m3e="fab-label"]');
          if (
            !(icon instanceof HTMLElement) ||
            !(label instanceof HTMLElement)
          ) {
            return [];
          }
          return [
            {
              iconLeft: icon.getBoundingClientRect().left,
              labelLeft: label.getBoundingClientRect().left,
            },
          ];
        });
      });

    const adaptiveGeometry = async () =>
      await page.evaluate(() => {
        // oxlint-disable-next-line unicorn/consistent-function-scoping
        const read = (name: string) => {
          const pane = document.querySelector(`[data-fab-pane="${name}"]`);
          if (!(pane instanceof HTMLElement)) {
            throw new TypeError(`Missing ${name} pane.`);
          }
          const button = pane.querySelector('[data-ui-m3e="fab"]');
          if (!(button instanceof HTMLElement)) {
            throw new TypeError(`Missing ${name} FAB.`);
          }
          const paneBounds = pane.getBoundingClientRect();
          const buttonBounds = button.getBoundingClientRect();
          return {
            bottom: paneBounds.bottom - buttonBounds.bottom,
            height: buttonBounds.height,
            left: buttonBounds.left - paneBounds.left,
            right: paneBounds.right - buttonBounds.right,
            top: buttonBounds.top - paneBounds.top,
            width: buttonBounds.width,
          };
        };
        return { compact: read("compact"), expanded: read("expanded") };
      });

    await visit(page, framework);
    const entries = await order();
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.iconLeft).toBeLessThan(entry.labelLeft);
    }
    const ltr = await adaptiveGeometry();
    expectNear(ltr.compact.width, pinnedSquareMetrics.medium.width);
    expectNear(ltr.compact.height, pinnedSquareMetrics.medium.height);
    expectNear(ltr.compact.bottom, 16);
    expectNear(ltr.compact.right, 16);
    expectNear(ltr.expanded.width, pinnedSquareMetrics.large.width);
    expectNear(ltr.expanded.height, pinnedSquareMetrics.large.height);
    expectNear(ltr.expanded.top, 16);
    expectNear(ltr.expanded.left, 16);

    await visit(page, framework, "?dir=rtl");
    for (const entry of await order()) {
      expect(entry.iconLeft).toBeGreaterThan(entry.labelLeft);
    }
    const rtl = await page.evaluate(() => window.fabFixture.rtl());
    expect(rtl.failures).toEqual([]);
    expect(rtl.pass).toBe(true);
    const rtlGeometry = await adaptiveGeometry();
    expectNear(rtlGeometry.compact.width, pinnedSquareMetrics.medium.width);
    expectNear(rtlGeometry.compact.height, pinnedSquareMetrics.medium.height);
    expectNear(rtlGeometry.compact.bottom, 16);
    expectNear(rtlGeometry.compact.left, 16);
    expectNear(rtlGeometry.expanded.width, pinnedSquareMetrics.large.width);
    expectNear(rtlGeometry.expanded.height, pinnedSquareMetrics.large.height);
    expectNear(rtlGeometry.expanded.top, 16);
    expectNear(rtlGeometry.expanded.right, 16);
  });

  test(`${framework} hydrates equivalent server markup and passes accessibility and touch target gates`, async ({
    page,
  }) => {
    await visit(page, framework);
    // checkTouchTargets samples elementFromPoint; fit the whole fixture in view.
    const viewport = page.viewportSize();
    const documentHeight = await page.evaluate(() =>
      Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      )
    );
    await page.setViewportSize({
      height: Math.max(documentHeight + 1, viewport?.height ?? 0),
      width: viewport?.width ?? 1000,
    });
    const result = await page.evaluate(async () => {
      const bridge = window.fabFixture;
      return {
        accessibility: await bridge.accessibility(),
        equivalence: bridge.equivalence(),
        touchTargets: bridge.touchTargets(),
      };
    });
    expect(result.equivalence.failures).toEqual([]);
    expect(result.equivalence.pass).toBe(true);
    expect(result.accessibility.failures).toEqual([]);
    expect(result.accessibility.pass).toBe(true);
    expect(result.touchTargets.failures).toEqual([]);
    expect(result.touchTargets.pass).toBe(true);
  });
}
