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
  fixtureSections,
  groupSizeMetrics,
  pinnedConnectedSmall,
  pinnedStandardSmall,
} from "./shared.js";

const fixtureRoot = "[data-button-group-fixture]";

const visit = async (
  page: Page,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(`/cases/button-group/${framework}${query}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator(fixtureRoot)).toHaveAttribute("data-ready", "");
};

const group = (page: Page, id: string): Locator =>
  page.locator(`[data-group-id="${id}"]`);

const buttons = (root: Locator): Locator => root.locator(":scope > button");

const surfaces = (root: Locator): Locator =>
  root.locator(
    '[data-ui-m3e="button-surface"], [data-ui-m3e="icon-button-surface"]'
  );

const surfaceFill = async (button: Locator): Promise<string> =>
  await button
    .locator(
      '[data-ui-m3e="button-surface"], [data-ui-m3e="icon-button-surface"]'
    )
    .evaluate((element) => getComputedStyle(element).backgroundColor);

const expectFill = async (button: Locator, expected: string): Promise<void> => {
  await expect.poll(async () => await surfaceFill(button)).toBe(expected);
};

interface GlyphPaint {
  readonly buttonColor: string;
  readonly fill: string;
  readonly surfaceColor: string;
  readonly wrapperColor: string;
}

const glyphPaint = async (button: Locator): Promise<GlyphPaint> =>
  await button.evaluate((element) => {
    const surface = element.querySelector(
      '[data-ui-m3e="button-surface"], [data-ui-m3e="icon-button-surface"]'
    );
    const wrapper = element.querySelector(
      '[data-ui-m3e="button-leading-icon"], [data-ui-m3e="icon-button-icon"]'
    );
    if (
      !(surface instanceof HTMLElement) ||
      !(wrapper instanceof HTMLElement)
    ) {
      throw new TypeError("Missing Button Group glyph wrapper.");
    }
    const path = wrapper.querySelector("svg path");
    if (!(path instanceof SVGPathElement)) {
      throw new TypeError("Missing Button Group glyph path.");
    }
    return {
      buttonColor: getComputedStyle(element).color,
      fill: getComputedStyle(path).fill,
      surfaceColor: getComputedStyle(surface).color,
      wrapperColor: getComputedStyle(wrapper).color,
    };
  });

const expectGlyphFill = async (
  button: Locator,
  matchButton = true
): Promise<GlyphPaint> => {
  const paint = await glyphPaint(button);
  expect(paint.wrapperColor).toBe(paint.surfaceColor);
  expect(paint.fill).toBe(paint.wrapperColor);
  if (matchButton) {
    expect(paint.buttonColor).toBe(paint.surfaceColor);
  }
  return paint;
};

const systemColor = async (page: Page, keyword: string): Promise<string> =>
  await page.evaluate((value) => {
    const probe = document.createElement("span");
    probe.style.forcedColorAdjust = "none";
    probe.style.color = value;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, keyword);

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

interface BoxRect {
  readonly bottom: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly width: number;
}

const rectsOf = async (locator: Locator): Promise<BoxRect[]> =>
  await locator.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        bottom: rect.bottom,
        height: rect.height,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        width: rect.width,
      };
    })
  );

const expectFaceGaps = (rects: readonly BoxRect[], gap: number): void => {
  for (let index = 1; index < rects.length; index += 1) {
    expectNear((rects[index]?.left ?? 0) - (rects[index - 1]?.right ?? 0), gap);
  }
};

const expectMinimumTargets = (rects: readonly BoxRect[]): void => {
  for (const rect of rects) {
    expect(rect.width).toBeGreaterThanOrEqual(48);
    expect(rect.height).toBeGreaterThanOrEqual(48);
  }
};

const expectAlignedTops = (rects: readonly BoxRect[]): void => {
  for (let index = 1; index < rects.length; index += 1) {
    expectNear(rects[index]?.top, rects[0]?.top ?? 0, 1);
  }
};

const surfaceWidth = async (locator: Locator): Promise<number> => {
  const bounds = await locator.boundingBox();
  return bounds?.width ?? 0;
};

const radiiOf = async (locator: Locator): Promise<number[]> =>
  await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return [
      "border-start-start-radius",
      "border-start-end-radius",
      "border-end-start-radius",
      "border-end-end-radius",
    ].map((property) => Number.parseFloat(style.getPropertyValue(property)));
  });

const expectRadii = async (
  locator: Locator,
  expected: readonly number[]
): Promise<void> => {
  await expect
    .poll(async () => {
      const radii = await radiiOf(locator);
      return radii.map((radius) => Math.round(radius * 10) / 10).join(",");
    })
    .toBe(expected.map((radius) => Math.round(radius * 10) / 10).join(","));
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

const dropShadow = (computed: string): ParsedShadow => {
  const drops = parseShadows(computed).filter((shadow) => !shadow.inset);
  expect(drops).toHaveLength(1);
  const [shadow] = drops;
  if (shadow === undefined) {
    throw new TypeError("Missing drop box-shadow.");
  }
  return shadow;
};

const parseRgb = (value: string): readonly number[] => {
  const match = /^rgba?\((?<red>\d+),\s*(?<green>\d+),\s*(?<blue>\d+)/u.exec(
    value
  );
  if (match?.groups === undefined) {
    throw new TypeError(`Unparsed color: ${value}`);
  }
  return [
    Number(match.groups.red),
    Number(match.groups.green),
    Number(match.groups.blue),
  ];
};

const colorDistance = (
  pixel: readonly number[],
  expected: readonly number[]
): number =>
  Math.hypot(
    (pixel[0] ?? 0) - (expected[0] ?? 0),
    (pixel[1] ?? 0) - (expected[1] ?? 0),
    (pixel[2] ?? 0) - (expected[2] ?? 0)
  );

interface LabelPixels {
  readonly surfaceFraction: number;
  readonly textPixels: number;
}

const labelPixels = async (
  label: Locator,
  surfaceColor: string,
  textColor: string
): Promise<LabelPixels> => {
  await label.scrollIntoViewIfNeeded();
  const image = PNG.sync.read(
    await label.screenshot({ animations: "disabled" })
  );
  const surface = parseRgb(surfaceColor);
  const text = parseRgb(textColor);
  let surfacePixels = 0;
  let textPixels = 0;
  let total = 0;
  for (let y = 2; y < image.height - 2; y += 1) {
    for (let x = 2; x < image.width - 2; x += 1) {
      const offset = (y * image.width + x) * 4;
      const pixel = [
        image.data[offset] ?? 0,
        image.data[offset + 1] ?? 0,
        image.data[offset + 2] ?? 0,
      ];
      if (colorDistance(pixel, surface) <= 32) {
        surfacePixels += 1;
      }
      if (colorDistance(pixel, text) <= 32) {
        textPixels += 1;
      }
      total += 1;
    }
  }
  return { surfaceFraction: surfacePixels / total, textPixels };
};

const totalButtons = allSpecimens.reduce(
  (total, specimen) => total + specimen.items.length,
  0
);

const readPane = async (page: Page, id: string) => {
  const root = group(page, id);
  const pane = root.locator("..");
  const paneRect = await pane.boundingBox();
  const groupRect = await root.boundingBox();
  const buttonRects = await rectsOf(buttons(root));
  const surfaceRects = await rectsOf(surfaces(root));
  if (paneRect === null || groupRect === null) {
    throw new TypeError(`Missing ${id} bounds.`);
  }
  const style = await pane.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      paddingLeft: Number.parseFloat(computed.paddingLeft),
      paddingRight: Number.parseFloat(computed.paddingRight),
    };
  });
  const contentWidth = paneRect.width - style.paddingLeft - style.paddingRight;
  return { buttonRects, contentWidth, groupRect, surfaceRects };
};

test("Button Group server markup is usable before hydration in every framework", async ({
  browser,
}) => {
  for (const framework of frameworks) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const response = await page.goto(`/cases/button-group/${framework}`);
      expect(response?.ok()).toBe(true);
      await expect(page.locator(fixtureRoot)).toHaveAttribute(
        "data-button-group-fixture",
        framework
      );
      await expect(page.getByRole("button")).toHaveCount(totalButtons);
      await expect(
        group(page, "standard-size-x-small").getByRole("button", {
          name: "Edit",
        })
      ).toBeVisible();
      const selected = group(page, "connected-single");
      await expect(
        selected.getByRole("button", { name: "Shared" })
      ).toHaveAttribute("aria-pressed", "true");
      await expect(
        selected.getByRole("button", { name: "Files" })
      ).toHaveAttribute("aria-pressed", "false");
      await expect(
        group(page, "standard-layout-label-icon").getByRole("button", {
          name: "Share",
        })
      ).toBeDisabled();
      const multi = group(page, "standard-toggle-multi");
      await expect(
        multi.getByRole("button", { name: "Camera" })
      ).toHaveAttribute("tabindex", "-1");
      await expect(
        multi.getByRole("button", { name: "Microphone" })
      ).toHaveAttribute("tabindex", "0");
      await expect(page.locator("#button-group-result")).toHaveAttribute(
        "data-count",
        "0"
      );
    } finally {
      await context.close();
    }
  }
});

test("Button Group exposes the same Parts and accessibility tree across Launch Frameworks", async ({
  page,
}) => {
  const snapshots = [];
  for (const framework of frameworks) {
    await visit(page, framework);
    const tree = await page.locator(fixtureRoot).ariaSnapshot();
    const snapshot = await page.evaluate(
      ({ name, accessibilityTree }) =>
        window.buttonGroupFixture.snapshot(name, accessibilityTree),
      { accessibilityTree: tree, name: framework }
    );
    snapshots.push(snapshot);
  }
  const parity = await page.evaluate(
    (items) => window.buttonGroupFixture.parity(items),
    snapshots
  );
  expect(parity.failures).toEqual([]);
  expect(parity.pass).toBe(true);
  const [baseline, ...candidates] = snapshots;
  for (const candidate of candidates) {
    expect(candidate.parts).toEqual(baseline?.parts);
    expect(candidate.accessibilityTree).toEqual(baseline?.accessibilityTree);
  }
});

for (const framework of frameworks) {
  test(`${framework} renders pinned standard sizes, spacing and content`, async ({
    page,
  }) => {
    await visit(page, framework);
    const section = fixtureSections.find(
      (candidate) => candidate.id === "standard-sizes"
    );
    expect(section).toBeDefined();
    for (const specimen of section?.specimens ?? []) {
      const metrics = groupSizeMetrics[specimen.size];
      const root = group(page, specimen.id);
      await expect(root).toHaveAttribute("data-variant", "standard");
      await expect(root).toHaveAttribute("data-size", specimen.size);
      await expect(root).toHaveAttribute("data-shape", "round");
      await expect(root).toHaveAttribute("data-selection", "none");
      await expect(buttons(root)).toHaveCount(3);
      const surfaceRects = await rectsOf(surfaces(root));
      const buttonRects = await rectsOf(buttons(root));
      expect(surfaceRects).toHaveLength(3);
      for (const [index, item] of specimen.items.entries()) {
        const button = buttons(root).nth(index);
        await expect(button).toHaveAccessibleName(item.label ?? "");
        await expect(
          button.locator('[data-ui-m3e="button-leading-icon"]')
        ).toHaveCount(1);
        await expect(button.locator('[data-ui-m3e="button-label"]')).toHaveText(
          item.label ?? ""
        );
        const surfaceRect = surfaceRects[index];
        const buttonRect = buttonRects[index];
        expectNear(surfaceRect?.height, metrics.containerHeight);
        expect(buttonRect?.height).toBeGreaterThanOrEqual(48);
        expect(buttonRect?.width).toBeGreaterThanOrEqual(48);
      }
      for (let index = 1; index < surfaceRects.length; index += 1) {
        const previous = surfaceRects[index - 1];
        const current = surfaceRects[index];
        expectNear(
          (current?.left ?? 0) - (previous?.right ?? 0),
          metrics.standardBetweenSpace
        );
      }
    }
  });

  test(`${framework} renders standard layouts, color styles and disabled states`, async ({
    page,
  }) => {
    await visit(page, framework);
    const labelLayout = group(page, "standard-layout-label");
    await expect(buttons(labelLayout)).toHaveCount(3);
    await expect(
      labelLayout.locator('[data-ui-m3e="button-leading-icon"]')
    ).toHaveCount(0);
    await expect(
      labelLayout.getByRole("button", { name: "Directions" })
    ).toBeVisible();

    const labelIconLayout = group(page, "standard-layout-label-icon");
    await expect(
      labelIconLayout.getByRole("button", { name: "Share" })
    ).toBeDisabled();
    await expect(
      labelIconLayout.getByRole("button", { name: "Edit" })
    ).toBeEnabled();
    await expect(
      labelIconLayout.getByRole("button", { name: "Save" })
    ).toBeEnabled();

    const smallIcons = group(page, "standard-layout-icons-small");
    const smallSurfaceRects = await rectsOf(surfaces(smallIcons));
    for (const rect of smallSurfaceRects) {
      expectNear(rect.width, groupSizeMetrics["x-small"].containerHeight);
      expectNear(rect.height, groupSizeMetrics["x-small"].containerHeight);
    }
    for (let index = 1; index < smallSurfaceRects.length; index += 1) {
      expectNear(
        (smallSurfaceRects[index]?.left ?? 0) -
          (smallSurfaceRects[index - 1]?.right ?? 0),
        groupSizeMetrics["x-small"].standardBetweenSpace
      );
    }
    const smallButtonRects = await rectsOf(buttons(smallIcons));
    for (const [index, rect] of smallButtonRects.entries()) {
      expect(rect.width).toBeGreaterThanOrEqual(48);
      expect(rect.height).toBeGreaterThanOrEqual(48);
      const next = smallButtonRects[index + 1];
      if (next !== undefined) {
        expect(next.left).toBeGreaterThanOrEqual(rect.right - 0.5);
      }
    }
    for (const name of ["Microphone", "Camera", "Bookmark"]) {
      await expect(smallIcons.getByRole("button", { name })).toBeVisible();
    }

    const largeIcons = group(page, "standard-layout-icons-large");
    const largeSurfaceRects = await rectsOf(surfaces(largeIcons));
    for (const rect of largeSurfaceRects) {
      expectNear(rect.width, groupSizeMetrics.large.containerHeight);
      expectNear(rect.height, groupSizeMetrics.large.containerHeight);
    }
    const largeIconBox = await buttons(largeIcons)
      .first()
      .locator('[data-ui-m3e="icon-button-icon"]')
      .boundingBox();
    expectNear(largeIconBox?.width, 32);
    expectNear(largeIconBox?.height, 32);
    for (let index = 1; index < largeSurfaceRects.length; index += 1) {
      expectNear(
        (largeSurfaceRects[index]?.left ?? 0) -
          (largeSurfaceRects[index - 1]?.right ?? 0),
        groupSizeMetrics.large.standardBetweenSpace
      );
    }

    const readColor = async (id: string, name = "Edit") =>
      await group(page, id)
        .getByRole("button", { name, exact: true })
        .evaluate((button) => {
          const surface = button.querySelector(
            '[data-ui-m3e="button-surface"], [data-ui-m3e="icon-button-surface"]'
          );
          if (!(surface instanceof HTMLElement)) {
            throw new TypeError("Missing button surface.");
          }
          return {
            backgroundColor: getComputedStyle(surface).backgroundColor,
            boxShadow: getComputedStyle(surface).boxShadow,
            color: getComputedStyle(button).color,
          };
        });

    const lightFilled = await readColor("standard-color-filled");
    expect(lightFilled.backgroundColor).toBe(await tokenColor(page, "primary"));
    expect(lightFilled.color).toBe(await tokenColor(page, "on-primary"));
    const lightTonal = await readColor("standard-color-tonal");
    expect(lightTonal.backgroundColor).toBe(
      await tokenColor(page, "secondary-container")
    );
    expect(lightTonal.color).toBe(
      await tokenColor(page, "on-secondary-container")
    );
    const lightOutlineVariant = await tokenColor(page, "outline-variant");
    const lightFilledInset = insetShadow(lightFilled.boxShadow);
    expect(lightFilledInset.spread).toBe(0);
    const lightFilledDrop = dropShadow(lightFilled.boxShadow);
    expect(lightFilledDrop.offsetY).toBe(0);
    expect(lightFilledDrop.blur).toBe(0);
    const lightOutlined = await readColor("standard-color-outlined");
    expect(lightOutlined.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    const lightOutlinedInset = insetShadow(lightOutlined.boxShadow);
    expect(lightOutlinedInset.spread).toBe(1);
    expect(lightOutlinedInset.offsetX).toBe(0);
    expect(lightOutlinedInset.offsetY).toBe(0);
    expect(lightOutlinedInset.blur).toBe(0);
    expect(await resolvedColor(page, lightOutlinedInset.color)).toBe(
      lightOutlineVariant
    );
    const lightElevated = await readColor("standard-color-elevated");
    expect(lightElevated.backgroundColor).toBe(
      await tokenColor(page, "surface-container-low")
    );
    expect(lightElevated.color).toBe(await tokenColor(page, "primary"));
    const lightElevatedDrop = dropShadow(lightElevated.boxShadow);
    expectNear(lightElevatedDrop.offsetX, 0);
    expectNear(lightElevatedDrop.offsetY, 1);
    expectNear(lightElevatedDrop.blur, 2);
    expect(lightElevated.boxShadow).not.toBe(lightFilled.boxShadow);

    await page.locator("html").evaluate((element) => {
      element.dataset.uiM3eScheme = "dark";
    });
    const darkOutlineVariant = await tokenColor(page, "outline-variant");
    expect(darkOutlineVariant).not.toBe(lightOutlineVariant);
    const darkFilled = await readColor("standard-color-filled");
    expect(darkFilled.backgroundColor).toBe(await tokenColor(page, "primary"));
    expect(darkFilled.backgroundColor).not.toBe(lightFilled.backgroundColor);
    expect(darkFilled.color).not.toBe(lightFilled.color);
    const darkFilledDrop = dropShadow(darkFilled.boxShadow);
    expect(darkFilledDrop.offsetY).toBe(0);
    expect(darkFilledDrop.blur).toBe(0);
    const darkTonal = await readColor("standard-color-tonal");
    expect(darkTonal.backgroundColor).not.toBe(lightTonal.backgroundColor);
    const darkOutlined = await readColor("standard-color-outlined");
    expect(darkOutlined.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    const darkOutlinedInset = insetShadow(darkOutlined.boxShadow);
    expect(darkOutlinedInset.spread).toBe(1);
    expect(await resolvedColor(page, darkOutlinedInset.color)).toBe(
      darkOutlineVariant
    );
    expect(await resolvedColor(page, darkOutlinedInset.color)).not.toBe(
      lightOutlineVariant
    );
    const darkElevated = await readColor("standard-color-elevated");
    const darkElevatedDrop = dropShadow(darkElevated.boxShadow);
    expectNear(darkElevatedDrop.offsetY, 1);
    expectNear(darkElevatedDrop.blur, 2);
    expect(darkElevated.boxShadow).not.toBe(darkFilled.boxShadow);
  });

  test(`${framework} binds icon glyph fills to the button content color`, async ({
    page,
  }) => {
    const cases = [
      {
        button: group(page, "standard-size-small").getByRole("button", {
          exact: true,
          name: "Edit",
        }),
        forced: "button",
      },
      {
        button: group(page, "standard-layout-label-icon").getByRole("button", {
          exact: true,
          name: "Share",
        }),
        forced: "disabled",
      },
      {
        button: group(page, "connected-size-small-round").getByRole("button", {
          exact: true,
          name: "Files",
        }),
        forced: "button",
      },
      {
        button: group(page, "connected-icons-x-small").getByRole("button", {
          exact: true,
          name: "Pause",
        }),
        forced: "button",
      },
      {
        button: group(page, "standard-toggle-single").getByRole("button", {
          exact: true,
          name: "Camera",
        }),
        forced: "selected",
      },
      {
        button: group(page, "standard-toggle-multi").getByRole("button", {
          exact: true,
          name: "Camera",
        }),
        forced: "disabled",
      },
      {
        button: group(page, "standard-toggle-multi").getByRole("button", {
          exact: true,
          name: "Microphone",
        }),
        forced: "selected",
      },
    ] as const;

    await visit(page, framework);
    for (const entry of cases) {
      await expectGlyphFill(entry.button);
    }
    const lightFilled = await glyphPaint(cases[0].button);
    expect(lightFilled.fill).toBe(await tokenColor(page, "on-primary"));
    const lightTonal = await glyphPaint(cases[2].button);
    expect(lightTonal.fill).toBe(
      await tokenColor(page, "on-secondary-container")
    );
    const lightOutlined = await glyphPaint(cases[3].button);
    expect(lightOutlined.fill).toBe(
      await tokenColor(page, "on-surface-variant")
    );
    const lightSelectedFilled = await glyphPaint(cases[4].button);
    expect(lightSelectedFilled.fill).toBe(await tokenColor(page, "on-primary"));
    const lightSelectedTonal = await glyphPaint(cases[6].button);
    expect(lightSelectedTonal.fill).toBe(
      await tokenColor(page, "on-secondary")
    );

    await page.locator("html").evaluate((element) => {
      element.dataset.uiM3eScheme = "dark";
    });
    for (const entry of cases) {
      await expectGlyphFill(entry.button);
    }
    const darkFilled = await glyphPaint(cases[0].button);
    expect(darkFilled.fill).toBe(await tokenColor(page, "on-primary"));
    expect(darkFilled.fill).not.toBe(lightFilled.fill);
    const darkTonal = await glyphPaint(cases[2].button);
    expect(darkTonal.fill).toBe(
      await tokenColor(page, "on-secondary-container")
    );
    expect(darkTonal.fill).not.toBe(lightTonal.fill);
    const darkOutlined = await glyphPaint(cases[3].button);
    expect(darkOutlined.fill).toBe(
      await tokenColor(page, "on-surface-variant")
    );
    const darkSelectedFilled = await glyphPaint(cases[4].button);
    expect(darkSelectedFilled.fill).toBe(await tokenColor(page, "on-primary"));
    const darkSelectedTonal = await glyphPaint(cases[6].button);
    expect(darkSelectedTonal.fill).toBe(await tokenColor(page, "on-secondary"));

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const buttonText = await systemColor(page, "ButtonText");
    const canvas = await systemColor(page, "Canvas");
    const grayText = await systemColor(page, "GrayText");
    const forcedColors = {
      button: buttonText,
      disabled: grayText,
      selected: canvas,
    } as const;
    for (const entry of cases) {
      const selected = entry.forced === "selected";
      const paint = await expectGlyphFill(entry.button, !selected);
      const expected = forcedColors[entry.forced];
      expect(paint.fill).toBe(expected);
      expect(paint.wrapperColor).toBe(expected);
    }
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} renders connected sizes, shapes and pinned small corners`, async ({
    page,
  }) => {
    await visit(page, framework);
    const section = fixtureSections.find(
      (candidate) => candidate.id === "connected-sizes"
    );
    expect(section).toBeDefined();
    for (const specimen of section?.specimens ?? []) {
      const metrics = groupSizeMetrics[specimen.size];
      const root = group(page, specimen.id);
      await expect(root).toHaveAttribute("data-variant", "connected");
      await expect(root).toHaveAttribute("data-size", specimen.size);
      await expect(root).toHaveAttribute("data-shape", specimen.shape);
      await expect(buttons(root)).toHaveCount(3);
      const buttonList = buttons(root);
      const surfaceList = surfaces(root);
      const buttonRects = await rectsOf(buttonList);
      const surfaceRects = await rectsOf(surfaceList);
      const groupRect = await root.boundingBox();
      if (groupRect === null) {
        throw new TypeError(`Missing ${specimen.id} bounds.`);
      }
      const expectedButtonWidth =
        (groupRect.width - metrics.connectedBetweenSpace * 2) / 3;
      for (const [index, rect] of buttonRects.entries()) {
        expectNear(rect.width, expectedButtonWidth, 1.2);
        expect(rect.height).toBeGreaterThanOrEqual(48);
        expect(rect.width).toBeGreaterThanOrEqual(48);
        expectNear(surfaceRects[index]?.height, metrics.containerHeight);
        expectNear(surfaceRects[index]?.width, rect.width, 1.2);
      }
      for (let index = 1; index < surfaceRects.length; index += 1) {
        expectNear(
          (surfaceRects[index]?.left ?? 0) -
            (surfaceRects[index - 1]?.right ?? 0),
          metrics.connectedBetweenSpace
        );
      }
      const limit = metrics.containerHeight / 2;
      const outer =
        specimen.shape === "round" ? limit : metrics.connectedOuterSquare;
      const inner =
        specimen.shape === "round" ? metrics.connectedInnerCorner : 0;
      await expectRadii(surfaceList.nth(0), [outer, inner, outer, inner]);
      await expectRadii(surfaceList.nth(1), [limit, limit, limit, limit]);
      await expectRadii(surfaceList.nth(2), [inner, outer, inner, outer]);
      await expect(buttonList.nth(1)).toHaveAttribute("aria-pressed", "true");
      await expect(buttonList.nth(0)).toHaveAttribute("aria-pressed", "false");
      await expect(buttonList.nth(2)).toHaveAttribute("aria-pressed", "false");
      const selectedFill = await surfaceList
        .nth(1)
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      const unselectedFill = await surfaceList
        .nth(0)
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(selectedFill).not.toBe(unselectedFill);
    }
    expect(pinnedStandardSmall.containerHeight).toBe(
      groupSizeMetrics.small.containerHeight
    );
    expect(pinnedConnectedSmall.innerCorner).toBe(
      groupSizeMetrics.small.connectedInnerCorner
    );
  });

  test(`${framework} supports selection modes and selection shape morphs`, async ({
    page,
  }) => {
    await visit(page, framework);
    const selectedTonalFill = await tokenColor(page, "secondary");
    const unselectedTonalFill = await tokenColor(page, "secondary-container");
    const selectedFilledFill = await tokenColor(page, "primary");
    const unselectedFilledFill = await tokenColor(page, "surface-container");

    const single = group(page, "connected-single");
    const singleButtons = buttons(single);
    await expect(singleButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(singleButtons.nth(1)).toHaveAttribute("data-pressed", "");
    await expect(singleButtons.nth(0)).not.toHaveAttribute("data-pressed", "");
    await expectFill(singleButtons.nth(1), selectedTonalFill);
    await expectFill(singleButtons.nth(0), unselectedTonalFill);
    await singleButtons.nth(0).click();
    await expect(singleButtons.nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(singleButtons.nth(0)).toHaveAttribute("data-pressed", "");
    await expect(singleButtons.nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(singleButtons.nth(1)).not.toHaveAttribute("data-pressed", "");
    await expect(singleButtons.nth(2)).toHaveAttribute("aria-pressed", "false");
    await expect(singleButtons.nth(2)).not.toHaveAttribute("data-pressed", "");
    await expectFill(singleButtons.nth(0), selectedTonalFill);
    await expectFill(singleButtons.nth(1), unselectedTonalFill);
    await expectRadii(surfaces(single).nth(0), [20, 20, 20, 20]);
    await expectRadii(surfaces(single).nth(1), [8, 8, 8, 8]);
    await singleButtons.nth(0).click();
    for (let index = 0; index < 3; index += 1) {
      await expect(singleButtons.nth(index)).toHaveAttribute(
        "aria-pressed",
        "false"
      );
      await expect(singleButtons.nth(index)).not.toHaveAttribute(
        "data-pressed",
        ""
      );
    }
    await expectFill(singleButtons.nth(0), unselectedTonalFill);
    await expectRadii(surfaces(single).nth(0), [20, 8, 20, 8]);

    const multi = group(page, "connected-multi");
    const multiButtons = buttons(multi);
    await expect(multiButtons.nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(multiButtons.nth(0)).toHaveAttribute("data-pressed", "");
    await expect(multiButtons.nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(multiButtons.nth(1)).not.toHaveAttribute("data-pressed", "");
    await expect(multiButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(multiButtons.nth(2)).toHaveAttribute("data-pressed", "");
    await expectFill(multiButtons.nth(0), selectedTonalFill);
    await expectFill(multiButtons.nth(1), unselectedTonalFill);
    await multiButtons.nth(1).click();
    await expect(multiButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(multiButtons.nth(1)).toHaveAttribute("data-pressed", "");
    await expectFill(multiButtons.nth(1), selectedTonalFill);
    await multiButtons.nth(0).click();
    await expect(multiButtons.nth(0)).toHaveAttribute("aria-pressed", "false");
    await expect(multiButtons.nth(0)).not.toHaveAttribute("data-pressed", "");
    await expect(multiButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(multiButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(multiButtons.nth(2)).toHaveAttribute("data-pressed", "");
    await expectFill(multiButtons.nth(0), unselectedTonalFill);
    await expectFill(multiButtons.nth(1), selectedTonalFill);
    await expectFill(multiButtons.nth(2), selectedTonalFill);

    const required = group(page, "connected-required");
    const requiredButtons = buttons(required);
    await requiredButtons.nth(0).click();
    await expect(requiredButtons.nth(0)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(requiredButtons.nth(0)).toHaveAttribute("data-pressed", "");
    await expectFill(requiredButtons.nth(0), selectedTonalFill);
    await requiredButtons.nth(1).click();
    await expect(requiredButtons.nth(0)).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    await expect(requiredButtons.nth(0)).not.toHaveAttribute(
      "data-pressed",
      ""
    );
    await expect(requiredButtons.nth(1)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(requiredButtons.nth(1)).toHaveAttribute("data-pressed", "");
    await expect(requiredButtons.nth(2)).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    await expect(requiredButtons.nth(2)).not.toHaveAttribute(
      "data-pressed",
      ""
    );
    await expectFill(requiredButtons.nth(0), unselectedTonalFill);
    await expectFill(requiredButtons.nth(1), selectedTonalFill);

    const roundToggle = group(page, "standard-toggle-single");
    const roundButtons = buttons(roundToggle);
    await expect(roundButtons.nth(0)).toHaveAttribute("aria-pressed", "true");
    await expect(roundButtons.nth(0)).toHaveAttribute("data-pressed", "");
    await expect(roundButtons.nth(1)).not.toHaveAttribute("data-pressed", "");
    await expectFill(roundButtons.nth(0), selectedFilledFill);
    await expectFill(roundButtons.nth(1), unselectedFilledFill);
    await expectRadii(surfaces(roundToggle).nth(0), [12, 12, 12, 12]);
    await expectRadii(surfaces(roundToggle).nth(1), [20, 20, 20, 20]);
    await roundButtons.nth(1).click();
    await expect(roundButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(roundButtons.nth(1)).toHaveAttribute("data-pressed", "");
    await expect(roundButtons.nth(0)).toHaveAttribute("aria-pressed", "false");
    await expect(roundButtons.nth(0)).not.toHaveAttribute("data-pressed", "");
    await expectFill(roundButtons.nth(1), selectedFilledFill);
    await expectFill(roundButtons.nth(0), unselectedFilledFill);
    await expectRadii(surfaces(roundToggle).nth(1), [12, 12, 12, 12]);
    await expectRadii(surfaces(roundToggle).nth(0), [20, 20, 20, 20]);
    await roundButtons.nth(1).click();
    await expect(roundButtons.nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(roundButtons.nth(1)).not.toHaveAttribute("data-pressed", "");
    await expectFill(roundButtons.nth(1), unselectedFilledFill);
    await expectRadii(surfaces(roundToggle).nth(1), [20, 20, 20, 20]);

    const squareToggle = group(page, "standard-toggle-multi");
    const squareButtons = buttons(squareToggle);
    await expect(squareButtons.nth(0)).toBeDisabled();
    await expect(squareButtons.nth(0)).toHaveAttribute("aria-pressed", "false");
    await expect(squareButtons.nth(0)).not.toHaveAttribute("data-pressed", "");
    await expect(squareButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(squareButtons.nth(1)).toHaveAttribute("data-pressed", "");
    await expect(squareButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(squareButtons.nth(2)).toHaveAttribute("data-pressed", "");
    await expectFill(squareButtons.nth(1), selectedTonalFill);
    await expectFill(squareButtons.nth(2), selectedTonalFill);
    await squareButtons.nth(0).click({ force: true });
    await squareButtons.nth(0).evaluate((button) => {
      button.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: " " })
      );
      button.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "Enter" })
      );
    });
    await expect(squareButtons.nth(0)).toHaveAttribute("aria-pressed", "false");
    await expect(squareButtons.nth(0)).not.toHaveAttribute("data-pressed", "");
    await expect(squareButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(squareButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expectRadii(surfaces(squareToggle).nth(0), [12, 12, 12, 12]);
    await expectRadii(surfaces(squareToggle).nth(1), [20, 20, 20, 20]);
    await squareButtons.nth(1).click();
    await expect(squareButtons.nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(squareButtons.nth(1)).not.toHaveAttribute("data-pressed", "");
    await expectFill(squareButtons.nth(1), unselectedTonalFill);
    await expect(squareButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(squareButtons.nth(2)).toHaveAttribute("data-pressed", "");
    await expectFill(squareButtons.nth(2), selectedTonalFill);
    await expectRadii(surfaces(squareToggle).nth(1), [12, 12, 12, 12]);
  });

  test(`${framework} expands standard neighbors and keeps connected neighbors fixed on press`, async ({
    page,
  }) => {
    await visit(page, framework);
    const standard = group(page, "standard-color-tonal");
    const standardButtons = buttons(standard);
    const standardSurfaces = surfaces(standard);
    const restWidths = await Promise.all(
      [0, 1, 2].map(
        async (index) => await surfaceWidth(standardSurfaces.nth(index))
      )
    );
    const middle = standardButtons.nth(1);
    await middle.hover();
    const middleBounds = await middle.boundingBox();
    if (middleBounds === null) {
      throw new TypeError("Missing standard middle bounds.");
    }
    await page.mouse.move(
      middleBounds.x + middleBounds.width / 2,
      middleBounds.y + middleBounds.height / 2
    );
    await page.mouse.down();
    await expect(middle).toHaveAttribute("data-ui-m3e-pressed", "");
    await expect
      .poll(async () => await surfaceWidth(standardSurfaces.nth(1)))
      .toBeGreaterThan((restWidths[1] ?? 0) + 1);
    await expect
      .poll(async () => await surfaceWidth(standardSurfaces.nth(0)))
      .toBeLessThan((restWidths[0] ?? 0) - 0.5);
    await expect
      .poll(async () => await surfaceWidth(standardSurfaces.nth(2)))
      .toBeLessThan((restWidths[2] ?? 0) - 0.5);
    const pressedWidths = await Promise.all(
      [0, 1, 2].map(
        async (index) => await surfaceWidth(standardSurfaces.nth(index))
      )
    );
    expectNear(
      pressedWidths[0] + pressedWidths[1] + pressedWidths[2],
      restWidths[0] + restWidths[1] + restWidths[2],
      1.5
    );
    await expectRadii(standardSurfaces.nth(1), [8, 8, 8, 8]);
    await page.mouse.up();
    await expect(middle).not.toHaveAttribute("data-ui-m3e-pressed", "");
    await expect
      .poll(async () => await surfaceWidth(standardSurfaces.nth(1)))
      .toBeLessThan((restWidths[1] ?? 0) + 1);
    await expectRadii(standardSurfaces.nth(1), [20, 20, 20, 20]);

    const connected = group(page, "connected-single");
    const connectedButtons = buttons(connected);
    const connectedSurfaces = surfaces(connected);
    const connectedRest = await Promise.all(
      [0, 1, 2].map(
        async (index) => await surfaceWidth(connectedSurfaces.nth(index))
      )
    );
    await page.evaluate(() => {
      const target = document.querySelector(
        '[data-group-id="connected-single"] > button:nth-child(2)'
      );
      target?.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 31,
        })
      );
    });
    const connectedButton = connectedButtons.nth(1);
    await expect(connectedButton).toHaveAttribute("data-ui-m3e-pressed", "");
    await expectRadii(connectedSurfaces.nth(1), [4, 4, 4, 4]);
    await expectRadii(connectedSurfaces.nth(0), [20, 8, 20, 8]);
    await expectRadii(connectedSurfaces.nth(2), [8, 20, 8, 20]);
    const connectedPressed = await Promise.all(
      [0, 1, 2].map(
        async (index) => await surfaceWidth(connectedSurfaces.nth(index))
      )
    );
    for (let index = 0; index < 3; index += 1) {
      expectNear(connectedPressed[index] ?? 0, connectedRest[index] ?? 0, 0.5);
    }
    await page.evaluate(() => {
      const target = document.querySelector(
        '[data-group-id="connected-single"] > button:nth-child(2)'
      );
      target?.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 31,
        })
      );
    });
    await expect(connectedButton).not.toHaveAttribute(
      "data-ui-m3e-pressed",
      ""
    );
    await expectRadii(connectedSurfaces.nth(1), [20, 20, 20, 20]);
  });

  test(`${framework} provides roving keyboard navigation, activation and focus ring shape`, async ({
    page,
  }) => {
    await visit(page, framework);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.keyboard.press("Tab");
    const firstGroup = group(page, "standard-size-x-small");
    const firstButton = firstGroup.getByRole("button", { name: "Edit" });
    await expect(firstButton).toBeFocused();
    await expect(firstButton).toHaveAttribute("tabindex", "0");
    await expect(
      firstGroup.getByRole("button", { name: "Share" })
    ).toHaveAttribute("tabindex", "-1");
    const ring = await firstButton
      .locator('[data-ui-m3e="button-surface"]')
      .evaluate((surface) => {
        const style = getComputedStyle(surface, "::after");
        return {
          color: style.borderTopColor,
          radius: Number.parseFloat(
            style.getPropertyValue("border-start-start-radius")
          ),
          style: style.borderTopStyle,
          width: Number.parseFloat(style.borderTopWidth),
        };
      });
    expect(ring.style).toBe("solid");
    expectNear(ring.width, 3);
    expectNear(
      ring.radius,
      groupSizeMetrics["x-small"].containerHeight / 2 + 5
    );
    expect(ring.color).toBe(await tokenColor(page, "secondary"));

    await page.keyboard.press("ArrowRight");
    await expect(
      firstGroup.getByRole("button", { name: "Share" })
    ).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(firstButton).toBeFocused();
    await page.keyboard.press("End");
    await expect(
      firstGroup.getByRole("button", { name: "Save" })
    ).toBeFocused();
    await page.keyboard.press("Home");
    await expect(firstButton).toBeFocused();

    const visited: { group: string; name: string }[] = [];
    for (let step = 0; step < 40; step += 1) {
      const active = await page.evaluate(() => {
        const element = document.activeElement;
        if (!(element instanceof HTMLElement)) {
          return null;
        }
        const owner = element.closest("[data-group-id]");
        return {
          group:
            owner instanceof HTMLElement ? (owner.dataset.groupId ?? "") : "",
          name:
            element.getAttribute("aria-label") ??
            element.textContent?.trim() ??
            "",
        };
      });
      if (active?.group === "connected-single") {
        break;
      }
      await page.keyboard.press("Tab");
      const next = await page.evaluate(() => {
        const element = document.activeElement;
        if (!(element instanceof HTMLElement)) {
          return null;
        }
        const owner = element.closest("[data-group-id]");
        return {
          group:
            owner instanceof HTMLElement ? (owner.dataset.groupId ?? "") : "",
          name:
            element.getAttribute("aria-label") ??
            element.textContent?.trim() ??
            "",
        };
      });
      if (next !== null) {
        visited.push(next);
      }
    }
    const toggleEntry = visited.find(
      (entry) => entry.group === "standard-toggle-multi"
    );
    expect(toggleEntry?.name).toBe("Microphone");

    const connectedSingle = group(page, "connected-single");
    await expect(
      connectedSingle.getByRole("button", { name: "Files" })
    ).toBeFocused();
    await page.keyboard.press("ArrowRight");
    const selectedButton = connectedSingle.getByRole("button", {
      name: "Shared",
    });
    await expect(selectedButton).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(selectedButton).toBeFocused();
    expect(
      await selectedButton.evaluate((element) =>
        element.matches(":focus-visible")
      )
    ).toBe(true);
    const selectedRing = await selectedButton
      .locator('[data-ui-m3e="button-surface"]')
      .evaluate((surface) => {
        const style = getComputedStyle(surface, "::after");
        return [
          "border-start-start-radius",
          "border-start-end-radius",
          "border-end-start-radius",
          "border-end-end-radius",
        ].map((property) =>
          Number.parseFloat(style.getPropertyValue(property))
        );
      });
    for (const radius of selectedRing) {
      expectNear(radius, 25);
    }

    const actionGroup = group(page, "standard-color-tonal");
    const actionButton = actionGroup.getByRole("button", { name: "Edit" });
    await actionButton.focus();
    await page.keyboard.press("Enter");
    const output = page.locator("#button-group-result");
    await expect(output).toHaveAttribute("data-count", "1");
    await expect(output).toHaveAttribute("data-last", "Edit");
    await expect(output).toHaveAttribute("data-state", "action");
    await page.keyboard.press("Space");
    await expect(output).toHaveAttribute("data-count", "2");
    await expect(output).toHaveAttribute("data-last", "Edit");

    const selectedTonalFill = await tokenColor(page, "secondary");
    const unselectedTonalFill = await tokenColor(page, "secondary-container");
    const required = group(page, "connected-required");
    const requiredShared = required.getByRole("button", { name: "Shared" });
    await requiredShared.focus();
    await page.keyboard.press("Space");
    await expect(requiredShared).toHaveAttribute("aria-pressed", "true");
    await expect(requiredShared).toHaveAttribute("data-pressed", "");
    await expectFill(requiredShared, selectedTonalFill);
    await expect(output).toHaveAttribute("data-count", "3");
    await expect(output).toHaveAttribute("data-state", "true");
    await page.keyboard.press("Enter");
    await expect(requiredShared).toHaveAttribute("aria-pressed", "true");
    await expect(requiredShared).toHaveAttribute("data-pressed", "");
    await expect(output).toHaveAttribute("data-count", "4");
    const requiredFiles = required.getByRole("button", { name: "Files" });
    await requiredFiles.focus();
    await page.keyboard.press("Space");
    await expect(requiredFiles).toHaveAttribute("aria-pressed", "true");
    await expect(requiredFiles).toHaveAttribute("data-pressed", "");
    await expect(requiredShared).toHaveAttribute("aria-pressed", "false");
    await expect(requiredShared).not.toHaveAttribute("data-pressed", "");
    await expectFill(requiredFiles, selectedTonalFill);
    await expectFill(requiredShared, unselectedTonalFill);
    await expect(output).toHaveAttribute("data-count", "5");

    const toggleGroup = group(page, "standard-toggle-multi");
    const microphone = toggleGroup.getByRole("button", { name: "Microphone" });
    await microphone.focus();
    await page.keyboard.press("ArrowLeft");
    const bookmark = toggleGroup.getByRole("button", { name: "Bookmark" });
    await expect(bookmark).toBeFocused();
    await expect(
      toggleGroup.getByRole("button", { name: "Camera" })
    ).toBeDisabled();
    await expect(microphone).toHaveAttribute("tabindex", "-1");
    await expect(bookmark).toHaveAttribute("tabindex", "0");
  });

  test(`${framework} shows hover, pressed and forced-color states`, async ({
    page,
  }) => {
    await visit(page, framework);
    const tonal = group(page, "standard-color-tonal");
    const edit = tonal.getByRole("button", { name: "Edit", exact: true });
    const surface = edit.locator('[data-ui-m3e="button-surface"]');
    await edit.hover();
    await expect
      .poll(async () =>
        Number(
          await surface.evaluate(
            (element) => getComputedStyle(element, "::before").opacity
          )
        )
      )
      .toBeCloseTo(0.08, 2);
    const fade = await surface.evaluate(
      (element) => getComputedStyle(element, "::before").transitionDuration
    );
    expect(Number.parseFloat(fade) * 1000).toBeCloseTo(183.33, 1);

    const bounds = await edit.boundingBox();
    if (bounds === null) {
      throw new TypeError("Missing tonal button bounds.");
    }
    await page.mouse.move(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2
    );
    await page.mouse.down();
    await expect(edit).toHaveAttribute("data-ui-m3e-pressed", "");
    await expect
      .poll(async () =>
        Number(
          await surface.evaluate(
            (element) => getComputedStyle(element, "::before").opacity
          )
        )
      )
      .toBeCloseTo(0.1, 2);
    await page.mouse.up();
    await expect(edit).not.toHaveAttribute("data-ui-m3e-pressed", "");
    await page.mouse.move(0, 0);
    await expect
      .poll(async () =>
        Number(
          await surface.evaluate(
            (element) => getComputedStyle(element, "::before").opacity
          )
        )
      )
      .toBeCloseTo(0, 2);

    await page.emulateMedia({ forcedColors: "active" });
    const forced = await page.evaluate(() =>
      window.buttonGroupFixture.forcedColors()
    );
    expect(forced.failures).toEqual([]);
    expect(forced.pass).toBe(true);
  });

  test(`${framework} paints selected Button Group labels in forced colors`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    await page.evaluate(async () => await document.fonts.ready);
    const surfaceColor = await systemColor(page, "CanvasText");
    const textColor = await systemColor(page, "Canvas");
    const cases = [
      { buttonName: "Shared", groupId: "connected-size-small-round" },
      { buttonName: "Shared", groupId: "connected-size-x-large-square" },
      { buttonName: "Shared", groupId: "connected-single" },
      { buttonName: "Files", groupId: "connected-multi" },
      { buttonName: "Recent", groupId: "connected-multi" },
      { buttonName: "Files", groupId: "connected-required" },
      { buttonName: "Files", groupId: "adaptive-connected-compact" },
    ] as const;
    for (const entry of cases) {
      const button = group(page, entry.groupId).getByRole("button", {
        exact: true,
        name: entry.buttonName,
      });
      const pixels = await labelPixels(
        button.locator('[data-ui-m3e="button-label"]'),
        surfaceColor,
        textColor
      );
      expect(
        pixels.surfaceFraction,
        `${entry.groupId} ${entry.buttonName} surface coverage`
      ).toBeGreaterThan(0.5);
      expect(
        pixels.textPixels,
        `${entry.groupId} ${entry.buttonName} text pixels`
      ).toBeGreaterThanOrEqual(20);
    }
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} animates spatial press motion and snaps it under reduced motion`, async ({
    page,
  }) => {
    await visit(page, framework);
    const result = await page.evaluate(() => {
      const button = document.querySelector(
        '[data-group-id="standard-color-tonal"] > button:nth-child(2)'
      );
      if (!(button instanceof HTMLButtonElement)) {
        throw new TypeError("Missing motion button.");
      }
      const surface = button.querySelector('[data-ui-m3e="button-surface"]');
      if (!(surface instanceof HTMLElement)) {
        throw new TypeError("Missing motion surface.");
      }
      const restWidth = surface.getBoundingClientRect().width;
      button.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 41,
        })
      );
      const animations = surface
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition
        );
      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const normalized = (property: string): string => {
        if (property.includes("radius")) {
          return "border-radius";
        }
        if (property === "width" || property === "inline-size") {
          return "inline-size";
        }
        return property;
      };
      const durations: Record<string, number> = {};
      for (const animation of animations) {
        const timing = animation.effect?.getComputedTiming();
        durations[normalized(animation.transitionProperty)] =
          typeof timing?.duration === "number" ? timing.duration : 0;
      }
      for (const animation of animations) {
        animation.pause();
      }
      for (const animation of animations) {
        const timing = animation.effect?.getComputedTiming();
        const duration =
          typeof timing?.duration === "number" ? timing.duration : 0;
        animation.currentTime = duration * 0.1;
      }
      const samples = {
        midRadius: Number.parseFloat(
          getComputedStyle(surface).getPropertyValue(
            "border-start-start-radius"
          )
        ),
        midWidth: surface.getBoundingClientRect().width,
      };
      for (const animation of animations) {
        animation.finish();
      }
      const finalWidth = surface.getBoundingClientRect().width;
      const finalRadius = Number.parseFloat(
        getComputedStyle(surface).getPropertyValue("border-start-start-radius")
      );
      button.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 41,
        })
      );
      return {
        durations,
        finalRadius,
        finalWidth,
        properties: [
          ...new Set(
            animations.map((animation) =>
              normalized(animation.transitionProperty)
            )
          ),
        ],
        restWidth,
        ...samples,
      };
    });
    expect(result.properties).toEqual(
      expect.arrayContaining(["border-radius", "inline-size"])
    );
    expect(result.durations["inline-size"]).toBeCloseTo(408.33, 0);
    expect(result.durations["border-radius"]).toBeCloseTo(408.33, 0);
    expect(result.finalWidth).toBeGreaterThan(result.restWidth + 1);
    expect(result.midWidth).toBeGreaterThan(result.restWidth + 0.5);
    expect(result.midWidth).toBeLessThan(result.finalWidth - 0.5);
    expect(result.finalRadius).toBeCloseTo(8, 1);
    expect(result.midRadius).toBeGreaterThan(8);
    expect(result.midRadius).toBeLessThan(20);
    const standard = group(page, "standard-color-tonal");
    const middle = buttons(standard).nth(1);
    await expect(middle).not.toHaveAttribute("data-ui-m3e-pressed", "");
    await expect
      .poll(async () => await surfaceWidth(surfaces(standard).nth(1)))
      .toBeLessThan(result.restWidth + 0.5);

    const reducedResult = await page.evaluate(() => {
      const groupElement = document.querySelector(
        '[data-group-id="standard-color-tonal"]'
      );
      const button = groupElement?.querySelector(
        ":scope > button:nth-child(2)"
      );
      if (
        !(groupElement instanceof HTMLElement) ||
        !(button instanceof HTMLButtonElement)
      ) {
        throw new TypeError("Missing reduced motion group.");
      }
      const surface = button.querySelector('[data-ui-m3e="button-surface"]');
      if (!(surface instanceof HTMLElement)) {
        throw new TypeError("Missing reduced motion surface.");
      }
      const section = groupElement.closest("section");
      if (!(section instanceof HTMLElement)) {
        throw new TypeError("Missing reduced motion section.");
      }
      section.dataset.uiM3eMotion = "reduced";
      const reducedDurations = getComputedStyle(surface).transitionDuration;
      delete section.dataset.uiM3eMotion;
      const outsideDurations = getComputedStyle(surface).transitionDuration;
      return { outsideDurations, reducedDurations };
    });
    expect(
      reducedResult.reducedDurations
        .split(", ")
        .every((value) => value === "0s")
    ).toBe(true);
    expect(
      reducedResult.outsideDurations
        .split(", ")
        .every(
          (value) => Math.abs(Number.parseFloat(value) * 1000 - 408.33) < 2
        )
    ).toBe(true);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework);
    const reduced = await page.evaluate(() => {
      const button = document.querySelector(
        '[data-group-id="standard-color-tonal"] > button:nth-child(2)'
      );
      if (!(button instanceof HTMLButtonElement)) {
        throw new TypeError("Missing reduced button.");
      }
      const surface = button.querySelector('[data-ui-m3e="button-surface"]');
      if (!(surface instanceof HTMLElement)) {
        throw new TypeError("Missing reduced surface.");
      }
      const durations = getComputedStyle(surface).transitionDuration;
      const restWidth = surface.getBoundingClientRect().width;
      button.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 51,
        })
      );
      const active = surface
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition
        )
        .map((animation) => animation.transitionProperty);
      const pressedWidth = surface.getBoundingClientRect().width;
      button.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 51,
        })
      );
      const releasedWidth = surface.getBoundingClientRect().width;
      return { active, durations, pressedWidth, releasedWidth, restWidth };
    });
    expect(reduced.durations.split(", ").every((value) => value === "0s")).toBe(
      true
    );
    expect(reduced.active).not.toContain("inline-size");
    expect(reduced.active).not.toContain("border-radius");
    expect(reduced.pressedWidth).toBeGreaterThan(reduced.restWidth + 1);
    expect(reduced.releasedWidth).toBeCloseTo(reduced.restWidth, 1);
    const gate = await page.evaluate(
      async () => await window.buttonGroupFixture.reducedMotion()
    );
    expect(gate.failures).toEqual([]);
    expect(gate.pass).toBe(true);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, framework, "?motion=reduced");
    const explicit = await surfaces(group(page, "standard-color-tonal"))
      .nth(1)
      .evaluate((surface) => getComputedStyle(surface).transitionDuration);
    expect(explicit.split(", ").every((value) => value === "0s")).toBe(true);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework, "?motion=full");
    const forcedFull = await surfaces(group(page, "standard-color-tonal"))
      .nth(1)
      .evaluate((surface) => getComputedStyle(surface).transitionDuration);
    expect(
      forcedFull
        .split(", ")
        .some((value) => Math.abs(Number.parseFloat(value) * 1000 - 408.33) < 2)
    ).toBe(true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test(`${framework} lays out adaptive arrangements`, async ({ page }) => {
    await visit(page, framework);

    const compactStandard = await readPane(page, "adaptive-standard-compact");
    expect(compactStandard.groupRect.width).toBeLessThan(
      compactStandard.contentWidth
    );
    expect(compactStandard.surfaceRects[0]?.height).toBeCloseTo(
      groupSizeMetrics["x-small"].containerHeight,
      0
    );
    expectFaceGaps(
      compactStandard.surfaceRects,
      groupSizeMetrics["x-small"].standardBetweenSpace
    );

    const compactConnected = await readPane(page, "adaptive-connected-compact");
    expectNear(
      compactConnected.groupRect.width,
      compactConnected.contentWidth,
      1
    );
    expect(compactConnected.groupRect.width).toBeLessThanOrEqual(
      compactConnected.contentWidth + 1
    );
    expectMinimumTargets(compactConnected.buttonRects);
    expectFaceGaps(
      compactConnected.buttonRects,
      groupSizeMetrics.small.connectedBetweenSpace
    );

    const expandedStandard = await readPane(page, "adaptive-standard-expanded");
    expect(expandedStandard.groupRect.width).toBeLessThan(
      expandedStandard.contentWidth - 20
    );
    expectNear(expandedStandard.surfaceRects[0]?.height, 56);
    expectAlignedTops(expandedStandard.buttonRects);

    const expandedConnected = await readPane(
      page,
      "adaptive-connected-expanded"
    );
    expectNear(
      expandedConnected.groupRect.width,
      expandedConnected.contentWidth,
      1
    );
    const expandedShare =
      expandedConnected.buttonRects.reduce((sum, rect) => sum + rect.width, 0) /
      expandedConnected.buttonRects.length;
    for (const rect of expandedConnected.buttonRects) {
      expectNear(rect.width, expandedShare, 1.2);
    }

    const fluid = await readPane(page, "adaptive-connected-fluid");
    expectNear(fluid.groupRect.width, 480, 1);
    expect(fluid.contentWidth).toBeGreaterThan(fluid.groupRect.width + 50);
    expectMinimumTargets(fluid.buttonRects);
    for (const rect of fluid.surfaceRects) {
      expectNear(rect.height, groupSizeMetrics.small.containerHeight);
    }
  });

  test(`${framework} mirrors geometry and keyboard navigation in RTL`, async ({
    page,
  }) => {
    await visit(page, framework, "?dir=rtl");
    const result = await page.evaluate(() => window.buttonGroupFixture.rtl());
    expect(result.failures).toEqual([]);
    expect(result.pass).toBe(true);
    const ltr = await page.evaluate(
      () => getComputedStyle(document.documentElement).direction
    );
    expect(ltr).toBe("rtl");
    const firstGroup = group(page, "standard-size-small");
    const editButton = firstGroup.getByRole("button", { name: "Edit" });
    const icon = await editButton
      .locator('[data-ui-m3e="button-leading-icon"]')
      .boundingBox();
    const label = await editButton
      .locator('[data-ui-m3e="button-label"]')
      .boundingBox();
    expect(icon?.x ?? 0).toBeGreaterThan(label?.x ?? 0);
    const editRect = await editButton.boundingBox();
    const saveRect = await firstGroup
      .getByRole("button", { name: "Save" })
      .boundingBox();
    expect(editRect?.x ?? 0).toBeGreaterThan(saveRect?.x ?? 0);

    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.keyboard.press("Tab");
    await expect(
      group(page, "standard-size-x-small").getByRole("button", { name: "Edit" })
    ).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(
      group(page, "standard-size-x-small").getByRole("button", {
        name: "Share",
      })
    ).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(
      group(page, "standard-size-x-small").getByRole("button", { name: "Edit" })
    ).toBeFocused();
    const rtlConnected = group(page, "connected-size-small-round");
    await expectRadii(surfaces(rtlConnected).nth(0), [20, 8, 20, 8]);
    const physicalCorners = await surfaces(rtlConnected)
      .nth(0)
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          end: Number.parseFloat(style.borderTopLeftRadius),
          start: Number.parseFloat(style.borderTopRightRadius),
        };
      });
    expectNear(physicalCorners.start, 20);
    expectNear(physicalCorners.end, 8);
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
      const bridge = window.buttonGroupFixture;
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

test("Button Group Web custom element wires a bare host", async ({ page }) => {
  await visit(page, "web");
  const result = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-button-group");
    host.dataset.uiM3e = "button-group";
    host.dataset.variant = "standard";
    host.dataset.size = "small";
    host.dataset.shape = "round";
    host.dataset.selection = "single";
    for (const [index, name] of ["First", "Second"].entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.uiM3e = "button";
      button.dataset.groupItem = name.toLowerCase();
      button.dataset.shape = "round";
      button.dataset.size = "small";
      button.dataset.toggle = "true";
      button.dataset.variant = "filled";
      button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
      if (index === 0) {
        button.dataset.pressed = "";
      }
      button.textContent = name;
      host.append(button);
    }
    document.body.append(host);
    const [first, second] = [...host.querySelectorAll("button")];
    if (first === undefined || second === undefined) {
      throw new TypeError("Missing bare host buttons.");
    }
    first.click();
    const afterFirst = {
      first: first.getAttribute("aria-pressed"),
      second: second.getAttribute("aria-pressed"),
    };
    second.click();
    const afterSecond = {
      first: first.getAttribute("aria-pressed"),
      firstTab: first.getAttribute("tabindex"),
      second: second.getAttribute("aria-pressed"),
      secondTab: second.getAttribute("tabindex"),
    };
    second.focus();
    second.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" })
    );
    return {
      active: document.activeElement === first,
      afterFirst,
      afterSecond,
      firstTab: first.getAttribute("tabindex"),
    };
  });
  expect(result.afterFirst).toEqual({ first: "false", second: "false" });
  expect(result.afterSecond).toEqual({
    first: "false",
    firstTab: "-1",
    second: "true",
    secondTab: "0",
  });
  expect(result.active).toBe(true);
  expect(result.firstTab).toBe("0");
});
