// oxlint-disable typescript/no-inferrable-types, unicorn/prefer-modern-math-apis, eslint/prefer-destructuring
// Shape geometry ported from androidx.graphics:graphics-shapes 1.0.1, Apache-2.0.

export interface ShapePoint {
  readonly x: number;
  readonly y: number;
}

export type PointTransformer = (x: number, y: number) => ShapePoint;

export const distanceEpsilon: number = 1e-4;
export const angleEpsilon: number = 1e-6;
export const floatPi: number = Math.PI;
export const twoPi: number = 2 * Math.PI;

export const point = (x: number, y: number): ShapePoint => ({ x, y });

export const addPoints = (first: ShapePoint, second: ShapePoint): ShapePoint =>
  point(first.x + second.x, first.y + second.y);

export const subtractPoints = (
  first: ShapePoint,
  second: ShapePoint
): ShapePoint => point(first.x - second.x, first.y - second.y);

export const multiplyPoint = (value: ShapePoint, scalar: number): ShapePoint =>
  point(value.x * scalar, value.y * scalar);

export const dividePoint = (value: ShapePoint, scalar: number): ShapePoint =>
  point(value.x / scalar, value.y / scalar);

export const dotProduct = (first: ShapePoint, second: ShapePoint): number =>
  first.x * second.x + first.y * second.y;

export const dotProductXY = (first: ShapePoint, x: number, y: number): number =>
  first.x * x + first.y * y;

export const distance = (x: number, y: number): number =>
  Math.sqrt(x * x + y * y);

export const distanceSquared = (x: number, y: number): number => x * x + y * y;

export const pointDistance = (value: ShapePoint): number =>
  distance(value.x, value.y);

export const directionVector = (x: number, y: number): ShapePoint => {
  const length = distance(x, y);

  if (length <= 0) {
    throw new Error("Required distance greater than zero");
  }

  return point(x / length, y / length);
};

export const directionVectorFromAngle = (angleRadians: number): ShapePoint =>
  point(Math.cos(angleRadians), Math.sin(angleRadians));

export const angle = (x: number, y: number): number =>
  positiveModulo(Math.atan2(y, x) + twoPi, twoPi);

export const radialToCartesian = (
  radius: number,
  angleRadians: number,
  center: ShapePoint = point(0, 0)
): ShapePoint =>
  addPoints(
    multiplyPoint(directionVectorFromAngle(angleRadians), radius),
    center
  );

export const rotate90 = (value: ShapePoint): ShapePoint =>
  point(-value.y, value.x);

export const clockwise = (first: ShapePoint, second: ShapePoint): boolean =>
  first.x * second.y - first.y * second.x > 0;

export const pointDirection = (value: ShapePoint): ShapePoint => {
  const length = pointDistance(value);

  if (length <= 0) {
    throw new Error("Can't get the direction of a 0-length vector");
  }

  return dividePoint(value, length);
};

export const square = (value: number): number => value * value;

export const interpolate = (
  start: number,
  stop: number,
  fraction: number
): number => (1 - fraction) * start + fraction * stop;

export const interpolatePoint = (
  start: ShapePoint,
  stop: ShapePoint,
  fraction: number
): ShapePoint =>
  point(
    interpolate(start.x, stop.x, fraction),
    interpolate(start.y, stop.y, fraction)
  );

export const positiveModulo = (value: number, modulo: number): number =>
  ((value % modulo) + modulo) % modulo;

export const findMinimum = (
  first: number,
  second: number,
  tolerance: number,
  evaluate: (value: number) => number
): number => {
  let start = first;
  let end = second;

  while (end - start > tolerance) {
    const firstCandidate = (2 * start + end) / 3;
    const secondCandidate = (2 * end + start) / 3;

    if (evaluate(firstCandidate) < evaluate(secondCandidate)) {
      end = secondCandidate;
    } else {
      start = firstCandidate;
    }
  }

  return (start + end) / 2;
};

const requireEightPoints = (points: readonly number[]): void => {
  if (points.length !== 8) {
    throw new Error("Points array size should be 8");
  }
};

export class ShapeCubic {
  public readonly points: number[];

  public constructor(
    points: readonly number[] = Array.from({ length: 8 }, () => 0)
  ) {
    requireEightPoints(points);
    this.points = [...points];
  }

  public static fromPoints(
    anchor0: ShapePoint,
    control0: ShapePoint,
    control1: ShapePoint,
    anchor1: ShapePoint
  ): ShapeCubic {
    return new ShapeCubic([
      anchor0.x,
      anchor0.y,
      control0.x,
      control0.y,
      control1.x,
      control1.y,
      anchor1.x,
      anchor1.y,
    ]);
  }

  public static straightLine(
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ): ShapeCubic {
    return new ShapeCubic([
      x0,
      y0,
      interpolate(x0, x1, 1 / 3),
      interpolate(y0, y1, 1 / 3),
      interpolate(x0, x1, 2 / 3),
      interpolate(y0, y1, 2 / 3),
      x1,
      y1,
    ]);
  }

  public static circularArc(
    centerX: number,
    centerY: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ): ShapeCubic {
    const firstDirection = directionVector(x0 - centerX, y0 - centerY);
    const secondDirection = directionVector(x1 - centerX, y1 - centerY);
    const rotatedFirst = rotate90(firstDirection);
    const rotatedSecond = rotate90(secondDirection);
    const clockwiseArc =
      dotProductXY(rotatedFirst, x1 - centerX, y1 - centerY) >= 0;
    const cosine = dotProduct(firstDirection, secondDirection);

    if (cosine > 0.999) {
      return ShapeCubic.straightLine(x0, y0, x1, y1);
    }

    const magnitude =
      ((distance(x0 - centerX, y0 - centerY) * 4) / 3) *
      ((Math.sqrt(2 * (1 - cosine)) - Math.sqrt(1 - cosine * cosine)) /
        (1 - cosine)) *
      (clockwiseArc ? 1 : -1);

    return new ShapeCubic([
      x0,
      y0,
      x0 + rotatedFirst.x * magnitude,
      y0 + rotatedFirst.y * magnitude,
      x1 - rotatedSecond.x * magnitude,
      y1 - rotatedSecond.y * magnitude,
      x1,
      y1,
    ]);
  }

  public get anchor0X(): number {
    return this.points[0] ?? 0;
  }

  public get anchor0Y(): number {
    return this.points[1] ?? 0;
  }

  public get control0X(): number {
    return this.points[2] ?? 0;
  }

  public get control0Y(): number {
    return this.points[3] ?? 0;
  }

  public get control1X(): number {
    return this.points[4] ?? 0;
  }

  public get control1Y(): number {
    return this.points[5] ?? 0;
  }

  public get anchor1X(): number {
    return this.points[6] ?? 0;
  }

  public get anchor1Y(): number {
    return this.points[7] ?? 0;
  }

  public pointOnCurve(parameter: number): ShapePoint {
    const inverse = 1 - parameter;

    return point(
      this.anchor0X * inverse * inverse * inverse +
        this.control0X * (3 * parameter * inverse * inverse) +
        this.control1X * (3 * parameter * parameter * inverse) +
        this.anchor1X * parameter * parameter * parameter,
      this.anchor0Y * inverse * inverse * inverse +
        this.control0Y * (3 * parameter * inverse * inverse) +
        this.control1Y * (3 * parameter * parameter * inverse) +
        this.anchor1Y * parameter * parameter * parameter
    );
  }

  public zeroLength(): boolean {
    return (
      Math.abs(this.anchor0X - this.anchor1X) < distanceEpsilon &&
      Math.abs(this.anchor0Y - this.anchor1Y) < distanceEpsilon
    );
  }

  public calculateBounds(
    approximate = true
  ): readonly [number, number, number, number] {
    if (this.zeroLength()) {
      return [this.anchor0X, this.anchor0Y, this.anchor0X, this.anchor0Y];
    }

    let minX = Math.min(this.anchor0X, this.anchor1X);
    let minY = Math.min(this.anchor0Y, this.anchor1Y);
    let maxX = Math.max(this.anchor0X, this.anchor1X);
    let maxY = Math.max(this.anchor0Y, this.anchor1Y);

    if (approximate) {
      return [
        Math.min(minX, Math.min(this.control0X, this.control1X)),
        Math.min(minY, Math.min(this.control0Y, this.control1Y)),
        Math.max(maxX, Math.max(this.control0X, this.control1X)),
        Math.max(maxY, Math.max(this.control0Y, this.control1Y)),
      ];
    }

    const includeExtremum = (
      coefficientA: number,
      coefficientB: number,
      coefficientC: number,
      coordinate: "x" | "y"
    ): void => {
      const include = (parameter: number): void => {
        if (parameter < 0 || parameter > 1) {
          return;
        }

        const value = this.pointOnCurve(parameter)[coordinate];

        if (coordinate === "x") {
          minX = Math.min(minX, value);
          maxX = Math.max(maxX, value);
        } else {
          minY = Math.min(minY, value);
          maxY = Math.max(maxY, value);
        }
      };

      if (Math.abs(coefficientA) < distanceEpsilon) {
        if (coefficientB !== 0) {
          include((2 * coefficientC) / (-2 * coefficientB));
        }

        return;
      }

      const discriminant =
        coefficientB * coefficientB - 4 * coefficientA * coefficientC;

      if (discriminant >= 0) {
        include((-coefficientB + Math.sqrt(discriminant)) / (2 * coefficientA));
        include((-coefficientB - Math.sqrt(discriminant)) / (2 * coefficientA));
      }
    };

    includeExtremum(
      -this.anchor0X + 3 * this.control0X - 3 * this.control1X + this.anchor1X,
      2 * this.anchor0X - 4 * this.control0X + 2 * this.control1X,
      -this.anchor0X + this.control0X,
      "x"
    );
    includeExtremum(
      -this.anchor0Y + 3 * this.control0Y - 3 * this.control1Y + this.anchor1Y,
      2 * this.anchor0Y - 4 * this.control0Y + 2 * this.control1Y,
      -this.anchor0Y + this.control0Y,
      "y"
    );

    return [minX, minY, maxX, maxY];
  }

  public split(parameter: number): readonly [ShapeCubic, ShapeCubic] {
    const inverse = 1 - parameter;
    const curvePoint = this.pointOnCurve(parameter);

    return [
      new ShapeCubic([
        this.anchor0X,
        this.anchor0Y,
        this.anchor0X * inverse + this.control0X * parameter,
        this.anchor0Y * inverse + this.control0Y * parameter,
        this.anchor0X * inverse * inverse +
          this.control0X * (2 * inverse * parameter) +
          this.control1X * parameter * parameter,
        this.anchor0Y * inverse * inverse +
          this.control0Y * (2 * inverse * parameter) +
          this.control1Y * parameter * parameter,
        curvePoint.x,
        curvePoint.y,
      ]),
      new ShapeCubic([
        curvePoint.x,
        curvePoint.y,
        this.control0X * inverse * inverse +
          this.control1X * (2 * inverse * parameter) +
          this.anchor1X * parameter * parameter,
        this.control0Y * inverse * inverse +
          this.control1Y * (2 * inverse * parameter) +
          this.anchor1Y * parameter * parameter,
        this.control1X * inverse + this.anchor1X * parameter,
        this.control1Y * inverse + this.anchor1Y * parameter,
        this.anchor1X,
        this.anchor1Y,
      ]),
    ];
  }

  public reverse(): ShapeCubic {
    return new ShapeCubic([
      this.anchor1X,
      this.anchor1Y,
      this.control1X,
      this.control1Y,
      this.control0X,
      this.control0Y,
      this.anchor0X,
      this.anchor0Y,
    ]);
  }

  public transformed(transform: PointTransformer): ShapeCubic {
    const points: number[] = [];

    for (let index = 0; index < 8; index += 2) {
      const transformed = transform(
        this.points[index] ?? 0,
        this.points[index + 1] ?? 0
      );
      points.push(transformed.x, transformed.y);
    }

    return new ShapeCubic(points);
  }
}

export interface ShapeFeature {
  readonly cubics: readonly ShapeCubic[];
  readonly kind: "corner" | "edge";
  readonly vertex?: ShapePoint;
  readonly roundedCenter?: ShapePoint;
  readonly convex?: boolean;
}

export const edgeFeature = (cubics: readonly ShapeCubic[]): ShapeFeature => ({
  cubics,
  kind: "edge",
});

export const cornerFeature = (
  cubics: readonly ShapeCubic[],
  vertex: ShapePoint,
  roundedCenter: ShapePoint,
  convex = true
): ShapeFeature => ({ convex, cubics, kind: "corner", roundedCenter, vertex });

export const transformFeature = (
  feature: ShapeFeature,
  transform: PointTransformer
): ShapeFeature => {
  const cubics = feature.cubics.map((cubic) => cubic.transformed(transform));

  if (feature.kind === "edge") {
    return edgeFeature(cubics);
  }

  const vertex = feature.vertex;
  const roundedCenter = feature.roundedCenter;

  if (vertex === undefined || roundedCenter === undefined) {
    throw new TypeError("corner feature is missing its vertex or center");
  }

  return cornerFeature(
    cubics,
    transform(vertex.x, vertex.y),
    transform(roundedCenter.x, roundedCenter.y),
    feature.convex ?? true
  );
};
