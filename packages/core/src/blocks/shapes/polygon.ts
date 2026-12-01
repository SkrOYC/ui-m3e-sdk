import type { ShapeCubic, ShapePoint } from "./core.js";
import type { ShapeMorph } from "./morph.js";

export interface PolygonSampleOptions {
  readonly segmentsPerCubic?: number;
  readonly precision?: number;
}

const rounded = (value: number, precision: number): number =>
  Math.round(value * 10 ** precision) / 10 ** precision;

export const sampleCubicsAsPolygon = (
  cubics: readonly ShapeCubic[],
  options: PolygonSampleOptions = {}
): readonly ShapePoint[] => {
  const segments = Math.max(1, Math.floor(options.segmentsPerCubic ?? 2));
  const precision = options.precision ?? 5;
  const points: ShapePoint[] = [];

  for (const cubic of cubics) {
    for (let segment = 0; segment < segments; segment += 1) {
      const point = cubic.pointOnCurve(segment / segments);
      points.push({
        x: rounded(point.x, precision),
        y: rounded(point.y, precision),
      });
    }
  }

  const last = cubics.at(-1);

  if (last !== undefined) {
    points.push({
      x: rounded(last.anchor1X, precision),
      y: rounded(last.anchor1Y, precision),
    });
  }

  return points;
};

const cssPercentage = (value: number): string =>
  String(Math.round(value * 100 * 10 ** 3) / 10 ** 3);

// CSS polygon() coordinates are <length-percentage> values; the normalized
// 0..1 shape space maps onto percentages of the reference box.
export const polygonCss = (points: readonly ShapePoint[]): string =>
  `polygon(${points
    .map((point) => `${cssPercentage(point.x)}% ${cssPercentage(point.y)}%`)
    .join(", ")})`;

export interface MorphPolygonKeyframe {
  readonly easing: string;
  readonly offset: number;
  readonly points: readonly ShapePoint[];
  readonly polygon: string;
}

export interface MorphPolygonKeyframesOptions extends PolygonSampleOptions {
  readonly frameCount?: number;
  readonly motion?: "full" | "reduced";
  readonly easing?: string;
}

export const createMorphPolygonKeyframes = (
  morph: ShapeMorph,
  options: MorphPolygonKeyframesOptions = {}
): readonly MorphPolygonKeyframe[] => {
  const frameCount = Math.max(2, Math.floor(options.frameCount ?? 17));
  const motion = options.motion ?? "full";
  const easing = motion === "reduced" ? "linear" : (options.easing ?? "linear");
  const frames: MorphPolygonKeyframe[] = [];

  for (let frame = 0; frame < frameCount; frame += 1) {
    const offset = frame / (frameCount - 1);
    // ADR-0005: reduced motion removes movement and keeps fades, so the morph
    // jumps to its endpoint immediately instead of animating the shape.
    const progress = motion === "reduced" ? 1 : offset;
    const points = sampleCubicsAsPolygon(morph.asCubics(progress), options);
    frames.push({
      easing,
      offset,
      points,
      polygon: polygonCss(points),
    });
  }

  return frames;
};
