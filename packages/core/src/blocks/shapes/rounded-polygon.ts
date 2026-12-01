// oxlint-disable eslint/max-classes-per-file, eslint/prefer-destructuring, typescript/parameter-properties, unicorn/prefer-at, unicorn/no-array-reverse, eslint/class-methods-use-this, eslint/complexity, import/no-duplicates
// Shape geometry ported from androidx.graphics:graphics-shapes 1.0.1, Apache-2.0.

import {
  ShapeCubic,
  addPoints,
  clockwise,
  directionVector,
  distance,
  distanceEpsilon,
  distanceSquared,
  dividePoint,
  dotProduct,
  edgeFeature,
  floatPi,
  interpolatePoint,
  multiplyPoint,
  point,
  pointDirection,
  radialToCartesian,
  rotate90,
  square,
  subtractPoints,
  transformFeature,
} from "./core.js";
import type { PointTransformer, ShapeFeature, ShapePoint } from "./core.js";
import { cornerFeature } from "./core.js";

export interface CornerRounding {
  readonly radius: number;
  readonly smoothing: number;
}

export const cornerRounding = (radius = 0, smoothing = 0): CornerRounding => ({
  radius,
  smoothing,
});

export const unroundedCorner: CornerRounding = Object.freeze({
  radius: 0,
  smoothing: 0,
});

const defaultCenterSentinel = Number.MIN_VALUE;

const flattenFeatureCubics = (
  features: readonly ShapeFeature[]
): ShapeCubic[] => {
  const flattened: ShapeCubic[] = [];
  let firstCubic: ShapeCubic | undefined;
  let lastCubic: ShapeCubic | undefined;
  let firstFeatureSplitStart: readonly ShapeCubic[] | undefined;
  let firstFeatureSplitEnd: readonly ShapeCubic[] | undefined;
  const firstFeature = features[0];

  if (firstFeature !== undefined && firstFeature.cubics.length === 3) {
    const centerCubic = firstFeature.cubics[1];

    if (centerCubic !== undefined) {
      const [start, end] = centerCubic.split(0.5);
      const firstCornerCubic = firstFeature.cubics[0];
      const lastCornerCubic = firstFeature.cubics[2];

      if (firstCornerCubic !== undefined && lastCornerCubic !== undefined) {
        firstFeatureSplitStart = [firstCornerCubic, start];
        firstFeatureSplitEnd = [end, lastCornerCubic];
      }
    }
  }

  for (let index = 0; index <= features.length; index += 1) {
    let featureCubics: readonly ShapeCubic[];

    if (index === 0 && firstFeatureSplitEnd !== undefined) {
      featureCubics = firstFeatureSplitEnd;
    } else if (index === features.length) {
      if (firstFeatureSplitStart === undefined) {
        break;
      }

      featureCubics = firstFeatureSplitStart;
    } else {
      const feature = features[index];

      if (feature === undefined) {
        break;
      }

      featureCubics = feature.cubics;
    }

    for (const cubic of featureCubics) {
      if (!cubic.zeroLength()) {
        if (lastCubic !== undefined) {
          flattened.push(lastCubic);
        }

        lastCubic = cubic;
        firstCubic ??= cubic;
      } else if (lastCubic !== undefined) {
        lastCubic.points[6] = cubic.anchor1X;
        lastCubic.points[7] = cubic.anchor1Y;
      }
    }
  }

  if (lastCubic !== undefined && firstCubic !== undefined) {
    flattened.push(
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

  return flattened;
};

export class RoundedPolygon {
  public readonly cubics: readonly ShapeCubic[];

  public constructor(
    public readonly features: readonly ShapeFeature[],
    public readonly centerX: number,
    public readonly centerY: number
  ) {
    this.cubics = flattenFeatureCubics(features);

    if (this.cubics.length === 0) {
      throw new Error("RoundedPolygon requires at least one cubic");
    }

    let previousCubic = this.cubics[this.cubics.length - 1];

    for (const cubic of this.cubics) {
      if (
        previousCubic !== undefined &&
        (Math.abs(cubic.anchor0X - previousCubic.anchor1X) > distanceEpsilon ||
          Math.abs(cubic.anchor0Y - previousCubic.anchor1Y) > distanceEpsilon)
      ) {
        throw new Error(
          "RoundedPolygon must be contiguous, with the anchor points of all curves matching"
        );
      }

      previousCubic = cubic;
    }
  }

  public transformed(transform: PointTransformer): RoundedPolygon {
    const center = transform(this.centerX, this.centerY);

    return new RoundedPolygon(
      this.features.map((feature) => transformFeature(feature, transform)),
      center.x,
      center.y
    );
  }

  public normalized(): RoundedPolygon {
    const bounds = this.calculateBounds();
    const width = bounds[2] - bounds[0];
    const height = bounds[3] - bounds[1];
    const side = Math.max(width, height);
    const offsetX = (side - width) / 2 - bounds[0];
    const offsetY = (side - height) / 2 - bounds[1];

    return this.transformed((x, y) => ({
      x: (x + offsetX) / side,
      y: (y + offsetY) / side,
    }));
  }

  public calculateBounds(
    approximate = true
  ): readonly [number, number, number, number] {
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const cubic of this.cubics) {
      const bounds = cubic.calculateBounds(approximate);
      minX = Math.min(minX, bounds[0]);
      minY = Math.min(minY, bounds[1]);
      maxX = Math.max(maxX, bounds[2]);
      maxY = Math.max(maxY, bounds[3]);
    }

    return [minX, minY, maxX, maxY];
  }

  public calculateMaxBounds(): readonly [number, number, number, number] {
    let maxDistanceSquared = 0;

    for (const cubic of this.cubics) {
      const anchorDistance = distanceSquared(
        cubic.anchor0X - this.centerX,
        cubic.anchor0Y - this.centerY
      );
      const middlePoint = cubic.pointOnCurve(0.5);
      const middleDistance = distanceSquared(
        middlePoint.x - this.centerX,
        middlePoint.y - this.centerY
      );
      maxDistanceSquared = Math.max(
        maxDistanceSquared,
        Math.max(anchorDistance, middleDistance)
      );
    }

    const maxDistance = Math.sqrt(maxDistanceSquared);

    return [
      this.centerX - maxDistance,
      this.centerY - maxDistance,
      this.centerX + maxDistance,
      this.centerY + maxDistance,
    ];
  }
}

export interface RoundedPolygonVerticesOptions {
  readonly rounding?: CornerRounding;
  readonly perVertexRounding?: readonly CornerRounding[];
  readonly centerX?: number;
  readonly centerY?: number;
}

export interface RegularRoundedPolygonOptions extends RoundedPolygonVerticesOptions {
  readonly radius?: number;
}

class RoundedCorner {
  private readonly firstDirection: ShapePoint;
  private readonly secondDirection: ShapePoint;
  private readonly cornerRadius: number;
  private readonly smoothing: number;
  private readonly cosineAngle: number;
  private readonly sineAngle: number;
  public readonly expectedRoundCut: number;
  public center: ShapePoint = point(0, 0);

  public constructor(
    private readonly firstPoint: ShapePoint,
    private readonly vertex: ShapePoint,
    private readonly secondPoint: ShapePoint,
    rounding: CornerRounding | undefined
  ) {
    this.firstDirection = pointDirection(subtractPoints(firstPoint, vertex));
    this.secondDirection = pointDirection(subtractPoints(secondPoint, vertex));
    this.cornerRadius = rounding?.radius ?? 0;
    this.smoothing = rounding?.smoothing ?? 0;
    this.cosineAngle = dotProduct(this.firstDirection, this.secondDirection);
    this.sineAngle = Math.sqrt(1 - square(this.cosineAngle));
    this.expectedRoundCut =
      this.sineAngle > 1e-3
        ? (this.cornerRadius * (this.cosineAngle + 1)) / this.sineAngle
        : 0;
  }

  public get expectedCut(): number {
    return (1 + this.smoothing) * this.expectedRoundCut;
  }

  public cubics(allowedCut0: number, allowedCut1 = allowedCut0): ShapeCubic[] {
    const allowedCut = Math.min(allowedCut0, allowedCut1);

    if (
      this.expectedRoundCut < distanceEpsilon ||
      allowedCut < distanceEpsilon ||
      this.cornerRadius < distanceEpsilon
    ) {
      this.center = this.vertex;
      return [
        ShapeCubic.straightLine(
          this.vertex.x,
          this.vertex.y,
          this.vertex.x,
          this.vertex.y
        ),
      ];
    }

    const actualRoundCut = Math.min(allowedCut, this.expectedRoundCut);
    const actualSmoothing0 = this.actualSmoothing(allowedCut0);
    const actualSmoothing1 = this.actualSmoothing(allowedCut1);
    const actualRadius =
      (this.cornerRadius * actualRoundCut) / this.expectedRoundCut;
    const centerDistance = Math.sqrt(
      square(actualRadius) + square(actualRoundCut)
    );
    const averagedDirection = dividePoint(
      addPoints(this.firstDirection, this.secondDirection),
      2
    );

    this.center = addPoints(
      this.vertex,
      multiplyPoint(pointDirection(averagedDirection), centerDistance)
    );

    const firstIntersection = addPoints(
      this.vertex,
      multiplyPoint(this.firstDirection, actualRoundCut)
    );
    const secondIntersection = addPoints(
      this.vertex,
      multiplyPoint(this.secondDirection, actualRoundCut)
    );
    const firstFlanking = this.flankingCurve(
      actualRoundCut,
      actualSmoothing0,
      this.vertex,
      this.firstPoint,
      firstIntersection,
      secondIntersection,
      this.center,
      actualRadius
    );
    const secondFlanking = this.flankingCurve(
      actualRoundCut,
      actualSmoothing1,
      this.vertex,
      this.secondPoint,
      secondIntersection,
      firstIntersection,
      this.center,
      actualRadius
    ).reverse();

    return [
      firstFlanking,
      ShapeCubic.circularArc(
        this.center.x,
        this.center.y,
        firstFlanking.anchor1X,
        firstFlanking.anchor1Y,
        secondFlanking.anchor0X,
        secondFlanking.anchor0Y
      ),
      secondFlanking,
    ];
  }

  private actualSmoothing(allowedCut: number): number {
    if (allowedCut > this.expectedCut) {
      return this.smoothing;
    }

    if (allowedCut > this.expectedRoundCut) {
      return (
        (this.smoothing * (allowedCut - this.expectedRoundCut)) /
        (this.expectedCut - this.expectedRoundCut)
      );
    }

    return 0;
  }

  private flankingCurve(
    actualRoundCut: number,
    actualSmoothing: number,
    corner: ShapePoint,
    sideStart: ShapePoint,
    circleSegmentIntersection: ShapePoint,
    otherCircleSegmentIntersection: ShapePoint,
    circleCenter: ShapePoint,
    actualRadius: number
  ): ShapeCubic {
    const sideDirection = pointDirection(subtractPoints(sideStart, corner));
    const curveStart = addPoints(
      corner,
      multiplyPoint(sideDirection, actualRoundCut * (1 + actualSmoothing))
    );
    const intersectionMidpoint = dividePoint(
      addPoints(circleSegmentIntersection, otherCircleSegmentIntersection),
      2
    );
    const proportionalPoint = interpolatePoint(
      circleSegmentIntersection,
      intersectionMidpoint,
      actualSmoothing
    );
    const curveEnd = addPoints(
      circleCenter,
      multiplyPoint(
        directionVector(
          proportionalPoint.x - circleCenter.x,
          proportionalPoint.y - circleCenter.y
        ),
        actualRadius
      )
    );
    const circleTangent = rotate90(subtractPoints(curveEnd, circleCenter));
    const anchorEnd =
      lineIntersection(sideStart, sideDirection, curveEnd, circleTangent) ??
      circleSegmentIntersection;
    const anchorStart = dividePoint(
      addPoints(curveStart, multiplyPoint(anchorEnd, 2)),
      3
    );

    return ShapeCubic.fromPoints(curveStart, anchorStart, anchorEnd, curveEnd);
  }
}

const lineIntersection = (
  firstPoint: ShapePoint,
  firstDirection: ShapePoint,
  secondPoint: ShapePoint,
  secondDirection: ShapePoint
): ShapePoint | undefined => {
  const rotatedSecond = rotate90(secondDirection);
  const denominator = dotProduct(firstDirection, rotatedSecond);

  if (Math.abs(denominator) < distanceEpsilon) {
    return undefined;
  }

  const numerator = dotProduct(
    subtractPoints(secondPoint, firstPoint),
    rotatedSecond
  );

  if (Math.abs(denominator) < distanceEpsilon * Math.abs(numerator)) {
    return undefined;
  }

  return addPoints(
    firstPoint,
    multiplyPoint(firstDirection, numerator / denominator)
  );
};

const calculateCenter = (vertices: readonly number[]): ShapePoint => {
  let cumulativeX = 0;
  let cumulativeY = 0;
  let index = 0;

  while (index < vertices.length) {
    cumulativeX += vertices[index] ?? 0;
    index += 1;
    cumulativeY += vertices[index] ?? 0;
    index += 1;
  }

  return point(
    cumulativeX / vertices.length / 2,
    cumulativeY / vertices.length / 2
  );
};

export const createRoundedPolygon = (
  vertices: readonly number[],
  options: RoundedPolygonVerticesOptions = {}
): RoundedPolygon => {
  if (vertices.length < 6) {
    throw new Error("Polygons must have at least 3 vertices");
  }

  if (vertices.length % 2 === 1) {
    throw new Error("The vertices array should have even size");
  }

  const perVertexRounding = options.perVertexRounding;

  if (
    perVertexRounding !== undefined &&
    perVertexRounding.length * 2 !== vertices.length
  ) {
    throw new Error(
      "perVertexRounding list should be either null or the same size as the number of vertices"
    );
  }

  const vertexCount = vertices.length / 2;
  const roundedCorners: RoundedCorner[] = [];

  for (let index = 0; index < vertexCount; index += 1) {
    const previousIndex = ((index + vertexCount - 1) % vertexCount) * 2;
    const nextIndex = ((index + 1) % vertexCount) * 2;
    roundedCorners.push(
      new RoundedCorner(
        point(vertices[previousIndex] ?? 0, vertices[previousIndex + 1] ?? 0),
        point(vertices[index * 2] ?? 0, vertices[index * 2 + 1] ?? 0),
        point(vertices[nextIndex] ?? 0, vertices[nextIndex + 1] ?? 0),
        perVertexRounding?.[index] ?? options.rounding ?? unroundedCorner
      )
    );
  }

  const cutAdjustments = roundedCorners.map((corner, index) => {
    const nextCorner = roundedCorners[(index + 1) % vertexCount];

    if (nextCorner === undefined) {
      throw new Error("missing rounded corner");
    }

    const expectedRoundCut =
      corner.expectedRoundCut + nextCorner.expectedRoundCut;
    const expectedCut = corner.expectedCut + nextCorner.expectedCut;
    const vertexX = vertices[index * 2] ?? 0;
    const vertexY = vertices[index * 2 + 1] ?? 0;
    const nextIndex = ((index + 1) % vertexCount) * 2;
    const nextVertexX = vertices[nextIndex] ?? 0;
    const nextVertexY = vertices[nextIndex + 1] ?? 0;
    const sideSize = distance(vertexX - nextVertexX, vertexY - nextVertexY);

    if (expectedRoundCut > sideSize) {
      return [sideSize / expectedRoundCut, 0] as const;
    }

    if (expectedCut > sideSize) {
      return [
        1,
        (sideSize - expectedRoundCut) / (expectedCut - expectedRoundCut),
      ] as const;
    }

    return [1, 1] as const;
  });

  const cornerCubics: ShapeCubic[][] = [];

  for (let index = 0; index < vertexCount; index += 1) {
    const allowedCuts: number[] = [];

    for (let delta = 0; delta <= 1; delta += 1) {
      const adjustment =
        cutAdjustments[(index + vertexCount - 1 + delta) % vertexCount];

      if (adjustment === undefined) {
        throw new Error("missing cut adjustment");
      }

      const [roundCutRatio, cutRatio] = adjustment;
      const corner = roundedCorners[index];

      if (corner === undefined) {
        throw new Error("missing rounded corner");
      }

      allowedCuts.push(
        corner.expectedRoundCut * roundCutRatio +
          (corner.expectedCut - corner.expectedRoundCut) * cutRatio
      );
    }

    const corner = roundedCorners[index];

    if (corner === undefined) {
      throw new Error("missing rounded corner");
    }

    cornerCubics.push(corner.cubics(allowedCuts[0] ?? 0, allowedCuts[1] ?? 0));
  }

  const features: ShapeFeature[] = [];

  for (let index = 0; index < vertexCount; index += 1) {
    const previousVertexIndex = (index + vertexCount - 1) % vertexCount;
    const nextVertexIndex = (index + 1) % vertexCount;
    const currentVertex = point(
      vertices[index * 2] ?? 0,
      vertices[index * 2 + 1] ?? 0
    );
    const previousVertex = point(
      vertices[previousVertexIndex * 2] ?? 0,
      vertices[previousVertexIndex * 2 + 1] ?? 0
    );
    const nextVertex = point(
      vertices[nextVertexIndex * 2] ?? 0,
      vertices[nextVertexIndex * 2 + 1] ?? 0
    );
    const convex = clockwise(
      subtractPoints(currentVertex, previousVertex),
      subtractPoints(nextVertex, currentVertex)
    );
    const corner = roundedCorners[index];
    const cubics = cornerCubics[index];

    if (corner === undefined || cubics === undefined) {
      throw new Error("missing rounded corner cubics");
    }

    features.push(cornerFeature(cubics, currentVertex, corner.center, convex));

    const nextCubics = cornerCubics[(index + 1) % vertexCount];
    const lastCubic = cubics[cubics.length - 1];
    const nextFirstCubic = nextCubics?.[0];

    if (lastCubic === undefined || nextFirstCubic === undefined) {
      throw new Error("missing edge endpoint cubic");
    }

    features.push(
      edgeFeature([
        ShapeCubic.straightLine(
          lastCubic.anchor1X,
          lastCubic.anchor1Y,
          nextFirstCubic.anchor0X,
          nextFirstCubic.anchor0Y
        ),
      ])
    );
  }

  const explicitCenterX = options.centerX ?? defaultCenterSentinel;
  const explicitCenterY = options.centerY ?? defaultCenterSentinel;
  const center =
    explicitCenterX === defaultCenterSentinel ||
    explicitCenterY === defaultCenterSentinel
      ? calculateCenter(vertices)
      : point(explicitCenterX, explicitCenterY);

  return new RoundedPolygon(features, center.x, center.y);
};

const verticesFromNumberOfVertices = (
  vertexCount: number,
  radius: number,
  centerX: number,
  centerY: number
): number[] => {
  const vertices: number[] = [];

  for (let index = 0; index < vertexCount; index += 1) {
    const vertex = addPoints(
      radialToCartesian(radius, (floatPi / vertexCount) * 2 * index),
      point(centerX, centerY)
    );
    vertices.push(vertex.x, vertex.y);
  }

  return vertices;
};

export const createRegularRoundedPolygon = (
  vertexCount: number,
  options: RegularRoundedPolygonOptions = {}
): RoundedPolygon => {
  const radius = options.radius ?? 1;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;

  return createRoundedPolygon(
    verticesFromNumberOfVertices(vertexCount, radius, centerX, centerY),
    {
      centerX,
      centerY,
      perVertexRounding: options.perVertexRounding,
      rounding: options.rounding,
    }
  );
};
