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

/* oxlint-disable complexity, no-await-in-loop, unicorn/prefer-number-coercion */

import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";

import { frameworks } from "../../fixtures/shared.js";
import type { Framework } from "../../fixtures/shared.js";
import {
  allItems,
  allSpecimens,
  compactAdaptive,
  expandedAdaptiveLeft,
  expandedAdaptiveRight,
  listColorRoles,
  pinnedList,
  pinnedListMotion,
  pinnedStateLayerOpacity,
} from "./shared.js";

const fixtureRoot = "[data-list-fixture]";
const marker = (name: string): string => `[data-ui-m3e="${name}"]`;

const visit = async (
  page: Page,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(`/cases/list/${framework}${query}`);
  expect(response?.ok()).toBe(true);
  await expect(page.locator(fixtureRoot)).toHaveAttribute("data-ready", "");
};

const listRoot = (page: Page, id: string): Locator =>
  page.locator(`[data-list-id="${id}"]`);

const itemRoot = (page: Page, id: string): Locator =>
  page.locator(`[data-list-item-id="${id}"]`);

const expectNear = (
  actual: number | null | undefined,
  expected: number,
  tolerance = 0.75
): void => {
  expect(actual).not.toBeNull();
  expect(actual).toBeDefined();
  if (actual === undefined || actual === null) {
    return;
  }
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

const tokenColor = async (
  page: Page,
  role: string,
  property = "color"
): Promise<string> =>
  await page.evaluate(
    ({ name, prop }) => {
      const probe = document.createElement("span");
      document.body.append(probe);
      probe.style.setProperty(prop, `var(--md-sys-color-${name})`);
      const value = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return value;
    },
    { name: role, prop: property }
  );

const resolvedColor = async (page: Page, value: string): Promise<string> =>
  await page.evaluate((color) => {
    const probe = document.createElement("span");
    document.body.append(probe);
    probe.style.color = color;
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, value);

const mixedValueColor = async (
  page: Page,
  expression: string,
  opacity: number,
  property = "color"
): Promise<string> =>
  await page.evaluate(
    ({ alpha, prop, value }) => {
      const probe = document.createElement("span");
      document.body.append(probe);
      probe.style.setProperty(
        prop,
        `color-mix(in srgb, ${value} ${alpha * 100}%, transparent)`
      );
      const resolved = getComputedStyle(probe).getPropertyValue(prop);
      probe.remove();
      return resolved;
    },
    { alpha: opacity, prop: property, value: expression }
  );

const mixedTokenColor = async (
  page: Page,
  role: string,
  opacity: number,
  property = "color"
): Promise<string> =>
  await mixedValueColor(page, `var(--md-sys-color-${role})`, opacity, property);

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

const dropShadow = (computed: string): ParsedShadow => {
  const drops = parseShadows(computed).filter((shadow) => !shadow.inset);
  expect(drops).toHaveLength(1);
  const [shadow] = drops;
  if (shadow === undefined) {
    throw new TypeError("Missing drop box-shadow.");
  }
  return shadow;
};

interface ItemPaint {
  readonly avatarBackground: string | null;
  readonly avatarColor: string | null;
  readonly avatarFontSize: number | null;
  readonly avatarFontWeight: number | null;
  readonly backgroundColor: string;
  readonly boxShadow: string;
  readonly color: string;
  readonly cornerEE: number;
  readonly cornerES: number;
  readonly cornerSE: number;
  readonly cornerSS: number;
  readonly imageHeight: number | null;
  readonly imageRadius: number | null;
  readonly imageWidth: number | null;
  readonly labelColor: string;
  readonly labelFontSize: number;
  readonly labelLineHeight: number;
  readonly labelWeight: number;
  readonly leadingIconColor: string | null;
  readonly leadingIconHeight: number | null;
  readonly leadingIconWidth: number | null;
  readonly overlineColor: string | null;
  readonly overlineFontSize: number | null;
  readonly overlineLineHeight: number | null;
  readonly stateBackground: string;
  readonly stateOpacity: number;
  readonly supportingColor: string | null;
  readonly supportingFontSize: number | null;
  readonly supportingLineHeight: number | null;
  readonly supportingWeight: number | null;
  readonly trailingIconColor: string | null;
  readonly trailingTextColor: string | null;
  readonly trailingTextFontSize: number | null;
  readonly trailingTextFontWeight: number | null;
  readonly trailingTextLetterSpacing: number | null;
  readonly trailingTextLineHeight: number | null;
}

const paintOf = async (root: Locator): Promise<ItemPaint> =>
  await root.evaluate((element) => {
    const styleOf = (selector: string): CSSStyleDeclaration | null => {
      const node = element.querySelector(selector);
      return node instanceof HTMLElement ? getComputedStyle(node) : null;
    };
    const widthOf = (selector: string): number | null => {
      const node = element.querySelector(selector);
      return node instanceof HTMLElement
        ? node.getBoundingClientRect().width
        : null;
    };
    const heightOf = (selector: string): number | null => {
      const node = element.querySelector(selector);
      return node instanceof HTMLElement
        ? node.getBoundingClientRect().height
        : null;
    };
    const itemStyle = getComputedStyle(element);
    const stateLayer = element.querySelector(
      '[data-ui-m3e="list-state-layer"]'
    );
    const stateStyle =
      stateLayer instanceof HTMLElement
        ? getComputedStyle(stateLayer, "::before")
        : null;
    const labelStyle = styleOf('[data-ui-m3e="list-label"]');
    const supportingStyle = styleOf('[data-ui-m3e="list-supporting"]');
    const overlineStyle = styleOf('[data-ui-m3e="list-overline"]');
    const trailingStyle = styleOf('[data-ui-m3e="list-trailing-text"]');
    const leadingIconStyle = styleOf('[data-ui-m3e="list-leading-icon"]');
    const trailingIconStyle = styleOf('[data-ui-m3e="list-trailing-icon"]');
    const avatarStyle = styleOf('[data-ui-m3e="list-leading-avatar"]');
    const imageStyle = styleOf('[data-ui-m3e="list-leading-image"]');
    if (labelStyle === null) {
      throw new TypeError("Missing list label.");
    }
    return {
      avatarBackground: avatarStyle?.backgroundColor ?? null,
      avatarColor: avatarStyle?.color ?? null,
      avatarFontSize:
        avatarStyle === null ? null : Number.parseFloat(avatarStyle.fontSize),
      avatarFontWeight:
        avatarStyle === null ? null : Number(avatarStyle.fontWeight),
      backgroundColor: itemStyle.backgroundColor,
      boxShadow: itemStyle.boxShadow,
      color: itemStyle.color,
      cornerEE: Number.parseFloat(itemStyle.borderEndEndRadius),
      cornerES: Number.parseFloat(itemStyle.borderEndStartRadius),
      cornerSE: Number.parseFloat(itemStyle.borderStartEndRadius),
      cornerSS: Number.parseFloat(itemStyle.borderStartStartRadius),
      imageHeight: heightOf('[data-ui-m3e="list-leading-image"]'),
      imageRadius:
        imageStyle === null
          ? null
          : Number.parseFloat(imageStyle.borderStartStartRadius),
      imageWidth: widthOf('[data-ui-m3e="list-leading-image"]'),
      labelColor: labelStyle.color,
      labelFontSize: Number.parseFloat(labelStyle.fontSize),
      labelLineHeight: Number.parseFloat(labelStyle.lineHeight),
      labelWeight: Number(labelStyle.fontWeight),
      leadingIconColor: leadingIconStyle?.color ?? null,
      leadingIconHeight: heightOf('[data-ui-m3e="list-leading-icon"]'),
      leadingIconWidth: widthOf('[data-ui-m3e="list-leading-icon"]'),
      overlineColor: overlineStyle?.color ?? null,
      overlineFontSize:
        overlineStyle === null
          ? null
          : Number.parseFloat(overlineStyle.fontSize),
      overlineLineHeight:
        overlineStyle === null
          ? null
          : Number.parseFloat(overlineStyle.lineHeight),
      stateBackground: stateStyle?.backgroundColor ?? "rgba(0, 0, 0, 0)",
      stateOpacity: stateStyle === null ? 0 : Number(stateStyle.opacity),
      supportingColor: supportingStyle?.color ?? null,
      supportingFontSize:
        supportingStyle === null
          ? null
          : Number.parseFloat(supportingStyle.fontSize),
      supportingLineHeight:
        supportingStyle === null
          ? null
          : Number.parseFloat(supportingStyle.lineHeight),
      supportingWeight:
        supportingStyle === null ? null : Number(supportingStyle.fontWeight),
      trailingIconColor: trailingIconStyle?.color ?? null,
      trailingTextColor: trailingStyle?.color ?? null,
      trailingTextFontSize:
        trailingStyle === null
          ? null
          : Number.parseFloat(trailingStyle.fontSize),
      trailingTextFontWeight:
        trailingStyle === null ? null : Number(trailingStyle.fontWeight),
      trailingTextLetterSpacing:
        trailingStyle === null
          ? null
          : Number.parseFloat(trailingStyle.letterSpacing),
      trailingTextLineHeight:
        trailingStyle === null
          ? null
          : Number.parseFloat(trailingStyle.lineHeight),
    };
  });

const rounded = (value: number, places: number): number =>
  Math.round(value * 10 ** places) / 10 ** places;

const expectItemPaint = async (
  root: Locator,
  expected: Partial<
    Pick<
      ItemPaint,
      | "backgroundColor"
      | "color"
      | "cornerEE"
      | "cornerES"
      | "cornerSE"
      | "cornerSS"
      | "labelColor"
      | "stateBackground"
      | "stateOpacity"
      | "supportingColor"
      | "trailingTextColor"
    >
  >
): Promise<void> => {
  const expectedRecord = {
    ...(expected.backgroundColor === undefined
      ? {}
      : { backgroundColor: expected.backgroundColor }),
    ...(expected.color === undefined ? {} : { color: expected.color }),
    ...(expected.cornerEE === undefined
      ? {}
      : { cornerEE: rounded(expected.cornerEE, 2) }),
    ...(expected.cornerES === undefined
      ? {}
      : { cornerES: rounded(expected.cornerES, 2) }),
    ...(expected.cornerSE === undefined
      ? {}
      : { cornerSE: rounded(expected.cornerSE, 2) }),
    ...(expected.cornerSS === undefined
      ? {}
      : { cornerSS: rounded(expected.cornerSS, 2) }),
    ...(expected.labelColor === undefined
      ? {}
      : { labelColor: expected.labelColor }),
    ...(expected.stateBackground === undefined
      ? {}
      : { stateBackground: expected.stateBackground }),
    ...(expected.stateOpacity === undefined
      ? {}
      : { stateOpacity: rounded(expected.stateOpacity, 2) }),
    ...(expected.supportingColor === undefined
      ? {}
      : { supportingColor: expected.supportingColor }),
    ...(expected.trailingTextColor === undefined
      ? {}
      : { trailingTextColor: expected.trailingTextColor }),
  };
  await expect
    .poll(async () => {
      const paint = await paintOf(root);
      return JSON.stringify({
        ...(expected.backgroundColor === undefined
          ? {}
          : { backgroundColor: paint.backgroundColor }),
        ...(expected.color === undefined ? {} : { color: paint.color }),
        ...(expected.cornerEE === undefined
          ? {}
          : { cornerEE: rounded(paint.cornerEE, 2) }),
        ...(expected.cornerES === undefined
          ? {}
          : { cornerES: rounded(paint.cornerES, 2) }),
        ...(expected.cornerSE === undefined
          ? {}
          : { cornerSE: rounded(paint.cornerSE, 2) }),
        ...(expected.cornerSS === undefined
          ? {}
          : { cornerSS: rounded(paint.cornerSS, 2) }),
        ...(expected.labelColor === undefined
          ? {}
          : { labelColor: paint.labelColor }),
        ...(expected.stateBackground === undefined
          ? {}
          : { stateBackground: paint.stateBackground }),
        ...(expected.stateOpacity === undefined
          ? {}
          : { stateOpacity: rounded(paint.stateOpacity, 2) }),
        ...(expected.supportingColor === undefined
          ? {}
          : { supportingColor: paint.supportingColor }),
        ...(expected.trailingTextColor === undefined
          ? {}
          : { trailingTextColor: paint.trailingTextColor }),
      });
    })
    .toBe(JSON.stringify(expectedRecord));
};

interface ControlPaint {
  readonly boxBackground: string | null;
  readonly boxColor: string | null;
  readonly boxHeight: number | null;
  readonly boxRadius: number | null;
  readonly boxShadow: string | null;
  readonly boxWidth: number | null;
  readonly dotBackground: string | null;
  readonly glyphOffset: number | null;
  readonly kind: string | null;
  readonly thumbBackground: string | null;
  readonly thumbHeight: number | null;
  readonly thumbWidth: number | null;
  readonly trackBackground: string | null;
  readonly trackBorderColor: string | null;
  readonly trackBorderWidth: number | null;
  readonly trackHeight: number | null;
  readonly trackWidth: number | null;
}

const controlPaintOf = async (root: Locator): Promise<ControlPaint> =>
  await root.evaluate((element) => {
    const control = element.querySelector(
      '[data-ui-m3e="list-selection-control"]'
    );
    if (!(control instanceof HTMLElement)) {
      return {
        boxBackground: null,
        boxColor: null,
        boxHeight: null,
        boxRadius: null,
        boxShadow: null,
        boxWidth: null,
        dotBackground: null,
        glyphOffset: null,
        kind: null,
        thumbBackground: null,
        thumbHeight: null,
        thumbWidth: null,
        trackBackground: null,
        trackBorderColor: null,
        trackBorderWidth: null,
        trackHeight: null,
        trackWidth: null,
      };
    }
    const box = control.querySelector('[data-ui-m3e="list-control-box"]');
    const dot = control.querySelector('[data-ui-m3e="list-control-dot"]');
    const glyph = control.querySelector('[data-ui-m3e="list-control-glyph"]');
    const track = control.querySelector('[data-ui-m3e="list-control-track"]');
    const thumb = control.querySelector('[data-ui-m3e="list-control-thumb"]');
    const boxStyle = box instanceof HTMLElement ? getComputedStyle(box) : null;
    const dotStyle = dot instanceof HTMLElement ? getComputedStyle(dot) : null;
    const glyphStyle =
      glyph instanceof SVGPathElement ? getComputedStyle(glyph) : null;
    const trackStyle =
      track instanceof HTMLElement ? getComputedStyle(track) : null;
    const thumbStyle =
      thumb instanceof HTMLElement ? getComputedStyle(thumb) : null;
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const rect = (node: Element | null): DOMRect | null =>
      node === null ? null : node.getBoundingClientRect();
    const boxRect = rect(box);
    const trackRect = rect(track);
    const thumbRect = rect(thumb);
    return {
      boxBackground: boxStyle?.backgroundColor ?? null,
      boxColor: boxStyle?.color ?? null,
      boxHeight: boxRect?.height ?? null,
      boxRadius:
        boxStyle === null
          ? null
          : Number.parseFloat(boxStyle.borderTopLeftRadius),
      boxShadow: boxStyle?.boxShadow ?? null,
      boxWidth: boxRect?.width ?? null,
      dotBackground: dotStyle?.backgroundColor ?? null,
      glyphOffset:
        glyphStyle === null
          ? null
          : Number.parseFloat(glyphStyle.strokeDashoffset),
      kind: control.dataset.control ?? null,
      thumbBackground: thumbStyle?.backgroundColor ?? null,
      thumbHeight: thumbRect?.height ?? null,
      thumbWidth: thumbRect?.width ?? null,
      trackBackground: trackStyle?.backgroundColor ?? null,
      trackBorderColor: trackStyle?.borderTopColor ?? null,
      trackBorderWidth:
        trackStyle === null
          ? null
          : Number.parseFloat(trackStyle.borderTopWidth),
      trackHeight: trackRect?.height ?? null,
      trackWidth: trackRect?.width ?? null,
    };
  });

const expectControlPaint = async (
  root: Locator,
  expected: Partial<
    Pick<ControlPaint, "boxBackground" | "dotBackground" | "glyphOffset">
  >
): Promise<void> => {
  const expectedRecord = {
    ...(expected.boxBackground === undefined
      ? {}
      : { boxBackground: expected.boxBackground }),
    ...(expected.dotBackground === undefined
      ? {}
      : { dotBackground: expected.dotBackground }),
    ...(expected.glyphOffset === undefined || expected.glyphOffset === null
      ? {}
      : { glyphOffset: rounded(expected.glyphOffset, 1) }),
  };
  await expect
    .poll(async () => {
      const paint = await controlPaintOf(root);
      return JSON.stringify({
        ...(expected.boxBackground === undefined
          ? {}
          : { boxBackground: paint.boxBackground }),
        ...(expected.dotBackground === undefined
          ? {}
          : { dotBackground: paint.dotBackground }),
        ...(expected.glyphOffset === undefined || paint.glyphOffset === null
          ? {}
          : { glyphOffset: rounded(paint.glyphOffset, 1) }),
      });
    })
    .toBe(JSON.stringify(expectedRecord));
};

interface BoxRect {
  readonly bottom: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly width: number;
}

interface ItemGeometry {
  readonly box: BoxRect;
  readonly columnGap: number;
  readonly paddingBlockEnd: number;
  readonly paddingBlockStart: number;
  readonly paddingInlineEnd: number;
  readonly paddingInlineStart: number;
}

const geometryOf = async (root: Locator): Promise<ItemGeometry> =>
  await root.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      box: {
        bottom: rect.bottom,
        height: rect.height,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        width: rect.width,
      },
      columnGap: Number.parseFloat(style.columnGap),
      paddingBlockEnd: Number.parseFloat(style.paddingBottom),
      paddingBlockStart: Number.parseFloat(style.paddingTop),
      paddingInlineEnd: Number.parseFloat(style.paddingRight),
      paddingInlineStart: Number.parseFloat(style.paddingLeft),
    };
  });

interface TransitionEntry {
  readonly delayMs: number;
  readonly durationMs: number;
  readonly property: string;
}

const transitionsOf = async (
  locator: Locator,
  pseudo?: string
): Promise<readonly TransitionEntry[]> =>
  await locator.evaluate((element, pseudoElement) => {
    const style =
      pseudoElement === undefined
        ? getComputedStyle(element)
        : getComputedStyle(element, pseudoElement);
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const parse = (value: string): number[] =>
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
    const properties = style.transitionProperty
      .split(",")
      .map((part) => part.trim());
    const durations = parse(style.transitionDuration);
    const delays = parse(style.transitionDelay);
    return properties.map((property, index) => ({
      delayMs: delays[index] ?? 0,
      durationMs: durations[index] ?? 0,
      property,
    }));
  }, pseudo);

const durationFor = (
  entries: readonly TransitionEntry[],
  matcher: (property: string) => boolean
): number[] =>
  entries
    .filter((entry) => matcher(entry.property))
    .map((entry) => entry.durationMs);

const expectDuration = async (
  locator: Locator,
  matcher: (property: string) => boolean,
  expectedMs: number,
  pseudo?: string
): Promise<void> => {
  const durations = durationFor(await transitionsOf(locator, pseudo), matcher);
  expect(durations.length).toBeGreaterThan(0);
  for (const duration of durations) {
    expect(Math.abs(duration - expectedMs)).toBeLessThanOrEqual(1);
  }
};

const itemEffectProperties = [
  "background-color",
  "box-shadow",
  "color",
] as const;

const expectItemTransitions = (
  entries: readonly TransitionEntry[],
  spatialMs: number,
  effectsMs: number,
  tolerance = 1
): void => {
  const radiusDurations = durationFor(entries, (property) =>
    property.includes("radius")
  );
  expect(radiusDurations.length).toBeGreaterThanOrEqual(4);
  for (const duration of radiusDurations) {
    expect(Math.abs(duration - spatialMs)).toBeLessThanOrEqual(tolerance);
  }
  for (const property of itemEffectProperties) {
    const durations = durationFor(
      entries,
      (candidate) => candidate === property
    );
    expect(durations.length).toBeGreaterThan(0);
    for (const duration of durations) {
      expect(Math.abs(duration - effectsMs)).toBeLessThanOrEqual(tolerance);
    }
  }
};

const directionalIconMatrix = async (
  page: Page
): Promise<{ readonly a: number; readonly d: number }> =>
  await itemRoot(page, "slot-avatar").evaluate((element) => {
    const icon = element.querySelector(
      '[data-ui-m3e="list-trailing-icon"] svg'
    );
    if (!(icon instanceof SVGElement)) {
      throw new TypeError("Missing directional trailing icon.");
    }
    const { transform } = getComputedStyle(icon);
    const matrix = new DOMMatrixReadOnly(
      transform === "none" ? undefined : transform
    );
    return { a: matrix.a, d: matrix.d };
  });

const activeListItem = async (page: Page): Promise<string | null> =>
  await page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) {
      return null;
    }
    if (active.matches("[data-list-item-id]")) {
      return active.dataset.listItemId ?? null;
    }
    if (
      active.matches(
        '[data-ui-m3e="list-item-primary"], [data-ui-m3e="list-action"]'
      )
    ) {
      const item = active.closest("[data-list-item-id]");
      if (item instanceof HTMLElement) {
        return `${item.dataset.listItemId ?? ""}:${active.dataset.listActionId ?? "primary"}`;
      }
    }
    return null;
  });

const resetKeyboardStart = async (page: Page): Promise<void> => {
  await page.locator('[data-list-section="sizes"] h2').click();
};

const clearFocus = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
};

const focusTabStop = async (
  page: Page,
  listId: string
): Promise<string | null> => {
  await resetKeyboardStart(page);
  for (let step = 0; step < 160; step += 1) {
    await page.keyboard.press("Tab");
    const active = await activeListItem(page);
    if (active === null) {
      continue;
    }
    const inList = await page
      .locator(`[data-list-id="${listId}"]`)
      .evaluate(
        (element, activeId) =>
          element.querySelector(`[data-list-item-id="${activeId}"]`) !== null,
        active.split(":")[0] ?? active
      );
    if (inList) {
      return active;
    }
  }
  throw new Error(`Could not tab to list ${listId}.`);
};

const focusItem = async (
  page: Page,
  listId: string,
  itemId: string
): Promise<void> => {
  const first = await focusTabStop(page, listId);
  if (first === itemId) {
    return;
  }
  for (let step = 0; step < 20; step += 1) {
    await page.keyboard.press("ArrowDown");
    if ((await activeListItem(page)) === itemId) {
      return;
    }
  }
  throw new Error(`Could not focus item ${itemId}.`);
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
  readonly borderWidth: number;
  readonly chainOpacity: number;
  readonly contrast: number;
  readonly corner: number;
  readonly inset: number;
  readonly pseudoOpacity: number;
}

const ringRenderOf = async (page: Page, root: Locator): Promise<RingRender> => {
  const style = await root.evaluate((element) => {
    const stateLayer = element.querySelector(
      '[data-ui-m3e="list-state-layer"]'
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
      borderWidth: Number.parseFloat(pseudo.borderTopWidth),
      chainOpacity,
      corner: Number.parseFloat(pseudo.borderStartStartRadius),
      inset: Number.parseFloat(pseudo.top),
      pseudoOpacity: Number.parseFloat(pseudo.opacity),
    };
  });
  await root.scrollIntoViewIfNeeded();
  const box = await root.boundingBox();
  const viewport = page.viewportSize();
  if (box === null || viewport === null) {
    throw new TypeError("Missing List ring bounds.");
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
  const background = pixelAt(centerX, box.y - 7);
  let contrast = 0;
  for (
    let x = Math.floor(centerX - box.width / 4);
    x <= Math.ceil(centerX + box.width / 4);
    x += 4
  ) {
    for (let y = Math.floor(box.y - 5); y <= Math.ceil(box.y - 2); y += 1) {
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
  expect(ring.borderWidth).toBeCloseTo(pinnedList.focusThickness, 1);
  expect(ring.inset).toBeCloseTo(
    -(pinnedList.focusGap + pinnedList.focusThickness),
    1
  );
  expect(ring.corner).toBeCloseTo(
    pinnedList.itemFocusedShape +
      pinnedList.focusGap +
      pinnedList.focusThickness,
    1
  );
  expect(ring.contrast).toBeGreaterThanOrEqual(minimumContrast);
  return ring;
};

test("List server markup is usable before hydration in every framework", async ({
  browser,
}) => {
  const selectSpecimens = allSpecimens.filter(
    (specimen) => specimen.kind === "select"
  );
  for (const framework of frameworks) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const response = await page.goto(`/cases/list/${framework}`);
      expect(response?.ok()).toBe(true);
      await expect(page.locator("[data-list-item-id]")).toHaveCount(
        allItems.length
      );
      await expect(page.getByRole("listbox")).toHaveCount(
        selectSpecimens.length
      );
      await expect(page.locator("[data-list-id]")).toHaveCount(
        allSpecimens.length
      );
      for (const specimen of selectSpecimens) {
        await expect(
          page.locator(`[data-list-id="${specimen.id}"]`)
        ).toHaveAttribute("aria-label", specimen.label);
        await expect(
          page.locator(`[data-list-id="${specimen.id}"] [role="option"]`)
        ).toHaveCount(specimen.items.length);
      }
      const standardSelected = page.locator(
        '[data-list-id="single-standard"] [data-list-item-id="single-std-standard"]'
      );
      await expect(standardSelected).toHaveAttribute("aria-selected", "true");
      await expect(standardSelected).toHaveAttribute("data-selected", "true");
      await expectItemPaint(standardSelected, {
        backgroundColor: await tokenColor(
          page,
          listColorRoles.selectedContainer,
          "background-color"
        ),
      });
      await expect(itemRoot(page, "multi-std-fax")).toBeDisabled();
      await expect(itemRoot(page, "multi-std-fax")).toHaveAttribute(
        "aria-selected",
        "false"
      );
      await expect(
        page.getByRole("option", { name: /Standard/u })
      ).toHaveAttribute("aria-selected", "true");
      const firstAction = itemRoot(page, "action-profile");
      await expect(firstAction).toHaveAttribute("type", "button");
      await expect(page.locator("#list-result")).toHaveText("");
      await expect(page.locator("#list-result")).toHaveAttribute(
        "data-count",
        "0"
      );
      await itemRoot(page, "single-std-express").click();
      await expect(itemRoot(page, "single-std-express")).toHaveAttribute(
        "aria-selected",
        "false"
      );
      await expect(standardSelected).toHaveAttribute("aria-selected", "true");
    } finally {
      await context.close();
    }
  }
});

test("List exposes the same Parts and accessibility tree across Launch Frameworks", async ({
  page,
}) => {
  const snapshots = [];
  for (const framework of frameworks) {
    await visit(page, framework);
    const tree = await page.locator(fixtureRoot).ariaSnapshot();
    const snapshot = await page.evaluate(
      ({ accessibilityTree, name }) =>
        window.listFixture.snapshot(name, accessibilityTree),
      { accessibilityTree: tree, name: framework }
    );
    snapshots.push(snapshot);
  }
  const parity = await page.evaluate(
    (items) => window.listFixture.parity(items),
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
  test(`${framework} renders list variants, sizes, slots and dividers`, async ({
    page,
  }) => {
    await visit(page, framework);
    await expect(page.locator("[data-list-id]")).toHaveCount(
      allSpecimens.length
    );
    for (const specimen of allSpecimens) {
      const root = listRoot(page, specimen.id);
      await expect(root).toBeVisible();
      await expect(root).toHaveAttribute("data-variant", specimen.variant);
      await expect(root).toHaveAttribute("data-selection", specimen.selection);
      await expect(root).toHaveAttribute(
        "role",
        specimen.kind === "select" ? "listbox" : "list"
      );
      await expect(root).toHaveAttribute("aria-label", specimen.label);
      const radius = await root.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).borderTopLeftRadius)
      );
      expectNear(radius, pinnedList.containerShape);
    }

    const sizeCases = [
      { height: pinnedList.oneLineHeight, id: "size-one" },
      { height: pinnedList.twoLineHeight, id: "size-two" },
      { height: pinnedList.threeLineHeight, id: "size-three" },
      { height: pinnedList.oneLineHeight, id: "size-seg-one" },
      { height: pinnedList.twoLineHeight, id: "size-seg-two" },
      { height: pinnedList.threeLineHeight, id: "size-seg-three" },
    ] as const;
    for (const item of sizeCases) {
      const root = itemRoot(page, item.id);
      await expect(root).toBeVisible();
      const geometry = await geometryOf(root);
      expectNear(geometry.box.height, item.height);
      expectNear(geometry.paddingInlineStart, pinnedList.itemLeadingSpace);
      expectNear(geometry.paddingInlineEnd, pinnedList.itemTrailingSpace);
      expectNear(geometry.paddingBlockStart, pinnedList.itemTopSpace);
      expectNear(geometry.paddingBlockEnd, pinnedList.itemBottomSpace);
      expectNear(geometry.columnGap, pinnedList.itemBetweenSpace);
    }

    const onePaint = await paintOf(itemRoot(page, "size-one"));
    expect(onePaint.labelFontSize).toBe(16);
    expect(onePaint.labelLineHeight).toBe(24);
    expect(onePaint.labelWeight).toBe(400);
    const twoPaint = await paintOf(itemRoot(page, "size-two"));
    expect(twoPaint.supportingFontSize).toBe(14);
    expect(twoPaint.supportingLineHeight).toBe(20);
    expect(twoPaint.supportingWeight).toBe(400);
    const threePaint = await paintOf(itemRoot(page, "size-three"));
    expect(threePaint.overlineFontSize).toBe(11);
    expect(threePaint.overlineLineHeight).toBe(16);
    const threeGeometry = await itemRoot(page, "size-three").evaluate(
      (element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const overline = element.querySelector('[data-ui-m3e="list-overline"]');
        if (!(overline instanceof HTMLElement)) {
          throw new TypeError("Missing overline.");
        }
        return {
          align: style.alignItems,
          overlineTop: overline.getBoundingClientRect().top - rect.top,
        };
      }
    );
    expect(threeGeometry.align).not.toBe("center");
    expectNear(threeGeometry.overlineTop, pinnedList.itemTopSpace);
    const oneCenter = await itemRoot(page, "size-one").evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const label = element.querySelector('[data-ui-m3e="list-label"]');
      if (!(label instanceof HTMLElement)) {
        throw new TypeError("Missing label.");
      }
      const labelRect = label.getBoundingClientRect();
      return (
        labelRect.top + labelRect.height / 2 - (rect.top + rect.height / 2)
      );
    });
    expectNear(oneCenter, 0, 1);

    const standardSizeList = await listRoot(page, "sizes-standard").evaluate(
      (element) => Number.parseFloat(getComputedStyle(element).rowGap)
    );
    expect(standardSizeList).toBe(0);
    const segmentedSizeList = await listRoot(page, "sizes-segmented").evaluate(
      (element) => Number.parseFloat(getComputedStyle(element).rowGap)
    );
    expectNear(segmentedSizeList, pinnedList.segmentedGap);

    const firstSeg = await paintOf(itemRoot(page, "size-seg-one"));
    expectNear(firstSeg.cornerSS, pinnedList.containerShape);
    expectNear(firstSeg.cornerSE, pinnedList.containerShape);
    expectNear(firstSeg.cornerES, pinnedList.itemExpressiveShape);
    expectNear(firstSeg.cornerEE, pinnedList.itemExpressiveShape);
    const middleSeg = await paintOf(itemRoot(page, "size-seg-two"));
    expectNear(middleSeg.cornerSS, pinnedList.itemExpressiveShape);
    expectNear(middleSeg.cornerSE, pinnedList.itemExpressiveShape);
    expectNear(middleSeg.cornerES, pinnedList.itemExpressiveShape);
    expectNear(middleSeg.cornerEE, pinnedList.itemExpressiveShape);
    const lastSeg = await paintOf(itemRoot(page, "size-seg-three"));
    expectNear(lastSeg.cornerSS, pinnedList.itemExpressiveShape);
    expectNear(lastSeg.cornerSE, pinnedList.itemExpressiveShape);
    expectNear(lastSeg.cornerES, pinnedList.containerShape);
    expectNear(lastSeg.cornerEE, pinnedList.containerShape);

    const iconPaint = await paintOf(itemRoot(page, "slot-icon"));
    expectNear(iconPaint.leadingIconWidth, pinnedList.leadingIconSize);
    expectNear(iconPaint.leadingIconHeight, pinnedList.leadingIconSize);
    expect(iconPaint.leadingIconColor).toBe(
      await tokenColor(page, listColorRoles.leadingIcon)
    );
    expect(iconPaint.trailingTextColor).toBe(
      await tokenColor(page, listColorRoles.trailingText)
    );
    expect(iconPaint.trailingTextFontSize).toBe(11);
    expect(iconPaint.trailingTextLineHeight).toBe(16);
    expect(iconPaint.trailingTextFontWeight).toBe(500);
    expect(iconPaint.trailingTextLetterSpacing).toBeCloseTo(0.5, 1);

    const avatarPaint = await paintOf(itemRoot(page, "slot-avatar"));
    expect(avatarPaint.avatarBackground).toBe(
      await tokenColor(page, listColorRoles.avatarContainer, "background-color")
    );
    expect(avatarPaint.avatarColor).toBe(
      await tokenColor(page, listColorRoles.avatarLabel)
    );
    expect(avatarPaint.avatarFontSize).toBe(16);
    expect(avatarPaint.avatarFontWeight).toBe(500);
    const avatarBox = await itemRoot(page, "slot-avatar")
      .locator(marker("list-leading-avatar"))
      .boundingBox();
    expectNear(avatarBox?.width, pinnedList.leadingAvatarSize);
    expectNear(avatarBox?.height, pinnedList.leadingAvatarSize);
    const avatarRadius = await itemRoot(page, "slot-avatar")
      .locator(marker("list-leading-avatar"))
      .evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
    expect(avatarRadius).toMatch(/50%|20px/u);

    const imagePaint = await paintOf(itemRoot(page, "slot-image"));
    expectNear(imagePaint.imageWidth, pinnedList.leadingImageSize);
    expectNear(imagePaint.imageHeight, pinnedList.leadingImageSize);
    expectNear(imagePaint.imageRadius, pinnedList.leadingImageShape);

    const switchControl = await controlPaintOf(itemRoot(page, "slot-switch"));
    expect(switchControl.kind).toBe("switch");
    expectNear(switchControl.trackWidth, 52);
    expectNear(switchControl.trackHeight, 32);
    expectNear(switchControl.trackBorderWidth, 2);
    expectNear(switchControl.thumbWidth, 24);
    expectNear(switchControl.thumbHeight, 24);
    expect(switchControl.trackBorderColor).toBe(
      await tokenColor(page, "outline")
    );
    expect(switchControl.trackBackground).toBe(
      await tokenColor(page, "surface-container-highest", "background-color")
    );
    expect(switchControl.thumbBackground).toBe(
      await tokenColor(page, "outline", "background-color")
    );

    const checkboxControl = await controlPaintOf(
      itemRoot(page, "slot-seg-checkbox")
    );
    expect(checkboxControl.kind).toBe("checkbox");
    expectNear(checkboxControl.boxWidth, 18);
    expectNear(checkboxControl.boxHeight, 18);
    expectNear(checkboxControl.boxRadius, 2);
    expect(checkboxControl.boxBackground).toBe("rgba(0, 0, 0, 0)");
    expect(checkboxControl.glyphOffset).toBeCloseTo(1, 1);
    expect(insetShadow(checkboxControl.boxShadow ?? "").spread).toBe(2);
    expect(
      await resolvedColor(
        page,
        insetShadow(checkboxControl.boxShadow ?? "").color
      )
    ).toBe(await tokenColor(page, listColorRoles.leadingIcon));

    const radioControl = await controlPaintOf(itemRoot(page, "slot-seg-radio"));
    expect(radioControl.kind).toBe("radio");
    expectNear(radioControl.boxWidth, 20);
    expectNear(radioControl.boxHeight, 20);
    expect(radioControl.dotBackground).toBe("rgba(0, 0, 0, 0)");
    expect(insetShadow(radioControl.boxShadow ?? "").spread).toBe(2);

    const divider = page.locator(
      '[data-list-id="slots-dividers"] [data-ui-m3e="list-divider"]'
    );
    await expect(divider).toHaveAttribute("role", "presentation");
    await expect(divider).toHaveAttribute("aria-hidden", "true");
    const dividerMetrics = await divider.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const list = element.closest('[data-ui-m3e="list"]');
      if (!(list instanceof HTMLElement)) {
        throw new TypeError("Missing list.");
      }
      const listRect = list.getBoundingClientRect();
      return {
        background: style.backgroundColor,
        blockSize: rect.height,
        leftInset: rect.left - listRect.left,
        marginBlockEnd: Number.parseFloat(style.marginBottom),
        marginBlockStart: Number.parseFloat(style.marginTop),
        rightInset: listRect.right - rect.right,
      };
    });
    expectNear(dividerMetrics.blockSize, 1, 0.5);
    expectNear(dividerMetrics.leftInset, pinnedList.dividerLeadingSpace);
    expectNear(dividerMetrics.rightInset, pinnedList.dividerTrailingSpace);
    expectNear(dividerMetrics.marginBlockStart, pinnedList.dividerTopSpace);
    expectNear(dividerMetrics.marginBlockEnd, pinnedList.dividerBottomSpace);
    expect(dividerMetrics.background).toBe(
      await tokenColor(page, listColorRoles.divider, "background-color")
    );
  });

  test(`${framework} supports selection, roving keyboard focus and actions`, async ({
    page,
  }) => {
    await visit(page, framework);
    const selectedBackground = await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    );
    const selectedText = await tokenColor(page, listColorRoles.selectedLabel);
    const unselectedSurface = await tokenColor(
      page,
      listColorRoles.surface,
      "background-color"
    );

    const singleList = listRoot(page, "single-standard");
    await expect(singleList).toHaveAttribute("role", "listbox");
    await expect(singleList).not.toHaveAttribute(
      "aria-multiselectable",
      "true"
    );
    await expectItemPaint(itemRoot(page, "single-std-standard"), {
      backgroundColor: selectedBackground,
    });
    await itemRoot(page, "single-std-express").click();
    await expect(itemRoot(page, "single-std-express")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(itemRoot(page, "single-std-standard")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await expectItemPaint(itemRoot(page, "single-std-express"), {
      backgroundColor: selectedBackground,
      labelColor: selectedText,
      trailingTextColor: selectedText,
    });
    await expectItemPaint(itemRoot(page, "single-std-standard"), {
      backgroundColor: unselectedSurface,
    });
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-item",
      "single-std-express"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-selected",
      "true"
    );
    await itemRoot(page, "single-std-express").click();
    await expect(itemRoot(page, "single-std-express")).toHaveAttribute(
      "aria-selected",
      "true"
    );

    const radioSelected = await controlPaintOf(
      itemRoot(page, "single-std-express")
    );
    expect(radioSelected.kind).toBe("radio");
    expect(insetShadow(radioSelected.boxShadow ?? "").spread).toBe(2);
    expect(insetShadow(radioSelected.boxShadow ?? "").color).toBe(
      await tokenColor(page, "primary", "background-color")
    );
    await expectControlPaint(itemRoot(page, "single-std-express"), {
      dotBackground: await tokenColor(page, "primary", "background-color"),
    });
    const radioUnselected = await controlPaintOf(
      itemRoot(page, "single-std-pickup")
    );
    expect(radioUnselected.dotBackground).toBe("rgba(0, 0, 0, 0)");
    expect(
      await resolvedColor(
        page,
        insetShadow(radioUnselected.boxShadow ?? "").color
      )
    ).toBe(await tokenColor(page, listColorRoles.leadingIcon));

    const firstTab = await focusTabStop(page, "single-standard");
    expect(firstTab).toBe("single-std-express");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("single-std-pickup");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("single-std-standard");
    await page.keyboard.press("ArrowUp");
    expect(await activeListItem(page)).toBe("single-std-pickup");
    await page.keyboard.press("Home");
    expect(await activeListItem(page)).toBe("single-std-standard");
    await page.keyboard.press("End");
    expect(await activeListItem(page)).toBe("single-std-pickup");
    await page.keyboard.press("Space");
    await expect(itemRoot(page, "single-std-pickup")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("single-std-standard");
    await page.keyboard.press("Enter");
    await expect(itemRoot(page, "single-std-standard")).toHaveAttribute(
      "aria-selected",
      "true"
    );

    const disabledSingle = itemRoot(page, "single-std-overnight");
    const disabledSingleBox = await disabledSingle.boundingBox();
    if (disabledSingleBox === null) {
      throw new TypeError("Missing disabled option bounds.");
    }
    const singleCount = await page
      .locator("#list-result")
      .getAttribute("data-count");
    await page.mouse.click(
      disabledSingleBox.x + disabledSingleBox.width / 2,
      disabledSingleBox.y + disabledSingleBox.height / 2
    );
    await expect(disabledSingle).toHaveAttribute("aria-selected", "false");
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-count",
      singleCount ?? "0"
    );
    await expect(disabledSingle).toHaveJSProperty("disabled", true);

    const multiList = listRoot(page, "multi-standard");
    await expect(multiList).toHaveAttribute("role", "listbox");
    await expect(multiList).toHaveAttribute("aria-multiselectable", "true");
    await expect(itemRoot(page, "multi-std-email")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(itemRoot(page, "multi-std-sms")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await expect(itemRoot(page, "multi-std-push")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    const selectedCheckbox = await controlPaintOf(
      itemRoot(page, "multi-std-email")
    );
    expect(selectedCheckbox.kind).toBe("checkbox");
    expect(selectedCheckbox.boxBackground).toBe(
      await tokenColor(page, "primary", "background-color")
    );
    expect(selectedCheckbox.boxColor).toBe(
      await tokenColor(page, "on-primary")
    );
    expect(selectedCheckbox.glyphOffset).toBeCloseTo(0, 1);
    const unselectedCheckbox = await controlPaintOf(
      itemRoot(page, "multi-std-sms")
    );
    expect(unselectedCheckbox.boxBackground).toBe("rgba(0, 0, 0, 0)");
    expect(unselectedCheckbox.glyphOffset).toBeCloseTo(1, 1);
    await itemRoot(page, "multi-std-sms").click();
    await expect(itemRoot(page, "multi-std-sms")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expectControlPaint(itemRoot(page, "multi-std-sms"), {
      boxBackground: await tokenColor(page, "primary", "background-color"),
      glyphOffset: 0,
    });
    await expect(itemRoot(page, "multi-std-email")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expectItemPaint(itemRoot(page, "multi-std-sms"), {
      backgroundColor: selectedBackground,
    });
    await itemRoot(page, "multi-std-email").click();
    await expect(itemRoot(page, "multi-std-email")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await expectItemPaint(itemRoot(page, "multi-std-email"), {
      backgroundColor: unselectedSurface,
    });
    await expectControlPaint(itemRoot(page, "multi-std-email"), {
      boxBackground: "rgba(0, 0, 0, 0)",
      glyphOffset: 1,
    });
    const multiTab = await focusTabStop(page, "multi-standard");
    expect(multiTab).toBe("multi-std-email");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("multi-std-sms");
    await page.keyboard.press("Space");
    await expect(itemRoot(page, "multi-std-sms")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await page.keyboard.press("Enter");
    await expect(itemRoot(page, "multi-std-sms")).toHaveAttribute(
      "aria-selected",
      "true"
    );

    const disabledMulti = itemRoot(page, "multi-std-fax");
    const disabledMultiBox = await disabledMulti.boundingBox();
    if (disabledMultiBox === null) {
      throw new TypeError("Missing disabled multi option bounds.");
    }
    await page.mouse.click(
      disabledMultiBox.x + disabledMultiBox.width / 2,
      disabledMultiBox.y + disabledMultiBox.height / 2
    );
    await expect(disabledMulti).toHaveAttribute("aria-selected", "false");
    await expect(disabledMulti).not.toHaveAttribute("data-ui-m3e-pressed", "");

    const segmentedMulti = listRoot(page, "multi-segmented");
    await expect(segmentedMulti).toHaveAttribute(
      "aria-multiselectable",
      "true"
    );
    await itemRoot(page, "multi-seg-home").click();
    await expect(itemRoot(page, "multi-seg-home")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    const trailingSelected = await controlPaintOf(
      itemRoot(page, "multi-seg-home")
    );
    expect(trailingSelected.kind).toBe("checkbox");
    await expectControlPaint(itemRoot(page, "multi-seg-home"), {
      boxBackground: await tokenColor(page, "primary", "background-color"),
      glyphOffset: 0,
    });
    await itemRoot(page, "multi-seg-work").click();
    await expect(itemRoot(page, "multi-seg-work")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await expectControlPaint(itemRoot(page, "multi-seg-work"), {
      boxBackground: "rgba(0, 0, 0, 0)",
      glyphOffset: 1,
    });

    const singleSegment = listRoot(page, "single-segmented");
    await expect(singleSegment).toHaveAttribute("role", "listbox");
    await itemRoot(page, "single-seg-morning").click();
    await expect(itemRoot(page, "single-seg-morning")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(itemRoot(page, "single-seg-focus")).toHaveAttribute(
      "aria-selected",
      "false"
    );
    await expectItemPaint(itemRoot(page, "single-seg-morning"), {
      backgroundColor: selectedBackground,
      labelColor: selectedText,
    });
    const segmentedRadio = await controlPaintOf(
      itemRoot(page, "single-seg-morning")
    );
    expect(segmentedRadio.kind).toBe("radio");
    await expectControlPaint(itemRoot(page, "single-seg-morning"), {
      dotBackground: await tokenColor(page, "primary", "background-color"),
    });

    const actionList = listRoot(page, "action-standard");
    await expect(actionList).toHaveAttribute("role", "list");
    await expect(
      page.locator('[data-list-row="action-profile"]')
    ).toHaveAttribute("role", "listitem");
    await expect(itemRoot(page, "action-profile")).toHaveAttribute(
      "type",
      "button"
    );
    await itemRoot(page, "action-profile").click();
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-item",
      "action-profile"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-kind",
      "item"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-label",
      "Profile"
    );
    const actionTab = await focusTabStop(page, "action-standard");
    expect(actionTab).toBe("action-profile");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("action-privacy");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("action-notifications");
    await page.keyboard.press("Enter");
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-item",
      "action-notifications"
    );
    await page.keyboard.press("Space");
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-label",
      "Notifications"
    );
    const disabledAction = itemRoot(page, "action-archive");
    const disabledActionBox = await disabledAction.boundingBox();
    if (disabledActionBox === null) {
      throw new TypeError("Missing disabled action bounds.");
    }
    const beforeDisabledAction = await page
      .locator("#list-result")
      .getAttribute("data-count");
    await page.mouse.click(
      disabledActionBox.x + disabledActionBox.width / 2,
      disabledActionBox.y + disabledActionBox.height / 2
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-count",
      beforeDisabledAction ?? "0"
    );
    await expect(disabledAction).toBeDisabled();

    await itemRoot(page, "multi-action-golden")
      .locator(marker("list-item-primary"))
      .click();
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-kind",
      "primary"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-label",
      "Golden hour"
    );
    await itemRoot(page, "multi-action-golden")
      .locator('[data-list-action-id="bookmark"]')
      .click();
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-kind",
      "action"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-action",
      "bookmark"
    );
    await expect(page.locator("#list-result")).toHaveAttribute(
      "data-last-label",
      "Bookmark Golden hour"
    );
  });

  test(`${framework} renders light, dark and forced color states and disabled treatments`, async ({
    page,
  }) => {
    await visit(page, framework);
    const surface = await tokenColor(
      page,
      listColorRoles.surface,
      "background-color"
    );
    const selectedContainer = await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    );
    const onSelected = await tokenColor(page, listColorRoles.selectedLabel);
    const label = await tokenColor(page, listColorRoles.label);
    const supporting = await tokenColor(page, listColorRoles.supporting);
    const leadingIcon = await tokenColor(page, listColorRoles.leadingIcon);
    const mixedSurface = await mixedTokenColor(
      page,
      listColorRoles.disabledContainer,
      pinnedList.disabledOpacity,
      "background-color"
    );
    const mixedLabel = await mixedTokenColor(
      page,
      listColorRoles.disabled,
      pinnedList.disabledOpacity,
      "color"
    );
    const mixedSupporting = await mixedTokenColor(
      page,
      listColorRoles.disabled,
      pinnedList.disabledOpacity,
      "color"
    );
    const shadow = await mixedValueColor(
      page,
      "var(--md-sys-color-shadow, var(--md-ref-palette-black))",
      pinnedStateLayerOpacity.pressed,
      "background-color"
    );

    const enabledSelected = await paintOf(itemRoot(page, "state-std-selected"));
    expect(enabledSelected.backgroundColor).toBe(selectedContainer);
    expect(enabledSelected.labelColor).toBe(onSelected);
    expect(enabledSelected.supportingColor).toBe(onSelected);
    expect(enabledSelected.leadingIconColor).toBe(onSelected);
    expect(enabledSelected.cornerSS).toBe(pinnedList.selectedShape);

    const enabled = await paintOf(itemRoot(page, "state-std-enabled"));
    expect(enabled.backgroundColor).toBe(surface);
    expect(enabled.labelColor).toBe(label);
    expect(enabled.supportingColor).toBe(supporting);
    expect(enabled.leadingIconColor).toBe(leadingIcon);
    expect(enabled.stateOpacity).toBe(0);

    const disabled = await paintOf(itemRoot(page, "state-std-disabled"));
    expect(disabled.backgroundColor).toBe(surface);
    expect(disabled.labelColor).toBe(mixedLabel);
    expect(disabled.supportingColor).toBe(mixedSupporting);
    expect(disabled.leadingIconColor).toBe(mixedSupporting);
    expect(disabled.stateOpacity).toBe(0);

    const disabledSelected = await paintOf(
      itemRoot(page, "state-std-disabled-selected")
    );
    expect(disabledSelected.backgroundColor).toBe(mixedSurface);
    expect(disabledSelected.labelColor).toBe(mixedLabel);
    expect(disabledSelected.supportingColor).toBe(mixedSupporting);
    expect(disabledSelected.cornerSS).toBe(pinnedList.selectedShape);

    const dragged = await paintOf(itemRoot(page, "state-std-dragged"));
    expect(dragged.cornerSS).toBe(pinnedList.itemFocusedShape);
    const draggedShadow = dropShadow(dragged.boxShadow);
    expectNear(draggedShadow.offsetX, 0);
    expectNear(draggedShadow.offsetY, pinnedList.itemDraggedElevation);
    expectNear(draggedShadow.blur, pinnedList.itemDraggedElevation * 2);
    expectNear(draggedShadow.spread, 0);
    expect(await resolvedColor(page, draggedShadow.color)).toBe(shadow);
    expect(parseShadows(enabled.boxShadow)).toEqual([]);

    const draggedSelected = await paintOf(
      itemRoot(page, "state-std-dragged-selected")
    );
    expect(draggedSelected.backgroundColor).toBe(selectedContainer);
    expect(draggedSelected.cornerSS).toBe(pinnedList.selectedShape);
    expect(dropShadow(draggedSelected.boxShadow).offsetY).toBeCloseTo(
      pinnedList.itemDraggedElevation,
      1
    );

    const segmentedSelected = await paintOf(
      itemRoot(page, "state-seg-selected")
    );
    expect(segmentedSelected.backgroundColor).toBe(selectedContainer);
    expect(segmentedSelected.labelColor).toBe(onSelected);
    const segmentedEnabled = await paintOf(itemRoot(page, "state-seg-enabled"));
    expect(segmentedEnabled.backgroundColor).toBe(surface);
    expect(segmentedEnabled.labelColor).toBe(label);
    expect(segmentedEnabled.cornerSS).toBe(pinnedList.containerShape);
    expect(segmentedEnabled.cornerES).toBe(pinnedList.itemExpressiveShape);

    await visit(page, framework, "?scheme=dark");
    const darkSurface = await tokenColor(
      page,
      listColorRoles.surface,
      "background-color"
    );
    const darkSelectedContainer = await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    );
    const darkOnSelected = await tokenColor(page, listColorRoles.selectedLabel);
    const darkLabel = await tokenColor(page, listColorRoles.label);
    const darkMixedSurface = await mixedTokenColor(
      page,
      listColorRoles.disabledContainer,
      pinnedList.disabledOpacity,
      "background-color"
    );
    expect(darkSurface).not.toBe(surface);
    expect(darkSelectedContainer).not.toBe(selectedContainer);
    expect(darkOnSelected).not.toBe(onSelected);
    expect(darkLabel).not.toBe(label);
    const darkSelected = await paintOf(itemRoot(page, "state-std-selected"));
    expect(darkSelected.backgroundColor).toBe(darkSelectedContainer);
    expect(darkSelected.labelColor).toBe(darkOnSelected);
    const darkUnselected = await paintOf(itemRoot(page, "state-std-enabled"));
    expect(darkUnselected.backgroundColor).toBe(darkSurface);
    expect(darkUnselected.labelColor).toBe(darkLabel);
    const darkDisabled = await paintOf(
      itemRoot(page, "state-std-disabled-selected")
    );
    expect(darkDisabled.backgroundColor).toBe(darkMixedSurface);

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const forced = await page.evaluate(() => window.listFixture.forcedColors());
    expect(forced.failures).toEqual([]);
    expect(forced.pass).toBe(true);
    const forcedSelected = await paintOf(itemRoot(page, "state-std-selected"));
    expect(forcedSelected.backgroundColor).toBe(
      await systemColor(page, "background-color", "Highlight")
    );
    expect(forcedSelected.color).toBe(
      await systemColor(page, "color", "HighlightText")
    );
    const forcedEnabled = await paintOf(itemRoot(page, "state-std-enabled"));
    expect(forcedEnabled.backgroundColor).toBe(
      await systemColor(page, "background-color", "Canvas")
    );
    expect(forcedEnabled.color).toBe(
      await systemColor(page, "color", "CanvasText")
    );
    const forcedDisabledSelected = await paintOf(
      itemRoot(page, "state-std-disabled-selected")
    );
    expect(forcedDisabledSelected.backgroundColor).toBe(
      await systemColor(page, "background-color", "GrayText")
    );
    expect(forcedDisabledSelected.color).toBe(
      await systemColor(page, "color", "Canvas")
    );

    const disabledTarget = itemRoot(page, "state-std-disabled");
    const disabledBox = await disabledTarget.boundingBox();
    if (disabledBox === null) {
      throw new TypeError("Missing disabled state bounds.");
    }
    await page.mouse.click(
      disabledBox.x + disabledBox.width / 2,
      disabledBox.y + disabledBox.height / 2
    );
    await expect(disabledTarget).toHaveAttribute("aria-selected", "false");
    const disabledNow = await paintOf(disabledTarget);
    expect(disabledNow.stateOpacity).toBe(0);
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} shows hover, keyboard focus ring and pressed states`, async ({
    page,
  }) => {
    await visit(page, framework);
    const onSurface = await tokenColor(page, listColorRoles.label);
    const onSelected = await tokenColor(page, listColorRoles.selectedLabel);
    const secondary = await tokenColor(page, listColorRoles.focus);
    const selectedContainer = await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    );

    const hoverTarget = itemRoot(page, "state-std-enabled");
    await hoverTarget.hover();
    await expectItemPaint(hoverTarget, {
      cornerSS: pinnedList.itemHoveredShape,
      stateBackground: onSurface,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    await page.mouse.move(0, 0);
    await expectItemPaint(hoverTarget, {
      cornerSS: 0,
      stateOpacity: 0,
    });

    const hoverSelected = itemRoot(page, "state-std-selected");
    await hoverSelected.hover();
    await expectItemPaint(hoverSelected, {
      backgroundColor: selectedContainer,
      cornerSS: pinnedList.selectedShape,
      stateBackground: onSelected,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    await page.mouse.move(0, 0);
    await expectItemPaint(hoverSelected, { stateOpacity: 0 });

    const segmentedHover = itemRoot(page, "state-seg-enabled");
    await segmentedHover.hover();
    await expectItemPaint(segmentedHover, {
      cornerES: pinnedList.itemHoveredShape,
      cornerSS: pinnedList.itemHoveredShape,
      stateOpacity: pinnedStateLayerOpacity.hover,
    });
    await page.mouse.move(0, 0);
    await expectItemPaint(segmentedHover, {
      cornerES: pinnedList.itemExpressiveShape,
      cornerSS: pinnedList.containerShape,
      stateOpacity: 0,
    });

    const stateTab = await focusTabStop(page, "states-standard");
    expect(stateTab).toBe("state-std-selected");
    await expectVisibleRing(
      page,
      itemRoot(page, "state-std-selected"),
      secondary
    );
    await page.keyboard.press("ArrowUp");
    expect(await activeListItem(page)).toBe("state-std-enabled");
    expect(
      await itemRoot(page, "state-std-enabled").evaluate((element) =>
        element.matches(":focus-visible")
      )
    ).toBe(true);
    await expectItemPaint(itemRoot(page, "state-std-enabled"), {
      cornerSS: pinnedList.itemFocusedShape,
      stateBackground: onSurface,
      stateOpacity: pinnedStateLayerOpacity.focus,
    });
    await expectVisibleRing(
      page,
      itemRoot(page, "state-std-enabled"),
      secondary
    );
    await clearFocus(page);
    await expectItemPaint(itemRoot(page, "state-std-enabled"), {
      stateOpacity: 0,
    });

    const pressedTarget = itemRoot(page, "state-std-enabled");
    await pressedTarget.scrollIntoViewIfNeeded();
    const pressedBox = await pressedTarget.boundingBox();
    if (pressedBox === null) {
      throw new TypeError("Missing pressed item bounds.");
    }
    await page.mouse.move(
      pressedBox.x + pressedBox.width / 2,
      pressedBox.y + pressedBox.height / 2
    );
    await page.mouse.down();
    await expectItemPaint(pressedTarget, {
      cornerSS: pinnedList.itemPressedShape,
      stateOpacity: pinnedStateLayerOpacity.pressed,
    });
    await page.mouse.up();
    await page.mouse.move(0, 0);
    await clearFocus(page);
    await expect(pressedTarget).toHaveAttribute("aria-selected", "true");
    await expectItemPaint(pressedTarget, {
      backgroundColor: selectedContainer,
      stateOpacity: 0,
    });

    await visit(page, framework, "?scheme=dark");
    const darkSecondary = await tokenColor(page, listColorRoles.focus);
    await focusItem(page, "states-standard", "state-std-enabled");
    await expectVisibleRing(
      page,
      itemRoot(page, "state-std-enabled"),
      darkSecondary
    );
    await focusTabStop(page, "motion-standard");
    await expectVisibleRing(
      page,
      itemRoot(page, "motion-std-selected"),
      darkSecondary
    );

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const highlight = await systemColor(page, "background-color", "Highlight");
    await focusItem(page, "states-standard", "state-std-enabled");
    await expectVisibleRing(
      page,
      itemRoot(page, "state-std-enabled"),
      highlight,
      2.5
    );
    await page.emulateMedia({ forcedColors: "none" });
    const bookmarkTab = await itemRoot(page, "multi-action-golden")
      .locator('[data-list-action-id="bookmark"]')
      .getAttribute("tabindex");
    expect(bookmarkTab).toBe("-1");
    const secondaryTab = await focusTabStop(page, "multi-action-standard");
    expect(secondaryTab).toBe("multi-action-golden:primary");
    await page.keyboard.press("ArrowDown");
    expect(await activeListItem(page)).toBe("multi-action-golden:bookmark");
    const secondaryRing = await page.evaluate(() => {
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) {
        throw new TypeError("Missing multi-action focus.");
      }
      const after = getComputedStyle(active, "::after");
      return {
        borderRadius: after.borderTopLeftRadius,
        borderWidth: Number.parseFloat(after.borderTopWidth),
        inset: Number.parseFloat(after.top),
        outlineStyle: getComputedStyle(active).outlineStyle,
      };
    });
    expect(secondaryRing.outlineStyle).toBe("none");
    expect(secondaryRing.borderRadius).toBe("50%");
    expect(secondaryRing.borderWidth).toBeCloseTo(pinnedList.focusThickness, 1);
    expect(secondaryRing.inset).toBeCloseTo(
      -(pinnedList.focusGap + pinnedList.focusThickness),
      1
    );
  });

  test(`${framework} animates shape and color and honors reduced motion regions`, async ({
    page,
  }) => {
    await visit(page, framework);
    const motionItem = itemRoot(page, "motion-seg-unselected");
    const motionStateLayer = motionItem.locator(marker("list-state-layer"));
    const entries = await transitionsOf(motionItem);
    expectItemTransitions(
      entries,
      pinnedListMotion.spatialMs,
      pinnedListMotion.effectsMs
    );
    await expectDuration(
      motionStateLayer,
      (property) => property === "opacity",
      pinnedListMotion.effectsMs,
      "::before"
    );

    const selectionMotion = await motionItem.evaluate((element) => {
      if (!(element instanceof HTMLElement)) {
        throw new TypeError("Missing motion item.");
      }
      const item = element;
      const stateLayer = item.querySelector('[data-ui-m3e="list-state-layer"]');
      if (!(stateLayer instanceof HTMLElement)) {
        throw new TypeError("Missing motion state layer.");
      }
      const read = () => {
        const style = getComputedStyle(item);
        return {
          background: style.backgroundColor,
          radius: Number.parseFloat(style.borderStartStartRadius),
        };
      };
      const before = read();
      const beforeOpacity = Number(
        getComputedStyle(stateLayer, "::before").opacity
      );
      item.click();
      item.getBoundingClientRect();
      const animations = document
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.effect instanceof KeyframeEffect &&
            animation.effect.target === item
        );
      const transitions = animations.map((animation) => {
        const timing = animation.effect?.getComputedTiming();
        return {
          animation,
          duration: typeof timing?.duration === "number" ? timing.duration : 0,
          property: animation.transitionProperty,
        };
      });
      for (const transition of transitions) {
        transition.animation.pause();
        transition.animation.currentTime = transition.duration * 0.1;
      }
      const mid = read();
      for (const transition of transitions) {
        transition.animation.finish();
      }
      const after = read();
      return {
        after,
        before,
        beforeOpacity,
        mid,
        transitions: transitions.map(({ duration, property }) => ({
          duration,
          property,
        })),
      };
    });
    expect(
      selectionMotion.transitions.some(
        ({ duration, property }) =>
          property.includes("radius") &&
          Math.abs(duration - pinnedListMotion.spatialMs) <= 1
      )
    ).toBe(true);
    expect(
      selectionMotion.transitions.some(
        ({ duration, property }) =>
          property === "background-color" &&
          Math.abs(duration - pinnedListMotion.effectsMs) <= 1
      )
    ).toBe(true);
    expect(selectionMotion.mid.background).not.toBe(
      selectionMotion.before.background
    );
    expect(selectionMotion.mid.background).not.toBe(
      selectionMotion.after.background
    );
    expect(selectionMotion.before.radius).toBe(pinnedList.itemExpressiveShape);
    expect(selectionMotion.after.radius).toBe(pinnedList.selectedShape);
    expect(selectionMotion.mid.radius).toBeGreaterThan(
      selectionMotion.before.radius
    );
    expect(selectionMotion.mid.radius).toBeLessThan(
      selectionMotion.after.radius
    );
    await expect(motionItem).toHaveAttribute("aria-selected", "true");

    const motionStandard = await transitionsOf(
      itemRoot(page, "motion-std-unselected")
    );
    expectItemTransitions(
      motionStandard,
      pinnedListMotion.spatialMs,
      pinnedListMotion.effectsMs
    );
    const standardMotion = await itemRoot(
      page,
      "motion-std-unselected"
    ).evaluate((element) => {
      if (!(element instanceof HTMLElement)) {
        throw new TypeError("Missing standard motion item.");
      }
      const before = Number.parseFloat(
        getComputedStyle(element).borderStartStartRadius
      );
      element.click();
      element.getBoundingClientRect();
      const animations = document
        .getAnimations()
        .filter(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.effect instanceof KeyframeEffect &&
            animation.effect.target === element
        );
      for (const animation of animations) {
        const timing = animation.effect?.getComputedTiming();
        const duration =
          typeof timing?.duration === "number" ? timing.duration : 0;
        animation.pause();
        animation.currentTime = duration * 0.1;
      }
      const mid = Number.parseFloat(
        getComputedStyle(element).borderStartStartRadius
      );
      for (const animation of animations) {
        animation.finish();
      }
      return {
        after: Number.parseFloat(
          getComputedStyle(element).borderStartStartRadius
        ),
        before,
        mid,
      };
    });
    expect(standardMotion.before).toBe(0);
    expect(standardMotion.after).toBe(pinnedList.selectedShape);
    expect(standardMotion.mid).toBeGreaterThan(0);
    expect(standardMotion.mid).toBeLessThan(pinnedList.selectedShape);

    const hoverFade = await itemRoot(page, "action-profile").evaluate(
      (element) => {
        const stateLayer = element.querySelector(
          '[data-ui-m3e="list-state-layer"]'
        );
        if (!(stateLayer instanceof HTMLElement)) {
          throw new TypeError("Missing fade state layer.");
        }
        element.dispatchEvent(
          new PointerEvent("pointerdown", {
            bubbles: true,
            button: 0,
            pointerId: 1,
          })
        );
        element.getBoundingClientRect();
        const opacity = element
          .getAnimations({ subtree: true })
          .find(
            (animation): animation is CSSTransition =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === "opacity"
          );
        if (opacity === undefined) {
          throw new TypeError("Missing opacity transition.");
        }
        const timing = opacity.effect?.getComputedTiming();
        const duration =
          typeof timing?.duration === "number" ? timing.duration : 0;
        opacity.pause();
        opacity.currentTime = duration * 0.25;
        const midOpacity = Number(
          getComputedStyle(stateLayer, "::before").opacity
        );
        opacity.finish();
        const finalOpacity = Number(
          getComputedStyle(stateLayer, "::before").opacity
        );
        element.dispatchEvent(
          new PointerEvent("pointerup", {
            bubbles: true,
            button: 0,
            pointerId: 1,
          })
        );
        return { duration, finalOpacity, midOpacity };
      }
    );
    expect(
      Math.abs(hoverFade.duration - pinnedListMotion.effectsMs)
    ).toBeLessThanOrEqual(1);
    expect(hoverFade.midOpacity).toBeGreaterThan(0);
    expect(hoverFade.midOpacity).toBeLessThan(pinnedStateLayerOpacity.pressed);
    expect(hoverFade.finalOpacity).toBeCloseTo(
      pinnedStateLayerOpacity.pressed,
      2
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework);
    const reducedItem = itemRoot(page, "motion-seg-unselected");
    const reducedEntries = await transitionsOf(reducedItem);
    expectItemTransitions(reducedEntries, 0, 0, 0);
    await expectDuration(
      reducedItem.locator(marker("list-state-layer")),
      (property) => property === "opacity",
      pinnedListMotion.effectsMs,
      "::before"
    );
    const reducedActive = await reducedItem.evaluate((element) => {
      if (!(element instanceof HTMLElement)) {
        throw new TypeError("Missing reduced motion item.");
      }
      element.click();
      const style = getComputedStyle(element);
      return {
        animations: element
          .getAnimations({ subtree: true })
          .map((animation) =>
            animation instanceof CSSTransition
              ? animation.transitionProperty
              : "other"
          ),
        background: style.backgroundColor,
        radius: Number.parseFloat(style.borderStartStartRadius),
        selected: element.getAttribute("aria-selected"),
      };
    });
    expect(reducedActive.selected).toBe("true");
    expect(reducedActive.radius).toBe(pinnedList.selectedShape);
    expect(reducedActive.background).toBe(
      await tokenColor(
        page,
        listColorRoles.selectedContainer,
        "background-color"
      )
    );
    expect(reducedActive.animations).not.toContain("background-color");
    expect(
      reducedActive.animations.some((property) => property.includes("radius"))
    ).toBe(false);
    const gate = await page.evaluate(
      async () => await window.listFixture.reducedMotion()
    );
    expect(gate.failures).toEqual([]);
    expect(gate.pass).toBe(true);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, framework, "?motion=reduced");
    const explicitReduced = await transitionsOf(
      itemRoot(page, "motion-seg-unselected")
    );
    expectItemTransitions(explicitReduced, 0, 0, 0);
    await expectDuration(
      itemRoot(page, "motion-seg-unselected").locator(
        marker("list-state-layer")
      ),
      (property) => property === "opacity",
      pinnedListMotion.effectsMs,
      "::before"
    );

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework, "?motion=full");
    const explicitFull = await transitionsOf(
      itemRoot(page, "motion-seg-unselected")
    );
    expectItemTransitions(
      explicitFull,
      pinnedListMotion.spatialMs,
      pinnedListMotion.effectsMs
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test(`${framework} lays out repeated rows, adaptive panes and RTL mirroring`, async ({
    page,
  }) => {
    await visit(page, framework);
    const repeatedStandard = listRoot(page, "repeated-standard");
    const repeatedSegmented = listRoot(page, "repeated-segmented");
    await expect(repeatedStandard.locator("[data-list-item-id]")).toHaveCount(
      10
    );
    await expect(repeatedSegmented.locator("[data-list-item-id]")).toHaveCount(
      10
    );
    await expect(
      itemRoot(page, "repeat-std-10").locator(marker("list-label"))
    ).toHaveText("Track 10");
    await expect(
      itemRoot(page, "repeat-seg-10").locator(marker("list-label"))
    ).toHaveText("Station 10");
    const standardRepeatMetrics = await repeatedStandard.evaluate((element) => {
      const rects = [...element.querySelectorAll("[data-list-item-id]")].map(
        (item) => item.getBoundingClientRect()
      );
      return {
        gap: Number.parseFloat(getComputedStyle(element).rowGap),
        heights: rects.map((rect) => rect.height),
        gaps: rects
          .slice(1)
          .map((rect, index) => rect.top - (rects[index]?.bottom ?? rect.top)),
        rowGap: Number.parseFloat(getComputedStyle(element).rowGap),
      };
    });
    expect(standardRepeatMetrics.gap).toBe(0);
    expect(
      standardRepeatMetrics.gaps.every((gap) => Math.abs(gap) < 0.75)
    ).toBe(true);
    for (const height of standardRepeatMetrics.heights) {
      expectNear(height, pinnedList.twoLineHeight);
    }
    const segmentedRepeatMetrics = await repeatedSegmented.evaluate(
      (element) => {
        const rects = [...element.querySelectorAll("[data-list-item-id]")].map(
          (item) => item.getBoundingClientRect()
        );
        return {
          gap: Number.parseFloat(getComputedStyle(element).rowGap),
          gaps: rects
            .slice(1)
            .map(
              (rect, index) => rect.top - (rects[index]?.bottom ?? rect.top)
            ),
          heights: rects.map((rect) => rect.height),
        };
      }
    );
    expectNear(segmentedRepeatMetrics.gap, pinnedList.segmentedGap);
    for (const gap of segmentedRepeatMetrics.gaps) {
      expectNear(gap, pinnedList.segmentedGap);
    }
    for (const height of segmentedRepeatMetrics.heights) {
      expectNear(height, pinnedList.oneLineHeight);
    }

    const compactPane = page.locator('[data-list-pane="compact"]');
    const expandedPane = page.locator('[data-list-pane="expanded"]');
    const fluidPane = page.locator('[data-list-pane="fluid"]');
    const compactBox = await compactPane.boundingBox();
    const expandedBox = await expandedPane.boundingBox();
    const fluidBox = await fluidPane.boundingBox();
    if (compactBox === null || expandedBox === null || fluidBox === null) {
      throw new TypeError("Missing adaptive panes.");
    }
    expectNear(compactBox.width, 360, 1);
    expectNear(expandedBox.width, 640, 1);
    expect(fluidBox.width).toBeLessThanOrEqual(720.5);
    const compactContent = await compactPane.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        left: rect.left + Number.parseFloat(style.paddingLeft),
        right: rect.right - Number.parseFloat(style.paddingRight),
      };
    });
    for (const item of compactAdaptive.items) {
      const root = itemRoot(page, item.id);
      const geometry = await geometryOf(root);
      expect(geometry.box.left).toBeGreaterThanOrEqual(
        compactContent.left - 0.75
      );
      expect(geometry.box.right).toBeLessThanOrEqual(
        compactContent.right + 0.75
      );
      expect(geometry.box.width).toBeGreaterThan(0);
      expect(geometry.box.height).toBeGreaterThanOrEqual(
        item.lines === 3 ? pinnedList.threeLineHeight : pinnedList.twoLineHeight
      );
    }
    const ticketPaint = await paintOf(itemRoot(page, "compact-tickets"));
    expect(ticketPaint.supportingLineHeight).toBe(20);
    expect(ticketPaint.supportingFontSize).toBe(14);
    const ticketGeometry = await itemRoot(page, "compact-tickets").evaluate(
      (element) => {
        const supporting = element.querySelector(
          '[data-ui-m3e="list-supporting"]'
        );
        const label = element.querySelector('[data-ui-m3e="list-label"]');
        if (
          !(supporting instanceof HTMLElement) ||
          !(label instanceof HTMLElement)
        ) {
          throw new TypeError("Missing compact text.");
        }
        return {
          labelHeight: label.getBoundingClientRect().height,
          supportingHeight: supporting.getBoundingClientRect().height,
        };
      }
    );
    expect(ticketGeometry.supportingHeight).toBeGreaterThan(20);
    const gardenGeometry = await itemRoot(page, "compact-garden").evaluate(
      (element) => {
        const label = element.querySelector('[data-ui-m3e="list-label"]');
        if (!(label instanceof HTMLElement)) {
          throw new TypeError("Missing compact label.");
        }
        return label.getBoundingClientRect().height;
      }
    );
    expect(gardenGeometry).toBeGreaterThan(24);

    const columns = page.locator("[data-list-column]");
    await expect(columns).toHaveCount(2);
    const firstColumn = await columns.nth(0).boundingBox();
    const secondColumn = await columns.nth(1).boundingBox();
    if (firstColumn === null || secondColumn === null) {
      throw new TypeError("Missing adaptive columns.");
    }
    expect(firstColumn.x + firstColumn.width).toBeLessThanOrEqual(
      secondColumn.x + 0.75
    );
    for (const specimen of [expandedAdaptiveLeft, expandedAdaptiveRight]) {
      for (const item of specimen.items) {
        const geometry = await geometryOf(itemRoot(page, item.id));
        expect(geometry.box.height).toBeGreaterThanOrEqual(
          pinnedList.twoLineHeight
        );
        expect(geometry.box.width).toBeLessThanOrEqual(expandedBox.width);
      }
    }
    const fluidListWidth = await listRoot(page, "adaptive-fluid").evaluate(
      (element) => element.getBoundingClientRect().width
    );
    expect(fluidListWidth).toBeLessThanOrEqual(640.5);
    const fluidItem = await geometryOf(itemRoot(page, "fluid-1"));
    expect(fluidItem.box.width).toBeLessThanOrEqual(640.5);

    expect(await directionalIconMatrix(page)).toEqual({ a: 1, d: 1 });
    await visit(page, framework, "?dir=rtl");
    expect(await directionalIconMatrix(page)).toEqual({ a: -1, d: 1 });
    const rtl = await page.evaluate(() => window.listFixture.rtl());
    expect(rtl.failures).toEqual([]);
    expect(rtl.pass).toBe(true);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).direction
      )
    ).toBe("rtl");
    const rtlSlot = await itemRoot(page, "slot-icon").evaluate((element) => {
      const leading = element.querySelector('[data-ui-m3e="list-leading"]');
      const content = element.querySelector('[data-ui-m3e="list-content"]');
      const trailing = element.querySelector('[data-ui-m3e="list-trailing"]');
      if (
        !(leading instanceof HTMLElement) ||
        !(content instanceof HTMLElement) ||
        !(trailing instanceof HTMLElement)
      ) {
        throw new TypeError("Missing RTL slots.");
      }
      return {
        contentLeft: content.getBoundingClientRect().left,
        contentRight: content.getBoundingClientRect().right,
        leadingLeft: leading.getBoundingClientRect().left,
        trailingRight: trailing.getBoundingClientRect().right,
      };
    });
    expect(rtlSlot.leadingLeft).toBeGreaterThanOrEqual(
      rtlSlot.contentRight - 0.75
    );
    expect(rtlSlot.contentLeft).toBeGreaterThanOrEqual(
      rtlSlot.trailingRight - 0.75
    );
    await itemRoot(page, "single-std-express").click();
    await expect(itemRoot(page, "single-std-express")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expectItemPaint(itemRoot(page, "single-std-express"), {
      backgroundColor: await tokenColor(
        page,
        listColorRoles.selectedContainer,
        "background-color"
      ),
    });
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
    const documentWidth = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
    );
    expect(documentWidth).toBeLessThanOrEqual(viewport?.width ?? 1000);
    await page.setViewportSize({
      height: Math.max(documentHeight + 1, viewport?.height ?? 0),
      width: viewport?.width ?? 1000,
    });
    const result = await page.evaluate(async () => {
      const bridge = window.listFixture;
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
    const controls = [
      ...(await page
        .locator(
          'button[data-ui-m3e="list-item"], button[data-ui-m3e="list-item-primary"], button[data-ui-m3e="list-action"]'
        )
        .all()),
    ];
    expect(controls.length).toBeGreaterThan(40);
    for (const control of controls) {
      const box = await control.boundingBox();
      if (box === null) {
        throw new TypeError("Missing interactive control bounds.");
      }
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
    }
    expect(
      await page
        .locator('[data-list-id="slots-standard"]')
        .getAttribute("aria-label")
    ).toBe("Standard list slots");
  });
}

test("List Web custom element fills a bare host and participates in selection", async ({
  page,
}) => {
  await visit(page, "web");
  await expect(page.locator("ui-m3e-list")).toHaveCount(allSpecimens.length);
  const bare = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-list");
    host.setAttribute("label", "Bare list");
    host.setAttribute("list-id", "bare-list");
    host.setAttribute("selection", "multi");
    host.setAttribute("variant", "segmented");
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const row = (
      id: string,
      label: string,
      options: {
        readonly disabled?: boolean;
        readonly leading?: string;
        readonly selected?: boolean;
        readonly supporting?: string;
        readonly trailing?: string;
        readonly trailingText?: string;
      }
    ): HTMLElement => {
      const item = document.createElement("ui-m3e-list-item");
      item.setAttribute("id", id);
      item.setAttribute("label", label);
      if (options.supporting !== undefined) {
        item.setAttribute("supporting", options.supporting);
      }
      if (options.leading !== undefined) {
        item.setAttribute("leading", options.leading);
      }
      if (options.trailing !== undefined) {
        item.setAttribute("trailing", options.trailing);
      }
      if (options.trailingText !== undefined) {
        item.setAttribute("trailing-text", options.trailingText);
      }
      if (options.selected === true) {
        item.setAttribute("selected", "");
      }
      if (options.disabled === true) {
        item.setAttribute("disabled", "");
      }
      return item;
    };
    host.append(
      row("bare-row-one", "Bare row one", {
        leading: "icon:star",
        supporting: "Supporting text",
        trailingText: "100+",
      }),
      row("bare-row-two", "Bare row two", {
        selected: true,
        trailing: "checkbox",
      }),
      row("bare-row-three", "Bare row three", {
        disabled: true,
        leading: "checkbox",
      })
    );
    document.body.append(host);
    return {
      childItems: host.querySelectorAll("ui-m3e-list-item").length,
      hasList: host.dataset.uiM3e,
      label: host.getAttribute("aria-label"),
      multi: host.getAttribute("aria-multiselectable"),
      role: host.getAttribute("role"),
      variant: host.dataset.variant,
    };
  });
  expect(bare).toEqual({
    childItems: 0,
    hasList: "list",
    label: "Bare list",
    multi: "true",
    role: "listbox",
    variant: "segmented",
  });
  const bareList = page.locator('[data-list-id="bare-list"]');
  await expect(bareList.locator('[role="option"]')).toHaveCount(3);
  const bareOne = itemRoot(page, "bare-row-one");
  const bareTwo = itemRoot(page, "bare-row-two");
  const bareThree = itemRoot(page, "bare-row-three");
  await expect(bareOne).toHaveAttribute("aria-selected", "false");
  await expect(bareTwo).toHaveAttribute("aria-selected", "true");
  await expect(bareThree).toBeDisabled();
  await expectItemPaint(bareTwo, {
    backgroundColor: await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    ),
  });
  await expectControlPaint(bareTwo, { glyphOffset: 0 });
  const unselectedControl = await controlPaintOf(bareOne);
  expect(unselectedControl).toHaveProperty("kind", null);
  await bareTwo.click();
  await expect(bareTwo).toHaveAttribute("aria-selected", "false");
  await bareOne.click();
  await expect(bareOne).toHaveAttribute("aria-selected", "true");
  await expectItemPaint(bareOne, {
    backgroundColor: await tokenColor(
      page,
      listColorRoles.selectedContainer,
      "background-color"
    ),
  });
  const bareThreeBox = await bareThree.boundingBox();
  if (bareThreeBox === null) {
    throw new TypeError("Missing bare disabled bounds.");
  }
  await page.mouse.click(
    bareThreeBox.x + bareThreeBox.width / 2,
    bareThreeBox.y + bareThreeBox.height / 2
  );
  await expect(bareThree).toHaveAttribute("aria-selected", "false");
  const bareLeading = await bareOne.evaluate((element) => {
    const leading = element.querySelector('[data-ui-m3e="list-leading"]');
    if (!(leading instanceof HTMLElement)) {
      return null;
    }
    return leading.dataset.uiM3e;
  });
  expect(bareLeading).toBe("list-leading");
});
