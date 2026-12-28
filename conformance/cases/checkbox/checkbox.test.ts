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

/* oxlint-disable no-await-in-loop, unicorn/prefer-number-coercion */

import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import {
  allSpecimens,
  checkboxColorRoles,
  compactSpecimens,
  densityLevels,
  densitySpecimen,
  expandedSpecimens,
  formId,
  formOutputId,
  pinnedCheckbox,
  pinnedCheckboxMotion,
  pinnedStateLayerOpacity,
} from "./shared.js";

const fixtureRoot = "[data-checkbox-fixture]";
const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const visit = async (
  page: Page,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(`/cases/checkbox/${framework}${query}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator(fixtureRoot)).toHaveAttribute("data-ready", "");
};

const field = (page: Page, id: string): Locator =>
  page.locator(`[data-checkbox-id="${id}"]`);

const input = (page: Page, id: string): Locator =>
  field(page, id).locator(marker("checkbox-input"));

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

const tokenColor = async (page: Page, role: string): Promise<string> =>
  await page.evaluate((name) => {
    const probe = document.createElement("span");
    document.body.append(probe);
    probe.style.color = `var(--md-sys-color-${name})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, role);

const resolvedColor = async (page: Page, value: string): Promise<string> =>
  await page.evaluate((color) => {
    const probe = document.createElement("span");
    document.body.append(probe);
    probe.style.color = color;
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, value);

const mixedTokenColor = async (
  page: Page,
  role: string,
  opacity: number
): Promise<string> =>
  await page.evaluate(
    ({ alpha, name }) => {
      const probe = document.createElement("span");
      document.body.append(probe);
      probe.style.backgroundColor = `color-mix(in srgb, var(--md-sys-color-${name}) ${alpha * 100}%, transparent)`;
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    },
    { alpha: opacity, name: role }
  );

const systemColor = async (
  page: Page,
  property: "background-color" | "color",
  value: string
): Promise<string> =>
  await page.evaluate(
    ({ keyword, prop }) => {
      const probe = document.createElement("span");
      probe.style.forcedColorAdjust = "none";
      probe.style.setProperty(prop, keyword);
      document.body.append(probe);
      const resolved = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return resolved;
    },
    { keyword: value, prop: property }
  );

interface ParsedShadow {
  readonly blur: number;
  readonly color: string;
  readonly inset: boolean;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly spread: number;
}

const shadowSegments = (value: string): string[] => {
  const segments: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth = Math.max(0, depth - 1);
    } else if (char === "," && depth === 0) {
      segments.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  segments.push(value.slice(start).trim());
  return segments.filter((segment) => segment !== "");
};

const shadowTokens = (value: string): string[] => {
  const tokens: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of value) {
    if (char === "(") {
      depth += 1;
      current += char;
    } else if (char === ")") {
      depth = Math.max(0, depth - 1);
      current += char;
    } else if (/\s/u.test(char) && depth === 0) {
      if (current !== "") {
        tokens.push(current);
        current = "";
      }
    } else {
      current += char;
    }
  }
  if (current !== "") {
    tokens.push(current);
  }
  return tokens;
};

const lengthToken = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:px)?$/iu;

const parseShadows = (computed: string): ParsedShadow[] => {
  if (computed.trim() === "none" || computed.trim() === "") {
    return [];
  }
  return shadowSegments(computed).map((segment) => {
    const lengths: number[] = [];
    let color = "";
    let inset = false;
    for (const token of shadowTokens(segment)) {
      if (token.toLowerCase() === "inset") {
        inset = true;
      } else if (lengthToken.test(token)) {
        lengths.push(Number.parseFloat(token));
      } else {
        color = token;
      }
    }
    if (lengths.length < 2 || color === "") {
      throw new TypeError(`Unparsed box-shadow: ${segment}`);
    }
    return {
      blur: lengths[2] ?? 0,
      color,
      inset,
      offsetX: lengths[0] ?? 0,
      offsetY: lengths[1] ?? 0,
      spread: lengths[3] ?? 0,
    };
  });
};

const insetShadow = (computed: string): ParsedShadow => {
  const insets = parseShadows(computed).filter((shadow) => shadow.inset);
  expect(insets).toHaveLength(1);
  const [shadow] = insets;
  if (shadow === undefined) {
    throw new TypeError("Missing inset box-shadow.");
  }
  return shadow;
};

interface CheckboxPaint {
  readonly background: string;
  readonly boxShadow: string;
  readonly checkOffset: number;
  readonly containerColor: string;
  readonly containerRadius: number;
  readonly dashOffset: number;
  readonly iconStroke: string;
  readonly labelColor: string;
  readonly stateBackground: string;
  readonly stateOpacity: number;
}

const paintOf = async (root: Locator): Promise<CheckboxPaint> =>
  await root.evaluate((element) => {
    const container = element.querySelector(
      '[data-ui-m3e="checkbox-container"]'
    );
    const stateLayer = element.querySelector(
      '[data-ui-m3e="checkbox-state-layer"]'
    );
    const label = element.querySelector('[data-ui-m3e="checkbox-label"]');
    const icon = element.querySelector('[data-ui-m3e="checkbox-icon"]');
    const check = element.querySelector('[data-checkbox-glyph="check"]');
    const dash = element.querySelector('[data-checkbox-glyph="dash"]');
    if (
      !(container instanceof HTMLElement) ||
      !(stateLayer instanceof HTMLElement) ||
      !(label instanceof HTMLElement) ||
      !(icon instanceof SVGElement) ||
      !(check instanceof SVGPathElement) ||
      !(dash instanceof SVGPathElement)
    ) {
      throw new TypeError("Missing Checkbox part.");
    }
    const containerStyle = getComputedStyle(container);
    const stateStyle = getComputedStyle(stateLayer, "::before");
    const checkStyle = getComputedStyle(check);
    const dashStyle = getComputedStyle(dash);
    return {
      background: containerStyle.backgroundColor,
      boxShadow: containerStyle.boxShadow,
      checkOffset: Number.parseFloat(checkStyle.strokeDashoffset),
      containerColor: containerStyle.color,
      containerRadius: Number.parseFloat(containerStyle.borderRadius),
      dashOffset: Number.parseFloat(dashStyle.strokeDashoffset),
      iconStroke: getComputedStyle(icon).color,
      labelColor: getComputedStyle(label).color,
      stateBackground: stateStyle.backgroundColor,
      stateOpacity: Number(stateStyle.opacity),
    };
  });

const isIndeterminate = async (locator: Locator): Promise<boolean> =>
  await locator.evaluate(
    (element) => element instanceof HTMLInputElement && element.indeterminate
  );

const rounded = (value: number, places: number): number =>
  Math.round(value * 10 ** places) / 10 ** places;

const expectPaint = async (
  root: Locator,
  expected: Partial<
    Pick<
      CheckboxPaint,
      | "background"
      | "checkOffset"
      | "containerColor"
      | "dashOffset"
      | "stateBackground"
      | "stateOpacity"
    >
  >
): Promise<void> => {
  const actualExpected = {
    ...(expected.background === undefined
      ? {}
      : { background: expected.background }),
    ...(expected.checkOffset === undefined
      ? {}
      : { checkOffset: rounded(expected.checkOffset, 1) }),
    ...(expected.containerColor === undefined
      ? {}
      : { containerColor: expected.containerColor }),
    ...(expected.dashOffset === undefined
      ? {}
      : { dashOffset: rounded(expected.dashOffset, 1) }),
    ...(expected.stateBackground === undefined
      ? {}
      : { stateBackground: expected.stateBackground }),
    ...(expected.stateOpacity === undefined
      ? {}
      : { stateOpacity: rounded(expected.stateOpacity, 2) }),
  };
  await expect
    .poll(async () => {
      const paint = await paintOf(root);
      return JSON.stringify({
        ...(expected.background === undefined
          ? {}
          : { background: paint.background }),
        ...(expected.checkOffset === undefined
          ? {}
          : { checkOffset: rounded(paint.checkOffset, 1) }),
        ...(expected.containerColor === undefined
          ? {}
          : { containerColor: paint.containerColor }),
        ...(expected.dashOffset === undefined
          ? {}
          : { dashOffset: rounded(paint.dashOffset, 1) }),
        ...(expected.stateBackground === undefined
          ? {}
          : { stateBackground: paint.stateBackground }),
        ...(expected.stateOpacity === undefined
          ? {}
          : { stateOpacity: rounded(paint.stateOpacity, 2) }),
      });
    })
    .toBe(JSON.stringify(actualExpected));
};

const formDataEntries = async (
  formLocator: Locator
): Promise<readonly (readonly [string, string])[]> =>
  await formLocator.evaluate((element) => {
    if (!(element instanceof HTMLFormElement)) {
      return [];
    }
    return [...new FormData(element)].map(([name, value]) => [
      name,
      typeof value === "string" ? value : value.name,
    ]);
  });

interface BoxRect {
  readonly bottom: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly width: number;
}

interface CheckboxGeometry {
  readonly container: BoxRect;
  readonly containerRadius: number;
  readonly control: BoxRect;
  readonly icon: BoxRect;
  readonly input: BoxRect;
  readonly label: BoxRect;
  readonly labelFontSize: number;
  readonly labelLineHeight: number;
  readonly labelWeight: number;
  readonly stateLayer: BoxRect;
}

const geometryOf = async (root: Locator): Promise<CheckboxGeometry> =>
  await root.evaluate((element) => {
    const query = (markerName: string): Element => {
      const target = element.querySelector(`[data-ui-m3e="${markerName}"]`);
      if (!(target instanceof Element)) {
        throw new TypeError(`Missing ${markerName}.`);
      }
      return target;
    };
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const box = (node: Element): BoxRect => {
      const rect = node.getBoundingClientRect();
      return {
        bottom: rect.bottom,
        height: rect.height,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        width: rect.width,
      };
    };
    const container = query("checkbox-container");
    const label = query("checkbox-label");
    const labelStyle = getComputedStyle(label);
    return {
      container: box(container),
      containerRadius: Number.parseFloat(
        getComputedStyle(container).borderRadius
      ),
      control: box(query("checkbox-control")),
      icon: box(query("checkbox-icon")),
      input: box(query("checkbox-input")),
      label: box(label),
      labelFontSize: Number.parseFloat(labelStyle.fontSize),
      labelLineHeight: Number.parseFloat(labelStyle.lineHeight),
      labelWeight: Number(labelStyle.fontWeight),
      stateLayer: box(query("checkbox-state-layer")),
    };
  });

const expectCentered = (inner: BoxRect, outer: BoxRect): void => {
  expectNear(inner.left + inner.width / 2, outer.left + outer.width / 2);
  expectNear(inner.top + inner.height / 2, outer.top + outer.height / 2);
};

const assertCheckboxGeometry = async (
  root: Locator
): Promise<CheckboxGeometry> => {
  const geometry = await geometryOf(root);
  expectNear(geometry.control.width, pinnedCheckbox.targetSize);
  expectNear(geometry.control.height, pinnedCheckbox.targetSize);
  expectNear(geometry.input.width, pinnedCheckbox.targetSize);
  expectNear(geometry.input.height, pinnedCheckbox.targetSize);
  expectNear(geometry.stateLayer.width, pinnedCheckbox.stateLayerSize);
  expectNear(geometry.stateLayer.height, pinnedCheckbox.stateLayerSize);
  expectNear(geometry.container.width, pinnedCheckbox.containerSize);
  expectNear(geometry.container.height, pinnedCheckbox.containerSize);
  expectNear(geometry.containerRadius, pinnedCheckbox.containerShape);
  expectNear(geometry.icon.width, pinnedCheckbox.iconSize);
  expectNear(geometry.icon.height, pinnedCheckbox.iconSize);
  expectCentered(geometry.container, geometry.control);
  expectCentered(geometry.icon, geometry.control);
  expectCentered(geometry.stateLayer, geometry.control);
  expectCentered(geometry.input, geometry.control);
  expect(geometry.labelFontSize).toBe(16);
  expect(geometry.labelLineHeight).toBe(24);
  expect(geometry.labelWeight).toBe(400);
  return geometry;
};

interface TransitionStyle {
  readonly delay: string;
  readonly duration: string;
  readonly property: string;
}

const transitionOf = async (locator: Locator): Promise<TransitionStyle> =>
  await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      delay: style.transitionDelay,
      duration: style.transitionDuration,
      property: style.transitionProperty,
    };
  });

const parseDurations = (value: string): number[] =>
  value.split(",").map((part) => {
    const trimmed = part.trim();
    if (trimmed.endsWith("ms")) {
      return Number.parseFloat(trimmed);
    }
    if (trimmed.endsWith("s")) {
      return Number.parseFloat(trimmed) * 1000;
    }
    return 0;
  });

const durationOf = async (locator: Locator): Promise<string> => {
  const transition = await transitionOf(locator);
  return transition.duration;
};

const pseudoDurationOf = async (
  locator: Locator,
  pseudo: string
): Promise<string> =>
  await locator.evaluate(
    (element, pseudoElement) =>
      getComputedStyle(element, pseudoElement).transitionDuration,
    pseudo
  );

const delayOf = async (locator: Locator): Promise<string> => {
  const transition = await transitionOf(locator);
  return transition.delay;
};

interface GlyphSwap {
  readonly checkDelay: string;
  readonly checkDuration: string;
  readonly checkOffset: number;
  readonly dashDelay: string;
  readonly dashDuration: string;
  readonly dashOffset: number;
}

const inspectGlyphSwap = async (
  page: Page,
  ownerId: string,
  triggerId: string
): Promise<GlyphSwap> =>
  await page.evaluate(
    ({ owner, trigger }) => {
      const owned = document.querySelector(`[data-checkbox-id="${owner}"]`);
      const triggerRoot = document.querySelector(
        `[data-checkbox-id="${trigger}"]`
      );
      if (
        !(owned instanceof HTMLElement) ||
        !(triggerRoot instanceof HTMLElement)
      ) {
        throw new TypeError("Missing swap Checkbox.");
      }
      const triggerInput = triggerRoot.querySelector(
        '[data-ui-m3e="checkbox-input"]'
      );
      const container = owned.querySelector(
        '[data-ui-m3e="checkbox-container"]'
      );
      const check = owned.querySelector('[data-checkbox-glyph="check"]');
      const dash = owned.querySelector('[data-checkbox-glyph="dash"]');
      if (
        !(triggerInput instanceof HTMLInputElement) ||
        !(container instanceof HTMLElement) ||
        !(check instanceof SVGPathElement) ||
        !(dash instanceof SVGPathElement)
      ) {
        throw new TypeError("Missing swap parts.");
      }
      triggerInput.click();
      container.getBoundingClientRect();
      const transitions = owned
        .getAnimations({ subtree: true })
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === "stroke-dashoffset"
        );
      for (const transition of transitions) {
        transition.pause();
        transition.currentTime = 90;
      }
      const checkStyle = getComputedStyle(check);
      const dashStyle = getComputedStyle(dash);
      const result = {
        checkDelay: checkStyle.transitionDelay,
        checkDuration: checkStyle.transitionDuration,
        checkOffset: Number.parseFloat(checkStyle.strokeDashoffset),
        dashDelay: dashStyle.transitionDelay,
        dashDuration: dashStyle.transitionDuration,
        dashOffset: Number.parseFloat(dashStyle.strokeDashoffset),
      };
      for (const transition of transitions) {
        transition.finish();
      }
      return result;
    },
    { owner: ownerId, trigger: triggerId }
  );

const expectEveryDuration = async (
  locator: Locator,
  expectedMs: number
): Promise<void> => {
  for (const duration of parseDurations(await durationOf(locator))) {
    expect(Math.abs(duration - expectedMs)).toBeLessThanOrEqual(1);
  }
};

const activeCheckbox = async (page: Page): Promise<string | null> =>
  await page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) {
      return null;
    }
    if (active.matches('[data-ui-m3e="checkbox-input"]')) {
      const owner = active.closest("[data-checkbox-id]");
      return owner instanceof HTMLElement
        ? (owner.dataset.checkboxId ?? null)
        : null;
    }
    if (active.matches("button")) {
      return `button:${active.textContent?.trim() ?? ""}`;
    }
    return active.tagName.toLowerCase();
  });

const resetKeyboardStart = async (page: Page): Promise<void> => {
  await page.locator('[data-checkbox-section="states"] h2').click();
};

const linearChannel = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = (pixel: readonly number[]): number =>
  0.2126 * linearChannel(pixel[0] ?? 0) +
  0.7152 * linearChannel(pixel[1] ?? 0) +
  0.0722 * linearChannel(pixel[2] ?? 0);

const contrastRatio = (
  first: readonly number[],
  second: readonly number[]
): number => {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
};

interface RingRender {
  readonly borderColor: string;
  readonly borderStyle: string;
  readonly chainOpacity: number;
  readonly contrast: number;
  readonly pseudoOpacity: number;
}

const ringRenderOf = async (page: Page, root: Locator): Promise<RingRender> => {
  const style = await root.evaluate((element) => {
    const stateLayer = element.querySelector(
      '[data-ui-m3e="checkbox-state-layer"]'
    );
    if (!(stateLayer instanceof HTMLElement)) {
      throw new TypeError("Missing state layer.");
    }
    const pseudo = getComputedStyle(stateLayer, "::after");
    let chainOpacity = Number.parseFloat(pseudo.opacity);
    for (
      let node: Element | null = stateLayer;
      node !== null;
      node = node.parentElement
    ) {
      chainOpacity *= Number.parseFloat(getComputedStyle(node).opacity);
    }
    return {
      borderColor: pseudo.borderTopColor,
      borderStyle: pseudo.borderTopStyle,
      chainOpacity,
      pseudoOpacity: Number.parseFloat(pseudo.opacity),
    };
  });
  const control = root.locator(marker("checkbox-control"));
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  const viewport = page.viewportSize();
  if (box === null || viewport === null) {
    throw new TypeError("Missing Checkbox ring bounds.");
  }
  const image = PNG.sync.read(await page.screenshot());
  const scaleX = image.width / viewport.width;
  const scaleY = image.height / viewport.height;
  const pixelAt = (x: number, y: number): readonly number[] => {
    const column = Math.min(
      image.width - 1,
      Math.max(0, Math.floor(x * scaleX))
    );
    const row = Math.min(image.height - 1, Math.max(0, Math.floor(y * scaleY)));
    const offset = (row * image.width + column) * 4;
    return [
      image.data[offset] ?? 0,
      image.data[offset + 1] ?? 0,
      image.data[offset + 2] ?? 0,
    ];
  };
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const background = pixelAt(centerX - 30, centerY);
  let contrast = 0;
  for (let x = Math.floor(centerX - 26); x <= Math.ceil(centerX - 21); x += 1) {
    for (let y = Math.floor(centerY - 1); y <= Math.ceil(centerY + 1); y += 1) {
      contrast = Math.max(contrast, contrastRatio(pixelAt(x, y), background));
    }
  }
  return { ...style, contrast };
};

const expectVisibleRing = async (
  page: Page,
  root: Locator,
  borderColor: string,
  minimumContrast = 3
): Promise<RingRender> => {
  const ring = await ringRenderOf(page, root);
  expect(ring.pseudoOpacity).toBe(1);
  expect(ring.chainOpacity).toBe(1);
  expect(ring.borderStyle).toBe("solid");
  expect(ring.borderColor).toBe(borderColor);
  expect(ring.contrast).toBeGreaterThanOrEqual(minimumContrast);
  return ring;
};

const focusCheckboxByKeyboard = async (
  page: Page,
  id: string
): Promise<void> => {
  await resetKeyboardStart(page);
  for (let step = 0; step < 120; step += 1) {
    await page.keyboard.press("Tab");
    if ((await activeCheckbox(page)) === id) {
      return;
    }
  }
  throw new Error(`Could not focus checkbox ${id} with Tab.`);
};

const tabOrder = async (
  page: Page,
  steps: number
): Promise<readonly (string | null)[]> => {
  await resetKeyboardStart(page);
  const visited: (string | null)[] = [];
  for (let step = 0; step < steps; step += 1) {
    await page.keyboard.press("Tab");
    visited.push(await activeCheckbox(page));
  }
  return visited;
};

test("Checkbox server markup is usable before hydration in every framework", async ({
  browser,
}) => {
  for (const framework of frameworks) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const response = await page.goto(`/cases/checkbox/${framework}`);
      expect(response?.ok()).toBe(true);
      await expect(page.getByRole("checkbox")).toHaveCount(allSpecimens.length);
      await expect(
        page.getByRole("checkbox", { name: "SMS notifications" })
      ).not.toBeChecked();
      await expect(
        page.getByRole("checkbox", { name: "Email notifications" })
      ).toBeChecked();
      const indeterminate = input(page, "state-indeterminate");
      await expect(indeterminate).toHaveAttribute("data-indeterminate", "");
      const indeterminatePaint = await paintOf(
        field(page, "state-indeterminate")
      );
      expect(indeterminatePaint.dashOffset).toBeCloseTo(0, 1);
      expect(indeterminatePaint.checkOffset).toBeCloseTo(1, 1);
      expect(indeterminatePaint.background).not.toBe("rgba(0, 0, 0, 0)");
      await expect(
        page.getByRole("checkbox", { name: "Legacy alerts" })
      ).toBeDisabled();
      await expect(
        page.getByRole("checkbox", { name: "Missing choice" })
      ).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator(`#${formOutputId}`)).toHaveText("");
      const firstInput = page.getByRole("checkbox", {
        name: "SMS notifications",
      });
      await firstInput.click();
      await expect(firstInput).toBeChecked();
      await expect(page.locator("form")).toHaveCount(1);
    } finally {
      await context.close();
    }
  }
});

test("Checkbox exposes the same Parts and accessibility tree across Launch Frameworks", async ({
  page,
}) => {
  const snapshots = [];
  for (const framework of frameworks) {
    await visit(page, framework);
    const tree = await page.locator(fixtureRoot).ariaSnapshot();
    const snapshot = await page.evaluate(
      ({ accessibilityTree, name }) =>
        window.checkboxFixture.snapshot(name, accessibilityTree),
      { accessibilityTree: tree, name: framework }
    );
    snapshots.push(snapshot);
  }
  const parity = await page.evaluate(
    (items) => window.checkboxFixture.parity(items),
    snapshots
  );
  expect(parity.failures).toEqual([]);
  expect(parity.pass).toBe(true);
  const [baseline, ...candidates] = snapshots;
  expect(baseline?.parts.length ?? 0).toBeGreaterThan(0);
  for (const candidate of candidates) {
    expect(candidate.parts).toEqual(baseline?.parts);
    expect(candidate.accessibilityTree).toEqual(baseline?.accessibilityTree);
  }
});

for (const framework of frameworks) {
  test(`${framework} renders Checkbox Parts, geometry, content and label activation`, async ({
    page,
  }) => {
    await visit(page, framework);
    for (const specimen of allSpecimens) {
      const root = field(page, specimen.id);
      await expect(root).toBeVisible();
      await expect(root).toHaveAttribute("data-checkbox-state", specimen.state);
      await expect(root.locator(marker("checkbox-input"))).toHaveCount(1);
      await expect(root.locator(marker("checkbox-state-layer"))).toHaveCount(1);
      await expect(root.locator(marker("checkbox-container"))).toHaveCount(1);
      await expect(root.locator(marker("checkbox-icon"))).toHaveCount(1);
      await expect(root.locator(marker("checkbox-label"))).toHaveCount(1);
      await expect(root.locator(marker("checkbox-label"))).toHaveText(
        specimen.label
      );
      await expect(root.locator('[data-checkbox-glyph="check"]')).toHaveCount(
        1
      );
      await expect(root.locator('[data-checkbox-glyph="dash"]')).toHaveCount(1);
      await assertCheckboxGeometry(root);
    }

    const unchecked = field(page, "state-unchecked");
    const uncheckedGeometry = await geometryOf(unchecked);
    expect(uncheckedGeometry.control.right).toBeLessThanOrEqual(
      uncheckedGeometry.label.left + 0.75
    );
    await expect(
      unchecked.getByRole("checkbox", { name: "SMS notifications" })
    ).not.toBeChecked();
    const checked = field(page, "state-checked");
    await expect(
      checked.getByRole("checkbox", { name: "Email notifications" })
    ).toBeChecked();
    const mixed = field(page, "state-indeterminate");
    expect(await isIndeterminate(mixed.locator(marker("checkbox-input")))).toBe(
      true
    );
    const mixedPaint = await paintOf(mixed);
    expect(mixedPaint.dashOffset).toBeCloseTo(0, 1);
    expect(mixedPaint.checkOffset).toBeCloseTo(1, 1);
    const checkedPaint = await paintOf(checked);
    expect(checkedPaint.checkOffset).toBeCloseTo(0, 1);
    expect(checkedPaint.dashOffset).toBeCloseTo(1, 1);
    const uncheckedPaint = await paintOf(unchecked);
    expect(uncheckedPaint.checkOffset).toBeCloseTo(1, 1);
    expect(uncheckedPaint.dashOffset).toBeCloseTo(1, 1);
    await expect(input(page, "state-disabled-checked")).toBeDisabled();
    await expect(input(page, "state-disabled-unchecked")).toBeDisabled();
    await expect(input(page, "state-disabled-indeterminate")).toBeDisabled();
    await expect(input(page, "state-error-checked")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    await expect(input(page, "state-error-unchecked")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    await expect(input(page, "state-error-indeterminate")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    await expect(input(page, "form-terms")).toHaveAttribute("required", "");

    const initialPaint = await paintOf(unchecked);
    expect(initialPaint.background).toBe("rgba(0, 0, 0, 0)");
    await unchecked.locator(marker("checkbox-label")).click();
    await expect(input(page, "state-unchecked")).toBeChecked();
    await expectPaint(unchecked, {
      background: await tokenColor(page, checkboxColorRoles.checkedContainer),
    });
    await unchecked.locator(marker("checkbox-label")).click();
    await expect(input(page, "state-unchecked")).not.toBeChecked();
    await expectPaint(unchecked, { background: "rgba(0, 0, 0, 0)" });
  });

  test(`${framework} renders selection, indeterminate and error colors in light, dark and forced colors`, async ({
    page,
  }) => {
    await visit(page, framework);
    const roles = checkboxColorRoles;
    const lightPrimary = await tokenColor(page, roles.checkedContainer);
    const lightOnPrimary = await tokenColor(page, roles.checkedIcon);
    const lightOnSurfaceVariant = await tokenColor(
      page,
      roles.uncheckedOutline
    );
    const lightOnSurface = await tokenColor(page, roles.label);
    const lightError = await tokenColor(page, roles.errorContainer);
    const lightOnError = await tokenColor(page, roles.errorIcon);

    const checkedPaint = await paintOf(field(page, "state-checked"));
    expect(checkedPaint.background).toBe(lightPrimary);
    expect(checkedPaint.containerColor).toBe(lightOnPrimary);
    expect(checkedPaint.iconStroke).toBe(lightOnPrimary);
    expect(checkedPaint.labelColor).toBe(lightOnSurface);
    expect(insetShadow(checkedPaint.boxShadow).spread).toBe(
      pinnedCheckbox.selectedOutlineWidth
    );
    expect(checkedPaint.stateBackground).toBe(lightPrimary);
    expect(checkedPaint.dashOffset).toBeCloseTo(1, 1);
    expect(checkedPaint.checkOffset).toBeCloseTo(0, 1);

    const uncheckedPaint = await paintOf(field(page, "state-unchecked"));
    expect(uncheckedPaint.background).toBe("rgba(0, 0, 0, 0)");
    const uncheckedOutline = insetShadow(uncheckedPaint.boxShadow);
    expect(uncheckedOutline.spread).toBe(pinnedCheckbox.unselectedOutlineWidth);
    expect(await resolvedColor(page, uncheckedOutline.color)).toBe(
      lightOnSurfaceVariant
    );
    expect(uncheckedPaint.containerColor).toBe("rgba(0, 0, 0, 0)");
    expect(uncheckedPaint.iconStroke).toBe("rgba(0, 0, 0, 0)");
    expect(uncheckedPaint.stateBackground).toBe(
      await tokenColor(page, roles.uncheckedInteractiveOutline)
    );
    expect(uncheckedPaint.labelColor).toBe(lightOnSurface);
    expect(uncheckedPaint.checkOffset).toBeCloseTo(1, 1);
    expect(uncheckedPaint.dashOffset).toBeCloseTo(1, 1);

    const mixedPaint = await paintOf(field(page, "state-indeterminate"));
    expect(mixedPaint.background).toBe(lightPrimary);
    expect(mixedPaint.iconStroke).toBe(lightOnPrimary);
    expect(insetShadow(mixedPaint.boxShadow).spread).toBe(0);
    expect(mixedPaint.checkOffset).toBeCloseTo(1, 1);
    expect(mixedPaint.dashOffset).toBeCloseTo(0, 1);
    expect(mixedPaint.stateBackground).toBe(lightPrimary);

    const errorUncheckedPaint = await paintOf(
      field(page, "state-error-unchecked")
    );
    expect(errorUncheckedPaint.background).toBe("rgba(0, 0, 0, 0)");
    const errorOutline = insetShadow(errorUncheckedPaint.boxShadow);
    expect(errorOutline.spread).toBe(2);
    expect(await resolvedColor(page, errorOutline.color)).toBe(lightError);
    expect(errorUncheckedPaint.stateBackground).toBe(lightError);
    expect(errorUncheckedPaint.labelColor).toBe(lightOnSurface);

    const errorCheckedPaint = await paintOf(field(page, "state-error-checked"));
    expect(errorCheckedPaint.background).toBe(lightError);
    expect(errorCheckedPaint.iconStroke).toBe(lightOnError);
    expect(insetShadow(errorCheckedPaint.boxShadow).spread).toBe(0);
    expect(errorCheckedPaint.stateBackground).toBe(lightError);
    expect(errorCheckedPaint.checkOffset).toBeCloseTo(0, 1);

    const errorMixedPaint = await paintOf(
      field(page, "state-error-indeterminate")
    );
    expect(errorMixedPaint.background).toBe(lightError);
    expect(errorMixedPaint.iconStroke).toBe(lightOnError);
    expect(errorMixedPaint.dashOffset).toBeCloseTo(0, 1);
    expect(errorMixedPaint.checkOffset).toBeCloseTo(1, 1);
    expect(errorMixedPaint.stateBackground).toBe(lightError);

    await visit(page, framework, "?scheme=dark");
    const darkPrimary = await tokenColor(page, roles.checkedContainer);
    const darkOnPrimary = await tokenColor(page, roles.checkedIcon);
    const darkOnSurfaceVariant = await tokenColor(page, roles.uncheckedOutline);
    const darkError = await tokenColor(page, roles.errorContainer);
    const darkOnError = await tokenColor(page, roles.errorIcon);
    expect(darkPrimary).not.toBe(lightPrimary);
    expect(darkOnPrimary).not.toBe(lightOnPrimary);
    expect(darkOnSurfaceVariant).not.toBe(lightOnSurfaceVariant);
    expect(darkError).not.toBe(lightError);
    const darkChecked = await paintOf(field(page, "state-checked"));
    expect(darkChecked.background).toBe(darkPrimary);
    expect(darkChecked.iconStroke).toBe(darkOnPrimary);
    const darkUnchecked = await paintOf(field(page, "state-unchecked"));
    const darkOutline = insetShadow(darkUnchecked.boxShadow);
    expect(darkOutline.spread).toBe(2);
    expect(await resolvedColor(page, darkOutline.color)).toBe(
      darkOnSurfaceVariant
    );
    const darkErrorPaint = await paintOf(field(page, "state-error-checked"));
    expect(darkErrorPaint.background).toBe(darkError);
    expect(darkErrorPaint.iconStroke).toBe(darkOnError);

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const forced = await page.evaluate(() =>
      window.checkboxFixture.forcedColors()
    );
    expect(forced.failures).toEqual([]);
    expect(forced.pass).toBe(true);
    const forcedChecked = await field(page, "state-checked").evaluate(
      (element) => {
        const container = element.querySelector(
          '[data-ui-m3e="checkbox-container"]'
        );
        if (!(container instanceof HTMLElement)) {
          throw new TypeError("Missing container.");
        }
        return {
          background: getComputedStyle(container).backgroundColor,
          color: getComputedStyle(container).color,
        };
      }
    );
    expect(forcedChecked.background).toBe(
      await systemColor(page, "background-color", "Highlight")
    );
    expect(forcedChecked.color).toBe(
      await systemColor(page, "color", "HighlightText")
    );
    const forcedUnchecked = await field(page, "state-unchecked").evaluate(
      (element) => {
        const container = element.querySelector(
          '[data-ui-m3e="checkbox-container"]'
        );
        if (!(container instanceof HTMLElement)) {
          throw new TypeError("Missing container.");
        }
        return getComputedStyle(container).backgroundColor;
      }
    );
    expect(forcedUnchecked).toBe(
      await systemColor(page, "background-color", "ButtonFace")
    );
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} renders disabled treatments and ignores pointer and label activation`, async ({
    page,
  }) => {
    await visit(page, framework);
    const onSurface = await tokenColor(page, "on-surface");
    const surface = await tokenColor(page, "surface");
    const disabledContainer = await mixedTokenColor(
      page,
      "on-surface",
      pinnedCheckbox.disabledOpacity
    );

    const disabledChecked = field(page, "state-disabled-checked");
    const checkedPaint = await paintOf(disabledChecked);
    expect(checkedPaint.background).toBe(disabledContainer);
    expect(checkedPaint.containerColor).toBe(surface);
    expect(checkedPaint.iconStroke).toBe(surface);
    expect(insetShadow(checkedPaint.boxShadow).spread).toBe(0);
    expect(checkedPaint.labelColor).toBe(onSurface);
    expect(checkedPaint.checkOffset).toBeCloseTo(0, 1);

    const disabledMixed = field(page, "state-disabled-indeterminate");
    const mixedPaint = await paintOf(disabledMixed);
    expect(mixedPaint.background).toBe(disabledContainer);
    expect(mixedPaint.containerColor).toBe(surface);
    expect(mixedPaint.dashOffset).toBeCloseTo(0, 1);
    expect(mixedPaint.checkOffset).toBeCloseTo(1, 1);
    expect(insetShadow(mixedPaint.boxShadow).spread).toBe(0);

    const disabledUnchecked = field(page, "state-disabled-unchecked");
    const uncheckedPaint = await paintOf(disabledUnchecked);
    expect(uncheckedPaint.background).toBe("rgba(0, 0, 0, 0)");
    const disabledOutline = insetShadow(uncheckedPaint.boxShadow);
    expect(disabledOutline.spread).toBe(2);
    expect(await resolvedColor(page, disabledOutline.color)).toBe(
      await resolvedColor(page, disabledContainer)
    );
    expect(uncheckedPaint.containerColor).toBe("rgba(0, 0, 0, 0)");
    expect(uncheckedPaint.labelColor).toBe(onSurface);

    await page.evaluate(() => {
      document.documentElement.dataset.disabledChanges = "0";
      for (const element of document.querySelectorAll(
        '[data-checkbox-id^="state-disabled-"] [data-ui-m3e="checkbox-input"]'
      )) {
        element.addEventListener("change", () => {
          const current =
            document.documentElement.dataset.disabledChanges ?? "0";
          document.documentElement.dataset.disabledChanges = String(
            Number(current) + 1
          );
        });
      }
    });
    const disabledCases = [
      { checked: true, id: "state-disabled-checked", mixed: false },
      { checked: false, id: "state-disabled-unchecked", mixed: false },
      { checked: false, id: "state-disabled-indeterminate", mixed: true },
    ] as const;
    for (const item of disabledCases) {
      const root = field(page, item.id);
      const control = input(page, item.id);
      const box = await control.boundingBox();
      if (box === null) {
        throw new TypeError(`Missing ${item.id} bounds.`);
      }
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.up();
      const labelBox = await root
        .locator(marker("checkbox-label"))
        .boundingBox();
      if (labelBox === null) {
        throw new TypeError(`Missing ${item.id} label bounds.`);
      }
      await page.mouse.click(
        labelBox.x + labelBox.width / 2,
        labelBox.y + labelBox.height / 2
      );
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expectPaint(root, { stateOpacity: 0 });
      const checkedNow = await control.evaluate(
        (element) => element instanceof HTMLInputElement && element.checked
      );
      expect(checkedNow).toBe(item.checked);
      expect(await isIndeterminate(control)).toBe(item.mixed);
      await expect(control).toBeDisabled();
    }
    expect(
      await page
        .locator("html")
        .evaluate((element) => element.dataset.disabledChanges)
    ).toBe("0");
  });

  test(`${framework} shows hover, keyboard focus, pressed and error interaction states`, async ({
    page,
  }) => {
    await visit(page, framework);
    const onSurface = await tokenColor(page, "on-surface");
    const onSurfaceVariant = await tokenColor(page, "on-surface-variant");
    const primary = await tokenColor(page, "primary");
    const secondary = await tokenColor(page, "secondary");
    const error = await tokenColor(page, "error");

    const unchecked = field(page, "state-unchecked");
    const uncheckedInput = input(page, "state-unchecked");
    await uncheckedInput.hover();
    await expectPaint(unchecked, {
      stateBackground: onSurface,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    const hovered = await paintOf(unchecked);
    expect(hovered.background).toBe("rgba(0, 0, 0, 0)");
    const hoverOutline = insetShadow(hovered.boxShadow);
    expect(hoverOutline.spread).toBe(2);
    await expect
      .poll(async () => await resolvedColor(page, hoverOutline.color))
      .toBe(onSurface);
    await page.mouse.move(0, 0);
    await expectPaint(unchecked, {
      background: "rgba(0, 0, 0, 0)",
      stateOpacity: 0,
    });
    await expect
      .poll(async () => {
        const paint = await paintOf(unchecked);
        return await resolvedColor(page, insetShadow(paint.boxShadow).color);
      })
      .toBe(onSurfaceVariant);

    const checked = field(page, "state-checked");
    await input(page, "state-checked").hover();
    await expectPaint(checked, {
      background: primary,
      stateBackground: primary,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    await page.mouse.move(0, 0);

    const errorUnchecked = field(page, "state-error-unchecked");
    await input(page, "state-error-unchecked").hover();
    await expectPaint(errorUnchecked, {
      stateBackground: error,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    await expect
      .poll(async () => {
        const paint = await paintOf(errorUnchecked);
        return await resolvedColor(page, insetShadow(paint.boxShadow).color);
      })
      .toBe(error);
    await page.mouse.move(0, 0);

    const errorChecked = field(page, "state-error-checked");
    await input(page, "state-error-checked").hover();
    await expectPaint(errorChecked, {
      background: error,
      stateBackground: error,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    const errorCheckedPaint = await paintOf(errorChecked);
    expect(errorCheckedPaint.iconStroke).toBe(
      await tokenColor(page, "on-error")
    );
    await page.mouse.move(0, 0);

    await focusCheckboxByKeyboard(page, "state-unchecked");
    await expect(uncheckedInput).toBeFocused();
    expect(
      await uncheckedInput.evaluate((element) =>
        element.matches(":focus-visible")
      )
    ).toBe(true);
    await expectPaint(unchecked, {
      stateBackground: onSurface,
      stateOpacity: pinnedStateLayerOpacity.focus,
    });
    const focusRing = await unchecked.evaluate((element) => {
      const stateLayer = element.querySelector(
        '[data-ui-m3e="checkbox-state-layer"]'
      );
      if (!(stateLayer instanceof HTMLElement)) {
        throw new TypeError("Missing state layer.");
      }
      const pseudo = getComputedStyle(stateLayer, "::after");
      return {
        borderColor: pseudo.borderTopColor,
        borderRadius: Number.parseFloat(pseudo.borderTopLeftRadius),
        borderStyle: pseudo.borderTopStyle,
        borderWidth: Number.parseFloat(pseudo.borderTopWidth),
        content: pseudo.content,
        height: Number.parseFloat(pseudo.height),
        left: Number.parseFloat(pseudo.left),
        top: Number.parseFloat(pseudo.top),
        width: Number.parseFloat(pseudo.width),
      };
    });
    expect(focusRing.content).not.toBe("none");
    expect(focusRing.borderStyle).toBe("solid");
    expectNear(focusRing.borderWidth, pinnedCheckbox.focusThickness);
    expect(focusRing.borderColor).toBe(secondary);
    expectNear(
      focusRing.borderRadius,
      pinnedCheckbox.stateLayerSize / 2 +
        pinnedCheckbox.focusGap +
        pinnedCheckbox.focusThickness
    );
    expectNear(focusRing.width, 50);
    expectNear(focusRing.height, 50);
    expectNear(focusRing.left, -5);
    expectNear(focusRing.top, -5);
    await expectVisibleRing(page, unchecked, secondary);

    await focusCheckboxByKeyboard(page, "state-checked");
    await expect(input(page, "state-checked")).toBeFocused();
    await expectPaint(field(page, "state-checked"), {
      stateBackground: primary,
      stateOpacity: pinnedStateLayerOpacity.focus,
    });
    await expectVisibleRing(page, field(page, "state-checked"), secondary);

    await focusCheckboxByKeyboard(page, "state-error-unchecked");
    await expect(input(page, "state-error-unchecked")).toBeFocused();
    await expectPaint(errorUnchecked, {
      stateBackground: error,
      stateOpacity: pinnedStateLayerOpacity.focus,
    });
    const errorFocus = await errorUnchecked.evaluate((element) => {
      const stateLayer = element.querySelector(
        '[data-ui-m3e="checkbox-state-layer"]'
      );
      if (!(stateLayer instanceof HTMLElement)) {
        throw new TypeError("Missing state layer.");
      }
      return {
        background: getComputedStyle(stateLayer, "::before").backgroundColor,
        color: getComputedStyle(stateLayer, "::after").borderTopColor,
      };
    });
    expect(errorFocus.background).toBe(error);
    expect(errorFocus.color).toBe(secondary);
    await expectVisibleRing(page, errorUnchecked, secondary);

    const motionToggle = field(page, "motion-toggle");
    const toggleBox = await input(page, "motion-toggle").boundingBox();
    if (toggleBox === null) {
      throw new TypeError("Missing motion toggle bounds.");
    }
    await page.mouse.move(
      toggleBox.x + toggleBox.width / 2,
      toggleBox.y + toggleBox.height / 2
    );
    await page.mouse.down();
    await expectPaint(motionToggle, {
      stateBackground: onSurface,
      stateOpacity: pinnedStateLayerOpacity.pressed,
    });
    const pressed = await paintOf(motionToggle);
    expect(pressed.background).toBe("rgba(0, 0, 0, 0)");
    await page.mouse.up();
    await expect(input(page, "motion-toggle")).toBeChecked();
    await page.mouse.move(0, 0);
    await expectPaint(motionToggle, { stateOpacity: 0 });

    await visit(page, framework, "?scheme=dark");
    const darkSecondary = await tokenColor(page, "secondary");
    await focusCheckboxByKeyboard(page, "state-unchecked");
    await expectVisibleRing(
      page,
      field(page, "state-unchecked"),
      darkSecondary
    );
    await focusCheckboxByKeyboard(page, "state-checked");
    await expectVisibleRing(page, field(page, "state-checked"), darkSecondary);
    await focusCheckboxByKeyboard(page, "state-error-unchecked");
    await expectVisibleRing(
      page,
      field(page, "state-error-unchecked"),
      darkSecondary
    );

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const highlight = await systemColor(page, "background-color", "Highlight");
    await focusCheckboxByKeyboard(page, "state-unchecked");
    // Forced-colors systems own the palette; Firefox's Highlight on Canvas is 2.94:1.
    await expectVisibleRing(
      page,
      field(page, "state-unchecked"),
      highlight,
      2.5
    );
    await focusCheckboxByKeyboard(page, "state-error-unchecked");
    await expectVisibleRing(
      page,
      field(page, "state-error-unchecked"),
      highlight,
      2.5
    );
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} toggles with keyboard, submits and resets form values`, async ({
    page,
  }) => {
    await visit(page, framework);
    const order = await tabOrder(page, 8);
    expect(order[0]).toBe("state-unchecked");
    expect(order[1]).toBe("state-checked");
    expect(order[2]).toBe("state-indeterminate");
    expect(order.slice(0, 8)).not.toContain("state-disabled-checked");
    expect(order.slice(0, 8)).not.toContain("state-disabled-unchecked");
    expect(order.slice(0, 8)).not.toContain("state-disabled-indeterminate");

    await focusCheckboxByKeyboard(page, "state-unchecked");
    const first = input(page, "state-unchecked");
    await page.keyboard.press("Space");
    await expect(first).toBeChecked();
    await page.keyboard.press("Space");
    await expect(first).not.toBeChecked();

    const form = page.locator(`#${formId}`);
    const output = page.locator(`#${formOutputId}`);
    const newsletter = input(page, "form-newsletter");
    const terms = input(page, "form-terms");
    const updates = input(page, "form-updates");
    const legacy = input(page, "form-legacy");
    await expect(newsletter).toBeChecked();
    await expect(terms).not.toBeChecked();
    const valueMissing = await terms.evaluate((element) =>
      element instanceof HTMLInputElement
        ? element.validity.valueMissing
        : false
    );
    expect(valueMissing).toBe(true);
    const formIsValid = await form.evaluate((element) =>
      element instanceof HTMLFormElement ? element.checkValidity() : false
    );
    expect(formIsValid).toBe(false);
    await page.getByRole("button", { name: "Submit choices" }).click();
    await expect(output).toHaveText("");
    await expect(legacy).toBeDisabled();
    await expect(legacy).toBeChecked();

    await field(page, "form-terms").locator(marker("checkbox-label")).click();
    await expect(terms).toBeChecked();
    await field(page, "form-updates").locator(marker("checkbox-label")).click();
    await expect(updates).toBeChecked();
    expect(await isIndeterminate(updates)).toBe(false);
    await field(page, "form-newsletter")
      .locator(marker("checkbox-label"))
      .click();
    await expect(newsletter).not.toBeChecked();
    await page.getByRole("button", { name: "Submit choices" }).click();
    await expect(output).toHaveText(
      JSON.stringify([
        ["terms", "accepted"],
        ["updates", "all"],
      ])
    );

    await page.getByRole("button", { name: "Reset choices" }).click();
    await expect(output).toHaveText("");
    await expect(newsletter).toBeChecked();
    await expect(terms).not.toBeChecked();
    await expect(updates).not.toBeChecked();
    expect(await isIndeterminate(updates)).toBe(true);
    const primary = await tokenColor(page, "primary");
    await expectPaint(field(page, "form-updates"), {
      background: primary,
      checkOffset: 1,
      dashOffset: 0,
    });
    await expect(legacy).toBeChecked();
    expect(await formDataEntries(form)).toEqual([["newsletter", "weekly"]]);
    await page.getByRole("button", { name: "Submit choices" }).click();
    await expect(output).toHaveText("");
  });

  test(`${framework} maintains parent-child group states and indeterminate updates`, async ({
    page,
  }) => {
    await visit(page, framework);
    const primary = await tokenColor(page, "primary");
    const parent = input(page, "group-all-extras");
    const children = [
      "group-pickles",
      "group-tomato",
      "group-lettuce",
      "group-cheese",
    ] as const;
    expect(await isIndeterminate(parent)).toBe(true);
    await expect(parent).not.toBeChecked();
    const parentPaint = await paintOf(field(page, "group-all-extras"));
    expect(parentPaint.background).toBe(primary);
    expect(parentPaint.dashOffset).toBeCloseTo(0, 1);
    expect(parentPaint.checkOffset).toBeCloseTo(1, 1);
    await expect(input(page, "group-pickles")).toBeChecked();
    for (const id of children.slice(1)) {
      await expect(input(page, id)).not.toBeChecked();
    }

    await field(page, "group-all-extras")
      .locator(marker("checkbox-label"))
      .click();
    await expect(parent).toBeChecked();
    expect(await isIndeterminate(parent)).toBe(false);
    for (const id of children) {
      await expect(input(page, id)).toBeChecked();
    }
    await expectPaint(field(page, "group-all-extras"), {
      checkOffset: 0,
      dashOffset: 1,
    });

    await parent.click();
    await expect(parent).not.toBeChecked();
    for (const id of children) {
      await expect(input(page, id)).not.toBeChecked();
    }
    await expectPaint(field(page, "group-all-extras"), {
      background: "rgba(0, 0, 0, 0)",
      dashOffset: 1,
    });

    await input(page, "group-pickles").click();
    expect(await isIndeterminate(parent)).toBe(true);
    await expectPaint(field(page, "group-all-extras"), {
      background: primary,
      dashOffset: 0,
    });
    await input(page, "group-tomato").click();
    expect(await isIndeterminate(parent)).toBe(true);
    await input(page, "group-lettuce").click();
    expect(await isIndeterminate(parent)).toBe(true);
    await input(page, "group-cheese").click();
    await expect(parent).toBeChecked();
    expect(await isIndeterminate(parent)).toBe(false);
    await expectPaint(field(page, "group-all-extras"), {
      checkOffset: 0,
      dashOffset: 1,
    });
    await input(page, "group-tomato").click();
    expect(await isIndeterminate(parent)).toBe(true);
    await expect(parent).not.toBeChecked();

    const appearanceParent = input(page, "group-all-appearance");
    await expect(appearanceParent).toBeChecked();
    expect(await isIndeterminate(appearanceParent)).toBe(false);
    await input(page, "group-dark-mode").click();
    expect(await isIndeterminate(appearanceParent)).toBe(true);
    await expect(appearanceParent).not.toBeChecked();
    await input(page, "group-large-text").click();
    expect(await isIndeterminate(appearanceParent)).toBe(false);
    await expect(appearanceParent).not.toBeChecked();
    await input(page, "group-dark-mode").click();
    expect(await isIndeterminate(appearanceParent)).toBe(true);
    await input(page, "group-large-text").click();
    await expect(appearanceParent).toBeChecked();
    expect(await isIndeterminate(appearanceParent)).toBe(false);
  });

  test(`${framework} animates check draw and color fade and honors reduced motion regions`, async ({
    page,
  }) => {
    await visit(page, framework);
    const checked = field(page, "motion-checked");
    const checkedContainer = checked.locator(marker("checkbox-container"));
    const checkedCheck = checked.locator('[data-checkbox-glyph="check"]');
    const checkedDash = checked.locator('[data-checkbox-glyph="dash"]');
    await expectEveryDuration(
      checkedContainer,
      pinnedCheckboxMotion.checkedColorMs
    );
    await expectEveryDuration(checkedCheck, pinnedCheckboxMotion.checkDrawMs);
    expect(parseDurations(await delayOf(checkedCheck))).toEqual([0]);
    await expectEveryDuration(checkedDash, 0);
    expect(parseDurations(await delayOf(checkedDash))).toEqual([0]);

    const toggle = field(page, "motion-toggle");
    const toggleInput = input(page, "motion-toggle");
    const toggleContainer = toggle.locator(marker("checkbox-container"));
    const toggleState = toggle.locator(marker("checkbox-state-layer"));
    const toggleCheck = toggle.locator('[data-checkbox-glyph="check"]');
    await expectEveryDuration(
      toggleContainer,
      pinnedCheckboxMotion.uncheckColorMs
    );
    await expectEveryDuration(toggleCheck, 0);
    expect(parseDurations(await delayOf(toggleCheck))).toEqual([
      pinnedCheckboxMotion.uncheckDelayMs,
    ]);
    const stateDurations = parseDurations(
      await pseudoDurationOf(toggleState, "::before")
    );
    expect(
      Math.abs((stateDurations[0] ?? 0) - pinnedCheckboxMotion.stateLayerFadeMs)
    ).toBeLessThanOrEqual(1);

    const mixed = field(page, "motion-indeterminate");
    await expectEveryDuration(
      mixed.locator('[data-checkbox-glyph="dash"]'),
      pinnedCheckboxMotion.checkDrawMs
    );

    const indetToChecked = await inspectGlyphSwap(
      page,
      "group-all-extras",
      "group-all-extras"
    );
    expect(parseDurations(indetToChecked.dashDelay)).toEqual([0]);
    expect(parseDurations(indetToChecked.dashDuration)).toEqual([0]);
    expect(indetToChecked.dashOffset).toBeCloseTo(1, 1);
    expect(parseDurations(indetToChecked.checkDelay)).toEqual([0]);
    expect(
      Math.abs(
        (parseDurations(indetToChecked.checkDuration)[0] ?? 0) -
          pinnedCheckboxMotion.checkDrawMs
      )
    ).toBeLessThanOrEqual(1);
    expect(indetToChecked.checkOffset).toBeGreaterThan(0);
    expect(indetToChecked.checkOffset).toBeLessThan(1);

    const checkedToIndet = await inspectGlyphSwap(
      page,
      "group-all-appearance",
      "group-dark-mode"
    );
    expect(parseDurations(checkedToIndet.checkDelay)).toEqual([0]);
    expect(parseDurations(checkedToIndet.checkDuration)).toEqual([0]);
    expect(checkedToIndet.checkOffset).toBeCloseTo(1, 1);
    expect(parseDurations(checkedToIndet.dashDelay)).toEqual([0]);
    expect(
      Math.abs(
        (parseDurations(checkedToIndet.dashDuration)[0] ?? 0) -
          pinnedCheckboxMotion.checkDrawMs
      )
    ).toBeLessThanOrEqual(1);
    expect(checkedToIndet.dashOffset).toBeGreaterThan(0);
    expect(checkedToIndet.dashOffset).toBeLessThan(1);

    const checkedTransition = await page.evaluate(() => {
      const root = document.querySelector('[data-checkbox-id="motion-toggle"]');
      if (!(root instanceof HTMLElement)) {
        throw new TypeError("Missing motion toggle.");
      }
      const checkboxInput = root.querySelector(
        '[data-ui-m3e="checkbox-input"]'
      );
      const container = root.querySelector(
        '[data-ui-m3e="checkbox-container"]'
      );
      const check = root.querySelector('[data-checkbox-glyph="check"]');
      if (
        !(checkboxInput instanceof HTMLInputElement) ||
        !(container instanceof HTMLElement) ||
        !(check instanceof SVGPathElement)
      ) {
        throw new TypeError("Missing motion parts.");
      }
      const before = getComputedStyle(container).backgroundColor;
      checkboxInput.click();
      container.getBoundingClientRect();
      const animations = root
        .getAnimations({ subtree: true })
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition
        );
      const entries = animations.map((animation) => {
        const timing = animation.effect?.getComputedTiming();
        return {
          animation,
          duration: typeof timing?.duration === "number" ? timing.duration : 0,
          property: animation.transitionProperty,
        };
      });
      for (const entry of entries) {
        entry.animation.pause();
        entry.animation.currentTime = entry.duration * 0.1;
      }
      const result = {
        background: getComputedStyle(container).backgroundColor,
        before,
        checkOffset: Number.parseFloat(
          getComputedStyle(check).strokeDashoffset
        ),
        durations: Object.fromEntries(
          entries.map((entry) => [entry.property, entry.duration])
        ),
        properties: entries.map((entry) => entry.property),
      };
      for (const entry of entries) {
        entry.animation.finish();
      }
      return result;
    });
    expect(checkedTransition.properties).toEqual(
      expect.arrayContaining([
        "background-color",
        "box-shadow",
        "color",
        "stroke-dashoffset",
      ])
    );
    expect(checkedTransition.durations["background-color"]).toBeCloseTo(
      pinnedCheckboxMotion.checkedColorMs,
      0
    );
    expect(checkedTransition.durations["stroke-dashoffset"]).toBeCloseTo(
      pinnedCheckboxMotion.checkDrawMs,
      0
    );
    expect(checkedTransition.background).not.toBe(checkedTransition.before);
    expect(checkedTransition.checkOffset).toBeGreaterThan(0);
    expect(checkedTransition.checkOffset).toBeLessThan(1);
    await expect(toggleInput).toBeChecked();

    const uncheckTransition = await page.evaluate(() => {
      const root = document.querySelector('[data-checkbox-id="motion-toggle"]');
      if (!(root instanceof HTMLElement)) {
        throw new TypeError("Missing motion toggle.");
      }
      const checkboxInput = root.querySelector(
        '[data-ui-m3e="checkbox-input"]'
      );
      const container = root.querySelector(
        '[data-ui-m3e="checkbox-container"]'
      );
      const check = root.querySelector('[data-checkbox-glyph="check"]');
      if (
        !(checkboxInput instanceof HTMLInputElement) ||
        !(container instanceof HTMLElement) ||
        !(check instanceof SVGPathElement)
      ) {
        throw new TypeError("Missing motion parts.");
      }
      checkboxInput.click();
      container.getBoundingClientRect();
      const animations = root
        .getAnimations({ subtree: true })
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.playState !== "finished"
        );
      const result = {
        checkDelay: getComputedStyle(check).transitionDelay,
        checkDuration: getComputedStyle(check).transitionDuration,
        containerDurations: animations
          .filter((animation) => {
            const { effect } = animation;
            return (
              effect instanceof KeyframeEffect && effect.target === container
            );
          })
          .map((animation) => {
            const timing = animation.effect?.getComputedTiming();
            return typeof timing?.duration === "number" ? timing.duration : 0;
          }),
        properties: animations.map((animation) => animation.transitionProperty),
      };
      const checkTransition = animations.find(
        (animation) =>
          animation.transitionProperty === "stroke-dashoffset" &&
          animation.effect instanceof KeyframeEffect &&
          animation.effect.target === check
      );
      let checkOffsetDuringDelay = Number.parseFloat(
        getComputedStyle(check).strokeDashoffset
      );
      if (checkTransition !== undefined) {
        checkTransition.pause();
        checkTransition.currentTime = 50;
        checkOffsetDuringDelay = Number.parseFloat(
          getComputedStyle(check).strokeDashoffset
        );
      }
      for (const animation of animations) {
        animation.finish();
      }
      return {
        ...result,
        checkOffsetAfter: Number.parseFloat(
          getComputedStyle(check).strokeDashoffset
        ),
        checkOffsetDuringDelay,
      };
    });
    expect(uncheckTransition.properties).toEqual(
      expect.arrayContaining(["background-color", "box-shadow", "color"])
    );
    for (const duration of uncheckTransition.containerDurations) {
      expect(
        Math.abs(duration - pinnedCheckboxMotion.uncheckColorMs)
      ).toBeLessThanOrEqual(1);
    }
    expect(parseDurations(uncheckTransition.checkDuration)).toEqual([0]);
    expect(parseDurations(uncheckTransition.checkDelay)).toEqual([
      pinnedCheckboxMotion.uncheckDelayMs,
    ]);
    expect(uncheckTransition.checkOffsetDuringDelay).toBeCloseTo(0, 1);
    expect(uncheckTransition.checkOffsetAfter).toBeCloseTo(1, 1);
    await expect(toggleInput).not.toBeChecked();

    await page.mouse.move(0, 0);
    const hoverBox = await input(page, "state-unchecked").boundingBox();
    if (hoverBox === null) {
      throw new TypeError("Missing hover bounds.");
    }
    await page.mouse.move(
      hoverBox.x + hoverBox.width / 2,
      hoverBox.y + hoverBox.height / 2
    );
    const hoverFade = await field(page, "state-unchecked").evaluate((root) => {
      const stateLayer = root.querySelector(
        '[data-ui-m3e="checkbox-state-layer"]'
      );
      if (!(stateLayer instanceof HTMLElement)) {
        throw new TypeError("Missing hover state layer.");
      }
      const opacity = root
        .getAnimations({ subtree: true })
        .find(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === "opacity"
        );
      if (opacity === undefined) {
        throw new TypeError("Missing hover opacity transition.");
      }
      const timing = opacity.effect?.getComputedTiming();
      const duration =
        typeof timing?.duration === "number" ? timing.duration : 0;
      opacity.pause();
      opacity.currentTime = duration * 0.25;
      const result = {
        duration,
        midOpacity: Number(getComputedStyle(stateLayer, "::before").opacity),
      };
      opacity.finish();
      return {
        ...result,
        finalOpacity: Number(getComputedStyle(stateLayer, "::before").opacity),
      };
    });
    expect(
      Math.abs(hoverFade.duration - pinnedCheckboxMotion.stateLayerFadeMs)
    ).toBeLessThanOrEqual(1);
    expect(hoverFade.midOpacity).toBeGreaterThan(0);
    expect(hoverFade.midOpacity).toBeLessThan(pinnedStateLayerOpacity.hover);
    expect(hoverFade.finalOpacity).toBeCloseTo(
      pinnedStateLayerOpacity.hover,
      2
    );
    await page.mouse.move(0, 0);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework);
    const reducedChecked = field(page, "motion-checked");
    await expectEveryDuration(
      reducedChecked.locator(marker("checkbox-container")),
      0
    );
    await expectEveryDuration(
      reducedChecked.locator('[data-checkbox-glyph="check"]'),
      0
    );
    const reducedToggle = field(page, "motion-toggle");
    await expectEveryDuration(
      reducedToggle.locator(marker("checkbox-container")),
      0
    );
    await expectEveryDuration(
      reducedToggle.locator('[data-checkbox-glyph="check"]'),
      0
    );
    const reducedStateDurations = parseDurations(
      await pseudoDurationOf(
        reducedToggle.locator(marker("checkbox-state-layer")),
        "::before"
      )
    );
    expect(reducedStateDurations[0]).toBeCloseTo(
      pinnedCheckboxMotion.stateLayerFadeMs,
      0
    );
    const reducedActive = await page.evaluate(() => {
      const root = document.querySelector('[data-checkbox-id="motion-toggle"]');
      if (!(root instanceof HTMLElement)) {
        throw new TypeError("Missing reduced toggle.");
      }
      const checkboxInput = root.querySelector(
        '[data-ui-m3e="checkbox-input"]'
      );
      const check = root.querySelector('[data-checkbox-glyph="check"]');
      if (
        !(checkboxInput instanceof HTMLInputElement) ||
        !(check instanceof SVGPathElement)
      ) {
        throw new TypeError("Missing reduced parts.");
      }
      checkboxInput.click();
      return {
        checked: checkboxInput.checked,
        checkOffset: Number.parseFloat(
          getComputedStyle(check).strokeDashoffset
        ),
        properties: root
          .getAnimations({ subtree: true })
          .map((animation) =>
            animation instanceof CSSTransition
              ? animation.transitionProperty
              : "other"
          ),
      };
    });
    expect(reducedActive.checked).toBe(true);
    expect(reducedActive.checkOffset).toBeCloseTo(0, 1);
    expect(reducedActive.properties).not.toContain("stroke-dashoffset");
    expect(reducedActive.properties).not.toContain("background-color");
    const gate = await page.evaluate(
      async () => await window.checkboxFixture.reducedMotion()
    );
    expect(gate.failures).toEqual([]);
    expect(gate.pass).toBe(true);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, framework, "?motion=reduced");
    await expectEveryDuration(
      field(page, "motion-checked").locator(marker("checkbox-container")),
      0
    );
    await expectEveryDuration(
      field(page, "motion-checked").locator('[data-checkbox-glyph="check"]'),
      0
    );
    const explicitReducedDurations = parseDurations(
      await pseudoDurationOf(
        field(page, "motion-checked").locator(marker("checkbox-state-layer")),
        "::before"
      )
    );
    expect(explicitReducedDurations[0]).toBeCloseTo(
      pinnedCheckboxMotion.stateLayerFadeMs,
      0
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework, "?motion=full");
    await expectEveryDuration(
      field(page, "motion-checked").locator(marker("checkbox-container")),
      pinnedCheckboxMotion.checkedColorMs
    );
    await expectEveryDuration(
      field(page, "motion-checked").locator('[data-checkbox-glyph="check"]'),
      pinnedCheckboxMotion.checkDrawMs
    );
    const explicitFullDurations = parseDurations(
      await pseudoDurationOf(
        field(page, "motion-checked").locator(marker("checkbox-state-layer")),
        "::before"
      )
    );
    expect(explicitFullDurations[0]).toBeCloseTo(
      pinnedCheckboxMotion.stateLayerFadeMs,
      0
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test(`${framework} mirrors RTL and lays out adaptive panes and density`, async ({
    page,
  }) => {
    await visit(page, framework);
    const compactPane = page.locator('[data-checkbox-pane="compact"]');
    const expandedPane = page.locator('[data-checkbox-pane="expanded"]');
    const compactBox = await compactPane.boundingBox();
    const expandedBox = await expandedPane.boundingBox();
    if (compactBox === null || expandedBox === null) {
      throw new TypeError("Missing adaptive panes.");
    }
    expectNear(compactBox.width, 360, 1);
    expectNear(expandedBox.width, 640, 1);
    const longField = field(page, "compact-long");
    const longGeometry = await assertCheckboxGeometry(longField);
    expect(longGeometry.label.height).toBeGreaterThan(24);
    const compactRight = compactBox.x + compactBox.width;
    const compactLeft = compactBox.x;
    expect(longGeometry.control.right).toBeLessThanOrEqual(compactRight + 0.75);
    expect(longGeometry.label.right).toBeLessThanOrEqual(compactRight + 0.75);
    expect(longGeometry.control.left).toBeGreaterThanOrEqual(
      compactLeft - 0.75
    );
    for (const specimen of [...compactSpecimens, ...expandedSpecimens]) {
      await assertCheckboxGeometry(field(page, specimen.id));
    }
    const paneContent = await compactPane.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        left: rect.left + Number.parseFloat(style.paddingLeft),
        right: rect.right - Number.parseFloat(style.paddingRight),
      };
    });
    expect(longGeometry.control.left).toBeGreaterThanOrEqual(
      paneContent.left - 0.75
    );
    expect(longGeometry.label.right).toBeLessThanOrEqual(
      paneContent.right + 0.75
    );

    const densityGeometries = [];
    for (const level of densityLevels) {
      const specimen = densitySpecimen(level);
      const wrapper = page.locator(
        `[data-checkbox-density] [data-ui-m3e-density="${level}"]`
      );
      await expect(wrapper).toHaveCount(1);
      densityGeometries.push(
        await assertCheckboxGeometry(field(page, specimen.id))
      );
    }
    const [firstDensity] = densityGeometries;
    for (const geometry of densityGeometries) {
      expectNear(geometry.input.width, firstDensity?.input.width);
      expectNear(geometry.container.width, firstDensity?.container.width);
      expectNear(geometry.stateLayer.width, firstDensity?.stateLayer.width);
    }

    await visit(page, framework, "?dir=rtl");
    const rtl = await page.evaluate(() => window.checkboxFixture.rtl());
    expect(rtl.failures).toEqual([]);
    expect(rtl.pass).toBe(true);
    const direction = await page.evaluate(
      () => getComputedStyle(document.documentElement).direction
    );
    expect(direction).toBe("rtl");
    const rtlField = field(page, "state-unchecked");
    const rtlGeometry = await geometryOf(rtlField);
    expect(rtlGeometry.label.right).toBeLessThanOrEqual(
      rtlGeometry.control.left + 0.75
    );
    await rtlField.locator(marker("checkbox-label")).click();
    await expect(input(page, "state-unchecked")).toBeChecked();
  });

  test(`${framework} hydrates equivalent markup and passes accessibility and touch target gates`, async ({
    page,
  }) => {
    await visit(page, framework);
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
      const bridge = window.checkboxFixture;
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
    for (const specimen of allSpecimens) {
      const geometry = await geometryOf(field(page, specimen.id));
      expect(geometry.input.width).toBeGreaterThanOrEqual(48);
      expect(geometry.input.height).toBeGreaterThanOrEqual(48);
      expectNear(geometry.input.width, geometry.input.height);
    }
  });
}

test("Checkbox Web custom element fills a bare host and participates in forms", async ({
  page,
}) => {
  await visit(page, "web");
  await expect(page.locator("ui-m3e-checkbox")).toHaveCount(
    allSpecimens.length
  );
  await page.evaluate(() => {
    const form = document.createElement("form");
    form.id = "bare-checkbox-form";
    const host = (
      label: string,
      name: string,
      value: string,
      attrs: readonly string[]
    ) => {
      const element = document.createElement("ui-m3e-checkbox");
      element.setAttribute("label", label);
      element.setAttribute("name", name);
      element.setAttribute("value", value);
      for (const attribute of attrs) {
        element.setAttribute(attribute, "");
      }
      form.append(element);
      return element;
    };
    host("Bare checkbox", "bare", "yes", ["checked"]);
    host("Bare mixed", "mixed", "partial", ["indeterminate"]);
    host("Bare disabled", "blocked", "no", ["checked", "disabled"]);
    document.body.append(form);
  });
  const form = page.locator("#bare-checkbox-form");
  const bare = form.getByRole("checkbox", { name: "Bare checkbox" });
  const mixed = form.getByRole("checkbox", { name: "Bare mixed" });
  const blocked = form.getByRole("checkbox", { name: "Bare disabled" });
  await expect(bare).toBeChecked();
  await expect(mixed).not.toBeChecked();
  expect(await isIndeterminate(mixed)).toBe(true);
  const mixedPaint = await paintOf(form.locator('[data-checkbox-id="mixed"]'));
  expect(mixedPaint.dashOffset).toBeCloseTo(0, 1);
  expect(mixedPaint.checkOffset).toBeCloseTo(1, 1);
  expect(mixedPaint.background).toBe(await tokenColor(page, "primary"));
  await expect(blocked).toBeDisabled();
  expect(await formDataEntries(form)).toEqual([["bare", "yes"]]);

  await form
    .locator('[data-checkbox-id="bare"] [data-ui-m3e="checkbox-label"]')
    .click();
  await expect(bare).not.toBeChecked();
  expect(await formDataEntries(form)).toEqual([]);
  await form
    .locator('[data-checkbox-id="bare"] [data-ui-m3e="checkbox-label"]')
    .click();
  await expect(bare).toBeChecked();

  await mixed.click();
  await expect(mixed).toBeChecked();
  expect(await isIndeterminate(mixed)).toBe(false);
  expect(await formDataEntries(form)).toEqual([
    ["bare", "yes"],
    ["mixed", "partial"],
  ]);

  const blockedBox = await blocked.boundingBox();
  if (blockedBox === null) {
    throw new TypeError("Missing disabled bare checkbox bounds.");
  }
  await page.mouse.click(
    blockedBox.x + blockedBox.width / 2,
    blockedBox.y + blockedBox.height / 2
  );
  await expect(blocked).toBeChecked();

  await form.evaluate((element) => {
    if (element instanceof HTMLFormElement) {
      element.reset();
    }
  });
  await expect(bare).toBeChecked();
  await expect(mixed).not.toBeChecked();
  expect(await isIndeterminate(mixed)).toBe(true);
  await expectPaint(form.locator('[data-checkbox-id="mixed"]'), {
    dashOffset: 0,
  });
  expect(await formDataEntries(form)).toEqual([["bare", "yes"]]);
});
