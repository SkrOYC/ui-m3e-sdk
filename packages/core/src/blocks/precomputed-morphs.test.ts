import { readFileSync } from "node:fs";

import {
  precomputedMorphSequences,
  sampleCubicsAsPolygon,
  ShapeCubic,
} from "@ui-m3e-sdk/core/blocks";
import { describe, expect, it } from "vitest";

import {
  generatePrecomputedMorphSequences,
  precomputedMorphFrameCount,
  serializePrecomputedMorphs,
} from "../../../../tools/generators/blocks/shapes/generate-precomputed-morphs.js";

// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const { sequences: goldenSequences } = JSON.parse(
  readFileSync("reference/shapes/generated/morphs.json", "utf-8")
) as {
  readonly sequences: readonly {
    readonly name: string;
    readonly morphs: readonly {
      readonly samples: readonly {
        readonly progress: number;
        readonly cubics: readonly Record<string, number>[];
      }[];
    }[];
  }[];
};

const goldenCubics = (
  cubics: readonly Record<string, number>[]
): ShapeCubic[] =>
  cubics.map(
    (cubic) =>
      new ShapeCubic([
        cubic.anchor0X ?? 0,
        cubic.anchor0Y ?? 0,
        cubic.control0X ?? 0,
        cubic.control0Y ?? 0,
        cubic.control1X ?? 0,
        cubic.control1Y ?? 0,
        cubic.anchor1X ?? 0,
        cubic.anchor1Y ?? 0,
      ])
  );

describe("precomputed morph artifact", () => {
  it("is byte-for-byte reproducible through the persistent generator", () => {
    const checkedIn = readFileSync(
      "packages/core/src/blocks/shapes/precomputed-morphs.generated.ts",
      "utf-8"
    );

    expect(checkedIn).toBe(serializePrecomputedMorphs());
  });

  it("matches a fresh regeneration of the shipped data", () => {
    expect(generatePrecomputedMorphSequences()).toStrictEqual(
      precomputedMorphSequences
    );
  });

  it("tracks the pinned reference morph vectors at every golden progress", () => {
    for (const golden of goldenSequences) {
      const generated = precomputedMorphSequences.find(
        (sequence) => sequence.name === golden.name
      );

      expect(generated).toBeDefined();
      expect(generated?.morphs).toHaveLength(golden.morphs.length);

      for (const [morphIndex, goldenMorph] of golden.morphs.entries()) {
        const morph = generated?.morphs[morphIndex];

        for (const sample of goldenMorph.samples) {
          const frameIndex = sample.progress * (precomputedMorphFrameCount - 1);
          const frame = morph?.frames[frameIndex];

          expect(frame).toBeDefined();

          const expected = sampleCubicsAsPolygon(goldenCubics(sample.cubics), {
            segmentsPerCubic: 1,
          });

          expect(frame?.points).toHaveLength(expected.length);

          for (const [pointIndex, point] of expected.entries()) {
            expect(
              Math.abs((frame?.points[pointIndex]?.[0] ?? Number.NaN) - point.x)
            ).toBeLessThanOrEqual(2e-5);
            expect(
              Math.abs((frame?.points[pointIndex]?.[1] ?? Number.NaN) - point.y)
            ).toBeLessThanOrEqual(2e-5);
          }
        }
      }
    }
  });
});
