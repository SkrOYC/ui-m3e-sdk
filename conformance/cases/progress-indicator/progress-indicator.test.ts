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
  adaptivePanes,
  allSpecimens,
  pinnedProgressIndicator,
  pinnedProgressMotion,
  progressButton,
  progressColorRoles,
  progressGeometry,
  specimenById,
} from "./shared.js";

const fixtureRoot = "[data-progress-fixture]";
const marker = (role: string): string => `[data-ui-m3e="progress-${role}"]`;

const visit = async (
  page: Page,
  framework: Framework,
  query = ""
): Promise<void> => {
  const response = await page.goto(
    `/cases/progress-indicator/${framework}${query}`
  );
  expect(response?.ok()).toBe(true);
  await expect(page.locator(fixtureRoot)).toHaveAttribute("data-ready", "");
};

const indicator = (page: Page, id: string): Locator =>
  page.locator(`[data-progress-id="${id}"]`);

const expectNear = (
  actual: number | null | undefined,
  expected: number,
  tolerance = 0.75
): void => {
  expect(actual).not.toBeNull();
  expect(actual).toBeDefined();
  if (actual === null || actual === undefined) {
    return;
  }
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const cubicCoordinate = (t: number, first: number, second: number): number =>
  3 * (1 - t) ** 2 * t * first + 3 * (1 - t) * t ** 2 * second + t ** 3;

const cubicBezierEasing =
  (x1: number, y1: number, x2: number, y2: number) =>
  (input: number): number => {
    if (input <= 0) {
      return 0;
    }
    if (input >= 1) {
      return 1;
    }
    let low = 0;
    let high = 1;
    for (let iteration = 0; iteration < 40; iteration += 1) {
      const middle = (low + high) / 2;
      if (cubicCoordinate(middle, x1, x2) < input) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return cubicCoordinate((low + high) / 2, y1, y2);
  };

const easingOf = (value: string): ((progress: number) => number) => {
  const numbers = value.match(/-?\d*\.?\d+/gu)?.map(Number) ?? [];
  return cubicBezierEasing(
    numbers[0] ?? 0,
    numbers[1] ?? 0,
    numbers[2] ?? 1,
    numbers[3] ?? 1
  );
};

const easeEmphasizedAccelerate = easingOf(
  pinnedProgressMotion.easings.emphasizedAccelerate
);
const easeStandard = easingOf(pinnedProgressMotion.easings.standard);
const easeEmphasizedDecelerate = easingOf(
  pinnedProgressMotion.easings.emphasizedDecelerate
);

interface Rgb {
  readonly blue: number;
  readonly green: number;
  readonly red: number;
}

const parseColor = (value: string): Rgb => {
  const match =
    /rgba?\(\s*(?<red>[\d.]+)[,\s]+(?<green>[\d.]+)[,\s]+(?<blue>[\d.]+)/u.exec(
      value
    );
  if (match?.groups === undefined) {
    throw new TypeError(`Unparsed color: ${value}`);
  }
  return {
    blue: Number(match.groups.blue),
    green: Number(match.groups.green),
    red: Number(match.groups.red),
  };
};

const channel = (value: number): number => {
  const normalized = value / 255;
  return normalized <= 0.0405
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = ({ blue, green, red }: Rgb): number =>
  0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);

const contrastRatio = (first: Rgb, second: Rgb): number => {
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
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

const computedColor = async (
  page: Page,
  selector: string,
  property: "fill" | "stroke"
): Promise<string> =>
  await page.evaluate(
    ({ prop, target }) => {
      const element = document.querySelector(target);
      if (element === null) {
        throw new TypeError(`Missing ${target}`);
      }
      return getComputedStyle(element).getPropertyValue(prop);
    },
    { prop: property, target: selector }
  );

interface PixelRun {
  readonly end: number;
  readonly start: number;
}

const pixelAt = (png: PNG, x: number, y: number): Rgb => {
  const safeX = clamp(Math.round(x), 0, png.width - 1);
  const safeY = clamp(Math.round(y), 0, png.height - 1);
  const index = (png.width * safeY + safeX) * 4;
  return {
    blue: png.data[index + 2] ?? 0,
    green: png.data[index + 1] ?? 0,
    red: png.data[index] ?? 0,
  };
};

const colorDistance = (first: Rgb, second: Rgb): number =>
  Math.hypot(
    first.red - second.red,
    first.green - second.green,
    first.blue - second.blue
  );

const nearestLabel = (
  pixel: Rgb,
  activeColor: Rgb,
  trackColor: Rgb,
  background: Rgb
): Label => {
  let label: Label = "other";
  let best = colorDistance(pixel, background);
  const activeDistance = colorDistance(pixel, activeColor);
  if (activeDistance < best) {
    label = "active";
    best = activeDistance;
  }
  const trackDistance = colorDistance(pixel, trackColor);
  if (trackDistance < best) {
    label = "track";
  }
  return label;
};

const screenshotPng = async (locator: Locator): Promise<PNG> => {
  await locator.scrollIntoViewIfNeeded();
  return PNG.sync.read(await locator.screenshot());
};

type Label = "active" | "other" | "track";

const runsOf = (labels: readonly Label[], wanted: Label): PixelRun[] => {
  const runs: PixelRun[] = [];
  let start: number | undefined;
  for (let index = 0; index <= labels.length; index += 1) {
    const current = labels[index];
    if (current === wanted && start === undefined) {
      start = index;
    } else if (current !== wanted && start !== undefined) {
      runs.push({ end: index - 1, start });
      start = undefined;
    }
  }
  return runs;
};

interface LinearPaint {
  readonly active: readonly PixelRun[];
  readonly track: readonly PixelRun[];
}

const linearRowPaint = async (page: Page, id: string): Promise<LinearPaint> => {
  const locator = indicator(page, id);
  const png = await screenshotPng(locator);
  const colors = await locator.evaluate((element) => {
    const active = element.querySelector('[data-ui-m3e="progress-active"]');
    const track = element.querySelector('[data-ui-m3e="progress-track"]');
    if (!(active instanceof Element) || !(track instanceof Element)) {
      throw new TypeError("Missing linear parts.");
    }
    return {
      active: getComputedStyle(active).stroke,
      track: getComputedStyle(track).stroke,
    };
  });
  const activeColor = parseColor(colors.active);
  const trackColor = parseColor(colors.track);
  const background = pixelAt(png, 1, 0);
  const row = Math.floor(png.height / 2);
  const labels: Label[] = [];
  for (let x = 0; x < png.width; x += 1) {
    const pixel = pixelAt(png, x, row);
    labels.push(nearestLabel(pixel, activeColor, trackColor, background));
  }
  return {
    active: runsOf(labels, "active").filter((run) => run.end - run.start >= 1),
    track: runsOf(labels, "track").filter((run) => run.end - run.start >= 1),
  };
};

interface CircularCoverage {
  readonly active: PixelRun & { readonly startAngle?: number };
  readonly activeRuns: readonly (PixelRun & { readonly length: number })[];
  readonly background: readonly PixelRun[];
  readonly radius: number;
  readonly size: number;
  readonly track: PixelRun & { readonly startAngle?: number };
  readonly trackRuns: readonly (PixelRun & { readonly length: number })[];
}

const circularRuns = (
  labels: readonly Label[],
  wanted: Label
): {
  readonly end: number;
  readonly length: number;
  readonly start: number;
}[] => {
  const runs: { end: number; length: number; start: number }[] = [];
  let start: number | undefined;
  for (let index = 0; index <= labels.length; index += 1) {
    const current = labels[index % labels.length];
    const cycleEnd = index === labels.length;
    if (current === wanted && start === undefined) {
      start = index;
    } else if ((current !== wanted || cycleEnd) && start !== undefined) {
      runs.push({ end: index - 1, length: index - start, start });
      start = undefined;
    }
  }
  if (runs.length > 1) {
    const [first] = runs;
    const last = runs.at(-1);
    if (
      first !== undefined &&
      last !== undefined &&
      first.start === 0 &&
      labels.at(-1) === wanted
    ) {
      const merged = {
        end: last.end,
        length: first.length + last.length,
        start: last.start,
      };
      const withoutFirst = runs.slice(1, -1);
      withoutFirst.push(merged);
      return withoutFirst;
    }
  }
  return runs;
};

const circularPaint = async (
  page: Page,
  id: string
): Promise<CircularCoverage> => {
  const locator = indicator(page, id);
  const png = await screenshotPng(locator);
  const info = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const active = element.querySelector('[data-ui-m3e="progress-active"]');
    const track = element.querySelector('[data-ui-m3e="progress-track"]');
    if (!(active instanceof Element) || !(track instanceof Element)) {
      throw new TypeError("Missing circular parts.");
    }
    return {
      active: getComputedStyle(active).stroke,
      radius: Number.parseFloat(style.getPropertyValue("--pi-radius")),
      size: Number.parseFloat(style.width),
      track: getComputedStyle(track).stroke,
    };
  });
  const activeColor = parseColor(info.active);
  const trackColor = parseColor(info.track);
  const background = pixelAt(png, 1, 1);
  const labels: Label[] = [];
  for (let degree = 0; degree < 360; degree += 1) {
    const angle = (degree * Math.PI) / 180;
    let active = false;
    let track = false;
    for (const offset of [-1.8, -0.9, 0, 0.9, 1.8]) {
      const x = info.size / 2 + (info.radius + offset) * Math.sin(angle);
      const y = info.size / 2 - (info.radius + offset) * Math.cos(angle);
      const pixel = pixelAt(png, x, y);
      if (
        colorDistance(pixel, activeColor) < 26 &&
        colorDistance(pixel, activeColor) < colorDistance(pixel, background)
      ) {
        active = true;
        break;
      }
      if (
        colorDistance(pixel, trackColor) < 20 &&
        colorDistance(pixel, trackColor) < colorDistance(pixel, background)
      ) {
        track = true;
      }
    }
    if (active) {
      labels.push("active");
    } else if (track) {
      labels.push("track");
    } else {
      labels.push("other");
    }
  }
  const activeRuns = circularRuns(labels, "active").toSorted(
    (left, right) => right.length - left.length
  );
  const trackRuns = circularRuns(labels, "track").toSorted(
    (left, right) => right.length - left.length
  );
  const backgroundRuns = circularRuns(labels, "other").toSorted(
    (left, right) => right.length - left.length
  );
  const longestActive = activeRuns[0] ?? { end: 0, length: 0, start: 0 };
  const longestTrack = trackRuns[0] ?? { end: 0, length: 0, start: 0 };
  return {
    active: {
      end: longestActive.end,
      start: longestActive.start,
      startAngle: longestActive.start % 360,
    },
    activeRuns,
    background: backgroundRuns.map((run) => ({
      end: run.end,
      start: run.start,
    })),
    radius: info.radius,
    size: info.size,
    track: {
      end: longestTrack.end,
      start: longestTrack.start,
      startAngle: longestTrack.start % 360,
    },
    trackRuns: trackRuns.map((run) => ({
      end: run.end,
      length: run.length,
      start: run.start,
    })),
  };
};

interface LinearWaveMetrics {
  readonly amplitude: number;
  readonly animateCount: number;
  readonly animateDuration: string | null;
  readonly length: number;
  readonly maxY: number;
  readonly minY: number;
  readonly peakSpacing: number;
  readonly peaks: number;
  readonly yAtQuarter: number;
}

const linearWaveMetrics = async (
  page: Page,
  id: string
): Promise<LinearWaveMetrics> =>
  await page.evaluate((specimenId) => {
    const root = document.querySelector(`[data-progress-id="${specimenId}"]`);
    const path = root?.querySelector('[data-ui-m3e="progress-active"]');
    if (!(path instanceof SVGPathElement)) {
      throw new TypeError("Missing linear active path.");
    }
    const clone = path.cloneNode(false);
    if (!(clone instanceof SVGPathElement)) {
      throw new TypeError("Missing cloned linear path.");
    }
    clone.style.display = "none";
    document.body.append(clone);
    const length = clone.getTotalLength();
    const points: { x: number; y: number }[] = [];
    for (let index = 0; index <= 1200; index += 1) {
      const sample = clone.getPointAtLength((length * index) / 1200);
      points.push({ x: sample.x, y: sample.y });
    }
    const peaks: number[] = [];
    for (let index = 1; index < points.length - 1; index += 1) {
      const previous = points[index - 1];
      const current = points[index];
      const next = points[index + 1];
      if (
        previous !== undefined &&
        current !== undefined &&
        next !== undefined &&
        current.y > previous.y &&
        current.y >= next.y
      ) {
        peaks.push(current.x);
      }
    }
    const spacings: number[] = [];
    for (let index = 1; index < peaks.length; index += 1) {
      const previous = peaks[index - 1];
      const current = peaks[index];
      if (previous !== undefined && current !== undefined) {
        spacings.push(current - previous);
      }
    }
    const yValues = points.map((entry) => entry.y);
    const quarter = clone.getPointAtLength(length * 0.25);
    const animate = path.querySelector("animate");
    clone.remove();
    return {
      amplitude: (Math.max(...yValues) - Math.min(...yValues)) / 2,
      animateCount: path.querySelectorAll("animate").length,
      animateDuration: animate?.getAttribute("dur") ?? null,
      length,
      maxY: Math.max(...yValues),
      minY: Math.min(...yValues),
      peakSpacing:
        spacings.reduce((total, value) => total + value, 0) /
        Math.max(1, spacings.length),
      peaks: peaks.length,
      yAtQuarter: quarter.y,
    };
  }, id);

interface CircularWaveMetrics {
  readonly amplitude: number;
  readonly animateCount: number;
  readonly meanRadius: number;
  readonly peaks: number;
  readonly radiusAtTenth: number;
}

const circularWaveMetrics = async (
  page: Page,
  id: string
): Promise<CircularWaveMetrics> =>
  await page.evaluate((specimenId) => {
    const root = document.querySelector(`[data-progress-id="${specimenId}"]`);
    const path = root?.querySelector('[data-ui-m3e="progress-active"]');
    if (!(root instanceof HTMLElement) || !(path instanceof SVGPathElement)) {
      throw new TypeError("Missing circular active path.");
    }
    const outer = Number.parseFloat(getComputedStyle(root).width);
    const center = outer / 2;
    const clone = path.cloneNode(false);
    if (!(clone instanceof SVGPathElement)) {
      throw new TypeError("Missing cloned circular path.");
    }
    clone.style.display = "none";
    document.body.append(clone);
    const length = clone.getTotalLength();
    const radii: number[] = [];
    for (let index = 0; index < 900; index += 1) {
      const sample = clone.getPointAtLength((length * index) / 900);
      radii.push(Math.hypot(sample.x - center, sample.y - center));
    }
    const peaks: number[] = [];
    for (let index = 0; index < radii.length; index += 1) {
      const previous = radii[(index - 1 + radii.length) % radii.length] ?? 0;
      const current = radii[index] ?? 0;
      const next = radii[(index + 1) % radii.length] ?? 0;
      if (current > previous && current >= next) {
        peaks.push(index);
      }
    }
    const tenth = clone.getPointAtLength(length * 0.1);
    const radiusAtTenth = Math.hypot(tenth.x - center, tenth.y - center);
    clone.remove();
    return {
      amplitude: (Math.max(...radii) - Math.min(...radii)) / 2,
      animateCount: path.querySelectorAll("animate").length,
      meanRadius:
        radii.reduce((total, value) => total + value, 0) / radii.length,
      peaks: peaks.length,
      radiusAtTenth,
    };
  }, id);

const matrixAngle = async (page: Page, selector: string): Promise<number> =>
  await page.evaluate((target) => {
    const element = document.querySelector(target);
    if (element === null) {
      throw new TypeError(`Missing ${target}`);
    }
    const { transform } = getComputedStyle(element);
    if (transform === "none") {
      return 0;
    }
    const match = /matrix\((?<values>[^)]+)\)/u.exec(transform);
    if (match?.groups === undefined) {
      return 0;
    }
    const parts = match.groups.values?.split(",").map(Number) ?? [];
    const a = parts[0] ?? 1;
    const b = parts[1] ?? 0;
    return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  }, selector);

const freeze = async (
  page: Page,
  id: string,
  timeMs: number
): Promise<number> =>
  await page.evaluate(
    ({ specimenId, time }) => window.progressFixture.freeze(specimenId, time),
    { specimenId: id, time: timeMs }
  );

const linearMetrics = (
  value: number,
  width = 240,
  thickness = 4
): {
  readonly activeEnd: number;
  readonly activeSpan: readonly [number, number];
  readonly pad: number;
  readonly stopSpan: readonly [number, number];
  readonly trackEnd: number;
  readonly trackSpan: readonly [number, number];
  readonly contentWidth: number;
  readonly lineLength: number;
  readonly gapPx: number;
  readonly cap: number;
} => {
  const pad = pinnedProgressIndicator.linear.edgeInset;
  const contentWidth = width - pad * 2;
  const cap = thickness / 2;
  const lineLength = contentWidth - thickness;
  const gapPx = pinnedProgressIndicator.linear.trackActiveSpace + thickness;
  const fraction = value / 100;
  const gapFraction = gapPx / contentWidth;
  const activeEnd = clamp(fraction * contentWidth - cap, 0, lineLength);
  const trackStart = clamp(
    (fraction + Math.min(fraction, gapFraction)) * contentWidth - cap,
    0,
    lineLength
  );
  const activeLeft = pad;
  const activeRight = pad + activeEnd + thickness;
  const trackLeft = pad + trackStart;
  const trackRight = pad + lineLength + thickness;
  const stopLeft = pad + contentWidth - pinnedProgressIndicator.linear.stopSize;
  const stopRight = pad + contentWidth;
  return {
    activeEnd,
    activeSpan: [activeLeft, activeRight],
    cap,
    contentWidth,
    gapPx,
    lineLength,
    pad,
    stopSpan: [stopLeft, stopRight],
    trackEnd: pad + lineLength,
    trackSpan: [trackLeft, trackRight],
  };
};

interface Range {
  readonly end: number;
  readonly start: number;
}

const expectRange = (
  actual: Range | undefined,
  expected: readonly [number, number],
  tolerance = 2.2
): void => {
  expect(actual).toBeDefined();
  if (actual === undefined) {
    return;
  }
  expectNear(actual.start, expected[0], tolerance);
  expectNear(actual.end + 1, expected[1], tolerance);
};

const expectClose = (
  actual: number | undefined,
  expected: number,
  tolerance: number
): void => {
  expect(actual).toBeDefined();
  if (actual === undefined) {
    return;
  }
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
};

const expectNonEmpty = (items: readonly unknown[], message: string): void => {
  expect(items.length, message).toBeGreaterThan(0);
};

test("Progress Indicator server markup is usable before hydration in every framework", async ({
  browser,
}) => {
  const expectedStops = allSpecimens.filter(
    (specimen) =>
      specimen.kind === "linear" &&
      (specimen.state === "determinate" || specimen.dual === true)
  ).length;
  for (const framework of frameworks) {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      const response = await page.goto(
        `/cases/progress-indicator/${framework}`
      );
      expect(response?.ok()).toBe(true);
      await expect(
        page.locator('[data-ui-m3e="progress-indicator"]')
      ).toHaveCount(allSpecimens.length);
      await expect(page.getByRole("progressbar")).toHaveCount(
        allSpecimens.length
      );
      await expect(page.locator('[data-ui-m3e="progress-stop"]')).toHaveCount(
        expectedStops
      );
      await expect(page.locator("#progress-result")).toHaveText("");
      await expect(page.locator("#progress-result")).toHaveAttribute(
        "data-count",
        "0"
      );
      if (framework === "web") {
        await expect(page.locator("ui-m3e-progress-indicator")).toHaveCount(
          allSpecimens.length
        );
      }
      for (const specimen of allSpecimens) {
        const root = page.locator(`[data-progress-id="${specimen.id}"]`);
        await expect(root).toHaveAttribute("role", "progressbar");
        await expect(root).toHaveAttribute("aria-label", specimen.label);
        if (specimen.state === "determinate") {
          await expect(root).toHaveAttribute(
            "aria-valuenow",
            String(specimen.value)
          );
          await expect(root).toHaveAttribute("aria-valuemin", "0");
          await expect(root).toHaveAttribute("aria-valuemax", "100");
        } else {
          await expect(root).not.toHaveAttribute("aria-valuenow");
          await expect(root).not.toHaveAttribute("aria-valuemin");
          await expect(root).not.toHaveAttribute("aria-valuemax");
        }
      }
      const half = indicator(page, "linear-flat-value-50");
      const activeDash = await half
        .locator(marker("active"))
        .evaluate((element) => getComputedStyle(element).strokeDasharray);
      expect(activeDash.startsWith("114px")).toBe(true);
      const transition = indicator(page, "transition-linear");
      await expect(transition).not.toHaveAttribute("aria-valuenow");
      await expect(transition.locator(marker("stop"))).toHaveCSS(
        "display",
        "none"
      );
      await page
        .locator(
          '[data-progress-action="determine"][data-progress-target="transition-linear"]'
        )
        .click();
      await expect(transition).not.toHaveAttribute("aria-valuenow");
      await expect(transition).toHaveAttribute("data-state", "indeterminate");
      await expect(page.locator("#progress-result")).toHaveText("");
      const button = page.locator("[data-progress-button]");
      await expect(button).toHaveCount(1);
      await expect(button).toHaveAttribute("aria-label", progressButton.label);
      await expect(
        page.locator('[data-progress-id="button-progress"]')
      ).toHaveCount(1);
    } finally {
      await context.close();
    }
  }
});

test("Progress Indicator exposes the same Parts and accessibility tree across Launch Frameworks", async ({
  page,
}) => {
  const snapshots = [];
  for (const framework of frameworks) {
    await visit(page, framework);
    const tree = await page.locator(fixtureRoot).ariaSnapshot();
    const snapshot = await page.evaluate(
      ({ accessibilityTree, name }) =>
        window.progressFixture.snapshot(name, accessibilityTree),
      { accessibilityTree: tree, name: framework }
    );
    snapshots.push(snapshot);
  }
  const parity = await page.evaluate(
    (items) => window.progressFixture.parity(items),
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
  expect(
    baseline?.accessibilityTree.match(/progressbar/gu)?.length ?? 0
  ).toBeGreaterThanOrEqual(allSpecimens.length);
});

for (const framework of frameworks) {
  test(`${framework} renders linear determinate values, stop indicator, and colors`, async ({
    page,
  }) => {
    await visit(page, framework);
    const active = await computedColor(
      page,
      '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-active"]',
      "stroke"
    );
    const track = await computedColor(
      page,
      '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-track"]',
      "stroke"
    );
    const stop = await computedColor(
      page,
      '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-stop"]',
      "fill"
    );
    expect(active).toBe(
      await tokenColor(page, progressColorRoles.active, "color")
    );
    expect(track).toBe(
      await tokenColor(page, progressColorRoles.track, "color")
    );
    expect(stop).toBe(await tokenColor(page, progressColorRoles.stop, "color"));

    for (const treatment of ["flat", "wavy"] as const) {
      for (const value of [0, 1, 25, 50, 100]) {
        const specimen = specimenById(
          `linear-${treatment}-value-${String(value)}`
        );
        const root = indicator(page, specimen.id);
        await expect(root).toBeVisible();
        await expect(root).toHaveAttribute("role", "progressbar");
        await expect(root).toHaveAttribute("aria-valuenow", String(value));
        await expect(root).toHaveAttribute(
          "data-progress-geometry",
          progressGeometry(specimen).geometryKey
        );
        await expect(root.locator(marker("stop"))).toHaveCount(1);
        await expect(root.locator(marker("track"))).toHaveCount(1);
        await expect(root.locator(marker("active"))).toHaveCount(1);
        const box = await root.boundingBox();
        expect(box?.width).toBeCloseTo(
          pinnedProgressIndicator.linear.defaultWidth,
          0
        );
        expect(box?.height).toBeCloseTo(
          treatment === "wavy"
            ? pinnedProgressIndicator.linear.waveHeight
            : pinnedProgressIndicator.linear.height,
          0
        );
        const linecap = await root
          .locator(marker("active"))
          .evaluate((element) => getComputedStyle(element).strokeLinecap);
        expect(linecap).toBe("round");
        const trackLinecap = await root
          .locator(marker("track"))
          .evaluate((element) => getComputedStyle(element).strokeLinecap);
        expect(trackLinecap).toBe("round");
        const stopCircle = root.locator(marker("stop"));
        await expect(stopCircle).toHaveAttribute(
          "r",
          String(pinnedProgressIndicator.linear.stopSize / 2)
        );
        await expect(stopCircle).toHaveAttribute(
          "cx",
          String(
            pinnedProgressIndicator.linear.defaultWidth -
              pinnedProgressIndicator.linear.edgeInset * 2 -
              pinnedProgressIndicator.linear.stopSize / 2
          )
        );
        await expect(stopCircle).toHaveAttribute(
          "cy",
          String(
            treatment === "wavy"
              ? pinnedProgressIndicator.linear.waveHeight / 2
              : pinnedProgressIndicator.linear.height / 2
          )
        );
        const metrics = linearMetrics(value);
        if (treatment === "flat") {
          const dash = await root
            .locator(marker("active"))
            .evaluate((element) => getComputedStyle(element).strokeDasharray);
          expect(Number.parseFloat(dash)).toBeCloseTo(metrics.activeEnd, 0);
          const paint = await linearRowPaint(page, specimen.id);
          if (value === 0) {
            expect(paint.active.length).toBeGreaterThanOrEqual(1);
            const [dot] = paint.active;
            expectRange(dot, [metrics.pad, metrics.pad + 4], 2.5);
          } else {
            expectRange(paint.active[0], metrics.activeSpan, 2.6);
          }
          if (value === 100) {
            expect(paint.track).toHaveLength(0);
          } else {
            expect(paint.track.length).toBeGreaterThan(0);
            expectRange(
              paint.track[0],
              [
                Math.max(metrics.trackSpan[0], metrics.activeSpan[1]),
                Math.min(metrics.trackSpan[1], metrics.stopSpan[0]),
              ],
              2.6
            );
          }
          if (value !== 100) {
            const stopRuns = paint.active.filter(
              (run) => run.start >= metrics.stopSpan[0] - 2
            );
            expectNonEmpty(
              stopRuns,
              "stop indicator must paint in active color"
            );
            expectRange(stopRuns.at(-1), metrics.stopSpan, 2.4);
          }
        } else if (value === 0 || value === 1 || value === 100) {
          const wave = await linearWaveMetrics(page, specimen.id);
          expect(wave.amplitude).toBeLessThanOrEqual(0.1);
          expect(wave.animateCount).toBe(0);
        } else {
          const wave = await linearWaveMetrics(page, specimen.id);
          expectNear(
            wave.amplitude,
            pinnedProgressIndicator.linear.activeWaveAmplitude,
            0.15
          );
          expectNear(
            wave.peakSpacing,
            pinnedProgressIndicator.linear.activeWaveWavelength,
            1
          );
          expect(wave.peaks).toBeGreaterThan(0);
          expect(wave.animateCount).toBe(1);
          expect(wave.animateDuration).toBe("1s");
          await expect(root.locator("animate")).toHaveAttribute(
            "attributeName",
            "d"
          );
          await expect(root.locator("animate")).toHaveAttribute(
            "repeatCount",
            "indefinite"
          );
          const paint = await linearRowPaint(page, specimen.id);
          expect(paint.track.length).toBeGreaterThan(0);
          expectRange(
            paint.track.at(-1),
            [
              Math.max(metrics.trackSpan[0], metrics.activeSpan[1]),
              Math.min(metrics.trackSpan[1], metrics.stopSpan[0]),
            ],
            3.2
          );
        }
      }
    }

    const zero = await linearRowPaint(page, "linear-flat-value-0");
    expectNonEmpty(zero.active, "zero progress must show the active dot");
    const thick = indicator(page, "linear-flat-thick");
    await expect(thick).toHaveAttribute(
      "data-progress-geometry",
      "linear-flat-t8-w240-l0-a0"
    );
    const thickWidth = await thick
      .locator(marker("active"))
      .evaluate((element) => getComputedStyle(element).strokeWidth);
    expect(thickWidth).toBe("8px");
    const thickBox = await thick.boundingBox();
    expect(thickBox?.height).toBeCloseTo(8, 1);

    const wavyThick = indicator(page, "linear-wavy-thick");
    const wavyThickBox = await wavyThick.boundingBox();
    expect(wavyThickBox?.height).toBeCloseTo(14, 1);
    const thickWave = await linearWaveMetrics(page, "linear-wavy-thick");
    expectNear(thickWave.amplitude, 3, 0.15);
    expectNear(thickWave.peakSpacing, 40, 1);
    const thickStop = wavyThick.locator(marker("stop"));
    await expect(thickStop).toHaveAttribute("cy", "7");
    await expect(thickStop).toHaveAttribute("r", "2");
    const thickTrack = await wavyThick
      .locator(marker("track"))
      .evaluate((element) => getComputedStyle(element).strokeWidth);
    expect(thickTrack).toBe("8px");

    const defaultLinear = indicator(page, "linear-flat-value-50");
    const linearTokenProbe = await defaultLinear.evaluate((element) => {
      const activePart = element.querySelector(
        '[data-ui-m3e="progress-active"]'
      );
      const trackPart = element.querySelector('[data-ui-m3e="progress-track"]');
      const stopPart = element.querySelector('[data-ui-m3e="progress-stop"]');
      if (
        !(activePart instanceof Element) ||
        !(trackPart instanceof Element) ||
        !(stopPart instanceof Element)
      ) {
        throw new TypeError("Missing linear token probe parts.");
      }
      const read = () => {
        const stopRect = stopPart.getBoundingClientRect();
        return {
          activeWidth: Number.parseFloat(
            getComputedStyle(activePart).strokeWidth
          ),
          stopCenterX: stopRect.left + stopRect.width / 2,
          stopHeight: stopRect.height,
          stopWidth: stopRect.width,
          trackWidth: Number.parseFloat(
            getComputedStyle(trackPart).strokeWidth
          ),
        };
      };
      const before = read();
      element.style.setProperty(
        "--md-linear-progress-indicator-active-thickness",
        "6px"
      );
      element.style.setProperty(
        "--md-linear-progress-indicator-track-thickness",
        "5px"
      );
      element.style.setProperty(
        "--md-linear-progress-indicator-stop-size",
        "8px"
      );
      element.style.setProperty(
        "--md-linear-progress-indicator-stop-trailing-space",
        "6px"
      );
      const after = read();
      element.style.removeProperty(
        "--md-linear-progress-indicator-active-thickness"
      );
      element.style.removeProperty(
        "--md-linear-progress-indicator-track-thickness"
      );
      element.style.removeProperty("--md-linear-progress-indicator-stop-size");
      element.style.removeProperty(
        "--md-linear-progress-indicator-stop-trailing-space"
      );
      return { after, before };
    });
    expect(linearTokenProbe.before.activeWidth).toBeCloseTo(4, 1);
    expect(linearTokenProbe.before.trackWidth).toBeCloseTo(4, 1);
    expect(linearTokenProbe.after.activeWidth).toBeCloseTo(6, 1);
    expect(linearTokenProbe.after.trackWidth).toBeCloseTo(5, 1);
    expect(linearTokenProbe.after.stopWidth).toBeCloseTo(8, 1);
    expect(linearTokenProbe.after.stopHeight).toBeCloseTo(8, 1);
    expect(linearTokenProbe.after.stopCenterX).toBeCloseTo(
      linearTokenProbe.before.stopCenterX - 6,
      0
    );
  });

  test(`${framework} renders circular determinate values, sizes, wave geometry, and gaps`, async ({
    page,
  }) => {
    await visit(page, framework);
    for (const treatment of ["flat", "wavy"] as const) {
      for (const value of [0, 1, 25, 50, 100]) {
        const specimen = specimenById(
          `circular-${treatment}-value-${String(value)}`
        );
        const root = indicator(page, specimen.id);
        await expect(root).toBeVisible();
        await expect(root).toHaveAttribute("role", "progressbar");
        await expect(root).toHaveAttribute("aria-valuenow", String(value));
        await expect(root.locator(marker("stop"))).toHaveCount(0);
        await expect(root.locator(marker("track"))).toHaveCount(1);
        await expect(root.locator(marker("active"))).toHaveCount(1);
        const geometry = progressGeometry(specimen);
        expect(geometry.kind).toBe("circular");
        if (geometry.kind !== "circular") {
          continue;
        }
        const box = await root.boundingBox();
        expect(box?.width).toBeCloseTo(geometry.outer, 1);
        expect(box?.height).toBeCloseTo(geometry.outer, 1);
        expectNear(geometry.outer, treatment === "wavy" ? 48 : 40, 0.01);
        expectNear(geometry.radius, treatment === "wavy" ? 20.4 : 18, 0.01);
        expectNear(geometry.thickness, 4, 0.01);
        const wave = await circularWaveMetrics(page, specimen.id);
        expectNear(wave.meanRadius, geometry.radius, 0.15);
        const isAmplitudeActive =
          treatment === "wavy" && value !== 0 && value !== 1 && value !== 100;
        if (isAmplitudeActive) {
          expectNear(
            wave.amplitude,
            pinnedProgressIndicator.circular.activeWaveAmplitude,
            0.12
          );
          expect(wave.peaks).toBe(9);
          expect(wave.animateCount).toBe(1);
        } else {
          expect(wave.amplitude).toBeLessThanOrEqual(0.1);
          expect(wave.animateCount).toBe(0);
        }
        const coverage = await circularPaint(page, specimen.id);
        const sweepDegrees = (value / 100) * 360;
        const gapDegrees = Math.min(sweepDegrees, geometry.gapFraction * 360);
        const capDegrees =
          (Math.asin(Math.min(1, geometry.thickness / 2 / geometry.radius)) *
            180) /
          Math.PI;
        const expectedActive = sweepDegrees + capDegrees * 2;
        const expectedTrack =
          Math.max(0, 360 - sweepDegrees - gapDegrees * 2) +
          (value === 100 ? 0 : capDegrees * 2);
        const activeTolerance = treatment === "wavy" ? 12 : 6;
        if (value === 100) {
          expectClose(coverage.activeRuns[0]?.length, 360, 2);
          expect(coverage.trackRuns[0]?.length ?? 0).toBe(0);
        } else if (value === 0) {
          expect(coverage.activeRuns[0]?.length ?? 0).toBeGreaterThan(4);
          expect(coverage.trackRuns[0]?.length ?? 0).toBeGreaterThan(320);
        } else if (value === 1) {
          expect(coverage.activeRuns[0]?.length ?? 0).toBeGreaterThan(4);
          expect(coverage.trackRuns[0]?.length ?? 0).toBeGreaterThan(330);
        } else {
          expectClose(
            coverage.activeRuns[0]?.length,
            expectedActive,
            activeTolerance
          );
          expectClose(
            coverage.trackRuns[0]?.length,
            expectedTrack,
            activeTolerance + 4
          );
          const [gapRun] = coverage.background;
          expect(gapRun).toBeDefined();
          if (gapRun !== undefined) {
            const gapLength = gapRun.end - gapRun.start + 1;
            expect(gapLength).toBeGreaterThan(3);
          }
          expectClose(
            ((coverage.active.startAngle ?? 0) + 360) % 360,
            (360 - capDegrees) % 360,
            activeTolerance + 2
          );
        }
      }
    }

    const defaultCircular = indicator(page, "circular-flat-value-50");
    const circularTokenProbe = await defaultCircular.evaluate((element) => {
      const active = element.querySelector('[data-ui-m3e="progress-active"]');
      const track = element.querySelector('[data-ui-m3e="progress-track"]');
      if (!(active instanceof Element) || !(track instanceof Element)) {
        throw new TypeError("Missing circular token probe parts.");
      }
      const read = () => ({
        activeWidth: Number.parseFloat(getComputedStyle(active).strokeWidth),
        trackWidth: Number.parseFloat(getComputedStyle(track).strokeWidth),
      });
      const before = read();
      element.style.setProperty(
        "--md-circular-progress-indicator-active-thickness",
        "6px"
      );
      element.style.setProperty(
        "--md-circular-progress-indicator-track-thickness",
        "5px"
      );
      const after = read();
      element.style.removeProperty(
        "--md-circular-progress-indicator-active-thickness"
      );
      element.style.removeProperty(
        "--md-circular-progress-indicator-track-thickness"
      );
      return { after, before };
    });
    expect(circularTokenProbe.before.activeWidth).toBeCloseTo(4, 1);
    expect(circularTokenProbe.before.trackWidth).toBeCloseTo(4, 1);
    expect(circularTokenProbe.after.activeWidth).toBeCloseTo(6, 1);
    expect(circularTokenProbe.after.trackWidth).toBeCloseTo(5, 1);

    const expectedSizes: readonly {
      readonly id: string;
      readonly outer: number;
      readonly radius: number;
      readonly thickness: number;
      readonly amplitude: number;
      readonly waves: number;
    }[] = [
      {
        amplitude: 0,
        id: "circular-flat-min-size",
        outer: 24,
        radius: 10.8,
        thickness: 2.4,
        waves: 0,
      },
      {
        amplitude: 0,
        id: "circular-flat-max-size",
        outer: 240,
        radius: 108,
        thickness: 24,
        waves: 0,
      },
      {
        amplitude: 0,
        id: "circular-flat-thick",
        outer: 44,
        radius: 18,
        thickness: 8,
        waves: 0,
      },
      {
        amplitude: 0.8,
        id: "circular-wavy-min-size",
        outer: 24,
        radius: 10.2,
        thickness: 2,
        waves: 9,
      },
      {
        amplitude: 1.6,
        id: "circular-wavy-thick",
        outer: 52,
        radius: 20.4,
        thickness: 8,
        waves: 9,
      },
    ];
    for (const entry of expectedSizes) {
      const root = indicator(page, entry.id);
      const box = await root.boundingBox();
      expect(box?.width).toBeCloseTo(entry.outer, 1);
      expect(box?.height).toBeCloseTo(entry.outer, 1);
      const style = await root.evaluate((element) => {
        const computed = getComputedStyle(element);
        const active = element.querySelector('[data-ui-m3e="progress-active"]');
        const track = element.querySelector('[data-ui-m3e="progress-track"]');
        if (!(active instanceof Element) || !(track instanceof Element)) {
          throw new TypeError("Missing circular parts.");
        }
        return {
          activeWidth: getComputedStyle(active).strokeWidth,
          radius: Number.parseFloat(computed.getPropertyValue("--pi-radius")),
          thickness: Number.parseFloat(
            computed.getPropertyValue("--pi-thickness")
          ),
          trackWidth: getComputedStyle(track).strokeWidth,
        };
      });
      expectNear(style.radius, entry.radius, 0.05);
      expectNear(style.thickness, entry.thickness, 0.05);
      expect(Number.parseFloat(style.activeWidth)).toBeCloseTo(
        entry.thickness,
        1
      );
      expect(Number.parseFloat(style.trackWidth)).toBeCloseTo(
        entry.thickness,
        1
      );
      const wave = await circularWaveMetrics(page, entry.id);
      expectNear(wave.meanRadius, entry.radius, 0.2);
      expectNear(
        wave.amplitude,
        entry.amplitude,
        entry.amplitude > 0 ? 0.12 : 0.08
      );
      if (entry.waves > 0) {
        expect(wave.peaks).toBe(entry.waves);
      }
    }
  });

  test(`${framework} lays out adaptive panes, RTL mirroring, and responsive widths`, async ({
    page,
  }) => {
    await visit(page, framework);
    for (const pane of adaptivePanes) {
      const paneElement = page.locator(`[data-progress-pane="${pane.id}"]`);
      const box = await paneElement.boundingBox();
      let paneWidth = 752;
      if (pane.id === "compact") {
        paneWidth = 360;
      } else if (pane.id === "expanded") {
        paneWidth = 640;
      }
      expect(box?.width).toBeCloseTo(paneWidth, 1);
      const content = await paneElement.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          left: rect.left + Number.parseFloat(style.paddingLeft),
          right: rect.right - Number.parseFloat(style.paddingRight),
        };
      });
      for (const specimen of pane.specimens) {
        const root = indicator(page, specimen.id);
        const rootBox = await root.boundingBox();
        expect(rootBox).not.toBeNull();
        if (rootBox === null) {
          continue;
        }
        expect(rootBox.x).toBeGreaterThanOrEqual(content.left - 1);
        expect(rootBox.x + rootBox.width).toBeLessThanOrEqual(
          content.right + 1
        );
        if (specimen.kind === "linear") {
          expect(rootBox.width).toBeCloseTo(specimen.width ?? 240, 1);
        }
      }
    }
    expectNear(specimenById("adaptive-compact-linear").width ?? 0, 320, 0.01);
    expectNear(specimenById("adaptive-expanded-wavy").width ?? 0, 608, 0.01);
    expectNear(specimenById("adaptive-fluid-linear").width ?? 0, 720, 0.01);
    const compactWave = await linearWaveMetrics(page, "adaptive-compact-wavy");
    expectNear(compactWave.amplitude, 3, 0.15);
    expectNear(compactWave.peakSpacing, 20, 1);
    const expandedWave = await linearWaveMetrics(
      page,
      "adaptive-expanded-wavy"
    );
    expectNear(expandedWave.amplitude, 3, 0.15);
    expectNear(expandedWave.peakSpacing, 40, 1);
    const fluidBox = await indicator(
      page,
      "adaptive-fluid-linear"
    ).boundingBox();
    expect(fluidBox?.width).toBeCloseTo(720, 1);

    await visit(page, framework, "?dir=rtl");
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).direction
      )
    ).toBe("rtl");
    const rtlTransform = await indicator(page, "linear-flat-value-25")
      .locator("svg")
      .evaluate((element) => getComputedStyle(element).transform);
    expect(rtlTransform).toBe("matrix(-1, 0, 0, 1, 0, 0)");
    const rtlCircleTransform = await indicator(page, "circular-flat-value-50")
      .locator("svg")
      .evaluate((element) => getComputedStyle(element).transform);
    expect(rtlCircleTransform).toBe("none");
    const rtlGate = await page.evaluate(() => window.progressFixture.rtl());
    expect(rtlGate.failures).toEqual([]);
    expect(rtlGate.pass).toBe(true);
    const rtlPaint = await linearRowPaint(page, "linear-flat-value-25");
    const width = pinnedProgressIndicator.linear.defaultWidth;
    const expected = linearMetrics(25);
    const [rtlActiveBar] = rtlPaint.active.toSorted(
      (left, right) => right.end - right.start - (left.end - left.start)
    );
    expectRange(
      rtlActiveBar,
      [width - expected.activeSpan[1], width - expected.activeSpan[0]],
      2.6
    );
    expectRange(
      rtlPaint.track.at(-1),
      [
        width - Math.min(expected.trackSpan[1], expected.stopSpan[0]),
        width - Math.max(expected.trackSpan[0], expected.activeSpan[1]),
      ],
      2.6
    );
    const stopRun = rtlPaint.active.find((run) => run.start <= 12);
    expect(stopRun).toBeDefined();
    if (stopRun !== undefined) {
      expectRange(
        stopRun,
        [width - expected.stopSpan[1], width - expected.stopSpan[0]],
        2.6
      );
    }
    const rtlWave = await linearWaveMetrics(page, "linear-wavy-value-50");
    expectNear(rtlWave.amplitude, 3, 0.15);
    expectNear(rtlWave.peakSpacing, 40, 1);
  });

  test(`${framework} sustains indeterminate motion, wave travel, and cycle continuity`, async ({
    page,
  }) => {
    await visit(page, framework);
    const linear = indicator(page, "linear-flat-indeterminate");
    const linearAnimations = await linear.evaluate((element) =>
      element.getAnimations({ subtree: true }).map((animation) => ({
        currentTime: Number(animation.currentTime),
        duration: animation.effect?.getComputedTiming().duration,
        iterations: animation.effect?.getComputedTiming().iterations,
        playState: animation.playState,
      }))
    );
    expect(linearAnimations).toHaveLength(4);
    for (const animation of linearAnimations) {
      expect(animation.duration).toBeCloseTo(
        pinnedProgressMotion.linear.cycleMs,
        0
      );
      expect(animation.iterations).toBe(Number.POSITIVE_INFINITY);
      expect(animation.playState).toBe("running");
    }
    const initialH1 = Number(
      await linear.evaluate((element) =>
        getComputedStyle(element).getPropertyValue("--pi-h1")
      )
    );
    await expect
      .poll(
        async () =>
          Math.abs(
            Number(
              await linear.evaluate((element) =>
                getComputedStyle(element).getPropertyValue("--pi-h1")
              )
            ) - initialH1
          ),
        { timeout: 4000 }
      )
      .toBeGreaterThan(0.02);
    const laterLinearAnimations = await linear.evaluate((element) =>
      element.getAnimations({ subtree: true }).map((animation) => ({
        currentTime: Number(animation.currentTime),
        playState: animation.playState,
      }))
    );
    expect(laterLinearAnimations).toHaveLength(4);
    for (const [index, animation] of laterLinearAnimations.entries()) {
      expect(animation.playState).toBe("running");
      expect(animation.currentTime).toBeGreaterThan(
        linearAnimations[index]?.currentTime ?? Number.POSITIVE_INFINITY
      );
    }

    const linearMotion = pinnedProgressMotion.linear;
    const expectations = (time: number) => ({
      h1: easeEmphasizedAccelerate(
        clamp(time / linearMotion.firstHead.durationMs, 0, 1)
      ),
      h2: easeEmphasizedAccelerate(
        clamp(
          (time - linearMotion.secondHead.delayMs) /
            linearMotion.secondHead.durationMs,
          0,
          1
        )
      ),
      t1: easeEmphasizedAccelerate(
        clamp(
          (time - linearMotion.firstTail.delayMs) /
            linearMotion.firstTail.durationMs,
          0,
          1
        )
      ),
      t2: easeEmphasizedAccelerate(
        clamp(
          (time - linearMotion.secondTail.delayMs) /
            linearMotion.secondTail.durationMs,
          0,
          1
        )
      ),
    });
    const cycle = linearMotion.cycleMs;
    for (const time of [0, cycle * 0.25, cycle * 0.5, cycle * 0.75]) {
      await freeze(page, "linear-flat-indeterminate", time);
      const expected = expectations(time);
      const values = await linear.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          h1: Number(style.getPropertyValue("--pi-h1")),
          h2: Number(style.getPropertyValue("--pi-h2")),
          t1: Number(style.getPropertyValue("--pi-t1")),
          t2: Number(style.getPropertyValue("--pi-t2")),
        };
      });
      expectClose(values.h1, expected.h1, 0.012);
      expectClose(values.t1, expected.t1, 0.012);
      expectClose(values.h2, expected.h2, 0.012);
      expectClose(values.t2, expected.t2, 0.012);
    }
    await freeze(page, "linear-flat-indeterminate", 0);
    const seam0 = await linear.screenshot();
    await freeze(
      page,
      "linear-flat-indeterminate",
      pinnedProgressMotion.linear.cycleMs
    );
    const seamEnd = await linear.screenshot();
    expect(seamEnd.equals(seam0)).toBe(true);

    const expectedRanges = (time: number) => {
      const { h1, h2, t1, t2 } = expectations(time);
      const geometry = progressGeometry(
        specimenById("linear-flat-indeterminate")
      );
      if (geometry.kind !== "linear") {
        throw new TypeError("Expected linear geometry.");
      }
      const wt = geometry.contentWidth;
      const pad = pinnedProgressIndicator.linear.edgeInset;
      const { cap, gapFraction: gap, lineLength: line, thickness } = geometry;
      const span = (
        startFraction: number,
        endFraction: number
      ): readonly [number, number] | null => {
        if (endFraction <= startFraction) {
          return null;
        }
        const sPx = clamp(startFraction * wt - cap, 0, line);
        const ePx = clamp(endFraction * wt - cap, 0, line);
        return [pad + sPx, pad + ePx + thickness] as const;
      };
      const activeSpans: (readonly [number, number])[] = [];
      const trackSpans: (readonly [number, number])[] = [];
      const active1 = span(t1, h1);
      const active2 = span(t2, h2);
      if (active1 !== null) {
        activeSpans.push(active1);
      }
      if (active2 !== null) {
        activeSpans.push(active2);
      }
      if (h1 < 1 - gap) {
        const start = h1 > 0 ? h1 + gap : 0;
        trackSpans.push([
          pad + clamp(start * wt - cap, 0, line),
          pad + line + thickness,
        ]);
      }
      if (t1 > gap) {
        const start = h2 > 0 ? h2 + gap : 0;
        const end = t1 < 1 ? t1 - gap : 1;
        if (end > start) {
          trackSpans.push([
            pad + clamp(start * wt - cap, 0, line),
            pad + clamp(end * wt - cap, 0, line) + thickness,
          ]);
        }
      }
      if (t2 > gap) {
        const end = t2 < 1 ? t2 - gap : 1;
        if (end > 0) {
          trackSpans.push([
            pad,
            pad + clamp(end * wt - cap, 0, line) + thickness,
          ]);
        }
      }
      return {
        active: activeSpans.toSorted((left, right) => left[0] - right[0]),
        track: trackSpans.toSorted((left, right) => left[0] - right[0]),
      };
    };

    for (const time of [cycle * 0.25, cycle * 0.5]) {
      await freeze(page, "linear-flat-indeterminate", time);
      const paint = await linearRowPaint(page, "linear-flat-indeterminate");
      const expected = expectedRanges(time);
      expect(paint.active.length).toBe(expected.active.length);
      for (let index = 0; index < expected.active.length; index += 1) {
        expectRange(paint.active[index], expected.active[index] ?? [0, 0], 3);
      }
      expect(paint.track.length).toBeGreaterThanOrEqual(expected.track.length);
      for (let index = 0; index < expected.track.length; index += 1) {
        expectRange(paint.track[index], expected.track[index] ?? [0, 0], 3);
      }
      if (expected.active.length === 2) {
        const [, secondActive] = paint.active;
        const [firstTrack] = paint.track;
        expect(secondActive).toBeDefined();
        expect(firstTrack).toBeDefined();
        if (secondActive !== undefined && firstTrack !== undefined) {
          const gapPx = secondActive.start - firstTrack.end - 1;
          expect(gapPx).toBeGreaterThanOrEqual(3);
        }
      }
    }

    await freeze(page, "linear-wavy-indeterminate", 0);
    const wavyIndeterminate = await linearWaveMetrics(
      page,
      "linear-wavy-indeterminate"
    );
    expectNear(wavyIndeterminate.amplitude, 3, 0.15);
    expectNear(wavyIndeterminate.peakSpacing, 20, 1);
    expect(wavyIndeterminate.animateCount).toBe(1);
    await expect(
      indicator(page, "linear-wavy-indeterminate").locator(marker("active"))
    ).toHaveCount(2);
    await expect(
      indicator(page, "linear-wavy-indeterminate").locator(marker("track"))
    ).toHaveCount(3);
    await expect(
      indicator(page, "linear-wavy-indeterminate").locator("animate")
    ).toHaveCount(2);

    const waveRoot = indicator(page, "linear-wavy-value-50");
    const readWaveQuarter = async (): Promise<number> =>
      await waveRoot.evaluate((element) => {
        const path = element.querySelector('[data-ui-m3e="progress-active"]');
        if (!(path instanceof SVGPathElement)) {
          throw new TypeError("Missing wave path.");
        }
        return path.getPointAtLength(path.getTotalLength() * 0.25).y;
      });
    await freeze(page, "linear-wavy-value-50", 0);
    const phase0 = await readWaveQuarter();
    await freeze(page, "linear-wavy-value-50", 250);
    const phaseQuarter = await readWaveQuarter();
    await freeze(page, "linear-wavy-value-50", 500);
    const phaseHalf = await readWaveQuarter();
    await freeze(page, "linear-wavy-value-50", 1000);
    const phaseFull = await readWaveQuarter();
    expectNear(phaseFull, phase0, 0.2);
    expect(Math.abs(phaseQuarter - phase0)).toBeGreaterThan(0.4);
    expect(Math.abs(phaseHalf - phase0)).toBeGreaterThan(0.4);
    const circularWave = indicator(page, "circular-wavy-value-50");
    const readCircularTenth = async (): Promise<number> =>
      await circularWave.evaluate((element) => {
        const path = element.querySelector('[data-ui-m3e="progress-active"]');
        if (!(path instanceof SVGPathElement)) {
          throw new TypeError("Missing wave path.");
        }
        const box = element.getBoundingClientRect();
        const center = box.width / 2;
        const sample = path.getPointAtLength(path.getTotalLength() * 0.1);
        return Math.hypot(sample.x - center, sample.y - center);
      });
    await freeze(page, "circular-wavy-value-50", 0);
    const circular0 = await readCircularTenth();
    await freeze(page, "circular-wavy-value-50", 500);
    const circularHalf = await readCircularTenth();
    await freeze(page, "circular-wavy-value-50", 1000);
    const circularFull = await readCircularTenth();
    expectNear(circularFull, circular0, 0.2);
    expect(Math.abs(circularHalf - circular0)).toBeGreaterThan(0.3);

    const circular = indicator(page, "circular-flat-indeterminate");
    const circularAnimations = await circular.evaluate((element) =>
      element.getAnimations({ subtree: true }).map((animation) => ({
        duration: animation.effect?.getComputedTiming().duration,
        iterations: animation.effect?.getComputedTiming().iterations,
      }))
    );
    expect(circularAnimations).toHaveLength(3);
    for (const animation of circularAnimations) {
      expect(animation.duration).toBeCloseTo(
        pinnedProgressMotion.circular.cycleMs,
        0
      );
      expect(animation.iterations).toBe(Number.POSITIVE_INFINITY);
    }
    const globalSelector =
      '[data-progress-id="circular-flat-indeterminate"] [data-progress-rotation="global"]';
    const extraSelector =
      '[data-progress-id="circular-flat-indeterminate"] [data-progress-rotation="extra"]';
    const circularMotion = pinnedProgressMotion.circular;
    const extraAngle = (time: number): number => {
      const burstDuration = circularMotion.additionalRotationDurationMs;
      const burst = (elapsed: number): number =>
        90 * easeEmphasizedDecelerate(clamp(elapsed / burstDuration, 0, 1));
      if (time < burstDuration) {
        return burst(time);
      }
      if (time < 1500) {
        return 90;
      }
      if (time < 1500 + burstDuration) {
        return 90 + burst(time - 1500);
      }
      if (time < 3000) {
        return 180;
      }
      if (time < 3000 + burstDuration) {
        return 180 + burst(time - 3000);
      }
      if (time < 4500) {
        return 270;
      }
      if (time < 4500 + burstDuration) {
        return 270 + burst(time - 4500);
      }
      return 360;
    };
    const sweepAt = (time: number): number => {
      const halfCycle = circularMotion.sweepHalfCycleMs;
      if (time <= halfCycle) {
        return (
          circularMotion.sweepMin +
          (circularMotion.sweepMax - circularMotion.sweepMin) *
            easeStandard(time / halfCycle)
        );
      }
      return (
        circularMotion.sweepMax +
        (circularMotion.sweepMin - circularMotion.sweepMax) *
          easeStandard((time - halfCycle) / halfCycle)
      );
    };
    const capDegrees = (Math.asin(Math.min(1, 4 / 2 / 18)) * 180) / Math.PI;
    for (const time of [0, 300, 900, 1500, 3000, 4500]) {
      await freeze(page, "circular-flat-indeterminate", time);
      const globalAngle = await matrixAngle(page, globalSelector);
      const extra = await matrixAngle(page, extraSelector);
      const expectedGlobal =
        (90 +
          (circularMotion.globalRotationDegrees * time) /
            circularMotion.cycleMs) %
        360;
      const expectedExtra = extraAngle(time) % 360;
      expectClose(globalAngle, expectedGlobal, 2);
      expectClose(extra, expectedExtra, 2);
      const sweep = await circular.evaluate((element) =>
        Number(getComputedStyle(element).getPropertyValue("--pi-sweep"))
      );
      expectClose(sweep, sweepAt(time), 0.012);
      if (time === 300 || time === 1500 || time === 3000 || time === 4500) {
        const coverage = await circularPaint(
          page,
          "circular-flat-indeterminate"
        );
        const rotation = (expectedGlobal + expectedExtra + 360) % 360;
        const sweepDegrees = sweepAt(time) * 360;
        const expectedSpan = sweepDegrees + capDegrees * 2;
        expectClose(coverage.activeRuns[0]?.length, expectedSpan, 12);
        expectClose(
          ((coverage.active.startAngle ?? 0) + 360) % 360,
          (rotation - capDegrees + 360) % 360,
          14
        );
        expectNonEmpty(
          coverage.background,
          "indeterminate circular indicator must show track gaps"
        );
      }
    }
    await freeze(page, "circular-flat-indeterminate", 0);
    const circularSeam = await circular.screenshot();
    await freeze(
      page,
      "circular-flat-indeterminate",
      pinnedProgressMotion.circular.cycleMs
    );
    const circularSeamEnd = await circular.screenshot();
    expect(circularSeamEnd.equals(circularSeam)).toBe(true);
  });

  test(`${framework} renders light, dark, forced-color roles and passes contrast checks`, async ({
    page,
  }) => {
    await visit(page, framework);
    const lightPrimary = parseColor(await tokenColor(page, "primary", "color"));
    const lightTrack = parseColor(
      await tokenColor(page, "secondary-container", "color")
    );
    const sectionBackground = parseColor(
      await page
        .locator('[data-progress-section="linear-values"]')
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    );
    expect(
      contrastRatio(lightPrimary, sectionBackground)
    ).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(lightPrimary, lightTrack)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(lightTrack, sectionBackground)).toBeLessThan(3);
    const lightStop = parseColor(
      await computedColor(
        page,
        '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-stop"]',
        "fill"
      )
    );
    expect(lightStop).toEqual(
      parseColor(await tokenColor(page, progressColorRoles.stop, "color"))
    );
    expect(contrastRatio(lightStop, sectionBackground)).toBeGreaterThanOrEqual(
      3
    );
    expect(
      await computedColor(
        page,
        '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-active"]',
        "stroke"
      )
    ).toBe(
      await resolvedColor(
        page,
        `var(--md-sys-color-${progressColorRoles.active})`
      )
    );
    expect(
      await computedColor(
        page,
        '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-stop"]',
        "fill"
      )
    ).toBe(
      await resolvedColor(
        page,
        `var(--md-sys-color-${progressColorRoles.stop})`
      )
    );
    const colorTokenProbe = await page.evaluate(() => {
      const root = document.querySelector(
        '[data-progress-id="linear-flat-value-50"]'
      );
      if (!(root instanceof HTMLElement)) {
        throw new TypeError("Missing color token probe indicator.");
      }
      const active = root.querySelector('[data-ui-m3e="progress-active"]');
      const track = root.querySelector('[data-ui-m3e="progress-track"]');
      const stop = root.querySelector('[data-ui-m3e="progress-stop"]');
      if (
        !(active instanceof Element) ||
        !(track instanceof Element) ||
        !(stop instanceof Element)
      ) {
        throw new TypeError("Missing color token probe parts.");
      }
      root.style.setProperty(
        "--md-progress-indicator-active-indicator-color",
        "rgb(1, 2, 3)"
      );
      root.style.setProperty(
        "--md-progress-indicator-track-color",
        "rgb(4, 5, 6)"
      );
      root.style.setProperty(
        "--md-progress-indicator-stop-color",
        "rgb(7, 8, 9)"
      );
      const result = {
        active: getComputedStyle(active).stroke,
        stop: getComputedStyle(stop).fill,
        track: getComputedStyle(track).stroke,
      };
      root.style.removeProperty(
        "--md-progress-indicator-active-indicator-color"
      );
      root.style.removeProperty("--md-progress-indicator-track-color");
      root.style.removeProperty("--md-progress-indicator-stop-color");
      return result;
    });
    expect(parseColor(colorTokenProbe.active)).toEqual({
      blue: 3,
      green: 2,
      red: 1,
    });
    expect(parseColor(colorTokenProbe.track)).toEqual({
      blue: 6,
      green: 5,
      red: 4,
    });
    expect(parseColor(colorTokenProbe.stop)).toEqual({
      blue: 9,
      green: 8,
      red: 7,
    });

    await visit(page, framework, "?scheme=dark");
    await expect(page.locator("html")).toHaveAttribute(
      "data-ui-m3e-scheme",
      "dark"
    );
    const darkActive = parseColor(await tokenColor(page, "primary", "color"));
    const darkTrack = parseColor(
      await tokenColor(page, "secondary-container", "color")
    );
    const darkBackground = parseColor(
      await page
        .locator('[data-progress-section="linear-values"]')
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    );
    expect(darkActive.red).not.toBe(lightPrimary.red);
    expect(darkTrack.red).not.toBe(lightTrack.red);
    expect(
      await computedColor(
        page,
        '[data-progress-id="circular-wavy-value-50"] [data-ui-m3e="progress-active"]',
        "stroke"
      )
    ).toBe(await resolvedColor(page, "var(--md-sys-color-primary)"));
    expect(contrastRatio(darkActive, darkBackground)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkActive, darkTrack)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkTrack, darkBackground)).toBeLessThan(3);
    const darkStop = parseColor(
      await computedColor(
        page,
        '[data-progress-id="linear-flat-value-50"] [data-ui-m3e="progress-stop"]',
        "fill"
      )
    );
    expect(darkStop).toEqual(darkActive);
    expect(contrastRatio(darkStop, darkBackground)).toBeGreaterThanOrEqual(3);

    await page.emulateMedia({ forcedColors: "active" });
    await visit(page, framework);
    const forced = await page.evaluate(() =>
      window.progressFixture.forcedColors()
    );
    expect(forced.failures).toEqual([]);
    expect(forced.pass).toBe(true);
    const forcedStroke = await page
      .locator(
        '[data-progress-id="circular-flat-value-50"] [data-ui-m3e="progress-active"]'
      )
      .evaluate((element) => getComputedStyle(element).stroke);
    expect(parseColor(forcedStroke)).not.toEqual(lightPrimary);
    await freeze(page, progressButton.indicatorId, 3000);
    const compositionColors = await page.evaluate(() => {
      const button = document.querySelector("[data-progress-button]");
      const icon = button?.querySelector("[data-progress-button-icon]");
      const label = button?.querySelector("[data-progress-button-label]");
      const indicatorPart = button?.querySelector(
        '[data-progress-id="button-progress"]'
      );
      if (
        !(button instanceof HTMLElement) ||
        !(icon instanceof Element) ||
        !(label instanceof Element) ||
        !(indicatorPart instanceof Element)
      ) {
        throw new TypeError("Missing button composition parts.");
      }
      const origin = button.getBoundingClientRect();
      const relative = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return {
          height: rect.height,
          left: rect.left - origin.left,
          top: rect.top - origin.top,
          width: rect.width,
        };
      };
      const doc = document;
      const resolve = (property: string, value: string): string => {
        const probe = doc.createElement("span");
        probe.style.forcedColorAdjust = "none";
        probe.style.setProperty(property, value);
        doc.body.append(probe);
        const resolved = getComputedStyle(probe).getPropertyValue(property);
        probe.remove();
        return resolved;
      };
      const background = resolve("background-color", "ButtonFace");
      // Chromium's Highlight and WebKit's ButtonText can be translucent.
      const paintedColor = (role: string): Rgb => {
        const context = doc.createElement("canvas").getContext("2d");
        if (context === null) {
          throw new Error("Missing canvas context.");
        }
        context.fillStyle = background;
        context.fillRect(0, 0, 1, 1);
        context.fillStyle = resolve("color", role);
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
        return { blue, green, red };
      };
      return {
        background,
        buttonBackground: getComputedStyle(button).backgroundColor,
        highlight: paintedColor("Highlight"),
        icon: relative(icon),
        indicator: relative(indicatorPart),
        label: relative(label),
        text: paintedColor("ButtonText"),
      };
    });
    expect(compositionColors.buttonBackground).toBe(
      compositionColors.background
    );
    const download = page.locator("[data-progress-button]");
    await download.scrollIntoViewIfNeeded();
    const downloadBox = await download.boundingBox();
    expect(downloadBox).not.toBeNull();
    if (downloadBox !== null) {
      const png = PNG.sync.read(await download.screenshot());
      const scaleX = png.width / downloadBox.width;
      const scaleY = png.height / downloadBox.height;
      const background = parseColor(compositionColors.background);
      const countForegroundPixels = (
        rect: {
          readonly height: number;
          readonly left: number;
          readonly top: number;
          readonly width: number;
        },
        expected: Rgb
      ): number => {
        let count = 0;
        const x0 = Math.max(0, Math.floor(rect.left * scaleX));
        const y0 = Math.max(0, Math.floor(rect.top * scaleY));
        const x1 = Math.min(
          png.width - 1,
          Math.ceil((rect.left + rect.width) * scaleX)
        );
        const y1 = Math.min(
          png.height - 1,
          Math.ceil((rect.top + rect.height) * scaleY)
        );
        for (let y = y0; y <= y1; y += 1) {
          for (let x = x0; x <= x1; x += 1) {
            const pixel = pixelAt(png, x, y);
            if (
              colorDistance(pixel, background) > 30 &&
              colorDistance(pixel, expected) <= 30
            ) {
              count += 1;
            }
          }
        }
        return count;
      };
      const { text: textColor, highlight: highlightColor } = compositionColors;
      expect(colorDistance(textColor, highlightColor)).toBeGreaterThan(40);
      // A pill has a straight top edge between its two semicircular ends.
      const straightWidth = downloadBox.width - downloadBox.height;
      expect(
        countForegroundPixels(
          {
            height: 1,
            left: downloadBox.height / 2,
            top: 0,
            width: straightWidth,
          },
          textColor
        )
      ).toBeGreaterThan((straightWidth * scaleX) / 2);
      expect(
        countForegroundPixels(compositionColors.indicator, highlightColor)
      ).toBeGreaterThan(8);
      expect(
        countForegroundPixels(compositionColors.icon, textColor)
      ).toBeGreaterThan(8);
      expect(
        countForegroundPixels(compositionColors.label, textColor)
      ).toBeGreaterThan(8);
    }
    await page.emulateMedia({ forcedColors: "none" });
  });

  test(`${framework} handles value and indeterminate transitions and reduced motion`, async ({
    page,
  }) => {
    await visit(page, framework);
    const valueRoot = indicator(page, "transition-value");
    const readValue = async () =>
      await valueRoot.evaluate((element) => {
        const activePath = element.querySelector(
          '[data-ui-m3e="progress-active"]'
        );
        const trackPath = element.querySelector(
          '[data-ui-m3e="progress-track"]'
        );
        if (
          !(activePath instanceof Element) ||
          !(trackPath instanceof Element)
        ) {
          throw new TypeError("Missing transition parts.");
        }
        const activeStyle = getComputedStyle(activePath);
        const trackStyle = getComputedStyle(trackPath);
        return {
          activeDash: Number.parseFloat(activeStyle.strokeDasharray),
          activeDuration: activeStyle.transitionDuration,
          now: element.getAttribute("aria-valuenow"),
          trackDash: Number.parseFloat(trackStyle.strokeDasharray),
          trackOffset: Number.parseFloat(trackStyle.strokeDashoffset),
        };
      });
    expect(await readValue()).toMatchObject({
      activeDash: 56,
      now: "25",
      trackDash: 164,
      trackOffset: -64,
    });
    // Pause in the page before a slow runner can miss the entire transition.
    const transitions = await valueRoot.evaluateHandle((element) => {
      const animations: Animation[] = [];
      const observer = new MutationObserver(() => {
        observer.disconnect();
        for (const animation of element.getAnimations({ subtree: true })) {
          animation.pause();
          animations.push(animation);
        }
      });
      observer.observe(element, { attributeFilter: ["data-value"] });
      return animations;
    });
    await page
      .locator(
        '[data-progress-action="advance"][data-progress-target="transition-value"]'
      )
      .click();
    await expect(valueRoot).toHaveAttribute("aria-valuenow", "75");
    await expect(valueRoot).toHaveAttribute("data-value", "75");
    const transitionInfo = await transitions.evaluate((animations) =>
      animations.map((animation) => ({
        duration: animation.effect?.getComputedTiming().duration,
        property:
          animation instanceof CSSTransition
            ? animation.transitionProperty
            : "other",
      }))
    );
    expect(transitionInfo.length).toBe(3);
    for (const entry of transitionInfo) {
      expect(entry.duration).toBeCloseTo(
        pinnedProgressMotion.determinateValueTransitionMs,
        0
      );
      expect(["stroke-dasharray", "stroke-dashoffset"]).toContain(
        entry.property
      );
    }
    const seek = async (time: number) => {
      await transitions.evaluate((animations, currentTime) => {
        for (const animation of animations) {
          animation.currentTime = currentTime;
        }
      }, time);
    };
    await seek(250);
    const mid = await readValue();
    expectNear(mid.activeDash, 114, 1);
    expectNear(mid.trackDash, 106, 1);
    expectNear(mid.trackOffset, -122, 1);
    await seek(500);
    await transitions.dispose();
    const settled = await readValue();
    expectNear(settled.activeDash, 172, 0.5);
    expectNear(settled.trackDash, 48, 0.5);
    expectNear(settled.trackOffset, -180, 0.5);
    await expect(page.locator("#progress-result")).toContainText(
      "transition-value: determinate 75%"
    );

    for (const id of ["transition-linear", "transition-circular"] as const) {
      const root = indicator(page, id);
      await expect(root).toHaveAttribute("data-state", "indeterminate");
      await expect(root).not.toHaveAttribute("aria-valuenow");
      const stop = root.locator(marker("stop"));
      if (id === "transition-linear") {
        await expect(stop).toHaveCSS("display", "none");
      }
      await page
        .locator(
          `[data-progress-action="determine"][data-progress-target="${id}"]`
        )
        .click();
      await expect(root).toHaveAttribute("data-state", "determinate");
      await expect(root).toHaveAttribute("aria-valuenow", "50");
      await expect(root).toHaveAttribute("data-value", "50");
      if (id === "transition-linear") {
        await expect(stop).not.toHaveCSS("display", "none");
        await expect(root.locator(marker("active"))).toHaveCount(2);
        await expect(root.locator(marker("active")).nth(1)).toHaveCSS(
          "display",
          "none"
        );
        await expect(root.locator(marker("track")).nth(1)).toHaveCSS(
          "display",
          "none"
        );
        await expect(root.locator(marker("track")).nth(2)).toHaveCSS(
          "display",
          "none"
        );
      } else {
        const rotationTransform = await root
          .locator('[data-progress-rotation="global"]')
          .evaluate((element) => getComputedStyle(element).transform);
        expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(
          rotationTransform
        );
        const sweep = await root.evaluate((element) =>
          Number(getComputedStyle(element).getPropertyValue("--pi-sweep"))
        );
        expect(sweep).toBe(0.5);
      }
      const animations = await root.evaluate(
        (element) =>
          element
            .getAnimations({ subtree: true })
            .filter((animation) => animation instanceof CSSAnimation).length
      );
      expect(animations).toBe(0);
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework);
    const reducedWaveTimes = async (): Promise<number[]> =>
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '[data-progress-id="linear-wavy-indeterminate"] svg, [data-progress-id="circular-wavy-indeterminate"] svg'
          ),
        ].flatMap((svg) =>
          svg instanceof SVGSVGElement && svg.querySelector("animate") !== null
            ? [svg.getCurrentTime()]
            : []
        )
      );
    const reducedTimesBefore = await reducedWaveTimes();
    expect(reducedTimesBefore.length).toBeGreaterThanOrEqual(2);
    await page.waitForTimeout(140);
    const reducedTimesAfter = await reducedWaveTimes();
    expect(reducedTimesAfter).toEqual(reducedTimesBefore);
    for (const id of [
      "linear-flat-indeterminate",
      "linear-wavy-indeterminate",
      "circular-flat-indeterminate",
      "circular-wavy-indeterminate",
    ] as const) {
      const root = indicator(page, id);
      expect(
        await root.evaluate(
          (element) => element.getAnimations({ subtree: true }).length
        )
      ).toBe(0);
      if (id.startsWith("linear")) {
        const values = await root.evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            h1: Number(style.getPropertyValue("--pi-h1")),
            h2: Number(style.getPropertyValue("--pi-h2")),
            t1: Number(style.getPropertyValue("--pi-t1")),
            t2: Number(style.getPropertyValue("--pi-t2")),
          };
        });
        expect(values).toEqual({ h1: 0.35, h2: 0, t1: 0.15, t2: 0 });
      } else {
        const sweep = await root.evaluate((element) =>
          Number(getComputedStyle(element).getPropertyValue("--pi-sweep"))
        );
        expect(sweep).toBe(0.35);
      }
    }
    const reducedLinear = await linearRowPaint(
      page,
      "linear-flat-indeterminate"
    );
    expectNonEmpty(reducedLinear.active, "reduced motion keeps an active pose");
    expect(reducedLinear.active[0]?.start ?? 0).toBeGreaterThan(10);
    expect(reducedLinear.active[0]?.end ?? 0).toBeGreaterThan(40);
    expect(reducedLinear.track.length).toBeGreaterThanOrEqual(2);
    const reducedCircle = await circularPaint(
      page,
      "circular-flat-indeterminate"
    );
    expectClose(reducedCircle.activeRuns[0]?.length, 0.35 * 360 + 12.7, 16);
    const reducedGate = await page.evaluate(
      async () => await window.progressFixture.reducedMotion()
    );
    expect(reducedGate.failures).toEqual([]);
    expect(reducedGate.pass).toBe(true);

    await visit(page, framework);
    const reducedValue = indicator(page, "transition-value");
    await page
      .locator(
        '[data-progress-action="advance"][data-progress-target="transition-value"]'
      )
      .click();
    await expect(reducedValue).toHaveAttribute("aria-valuenow", "75");
    const reducedValueState = await reducedValue.evaluate((element) => {
      const activePath = element.querySelector(
        '[data-ui-m3e="progress-active"]'
      );
      if (!(activePath instanceof Element)) {
        throw new TypeError("Missing active path.");
      }
      return {
        activeDash: Number.parseFloat(
          getComputedStyle(activePath).strokeDasharray
        ),
        animations: element.getAnimations({ subtree: true }).length,
      };
    });
    expect(reducedValueState.animations).toBe(0);
    expectNear(reducedValueState.activeDash, 172, 0.5);
    const reducedTransition = indicator(page, "transition-linear");
    await page
      .locator(
        '[data-progress-action="determine"][data-progress-target="transition-linear"]'
      )
      .click();
    await expect(reducedTransition).toHaveAttribute(
      "data-state",
      "determinate"
    );
    await expect(reducedTransition).toHaveAttribute("aria-valuenow", "50");
    expect(
      await reducedTransition.evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      )
    ).toBe(0);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visit(page, framework, "?motion=reduced");
    expect(
      await indicator(page, "linear-flat-indeterminate").evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
    expect(
      await indicator(page, "linear-flat-indeterminate").evaluate((element) =>
        Number(getComputedStyle(element).getPropertyValue("--pi-h1"))
      )
    ).toBe(0.35);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await visit(page, framework, "?motion=full");
    const fullRoot = indicator(page, "linear-flat-indeterminate");
    expect(
      await fullRoot.evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      )
    ).toBe(4);
    const fullH1 = await fullRoot.evaluate((element) =>
      Number(getComputedStyle(element).getPropertyValue("--pi-h1"))
    );
    await expect
      .poll(
        async () =>
          Math.abs(
            (await fullRoot.evaluate((element) =>
              Number(getComputedStyle(element).getPropertyValue("--pi-h1"))
            )) - fullH1
          ),
        { timeout: 2000 }
      )
      .toBeGreaterThan(0.02);
    const fullWave = indicator(page, "circular-wavy-value-50");
    const before = await fullWave.evaluate((element) => {
      const svg = element.querySelector("svg");
      if (!(svg instanceof SVGSVGElement)) {
        throw new TypeError("Missing svg.");
      }
      return svg.getCurrentTime();
    });
    await expect
      .poll(
        async () =>
          (await fullWave.evaluate((element) => {
            const svg = element.querySelector("svg");
            if (!(svg instanceof SVGSVGElement)) {
              throw new TypeError("Missing svg.");
            }
            return svg.getCurrentTime();
          })) - before,
        { timeout: 2000 }
      )
      .toBeGreaterThan(0.05);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });

  test(`${framework} hydrates equivalent markup and passes focus, accessibility, and touch-target gates`, async ({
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
    const gates = await page.evaluate(async () => {
      const bridge = window.progressFixture;
      return {
        accessibility: await bridge.accessibility(),
        equivalence: bridge.equivalence(),
        touch: bridge.touchTargets(),
      };
    });
    expect(gates.equivalence.failures).toEqual([]);
    expect(gates.equivalence.pass).toBe(true);
    expect(gates.accessibility.failures).toEqual([]);
    expect(gates.accessibility.pass).toBe(true);
    expect(gates.touch.failures).toEqual([]);
    expect(gates.touch.pass).toBe(true);
    expect(await page.locator('[role="progressbar"][tabindex]').count()).toBe(
      0
    );
    expect(await page.locator('[role="progressbar"]').count()).toBe(
      allSpecimens.length
    );
    const buttons = page.locator("button");
    await expect(buttons).toHaveCount(4);
    for (const button of await buttons.all()) {
      const box = await button.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(48);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);
    }
    await page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    const tabOrder: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      await page.keyboard.press("Tab");
      tabOrder.push(
        await page.evaluate(() => {
          const active = document.activeElement;
          if (!(active instanceof HTMLElement)) {
            return "";
          }
          return (
            active.getAttribute("aria-label") ??
            active.textContent?.trim() ??
            active.tagName
          );
        })
      );
    }
    expect(tabOrder).toEqual([
      "Mark progress known",
      "Mark progress known",
      "Advance to 75%",
      progressButton.label,
    ]);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const download = page.locator("[data-progress-button]");
    await expect(download).toBeFocused();
    const focusStyle = await download.evaluate((element) => {
      const style = getComputedStyle(element);
      let opacity = 1;
      let current: Element | null = element;
      while (current !== null) {
        opacity *= Number(getComputedStyle(current).opacity);
        current = current.parentElement;
      }
      return {
        color: style.outlineColor,
        offset: style.outlineOffset,
        opacity,
        style: style.outlineStyle,
        width: style.outlineWidth,
      };
    });
    const secondary = await tokenColor(page, progressColorRoles.focus, "color");
    expect(focusStyle.style).toBe("solid");
    expect(focusStyle.width).toBe("3px");
    expect(focusStyle.offset).toBe("2px");
    expect(focusStyle.color).toBe(secondary);
    expect(focusStyle.opacity).toBe(1);
    const downloadBox = await download.boundingBox();
    expect(downloadBox).not.toBeNull();
    if (downloadBox !== null) {
      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });
      const freshBox = await download.boundingBox();
      if (freshBox !== null) {
        const screenshot = await page.screenshot({
          clip: {
            height: freshBox.height + 20,
            width: freshBox.width + 20,
            x: Math.max(0, freshBox.x - 10),
            y: Math.max(0, freshBox.y - 10),
          },
        });
        const png = PNG.sync.read(screenshot);
        const outline = parseColor(secondary);
        const background = pixelAt(png, 2, 2);
        let ringPixels = 0;
        for (let y = 0; y < png.height; y += 1) {
          for (let x = 0; x < png.width; x += 1) {
            const pixel = pixelAt(png, x, y);
            if (colorDistance(pixel, outline) < 18) {
              ringPixels += 1;
            }
          }
        }
        expect(ringPixels).toBeGreaterThan(40);
        expect(contrastRatio(outline, background)).toBeGreaterThanOrEqual(3);
      }
    }
    const firstTransition = page
      .locator('[data-progress-action="determine"]')
      .first();
    await firstTransition.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const transitionFocus = await firstTransition.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.outlineColor,
        offset: style.outlineOffset,
        style: style.outlineStyle,
        width: style.outlineWidth,
      };
    });
    expect(transitionFocus).toMatchObject({
      color: secondary,
      offset: "2px",
      style: "solid",
      width: "3px",
    });
  });
}

test("Progress Indicator Web custom element fills bare hosts and updates attributes", async ({
  page,
}) => {
  await visit(page, "web");
  await expect(page.locator("ui-m3e-progress-indicator")).toHaveCount(
    allSpecimens.length
  );
  await expect(page.locator('[data-ui-m3e="progress-indicator"]')).toHaveCount(
    allSpecimens.length
  );
  const wrapped = await page.evaluate(() => {
    const roots = [
      ...document.querySelectorAll('[data-ui-m3e="progress-indicator"]'),
    ];
    return roots.every((root) => {
      const host = root.closest("ui-m3e-progress-indicator");
      return (
        host instanceof HTMLElement &&
        root instanceof HTMLElement &&
        host.dataset.progressHost === root.dataset.progressId
      );
    });
  });
  expect(wrapped).toBe(true);
  const bare = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-progress-indicator");
    host.dataset.progressHost = "bare-linear";
    host.setAttribute("kind", "linear");
    host.setAttribute("state", "determinate");
    host.setAttribute("label", "Bare loading");
    host.setAttribute("value", "40");
    host.setAttribute("width", "240");
    document.body.append(host);
    const root = host.querySelector('[data-ui-m3e="progress-indicator"]');
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("Missing bare root.");
    }
    const style = getComputedStyle(root);
    return {
      ariaMax: root.getAttribute("aria-valuemax"),
      ariaMin: root.getAttribute("aria-valuemin"),
      ariaNow: root.getAttribute("aria-valuenow"),
      geometry: root.dataset.progressGeometry,
      hasStop: root.querySelector('[data-ui-m3e="progress-stop"]') !== null,
      hostWrapper: Object.hasOwn(host.dataset, "uiM3eWrapper"),
      label: root.getAttribute("aria-label"),
      role: root.getAttribute("role"),
      width: style.width,
    };
  });
  expect(bare).toEqual({
    ariaMax: "100",
    ariaMin: "0",
    ariaNow: "40",
    geometry: "linear-flat-t4-w240-l0-a0",
    hasStop: true,
    hostWrapper: true,
    label: "Bare loading",
    role: "progressbar",
    width: "240px",
  });
  const updated = await page.evaluate(() => {
    const host = document.querySelector(
      'ui-m3e-progress-indicator[data-progress-host="bare-linear"]'
    );
    if (!(host instanceof HTMLElement)) {
      throw new TypeError("Missing bare host.");
    }
    host.setAttribute("value", "75");
    const root = host.querySelector('[data-ui-m3e="progress-indicator"]');
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("Missing updated root.");
    }
    const activePath = root.querySelector('[data-ui-m3e="progress-active"]');
    if (!(activePath instanceof Element)) {
      throw new TypeError("Missing active path.");
    }
    return {
      ariaNow: root.getAttribute("aria-valuenow"),
      dash: getComputedStyle(activePath).strokeDasharray,
      dataValue: root.dataset.value,
    };
  });
  expect(updated.ariaNow).toBe("75");
  expect(updated.dataValue).toBe("75");
  expect(updated.dash.startsWith("172px")).toBe(true);
  const indeterminate = await page.evaluate(() => {
    const host = document.querySelector(
      'ui-m3e-progress-indicator[data-progress-host="bare-linear"]'
    );
    if (!(host instanceof HTMLElement)) {
      throw new TypeError("Missing bare host.");
    }
    host.setAttribute("state", "indeterminate");
    host.removeAttribute("value");
    const root = host.querySelector('[data-ui-m3e="progress-indicator"]');
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("Missing indeterminate root.");
    }
    return {
      activeCount: root.querySelectorAll('[data-ui-m3e="progress-active"]')
        .length,
      animations: root.getAnimations({ subtree: true }).length,
      ariaNow: root.getAttribute("aria-valuenow"),
      state: root.dataset.state,
      stopCount: root.querySelectorAll('[data-ui-m3e="progress-stop"]').length,
      trackCount: root.querySelectorAll('[data-ui-m3e="progress-track"]')
        .length,
    };
  });
  expect(indeterminate).toMatchObject({
    activeCount: 2,
    ariaNow: null,
    state: "indeterminate",
    stopCount: 0,
    trackCount: 3,
  });
  expect(indeterminate.animations).toBe(4);
  const circular = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-progress-indicator");
    host.dataset.progressHost = "bare-circular";
    host.setAttribute("kind", "circular");
    host.setAttribute("state", "determinate");
    host.setAttribute("label", "Bare circular");
    host.setAttribute("value", "50");
    host.setAttribute("size", "24");
    document.body.append(host);
    const root = host.querySelector('[data-ui-m3e="progress-indicator"]');
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("Missing circular root.");
    }
    const style = getComputedStyle(root);
    return {
      geometry: root.dataset.progressGeometry,
      radius: style.getPropertyValue("--pi-radius").trim(),
      role: root.getAttribute("role"),
      size: style.width,
      stopCount: root.querySelectorAll('[data-ui-m3e="progress-stop"]').length,
    };
  });
  expect(circular).toEqual({
    geometry: "circular-flat-s24-t2.4-a0",
    radius: "10.8px",
    role: "progressbar",
    size: "24px",
    stopCount: 0,
  });
  const wave = await page.evaluate(() => {
    const host = document.createElement("ui-m3e-progress-indicator");
    host.dataset.progressHost = "bare-wave";
    host.setAttribute("kind", "circular");
    host.setAttribute("state", "determinate");
    host.setAttribute("treatment", "wavy");
    host.setAttribute("label", "Bare wavy");
    host.setAttribute("value", "50");
    host.setAttribute("size", "48");
    document.body.append(host);
    const root = host.querySelector('[data-ui-m3e="progress-indicator"]');
    if (!(root instanceof HTMLElement)) {
      throw new TypeError("Missing wave root.");
    }
    return {
      animateCount: root.querySelectorAll(
        '[data-ui-m3e="progress-active"] animate'
      ).length,
      geometry: root.dataset.progressGeometry,
      size: getComputedStyle(root).width,
    };
  });
  expect(wave).toEqual({
    animateCount: 1,
    geometry: "circular-wavy-s48-t4-a1",
    size: "48px",
  });
});
