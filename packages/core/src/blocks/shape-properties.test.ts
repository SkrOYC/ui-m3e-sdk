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

// oxlint-disable vitest/expect-expect, vitest/max-expects, vitest/no-conditional-expect

import {
  cornerRounding,
  createCircle,
  createMorph,
  createMorphPolygonKeyframes,
  createPill,
  createPillStar,
  createRectangle,
  createRegularRoundedPolygon,
  createSpring,
  createStar,
  materialShapeNames,
  materialShapes,
  polygonCss,
  sampleCubicsAsPolygon,
  sampleSpringLinear,
  springSettleTime,
} from "@ui-m3e-sdk/core/blocks";
import type { RoundedPolygon } from "@ui-m3e-sdk/core/blocks";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

const environment = (name: string): string | undefined => {
  const value = globalThis.process?.env?.[name];
  return value === undefined || value === "" ? undefined : value;
};

const seedFor = (fallback: number): number => {
  const raw = environment("FC_SEED");
  if (raw === undefined) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

const optionsFor = (seed: number, numRuns: number) => {
  const path = environment("FC_PATH");
  return {
    numRuns,
    seed: seedFor(seed),
    ...(path === undefined ? {} : { path }),
  };
};

type Bounds = readonly [number, number, number, number];

const expectFiniteBounds = (bounds: Bounds): void => {
  expect(bounds).toHaveLength(4);
  expect(bounds.every(Number.isFinite)).toBeTruthy();
};

const expectExactWithinApproximate = (
  approximate: Bounds,
  exact: Bounds,
  tolerance: number
): void => {
  expect(exact[0]).toBeGreaterThanOrEqual(approximate[0] - tolerance);
  expect(exact[1]).toBeGreaterThanOrEqual(approximate[1] - tolerance);
  expect(exact[2]).toBeLessThanOrEqual(approximate[2] + tolerance);
  expect(exact[3]).toBeLessThanOrEqual(approximate[3] + tolerance);
};

const expectCurveInsideBounds = (
  polygon: RoundedPolygon,
  bounds: Bounds
): void => {
  const scale = Math.max(1, ...bounds.map((value) => Math.abs(value)));
  const tolerance = 1e-4 * scale;

  for (const cubic of polygon.cubics) {
    for (let step = 0; step <= 10; step += 1) {
      const point = cubic.pointOnCurve(step / 10);
      expect(point.x).toBeGreaterThanOrEqual(bounds[0] - tolerance);
      expect(point.x).toBeLessThanOrEqual(bounds[2] + tolerance);
      expect(point.y).toBeGreaterThanOrEqual(bounds[1] - tolerance);
      expect(point.y).toBeLessThanOrEqual(bounds[3] + tolerance);
    }
  }
};

const expectNormalizedUnitBounds = (polygon: RoundedPolygon): void => {
  const bounds = polygon.normalized().calculateBounds();
  const width = bounds[2] - bounds[0];
  const height = bounds[3] - bounds[1];

  expect(bounds[0]).toBeGreaterThanOrEqual(-1e-4);
  expect(bounds[1]).toBeGreaterThanOrEqual(-1e-4);
  expect(bounds[2]).toBeLessThanOrEqual(1 + 1e-4);
  expect(bounds[3]).toBeLessThanOrEqual(1 + 1e-4);
  expect(Math.max(width, height)).toBeCloseTo(1, 4);
};

describe("rounded polygon properties", () => {
  it("keeps regular rounded polygons inside finite normalized bounds", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ max: 12, min: 3 }),
        fc.double({ max: 5, min: 0.1, noNaN: true }),
        fc.double({ max: 3, min: -3, noNaN: true }),
        fc.double({ max: 3, min: -3, noNaN: true }),
        fc.double({ max: 0.5, min: 0, noNaN: true }),
        fc.double({ max: 1, min: 0, noNaN: true }),
        fc.double({ max: 4, min: -4, noNaN: true }),
        fc.double({ max: 4, min: -4, noNaN: true }),
        (
          vertexCount,
          radius,
          centerX,
          centerY,
          roundingFactor,
          smoothing,
          shiftX,
          shiftY
        ) => {
          const polygon = createRegularRoundedPolygon(vertexCount, {
            centerX,
            centerY,
            radius,
            rounding: cornerRounding(radius * roundingFactor, smoothing),
          });
          const approximate = polygon.calculateBounds();
          const exact = polygon.calculateBounds(false);

          expectFiniteBounds(approximate);
          expectFiniteBounds(exact);
          expectExactWithinApproximate(approximate, exact, 1e-5);
          expectCurveInsideBounds(polygon, exact);
          expectNormalizedUnitBounds(polygon);

          const translated = polygon.transformed((x, y) => ({
            x: x + shiftX,
            y: y + shiftY,
          }));
          const translatedBounds = translated.calculateBounds();

          expect(translated.centerX).toBeCloseTo(centerX + shiftX, 10);
          expect(translated.centerY).toBeCloseTo(centerY + shiftY, 10);

          for (let index = 0; index < approximate.length; index += 1) {
            const shift = index % 2 === 0 ? shiftX : shiftY;
            expect(translatedBounds[index]).toBeCloseTo(
              (approximate[index] ?? 0) + shift,
              8
            );
          }
        }
      ),
      optionsFor(0x05_a9_e1, 50)
    );
  });

  it("keeps constructor shapes within finite bounds and unit-normalized", async () => {
    await fc.assert(
      fc.property(
        fc.double({ max: 4, min: 0.1, noNaN: true }),
        fc.double({ max: 2, min: -2, noNaN: true }),
        fc.double({ max: 2, min: -2, noNaN: true }),
        fc.double({ max: 0.45, min: 0.05, noNaN: true }),
        fc.double({ max: 1, min: 0, noNaN: true }),
        fc.double({ max: 0.8, min: 0.1, noNaN: true }),
        (radius, centerX, centerY, innerRatio, smoothing, spacing) => {
          const shapes = [
            createCircle({
              centerX,
              centerY,
              radius,
              vertexCount: 8,
            }),
            createRectangle({
              centerX,
              centerY,
              height: radius,
              rounding: cornerRounding(radius * 0.1, smoothing),
              width: radius * 2,
            }),
            createStar(6, {
              centerX,
              centerY,
              innerRadius: radius * innerRatio,
              innerRounding: cornerRounding(radius * 0.03, smoothing),
              radius,
              rounding: cornerRounding(radius * 0.05, smoothing),
            }),
            createPill({
              centerX,
              centerY,
              height: radius,
              smoothing,
              width: radius * 2,
            }),
            createPillStar(5, {
              centerX,
              centerY,
              height: radius,
              innerRadiusRatio: innerRatio,
              startLocation: spacing,
              vertexSpacing: spacing,
              width: radius * 2,
            }),
          ];

          for (const shape of shapes) {
            const approximate = shape.calculateBounds();
            const exact = shape.calculateBounds(false);

            expectFiniteBounds(approximate);
            expectFiniteBounds(exact);
            expectExactWithinApproximate(approximate, exact, 1e-4);
            expectCurveInsideBounds(shape, exact);
            expectNormalizedUnitBounds(shape);
          }
        }
      ),
      optionsFor(0xc0_75, 50)
    );
  });
});

describe("shape morph properties", () => {
  it("interpolates finite contiguous cubics inside the union of endpoint bounds", async () => {
    await fc.assert(
      fc.property(
        fc.constantFrom(...materialShapeNames),
        fc.constantFrom(...materialShapeNames),
        fc.double({ max: 1, min: 0, noNaN: true }),
        (startName, endName, progress) => {
          const start = materialShapes[startName];
          const end = materialShapes[endName];
          const morph = createMorph(start, end);
          const startBounds = start.calculateBounds();
          const endBounds = end.calculateBounds();
          const expectedBounds: Bounds = [
            Math.min(startBounds[0], endBounds[0]),
            Math.min(startBounds[1], endBounds[1]),
            Math.max(startBounds[2], endBounds[2]),
            Math.max(startBounds[3], endBounds[3]),
          ];
          const startExact = start.calculateBounds(false);
          const endExact = end.calculateBounds(false);
          const expectedExact: Bounds = [
            Math.min(startExact[0], endExact[0]),
            Math.min(startExact[1], endExact[1]),
            Math.max(startExact[2], endExact[2]),
            Math.max(startExact[3], endExact[3]),
          ];

          expect(morph.calculateBounds()).toStrictEqual(expectedBounds);
          expect(morph.calculateBounds(false)).toStrictEqual(expectedExact);

          const cubics = morph.asCubics(progress);

          expect(cubics).toHaveLength(morph.cubicCount);
          expect(morph.cubicCount).toBeGreaterThan(0);

          for (const cubic of cubics) {
            expect(cubic.points.every(Number.isFinite)).toBeTruthy();

            for (let step = 0; step <= 8; step += 1) {
              const point = cubic.pointOnCurve(step / 8);

              expect(point.x).toBeGreaterThanOrEqual(expectedBounds[0] - 1e-4);
              expect(point.x).toBeLessThanOrEqual(expectedBounds[2] + 1e-4);
              expect(point.y).toBeGreaterThanOrEqual(expectedBounds[1] - 1e-4);
              expect(point.y).toBeLessThanOrEqual(expectedBounds[3] + 1e-4);
            }
          }

          for (let index = 0; index < cubics.length; index += 1) {
            const current = cubics[index];
            const next = cubics[(index + 1) % cubics.length];

            expect(current).toBeDefined();
            expect(next).toBeDefined();
            expect(
              Math.abs((current?.anchor1X ?? 0) - (next?.anchor0X ?? 0))
            ).toBeLessThanOrEqual(3e-4);
            expect(
              Math.abs((current?.anchor1Y ?? 0) - (next?.anchor0Y ?? 0))
            ).toBeLessThanOrEqual(3e-4);
          }
        }
      ),
      optionsFor(0x34_01, 60)
    );
  });

  it("emits complete keyframes that match sampled morph cubics", async () => {
    const start = materialShapes.Circle;
    const end = materialShapes.SoftBurst;

    await fc.assert(
      fc.property(
        fc.integer({ max: 12, min: 2 }),
        fc.integer({ max: 4, min: 1 }),
        fc.constantFrom("full", "reduced"),
        (frameCount, segmentsPerCubic, motion) => {
          const morph = createMorph(start, end);
          const frames = createMorphPolygonKeyframes(morph, {
            frameCount,
            motion,
            segmentsPerCubic,
          });

          expect(frames).toHaveLength(frameCount);
          expect(frames[0]?.offset).toBe(0);
          expect(frames.at(-1)?.offset).toBe(1);

          const pointCount = frames[0]?.points.length ?? 0;

          expect(pointCount).toBeGreaterThan(0);

          for (const [index, frame] of frames.entries()) {
            const offset = index / (frameCount - 1);
            const progress = motion === "reduced" ? 1 : offset;
            const expectedPoints = sampleCubicsAsPolygon(
              morph.asCubics(progress),
              { segmentsPerCubic }
            );

            expect(frame.offset).toBeCloseTo(offset, 12);
            expect(frame.easing).toBe("linear");
            expect(frame.points).toHaveLength(pointCount);
            expect(frame.points).toStrictEqual(expectedPoints);
            expect(frame.polygon).toBe(polygonCss(frame.points));
            expect(frame.polygon).toMatch(
              /^polygon\((?:-?[\d.]+% -?[\d.]+%)(?:, -?[\d.]+% -?[\d.]+%)*\)$/u
            );
          }

          if (motion === "reduced") {
            expect(new Set(frames.map((frame) => frame.polygon)).size).toBe(1);
          }
        }
      ),
      optionsFor(0x4e_91, 40)
    );
  });
});

describe("spring block properties", () => {
  it("starts at its displacement and velocity and reaches its settle tolerance", async () => {
    await fc.assert(
      fc.property(
        fc.double({ max: 2.5, min: 0.05, noNaN: true }),
        fc.double({ max: 4000, min: 10, noNaN: true }),
        fc.double({ max: 8, min: -8, noNaN: true }),
        fc.double({ max: 8, min: -8, noNaN: true }),
        (dampingRatio, stiffness, displacement, velocity) => {
          const parameters = { dampingRatio, stiffness };
          const solver = createSpring(parameters, displacement, velocity);
          const limitSeconds = 30;

          expect(solver.position(0)).toBeCloseTo(displacement, 9);
          expect(solver.velocity(0)).toBeCloseTo(velocity, 9);

          const settledAt = springSettleTime(solver, { limitSeconds });

          expect(settledAt).toBeGreaterThanOrEqual(0);
          expect(settledAt).toBeLessThanOrEqual(limitSeconds);

          if (settledAt < limitSeconds - 1e-9) {
            expect(Math.abs(solver.position(settledAt))).toBeLessThanOrEqual(
              1e-3 + 1e-6
            );
            expect(Math.abs(solver.velocity(settledAt))).toBeLessThanOrEqual(
              1e-2 + 1e-6
            );
          }
        }
      ),
      optionsFor(0x57_12, 50)
    );
  });

  it("samples linear easings from zero to one with increasing percentages", async () => {
    await fc.assert(
      fc.property(
        fc.double({ max: 2, min: 0.2, noNaN: true }),
        fc.double({ max: 2000, min: 100, noNaN: true }),
        fc.double({ max: 2, min: 0.2, noNaN: true }),
        (dampingRatio, stiffness, distance) => {
          const sampled = sampleSpringLinear(
            { dampingRatio, stiffness },
            {
              durationSeconds: 0.5,
              from: -distance,
              sampleStepSeconds: 1 / 120,
              to: distance,
            }
          );
          const stops = sampled.css.slice("linear(".length, -1).split(", ");

          expect(sampled.durationSeconds).toBeGreaterThan(0);
          expect(sampled.samples[0]).toBeCloseTo(0, 9);
          expect(sampled.samples.at(-1)).toBe(1);
          expect(sampled.css.startsWith("linear(0 0%")).toBeTruthy();
          expect(sampled.css.endsWith("1 100%)")).toBeTruthy();
          expect(stops).toHaveLength(sampled.samples.length);

          let previous = -1;

          for (const [index, stop] of stops.entries()) {
            expect(stop).toMatch(/^-?[\d.]+ \d+(?:\.\d+)?%$/u);

            const percentage = Number(
              (stop.split(" ").at(-1) ?? "0%").slice(0, -1)
            );

            expect(percentage).toBeGreaterThan(previous);
            expect(percentage).toBeLessThanOrEqual(100);
            previous = percentage;

            if (index === stops.length - 1) {
              expect(stop).toBe("1 100%");
            }
          }
        }
      ),
      optionsFor(0x57_13, 40)
    );
  });
});
