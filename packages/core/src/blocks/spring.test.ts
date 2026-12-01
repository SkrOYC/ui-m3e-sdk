import { readFileSync } from "node:fs";

import {
  createPressSpring,
  createSpring,
  motionSprings,
  sampleSpringLinear,
} from "@ui-m3e-sdk/core/blocks";
import { solveSpring } from "@ui-sdk/core/gesture";
import { describe, expect, it } from "vitest";

interface MotionToken {
  readonly name: string;
  readonly type: string;
  readonly value: {
    readonly expressive: {
      readonly damping: { readonly numericValue: number };
      readonly stiffness: { readonly numericValue: number };
    };
    readonly standard: {
      readonly damping: { readonly numericValue: number };
      readonly stiffness: { readonly numericValue: number };
    };
  };
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const { tokens: referenceTokens } = JSON.parse(
  readFileSync("reference/values/generated/sys-tokens.json", "utf-8")
) as { tokens: MotionToken[] };

describe("spring building block", () => {
  it("matches the reference damped-spring equation", () => {
    const parameters = { dampingRatio: 0.8, stiffness: 380 };
    const ours = createSpring(parameters, 12, -3);
    const reference = solveSpring(
      (2 * Math.PI) / Math.sqrt(parameters.stiffness),
      parameters.dampingRatio,
      12,
      -0.003
    );

    for (const milliseconds of [0, 8.5, 16.7, 80, 200, 500]) {
      expect(ours.position(milliseconds / 1000)).toBeCloseTo(
        reference.position(milliseconds),
        10
      );
      expect(ours.velocity(milliseconds / 1000) / 1000).toBeCloseTo(
        reference.velocity(milliseconds),
        10
      );
    }
  });

  it("carries both pinned Motion Schemes from the reference values", () => {
    for (const token of referenceTokens.filter(
      (candidate) => candidate.type === "spring"
    )) {
      const [_md, _sys, _motion, _spring, speed, use] = token.name.split(".");
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const schemes = motionSprings as unknown as Record<
        string,
        Record<
          string,
          Record<string, { dampingRatio: number; stiffness: number }>
        >
      >;

      for (const scheme of ["standard", "expressive"] as const) {
        const spring = schemes[scheme]?.[speed ?? ""]?.[use ?? ""];
        const expected = token.value[scheme];

        expect(spring?.dampingRatio).toBe(expected.damping.numericValue);
        expect(spring?.stiffness).toBe(expected.stiffness.numericValue);
      }
    }
  });

  it("samples the same equation into a CSS linear easing", () => {
    const parameters = motionSprings.expressive.default.spatial;
    const sampled = sampleSpringLinear(parameters, {
      durationSeconds: 0.5,
      precision: 4,
      sampleStepSeconds: 1 / 120,
    });
    const solver = createSpring(parameters, -1, 0);

    expect(sampled.css.startsWith("linear(")).toBeTruthy();
    expect(sampled.css.endsWith("1 100%)")).toBeTruthy();
    expect(sampled.samples[0]).toBe(0);
    expect(sampled.samples[10]).toBeCloseTo(1 + solver.position(10 / 120), 12);
    expect(sampled.samples.at(-1)).toBe(1);
  });

  it("pins exact stop timing with explicit percentages", () => {
    const sampled = sampleSpringLinear(
      motionSprings.expressive.default.spatial,
      {
        durationSeconds: 0.5,
        sampleStepSeconds: 1 / 120,
      }
    );
    const stops = sampled.css.slice("linear(".length, -1).split(", ");
    const stop = /^-?\d+(?:\.\d+)? \d+(?:\.\d+)?%$/u;

    expect(stops.length).toBeGreaterThan(2);

    let previousPercentage = -1;

    for (const [index, value] of stops.entries()) {
      const isEndpoint = index === stops.length - 1;
      expect(value).toMatch(isEndpoint ? /^1 100%$/u : stop);

      const percentageText = value.split(" ").at(-1) ?? "";
      const percentage = Number(percentageText.slice(0, -1));

      expect(percentageText.endsWith("%")).toBeTruthy();
      expect(percentage).toBeGreaterThan(previousPercentage);
      expect(percentage).toBeLessThanOrEqual(100);
      previousPercentage = percentage;
    }

    expect(stops[0]).toBe("0 0%");
    expect(stops.filter((value) => value.endsWith("100%"))).toHaveLength(1);

    const secondPercentage = Number(
      (stops[1]?.split(" ").at(-1) ?? "").slice(0, -1)
    );

    expect(secondPercentage).toBeCloseTo((1 / 120 / 0.5) * 100, 3);
  });

  it("never emits invalid single-stop linear easings at zero duration", () => {
    for (const durationSeconds of [0, -1]) {
      const sampled = sampleSpringLinear(
        motionSprings.expressive.default.spatial,
        { durationSeconds }
      );

      expect(sampled.css).toBe("linear(0 0%, 1 100%)");
      expect(sampled.durationSeconds).toBe(0);
      expect(sampled.samples).toStrictEqual([0, 1]);
    }
  });

  it("has no duplicate endpoints when duration is a step multiple", () => {
    const sampled = sampleSpringLinear(
      motionSprings.expressive.default.spatial,
      {
        durationSeconds: 10 / 120,
        sampleStepSeconds: 1 / 120,
      }
    );
    const stops = sampled.css.slice("linear(".length, -1).split(", ");

    expect(stops.filter((value) => value === "1 100%")).toHaveLength(1);
    expect(stops.filter((value) => value.endsWith(" 100%"))).toHaveLength(1);
    expect(stops.at(-2)?.endsWith(" 90%")).toBeTruthy();
  });

  it("preserves position and velocity when an interrupted press reverses", () => {
    let now = 0;
    const press = createPressSpring({
      nowMilliseconds: () => now,
      parameters: motionSprings.expressive.fast.spatial,
      pressedValue: 8,
      restValue: 20,
    });

    press.setPressed(true);
    now = 80;
    const before = press.snapshot();
    press.setPressed(false);
    const after = press.snapshot();

    expect(after.position).toBeCloseTo(before.position, 12);
    expect(after.velocity).toBeCloseTo(before.velocity, 12);
    expect(before.velocity).not.toBe(0);

    now = 81;
    const resumed = press.snapshot();
    expect(resumed.position).not.toBe(before.position);
    expect(Math.sign(resumed.velocity)).toBe(Math.sign(before.velocity));
  });

  it("uses a non-spring immediate fallback under reduced motion", () => {
    let now = 0;
    const press = createPressSpring({
      nowMilliseconds: () => now,
      pressedValue: 8,
      reducedMotion: true,
      restValue: 20,
    });

    press.setPressed(true);
    expect(press.snapshot()).toStrictEqual({
      position: 8,
      reducedMotion: true,
      target: 8,
      velocity: 0,
    });

    now = 500;
    expect(press.snapshot().position).toBe(8);
  });

  it("forwards reduced-motion changes to the press spring", () => {
    let now = 0;
    const press = createPressSpring({
      nowMilliseconds: () => now,
      parameters: motionSprings.expressive.fast.spatial,
      pressedValue: 8,
      restValue: 20,
    });

    press.setPressed(true);
    now = 40;
    const animating = press.snapshot();
    expect(animating.reducedMotion).toBeFalsy();
    expect(animating.position).not.toBe(8);

    press.setReducedMotion(true);
    expect(press.snapshot()).toStrictEqual({
      position: 8,
      reducedMotion: true,
      target: 8,
      velocity: 0,
    });

    press.setReducedMotion(false);
    expect(press.snapshot().reducedMotion).toBeFalsy();
  });
});
