// oxlint-disable eslint/max-classes-per-file, eslint/prefer-destructuring, typescript/parameter-properties, typescript/method-signature-style, unicorn/prefer-at, unicorn/prefer-array-index-of
// Shape morph geometry ported from androidx.graphics:graphics-shapes 1.0.1, Apache-2.0.

import {
  ShapeCubic,
  angle,
  angleEpsilon,
  distanceEpsilon,
  findMinimum,
  interpolate,
  positiveModulo,
  twoPi,
} from "./core.js";
import type { ShapeFeature } from "./core.js";
import type { RoundedPolygon } from "./rounded-polygon.js";

interface ProgressableFeature {
  readonly feature: ShapeFeature;
  readonly progress: number;
}

const progressInRange = (
  progress: number,
  progressFrom: number,
  progressTo: number
): boolean =>
  progressTo >= progressFrom
    ? progress >= progressFrom && progress <= progressTo
    : progress >= progressFrom || progress <= progressTo;

const linearMap = (
  xValues: readonly number[],
  yValues: readonly number[],
  x: number
): number => {
  if (x < 0 || x > 1) {
    throw new Error(`Invalid progress: ${x}`);
  }

  const segmentStartIndex = xValues.findIndex((value, index) =>
    progressInRange(x, value, xValues[(index + 1) % xValues.length] ?? 0)
  );

  if (segmentStartIndex === -1) {
    throw new Error(`Invalid progress mapping: ${x}`);
  }

  const segmentEndIndex = (segmentStartIndex + 1) % xValues.length;
  const segmentSizeX = positiveModulo(
    (xValues[segmentEndIndex] ?? 0) - (xValues[segmentStartIndex] ?? 0),
    1
  );
  const segmentSizeY = positiveModulo(
    (yValues[segmentEndIndex] ?? 0) - (yValues[segmentStartIndex] ?? 0),
    1
  );
  const positionInSegment =
    segmentSizeX < 0.001
      ? 0.5
      : positiveModulo(x - (xValues[segmentStartIndex] ?? 0), 1) / segmentSizeX;

  return positiveModulo(
    (yValues[segmentStartIndex] ?? 0) + segmentSizeY * positionInSegment,
    1
  );
};

class DoubleMapper {
  private readonly sourceValues: readonly number[];
  private readonly targetValues: readonly number[];

  public constructor(mappings: readonly (readonly [number, number])[]) {
    this.sourceValues = mappings.map((mapping) => mapping[0]);
    this.targetValues = mappings.map((mapping) => mapping[1]);
    validateProgress(this.sourceValues);
    validateProgress(this.targetValues);
  }

  public map(value: number): number {
    return linearMap(this.sourceValues, this.targetValues, value);
  }

  public mapBack(value: number): number {
    return linearMap(this.targetValues, this.sourceValues, value);
  }
}

const validateProgress = (progress: readonly number[]): void => {
  if (progress.some((value) => value < 0 || value > 1)) {
    throw new Error("FloatMapping - Progress outside of range");
  }

  let wraps = 0;

  for (let index = 1; index < progress.length; index += 1) {
    if ((progress[index] ?? 0) < (progress[index - 1] ?? 0)) {
      wraps += 1;
    }
  }

  if (wraps > 1) {
    throw new Error("FloatMapping - Progress wraps more than once");
  }
};

const featureDistanceSquared = (
  first: ShapeFeature,
  second: ShapeFeature
): number => {
  if (
    first.kind === "corner" &&
    second.kind === "corner" &&
    first.convex !== second.convex
  ) {
    return 3.4028234663852886e38;
  }

  const firstStart = first.cubics[0];
  const firstEnd = first.cubics[first.cubics.length - 1];
  const secondStart = second.cubics[0];
  const secondEnd = second.cubics[second.cubics.length - 1];

  if (
    firstStart === undefined ||
    firstEnd === undefined ||
    secondStart === undefined ||
    secondEnd === undefined
  ) {
    return 3.4028234663852886e38;
  }

  const firstX = (firstStart.anchor0X + firstEnd.anchor1X) / 2;
  const firstY = (firstStart.anchor0Y + firstEnd.anchor1Y) / 2;
  const secondX = (secondStart.anchor0X + secondEnd.anchor1X) / 2;
  const secondY = (secondStart.anchor0Y + secondEnd.anchor1Y) / 2;
  const differenceX = firstX - secondX;
  const differenceY = firstY - secondY;

  return differenceX * differenceX + differenceY * differenceY;
};

const minimumBy = <T>(
  values: readonly T[],
  measure: (value: T) => number
): T => {
  let best = values[0];
  let bestMeasure =
    best === undefined ? Number.POSITIVE_INFINITY : measure(best);

  for (let index = 1; index < values.length; index += 1) {
    const value = values[index];

    if (value !== undefined) {
      const valueMeasure = measure(value);

      if (valueMeasure < bestMeasure) {
        best = value;
        bestMeasure = valueMeasure;
      }
    }
  }

  if (best === undefined) {
    throw new Error("cannot find a minimum of an empty list");
  }

  return best;
};

const doMapping = (
  first: readonly ProgressableFeature[],
  second: readonly ProgressableFeature[]
): ProgressableFeature[] => {
  const firstFeature = first[0];

  if (firstFeature === undefined) {
    return [];
  }

  const firstIndex = second.findIndex(
    (candidate) =>
      candidate ===
      minimumBy(second, (value) =>
        featureDistanceSquared(firstFeature.feature, value.feature)
      )
  );
  const result: ProgressableFeature[] = [];
  const initial = second[firstIndex];

  if (initial === undefined) {
    throw new Error("feature mapping has no initial candidate");
  }

  result.push(initial);
  let lastPicked = firstIndex;
  const firstSize = first.length;
  const secondSize = second.length;

  for (let index = 1; index < firstSize; index += 1) {
    const targetFeature = first[index];

    if (targetFeature === undefined) {
      continue;
    }

    const unwrappedLast = firstIndex - (firstSize - index);
    const last =
      unwrappedLast > lastPicked ? unwrappedLast : unwrappedLast + secondSize;
    const candidates: number[] = [];

    for (let candidate = lastPicked + 1; candidate <= last; candidate += 1) {
      candidates.push(candidate);
    }

    const best = minimumBy(candidates, (candidate) => {
      const feature = second[candidate % secondSize];

      if (feature === undefined) {
        return Number.POSITIVE_INFINITY;
      }

      return featureDistanceSquared(targetFeature.feature, feature.feature);
    });
    const mapped = second[best % secondSize];

    if (mapped === undefined) {
      throw new Error("feature mapping candidate is missing");
    }

    result.push(mapped);
    lastPicked = best;
  }

  return result;
};

const featureMapper = (
  firstFeatures: readonly ProgressableFeature[],
  secondFeatures: readonly ProgressableFeature[]
): DoubleMapper => {
  const firstCorners = firstFeatures.filter(
    (feature) => feature.feature.kind === "corner"
  );
  const secondCorners = secondFeatures.filter(
    (feature) => feature.feature.kind === "corner"
  );
  let firstMapped: readonly ProgressableFeature[];
  let secondMapped: readonly ProgressableFeature[];

  if (firstCorners.length > secondCorners.length) {
    firstMapped = doMapping(secondCorners, firstCorners);
    secondMapped = secondCorners;
  } else {
    firstMapped = firstCorners;
    secondMapped = doMapping(firstCorners, secondCorners);
  }

  const mappings: [number, number][] = [];

  for (let index = 0; index < firstMapped.length; index += 1) {
    if (index === secondMapped.length) {
      break;
    }

    const first = firstMapped[index];
    const second = secondMapped[index];

    if (first !== undefined && second !== undefined) {
      mappings.push([first.progress, second.progress]);
    }
  }

  return new DoubleMapper(mappings);
};

interface Measurer {
  measureCubic(cubic: ShapeCubic): number;
  findCubicCutPoint(cubic: ShapeCubic, measure: number): number;
}

class AngleMeasurer implements Measurer {
  public constructor(
    private readonly centerX: number,
    private readonly centerY: number
  ) {}

  public measureCubic(cubic: ShapeCubic): number {
    const measured = positiveModulo(
      angle(cubic.anchor1X - this.centerX, cubic.anchor1Y - this.centerY) -
        angle(cubic.anchor0X - this.centerX, cubic.anchor0Y - this.centerY),
      twoPi
    );

    return measured > twoPi - distanceEpsilon ? 0 : measured;
  }

  public findCubicCutPoint(cubic: ShapeCubic, measure: number): number {
    const startAngle = angle(
      cubic.anchor0X - this.centerX,
      cubic.anchor0Y - this.centerY
    );

    return findMinimum(0, 1, 1e-5, (parameter) => {
      const curvePoint = cubic.pointOnCurve(parameter);
      const currentAngle = angle(
        curvePoint.x - this.centerX,
        curvePoint.y - this.centerY
      );

      return Math.abs(
        positiveModulo(currentAngle - startAngle, twoPi) - measure
      );
    });
  }
}

class MeasuredCubic {
  public readonly measuredSize: number;

  public constructor(
    private readonly measurer: Measurer,
    public readonly cubic: ShapeCubic,
    public startOutlineProgress: number,
    public endOutlineProgress: number
  ) {
    if (endOutlineProgress < startOutlineProgress) {
      throw new Error(
        "endOutlineProgress must be greater than or equal to startOutlineProgress"
      );
    }

    this.measuredSize = measurer.measureCubic(cubic);
  }

  public updateEndOutlineProgress(endOutlineProgress: number): void {
    if (endOutlineProgress < this.startOutlineProgress) {
      throw new Error(
        "endOutlineProgress must be greater than or equal to startOutlineProgress"
      );
    }

    this.endOutlineProgress = endOutlineProgress;
  }

  public cutAtProgress(
    cutOutlineProgress: number
  ): readonly [MeasuredCubic, MeasuredCubic] {
    const boundedCut = Math.min(
      Math.max(cutOutlineProgress, this.startOutlineProgress),
      this.endOutlineProgress
    );
    const progressSize = this.endOutlineProgress - this.startOutlineProgress;
    const progressFromStart = boundedCut - this.startOutlineProgress;
    const relativeProgress = progressFromStart / progressSize;
    const parameter = this.measurer.findCubicCutPoint(
      this.cubic,
      relativeProgress * this.measuredSize
    );

    if (parameter < 0 || parameter > 1) {
      throw new Error("Cubic cut point is expected to be between 0 and 1");
    }

    const [first, second] = this.cubic.split(parameter);

    return [
      new MeasuredCubic(
        this.measurer,
        first,
        this.startOutlineProgress,
        boundedCut
      ),
      new MeasuredCubic(
        this.measurer,
        second,
        boundedCut,
        this.endOutlineProgress
      ),
    ];
  }
}

class MeasuredPolygon {
  private constructor(
    private readonly measurer: Measurer,
    public readonly features: readonly ProgressableFeature[],
    cubics: readonly ShapeCubic[],
    outlineProgress: readonly number[]
  ) {
    if (outlineProgress.length !== cubics.length + 1) {
      throw new Error(
        "Outline progress size is expected to be the cubics size + 1"
      );
    }

    if (
      outlineProgress[0] !== 0 ||
      outlineProgress[outlineProgress.length - 1] !== 1
    ) {
      throw new Error("Outline progress must start at zero and end at one");
    }

    const measured: MeasuredCubic[] = [];
    let startOutlineProgress = 0;

    for (let index = 0; index < cubics.length; index += 1) {
      const cubic = cubics[index];

      if (
        cubic !== undefined &&
        (outlineProgress[index + 1] ?? 0) - (outlineProgress[index] ?? 0) >
          distanceEpsilon
      ) {
        measured.push(
          new MeasuredCubic(
            measurer,
            cubic,
            startOutlineProgress,
            outlineProgress[index + 1] ?? 0
          )
        );
        startOutlineProgress = outlineProgress[index + 1] ?? 0;
      }
    }

    const last = measured[measured.length - 1];

    if (last === undefined) {
      throw new Error("Measured polygon requires a non-empty cubic");
    }

    last.updateEndOutlineProgress(1);
    this.cubics = measured;
  }

  public readonly cubics: readonly MeasuredCubic[];

  public static measure(
    measurer: Measurer,
    polygon: RoundedPolygon
  ): MeasuredPolygon {
    const cubics: ShapeCubic[] = [];
    const featureToCubic: [ShapeFeature, number][] = [];

    for (const feature of polygon.features) {
      for (
        let cubicIndex = 0;
        cubicIndex < feature.cubics.length;
        cubicIndex += 1
      ) {
        const cubic = feature.cubics[cubicIndex];

        if (cubic === undefined) {
          continue;
        }

        if (
          feature.kind === "corner" &&
          cubicIndex === Math.floor(feature.cubics.length / 2)
        ) {
          featureToCubic.push([feature, cubics.length]);
        }

        cubics.push(cubic);
      }
    }

    const measures = [0];

    for (const cubic of cubics) {
      const measure = measurer.measureCubic(cubic);

      if (measure < 0) {
        throw new Error(
          "Measured cubic is expected to be greater or equal to zero"
        );
      }

      measures.push((measures[measures.length - 1] ?? 0) + measure);
    }

    const totalMeasure = measures[measures.length - 1] ?? 0;
    const outlineProgress = measures.map((measure) => measure / totalMeasure);
    const features = featureToCubic.map(([feature, cubicIndex]) => ({
      feature,
      progress:
        ((outlineProgress[cubicIndex] ?? 0) +
          (outlineProgress[cubicIndex + 1] ?? 0)) /
        2,
    }));

    return new MeasuredPolygon(measurer, features, cubics, outlineProgress);
  }

  public at(index: number): MeasuredCubic | undefined {
    return this.cubics[index];
  }

  public get size(): number {
    return this.cubics.length;
  }

  public cutAndShift(cuttingPoint: number): MeasuredPolygon {
    if (cuttingPoint < 0 || cuttingPoint > 1) {
      throw new Error("Cutting point is expected to be between 0 and 1");
    }

    if (cuttingPoint < distanceEpsilon) {
      return this;
    }

    const targetIndex = this.cubics.findIndex(
      (cubic) =>
        cuttingPoint >= cubic.startOutlineProgress &&
        cuttingPoint <= cubic.endOutlineProgress
    );
    const target = this.cubics[targetIndex];

    if (target === undefined) {
      throw new Error("No measured cubic contains the cutting point");
    }

    const [first, second] = target.cutAtProgress(cuttingPoint);
    const resultCubics = [second.cubic];

    for (let index = 1; index < this.cubics.length; index += 1) {
      const cubic = this.cubics[(index + targetIndex) % this.cubics.length];

      if (cubic !== undefined) {
        resultCubics.push(cubic.cubic);
      }
    }

    resultCubics.push(first.cubic);

    const resultProgress: number[] = [];

    for (let index = 0; index < this.cubics.length + 2; index += 1) {
      if (index === 0) {
        resultProgress.push(0);
      } else if (index === this.cubics.length + 1) {
        resultProgress.push(1);
      } else {
        const cubicIndex = (targetIndex + index - 1) % this.cubics.length;
        const cubic = this.cubics[cubicIndex];
        resultProgress.push(
          positiveModulo((cubic?.endOutlineProgress ?? 0) - cuttingPoint, 1)
        );
      }
    }

    const shiftedFeatures = this.features.map((feature) => ({
      feature: feature.feature,
      progress: positiveModulo(feature.progress - cuttingPoint, 1),
    }));

    return new MeasuredPolygon(
      this.measurer,
      shiftedFeatures,
      resultCubics,
      resultProgress
    );
  }
}

const match = (
  start: RoundedPolygon,
  end: RoundedPolygon
): [ShapeCubic, ShapeCubic][] => {
  const measuredStart = MeasuredPolygon.measure(
    new AngleMeasurer(start.centerX, start.centerY),
    start
  );
  const measuredEnd = MeasuredPolygon.measure(
    new AngleMeasurer(end.centerX, end.centerY),
    end
  );
  const mapper = featureMapper(measuredStart.features, measuredEnd.features);
  const endCutPoint = mapper.map(0);
  const startCubics = measuredStart;
  const endCubics = measuredEnd.cutAndShift(endCutPoint);
  const result: [ShapeCubic, ShapeCubic][] = [];
  let startIndex = 0;
  let endIndex = 0;
  let currentStart = startCubics.at(startIndex);
  startIndex += 1;
  let currentEnd = endCubics.at(endIndex);
  endIndex += 1;

  while (currentStart !== undefined && currentEnd !== undefined) {
    const startEndProgress =
      startIndex === startCubics.size ? 1 : currentStart.endOutlineProgress;
    const endEndProgress =
      endIndex === endCubics.size
        ? 1
        : mapper.mapBack(
            positiveModulo(currentEnd.endOutlineProgress + endCutPoint, 1)
          );
    const minimumEnd = Math.min(startEndProgress, endEndProgress);
    let nextStart: MeasuredCubic | undefined;
    let segmentStart: MeasuredCubic;

    if (startEndProgress > minimumEnd + angleEpsilon) {
      [segmentStart, nextStart] = currentStart.cutAtProgress(minimumEnd);
    } else {
      segmentStart = currentStart;
      nextStart = startCubics.at(startIndex);
      startIndex += 1;
    }

    let nextEnd: MeasuredCubic | undefined;
    let segmentEnd: MeasuredCubic;

    if (endEndProgress > minimumEnd + angleEpsilon) {
      [segmentEnd, nextEnd] = currentEnd.cutAtProgress(
        positiveModulo(mapper.map(minimumEnd) - endCutPoint, 1)
      );
    } else {
      segmentEnd = currentEnd;
      nextEnd = endCubics.at(endIndex);
      endIndex += 1;
    }

    result.push([segmentStart.cubic, segmentEnd.cubic]);
    currentStart = nextStart;
    currentEnd = nextEnd;
  }

  if (currentStart !== undefined || currentEnd !== undefined) {
    throw new Error("Expected both Polygon's Cubic to be fully matched");
  }

  return result;
};

export class ShapeMorph {
  private readonly morphMatch: readonly (readonly [ShapeCubic, ShapeCubic])[];

  public constructor(
    public readonly start: RoundedPolygon,
    public readonly end: RoundedPolygon
  ) {
    this.morphMatch = match(start, end);
  }

  public get cubicCount(): number {
    return this.morphMatch.length;
  }

  public asCubics(progress: number): ShapeCubic[] {
    const result: ShapeCubic[] = [];
    let firstCubic: ShapeCubic | undefined;
    let lastCubic: ShapeCubic | undefined;

    for (const [startCubic, endCubic] of this.morphMatch) {
      const points: number[] = [];

      for (let index = 0; index < 8; index += 1) {
        points.push(
          interpolate(
            startCubic.points[index] ?? 0,
            endCubic.points[index] ?? 0,
            progress
          )
        );
      }

      const cubic = new ShapeCubic(points);
      firstCubic ??= cubic;

      if (lastCubic !== undefined) {
        result.push(lastCubic);
      }

      lastCubic = cubic;
    }

    if (firstCubic !== undefined && lastCubic !== undefined) {
      result.push(
        new ShapeCubic([
          lastCubic.anchor0X,
          lastCubic.anchor0Y,
          lastCubic.control0X,
          lastCubic.control0Y,
          lastCubic.control1X,
          lastCubic.control1Y,
          firstCubic.anchor0X,
          firstCubic.anchor0Y,
        ])
      );
    }

    return result;
  }

  public calculateBounds(
    approximate = true
  ): readonly [number, number, number, number] {
    const startBounds = this.start.calculateBounds(approximate);
    const endBounds = this.end.calculateBounds(approximate);

    return [
      Math.min(startBounds[0], endBounds[0]),
      Math.min(startBounds[1], endBounds[1]),
      Math.max(startBounds[2], endBounds[2]),
      Math.max(startBounds[3], endBounds[3]),
    ];
  }
}

export const createMorph = (
  start: RoundedPolygon,
  end: RoundedPolygon
): ShapeMorph => new ShapeMorph(start, end);
