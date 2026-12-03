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
import { testMotionRegions } from "./motion-regions.js";
import { labels } from "./shared.js";

const shapeOf = (indicator: Locator): Locator =>
  indicator.locator('[data-ui-m3e="loading-indicator-shape"]');

for (const framework of frameworks) {
  const path = `/cases/loading-indicator/${framework}`;

  test(`${framework} serves complete accessible progress markup before activation`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(path);
      const uncontained = page.getByRole("progressbar", {
        name: labels.uncontained,
      });
      const contained = page.getByRole("progressbar", {
        name: labels.contained,
      });
      const determinate = page.getByRole("progressbar", {
        name: labels.determinate,
      });
      const containedDeterminate = page.getByRole("progressbar", {
        name: "Uploading photos",
      });

      await expect(uncontained).toHaveAttribute(
        "data-ui-m3e-contained",
        "false"
      );
      await expect(contained).toHaveAttribute("data-ui-m3e-contained", "true");
      await expect(uncontained).not.toHaveAttribute("aria-valuenow");
      await expect(contained).not.toHaveAttribute("aria-valuenow");
      await expect(determinate).toHaveAttribute("aria-valuemin", "0");
      await expect(determinate).toHaveAttribute("aria-valuemax", "1");
      await expect(determinate).toHaveAttribute("aria-valuenow", "0.42");
      await expect(containedDeterminate).toHaveAttribute(
        "aria-valuenow",
        "0.76"
      );
      await expect(shapeOf(contained)).toHaveAttribute("aria-hidden", "true");
      await expect(shapeOf(contained)).toHaveCSS("width", "38px");
      await expect(contained).toHaveCSS("width", "48px");
      await expect(contained).toHaveCSS("height", "48px");
    } finally {
      await context.close();
    }
  });

  test(`${framework} preserves server parts and exposes progress as read-only agent state`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.locator("[data-loading-fixture]")).toHaveAttribute(
      "data-ready",
      ""
    );
    const result = await page.evaluate(() => ({
      entries: window.loadingIndicatorFixture.agent.snapshot(),
      equivalence: window.loadingIndicatorFixture.equivalence(),
      keepsNodes: window.loadingIndicatorFixture.keepsNodes(),
    }));

    expect(result.equivalence.failures).toEqual([]);
    expect(result.keepsNodes).toBe(true);
    expect(result.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actions: [],
          label: labels.uncontained,
          value: null,
        }),
        expect.objectContaining({
          actions: [],
          label: labels.contained,
          value: null,
        }),
        expect.objectContaining({
          actions: [],
          label: labels.determinate,
          value: 0.42,
        }),
      ])
    );

    const indicator = page.getByRole("progressbar", {
      name: labels.determinate,
    });
    const start = await shapeOf(indicator).evaluate(
      (shape) => getComputedStyle(shape).clipPath
    );
    await page.evaluate(() => {
      window.loadingIndicatorFixture.setValue(1.25);
    });
    await expect(indicator).toHaveAttribute("aria-valuenow", "1");
    await expect(shapeOf(indicator)).not.toHaveCSS("clip-path", start);
    await page.evaluate(() => {
      window.loadingIndicatorFixture.setValue(null);
    });
    await expect(indicator).not.toHaveAttribute("aria-valuenow");
    await expect(indicator).toHaveAttribute(
      "data-ui-m3e-progress",
      "indeterminate"
    );
    await page.evaluate(() => {
      window.loadingIndicatorFixture.setValue(-0.25);
    });
    await expect(indicator).toHaveAttribute("aria-valuenow", "0");
  });

  test(`${framework} interpolates equal-point contours across each shape junction and the loop seam`, async ({
    page,
  }) => {
    await page.goto(path);
    const shape = shapeOf(
      page.getByRole("progressbar", { name: labels.uncontained })
    );
    const result = await shape.evaluate(async (element) => {
      const animation = element
        .getAnimations()
        .find(
          (item) =>
            item instanceof CSSAnimation &&
            item.animationName === "ui-m3e-loading-indicator-morph"
        );
      if (
        animation === undefined ||
        !(animation.effect instanceof KeyframeEffect)
      ) {
        throw new Error("The loading contour is missing its CSS animation.");
      }
      const { effect } = animation;
      const { duration } = effect.getComputedTiming();
      if (typeof duration !== "number") {
        throw new TypeError(
          "The loading contour has no finite iteration duration."
        );
      }
      await animation.ready;
      animation.pause();
      await animation.ready;
      // The helper runs inside the browser's serialized callback.
      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const coordinates = (value: string): number[] =>
        [...value.matchAll(/-?[\d.]+(?=%)/gu)].map(([coordinate]) =>
          Number(coordinate)
        );
      const read = (time: number): number[] => {
        animation.currentTime = time;
        return coordinates(getComputedStyle(element).clipPath);
      };
      const keyframes = effect.getKeyframes();
      const left = keyframes[1]?.computedOffset ?? 0;
      const right = keyframes[2]?.computedOffset ?? 0;
      const start = read(left * duration);
      const end = read(right * duration);
      const middle = read(((left + right) / 2) * duration);
      // oxlint-disable-next-line unicorn/consistent-function-scoping
      const maxDistance = (first: number[], second: number[]): number =>
        Math.max(
          ...first.map((value, index) =>
            Math.abs(value - (second[index] ?? Number.POSITIVE_INFINITY))
          )
        );
      return {
        between: maxDistance(start, middle),
        endDistance: maxDistance(end, middle),
        interpolationError: maxDistance(
          middle,
          start.map((value, index) => (value + (end[index] ?? 0)) / 2)
        ),
        pointCounts: [
          ...new Set(
            keyframes.map(
              (frame) => coordinates(String(frame.clipPath)).length / 2
            )
          ),
        ],
        seams: Array.from({ length: 7 }, (_, index) => {
          const time = ((index + 1) / 7) * duration;
          return maxDistance(read(time - 2), read(time + 2));
        }),
      };
    });

    expect(result.pointCounts).toEqual([64]);
    expect(result.between).toBeGreaterThan(0.01);
    expect(result.endDistance).toBeGreaterThan(0.01);
    expect(result.interpolationError).toBeLessThan(0.015);
    expect(Math.max(...result.seams)).toBeLessThan(0.25);
  });

  test(`${framework} uses a finite opacity fade and keeps its shape stationary with reduced motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const shape = shapeOf(
      page.getByRole("progressbar", { name: labels.contained })
    );
    await expect(shape).toHaveCSS(
      "animation-name",
      "ui-m3e-loading-indicator-fade"
    );
    const fade = await shape.evaluate(async (element) => {
      const fixture = element.closest<HTMLElement>("[data-loading-fixture]");
      if (fixture === null) {
        throw new Error("Missing the loading motion region.");
      }
      fixture.dataset.uiM3eMotion = "full";
      element.getAnimations();
      fixture.dataset.uiM3eMotion = "reduced";
      const [animation] = element.getAnimations();
      if (
        animation === undefined ||
        !(animation.effect instanceof KeyframeEffect)
      ) {
        throw new Error("Missing the loading opacity fade.");
      }
      const { effect } = animation;
      const { duration, iterations } = effect.getComputedTiming();
      if (typeof duration !== "number") {
        throw new TypeError("Expected a numeric fade duration.");
      }
      animation.pause();
      await animation.ready;
      const frames = effect.getKeyframes().map(({ opacity }) => opacity);
      animation.currentTime = duration / 2;
      const style = getComputedStyle(element);
      const middle = {
        clipPath: style.clipPath,
        opacity: Number(style.opacity),
        rotate: style.rotate,
        transform: style.transform,
      };
      animation.finish();
      return { duration, iterations, frames, middle };
    });
    expect(fade.duration).toBeGreaterThan(0);
    expect(fade.duration).toBeLessThan(250);
    expect(fade.iterations).toBe(1);
    expect(fade.frames.map(Number)).toEqual([0, 1]);
    expect(fade.middle.opacity).toBeGreaterThan(0);
    expect(fade.middle.opacity).toBeLessThan(1);
    expect(fade.middle.transform).toBe("none");
    expect(fade.middle.rotate).toBe("none");
    await expect(shape).toHaveCSS("opacity", "1");
    await expect(shape).toHaveCSS("clip-path", fade.middle.clipPath);
    const indicator = page.getByRole("progressbar", {
      name: labels.determinate,
    });
    await expect(page.locator("[data-loading-fixture]")).toHaveAttribute(
      "data-ready",
      ""
    );
    const initialShape = await shapeOf(indicator).evaluate(
      (element) => getComputedStyle(element).clipPath
    );
    await page.evaluate(() => {
      window.loadingIndicatorFixture.setValue(0.5);
    });
    await expect(indicator).toHaveAttribute("aria-valuenow", "0.5");
    await expect(shapeOf(indicator)).toHaveCSS("clip-path", initialShape);
  });

  test(`${framework} stays visible and stationary without a fade duration`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const shape = shapeOf(
      page.getByRole("progressbar", { name: labels.uncontained })
    );
    await shape.evaluate((element) => {
      element.style.setProperty(
        "--md-sys-motion-spring-fast-effects-duration",
        "initial"
      );
    });

    const expectStationary = async () => {
      await expect(shape).toHaveCSS(
        "animation-name",
        "ui-m3e-loading-indicator-fade"
      );
      await expect(shape).toHaveCSS("animation-duration", "0s");
      await expect(shape).toBeVisible();
      await expect(shape).toHaveCSS("opacity", "1");
      await expect(shape).toHaveCSS("transform", "none");
      await expect(shape).toHaveCSS("rotate", "none");
      await expect(shape).not.toHaveCSS("clip-path", "none");
    };
    await expectStationary();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator("[data-loading-fixture]").evaluate((fixture) => {
      fixture.dataset.uiM3eMotion = "reduced";
    });
    await expectStationary();
  });

  test(`${framework} mirrors rotation in RTL and honors the nearest region motion preference`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${path}?dir=rtl&motion=full`);
    const shape = shapeOf(
      page.getByRole("progressbar", { name: labels.uncontained })
    );
    await expect(shape).toHaveCSS("direction", "rtl");
    await expect(shape).toHaveCSS("animation-name", /indicator-morph/u);

    const angles = await shape.evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map(async (animation) => {
          animation.pause();
          await animation.ready;
          animation.currentTime = 100;
        })
      );
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return {
        rotation: Math.atan2(matrix.b, matrix.a),
        global: Number(getComputedStyle(element).rotate.replace("deg", "")),
      };
    });
    expect(angles.rotation).toBeLessThan(0);
    expect(angles.global).toBeLessThan(0);
    await page.locator("[data-loading-fixture]").evaluate((fixture) => {
      fixture.dataset.uiM3eMotion = "reduced";
    });
    await expect(shape).toHaveCSS(
      "animation-name",
      "ui-m3e-loading-indicator-fade"
    );
  });
}

testMotionRegions(false);
