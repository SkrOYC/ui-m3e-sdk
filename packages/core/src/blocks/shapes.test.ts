import { readFileSync } from "node:fs";

import {
  cornerRounding,
  createMorph,
  createMorphPolygonKeyframes,
  createRoundedPolygon,
  materialShapeNames,
  materialShapes,
  polygonCss,
  sampleSpringLinear,
  motionSprings,
  precomputedMorphSequences,
} from "@ui-m3e-sdk/core/blocks";
import type { RoundedPolygon } from "@ui-m3e-sdk/core/blocks";
import { describe, expect, it } from "vitest";

const fields = [
  "anchor0X",
  "anchor0Y",
  "control0X",
  "control0Y",
  "control1X",
  "control1Y",
  "anchor1X",
  "anchor1Y",
] as const;

type GoldenCubic = Record<(typeof fields)[number], number>;
interface GoldenShape {
  readonly name: keyof typeof materialShapes;
  readonly normalizedCenter: { readonly x: number; readonly y: number };
  readonly cubics: readonly GoldenCubic[];
}
interface GoldenEndpoint {
  readonly shape: keyof typeof materialShapes;
  readonly transforms: readonly {
    readonly type: string;
    readonly degrees?: number;
  }[];
}
interface GoldenMorph {
  readonly start: GoldenEndpoint;
  readonly end: GoldenEndpoint;
  readonly samples: readonly {
    readonly progress: number;
    readonly cubics: readonly GoldenCubic[];
  }[];
}

// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const { shapes } = JSON.parse(
  readFileSync("reference/shapes/generated/shapes.json", "utf-8")
) as { readonly shapes: readonly GoldenShape[] };
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const { sequences: morphSequences } = JSON.parse(
  readFileSync("reference/shapes/generated/morphs.json", "utf-8")
) as {
  readonly sequences: readonly {
    readonly name: string;
    readonly morphs: readonly GoldenMorph[];
  }[];
};

const cubicError = (
  actual: readonly { points: readonly number[] }[],
  expected: readonly GoldenCubic[]
): number => {
  let maximum = 0;

  for (let cubicIndex = 0; cubicIndex < expected.length; cubicIndex += 1) {
    for (const [pointIndex, field] of fields.entries()) {
      const actualValue = actual[cubicIndex]?.points[pointIndex];
      maximum = Math.max(
        maximum,
        Math.abs(
          (actualValue ?? Number.NaN) - (expected[cubicIndex]?.[field] ?? 0)
        )
      );
    }
  }

  return maximum;
};

const rotateZ =
  (degrees: number) =>
  (x: number, y: number): { x: number; y: number } => {
    const radians = degrees * (Math.PI / 180);
    const sine = Math.sin(radians);
    const cosine = Math.cos(radians);
    return { x: cosine * x - sine * y, y: sine * x + cosine * y };
  };

const endpointPolygon = (endpoint: GoldenEndpoint): RoundedPolygon => {
  let polygon = materialShapes[endpoint.shape];

  for (const transform of endpoint.transforms) {
    if (transform.type === "rotateZ") {
      polygon = polygon.transformed(rotateZ(transform.degrees ?? 0));
    }
  }

  return polygon.normalized();
};

describe("material shape building blocks", () => {
  it("publishes all 35 pinned shapes in canonical order", () => {
    expect(materialShapeNames).toStrictEqual([
      "Circle",
      "Square",
      "Slanted",
      "Arch",
      "Fan",
      "Arrow",
      "SemiCircle",
      "Oval",
      "Pill",
      "Triangle",
      "Diamond",
      "ClamShell",
      "Pentagon",
      "Gem",
      "Sunny",
      "VerySunny",
      "Cookie4Sided",
      "Cookie6Sided",
      "Cookie7Sided",
      "Cookie9Sided",
      "Cookie12Sided",
      "Ghostish",
      "Clover4Leaf",
      "Clover8Leaf",
      "Burst",
      "SoftBurst",
      "Boom",
      "SoftBoom",
      "Flower",
      "Puffy",
      "PuffyDiamond",
      "PixelCircle",
      "PixelTriangle",
      "Bun",
      "Heart",
    ]);
  });

  it("matches every normalized Kotlin golden shape vector", () => {
    expect(shapes).toHaveLength(35);

    for (const golden of shapes) {
      const actual = materialShapes[golden.name];
      expect(actual.cubics).toHaveLength(golden.cubics.length);
      expect(cubicError(actual.cubics, golden.cubics)).toBeLessThanOrEqual(
        5e-6
      );
      expect(
        Math.abs(actual.centerX - golden.normalizedCenter.x)
      ).toBeLessThanOrEqual(5e-6);
      expect(
        Math.abs(actual.centerY - golden.normalizedCenter.y)
      ).toBeLessThanOrEqual(5e-6);
    }
  });

  it("matches every pinned morph sample through the public morph surface", () => {
    for (const sequence of morphSequences) {
      for (const golden of sequence.morphs) {
        const morph = createMorph(
          endpointPolygon(golden.start),
          endpointPolygon(golden.end)
        );

        for (const sample of golden.samples) {
          const actual = morph.asCubics(sample.progress);
          expect(
            actual,
            `${sequence.name}/${golden.start.shape}/${sample.progress}`
          ).toHaveLength(sample.cubics.length);
          expect(
            cubicError(actual, sample.cubics),
            `${sequence.name}/${golden.start.shape}/${sample.progress}`
          ).toBeLessThanOrEqual(5e-6);
        }
      }
    }
  });

  it("generates deterministic equal-point morph keyframes", () => {
    const morph = createMorph(materialShapes.Circle, materialShapes.SoftBurst);
    const easing = sampleSpringLinear(
      motionSprings.expressive.default.effects,
      {
        durationSeconds: 0.3,
      }
    ).css;
    const frames = createMorphPolygonKeyframes(morph, {
      easing,
      frameCount: 9,
      segmentsPerCubic: 2,
    });

    expect(frames).toHaveLength(9);
    expect(frames[0]?.points.length).toBe(frames[8]?.points.length);
    expect(new Set(frames.map((frame) => frame.polygon)).size).toBeGreaterThan(
      2
    );
    expect(frames.every((frame) => frame.easing === easing)).toBeTruthy();
    expect(frames[0]?.polygon.startsWith("polygon(")).toBeTruthy();
  });

  it("emits valid CSS length-percentage polygon coordinates", () => {
    const morph = createMorph(materialShapes.Circle, materialShapes.SoftBurst);
    const coordinate = "-?\\d+(?:\\.\\d+)?%";
    const pair = new RegExp(`^${coordinate} ${coordinate}$`, "u");
    const frames = createMorphPolygonKeyframes(morph, { frameCount: 4 });

    for (const frame of frames) {
      expect(frame.polygon.startsWith("polygon(")).toBeTruthy();
      expect(frame.polygon.endsWith(")")).toBeTruthy();

      const pairs = frame.polygon.slice("polygon(".length, -1).split(", ");

      expect(pairs).toHaveLength(frame.points.length);

      for (const value of pairs) {
        expect(value).toMatch(pair);
      }
    }

    expect(polygonCss([{ x: 0.5, y: 1 }])).toBe("polygon(50% 100%)");
    expect(polygonCss([{ x: -0.25, y: 0 }])).toBe("polygon(-25% 0%)");
  });

  it("keeps polygon bounds negative when every coordinate is negative", () => {
    const polygon = createRoundedPolygon([-4, -4, -2, -4, -2, -2, -4, -2], {
      rounding: cornerRounding(0),
    });

    expect(polygon.calculateBounds()).toStrictEqual([-4, -4, -2, -2]);
    expect(polygon.calculateBounds(false)[2]).toBeLessThan(0);
  });

  it("ships build-time equal-point polygons for the pinned fixed morph sequences", () => {
    const indeterminate = precomputedMorphSequences.find(
      (sequence) => sequence.name === "indeterminate"
    );
    const determinate = precomputedMorphSequences.find(
      (sequence) => sequence.name === "determinate"
    );

    expect(indeterminate?.morphs).toHaveLength(7);
    expect(determinate?.morphs).toHaveLength(1);

    for (const sequence of precomputedMorphSequences) {
      for (const morph of sequence.morphs) {
        expect(morph.frames).toHaveLength(17);
        expect(morph.frames[0]?.points.length).toBe(
          morph.frames.at(-1)?.points.length
        );
        expect(
          morph.frames.every((frame) => frame.easing === "linear")
        ).toBeTruthy();
      }
    }

    expect(determinate?.morphs[0]?.start).toBe("Circle");
    expect(determinate?.morphs[0]?.end).toBe("SoftBurst");
  });

  it("removes shape movement for reduced-motion morphs", () => {
    const morph = createMorph(materialShapes.Circle, materialShapes.SoftBurst);
    const reduced = createMorphPolygonKeyframes(morph, {
      easing: "spring",
      motion: "reduced",
    });
    const full = createMorphPolygonKeyframes(morph, { easing: "spring" });

    expect(reduced.every((frame) => frame.easing === "linear")).toBeTruthy();

    // ADR-0005: reduced motion keeps fades but never animates the shape, so
    // every keyframe already sits at the morph endpoint.
    expect(new Set(reduced.map((frame) => frame.polygon)).size).toBe(1);
    expect(reduced[0]?.polygon).toBe(full.at(-1)?.polygon);
    expect(full[0]?.polygon).not.toBe(full.at(-1)?.polygon);
  });
});
