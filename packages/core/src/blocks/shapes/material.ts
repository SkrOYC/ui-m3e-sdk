// oxlint-disable unicorn/prefer-modern-math-apis
// Material shape definitions ported from pinned Compose Material3 MaterialShapes.kt, Apache-2.0.

import { createCircle, createRectangle, createStar } from "./constructors.js";
import { point } from "./core.js";
import type { ShapePoint } from "./core.js";
import {
  createRegularRoundedPolygon,
  createRoundedPolygon,
  cornerRounding,
} from "./rounded-polygon.js";
import type { CornerRounding, RoundedPolygon } from "./rounded-polygon.js";

type PointAndRounding = readonly [
  x: number,
  y: number,
  radius?: number,
  smoothing?: number,
];

const rotateZ =
  (degrees: number) =>
  (x: number, y: number): ShapePoint => {
    const radians = degrees * (Math.PI / 180);
    const sine = Math.sin(radians);
    const cosine = Math.cos(radians);

    return point(cosine * x - sine * y, sine * x + cosine * y);
  };

const scale =
  (scaleX: number, scaleY: number) =>
  (x: number, y: number): ShapePoint =>
    point(scaleX * x, scaleY * y);

const toRadians = (degrees: number): number => (degrees / 360) * 2 * Math.PI;

const angleDegrees = (value: ShapePoint): number =>
  (Math.atan2(value.y, value.x) * 180) / Math.PI;

const distanceOf = (value: ShapePoint): number =>
  Math.sqrt(value.x * value.x + value.y * value.y);

const subtract = (first: ShapePoint, second: ShapePoint): ShapePoint =>
  point(first.x - second.x, first.y - second.y);

const add = (first: ShapePoint, second: ShapePoint): ShapePoint =>
  point(first.x + second.x, first.y + second.y);

const multiply = (first: ShapePoint, scalar: number): ShapePoint =>
  point(first.x * scalar, first.y * scalar);

const rotateDegrees = (
  value: ShapePoint,
  degrees: number,
  center: ShapePoint
): ShapePoint => {
  const radians = toRadians(degrees);
  const offset = subtract(value, center);

  return add(
    point(
      offset.x * Math.cos(radians) - offset.y * Math.sin(radians),
      offset.x * Math.sin(radians) + offset.y * Math.cos(radians)
    ),
    center
  );
};

interface RepeatPoint {
  readonly point: ShapePoint;
  readonly rounding: CornerRounding;
}

const doRepeat = (
  source: readonly RepeatPoint[],
  repetitions: number,
  center: ShapePoint,
  mirroring: boolean
): RepeatPoint[] => {
  if (mirroring) {
    const angles = source.map((value) =>
      angleDegrees(subtract(value.point, center))
    );
    const distances = source.map((value) =>
      distanceOf(subtract(value.point, center))
    );
    const actualRepetitions = repetitions * 2;
    const sectionAngle = 360 / actualRepetitions;
    const result: RepeatPoint[] = [];

    for (let repetition = 0; repetition < actualRepetitions; repetition += 1) {
      for (let index = 0; index < source.length; index += 1) {
        const pointIndex =
          repetition % 2 === 0 ? index : source.length - 1 - index;

        if (pointIndex > 0 || repetition % 2 === 0) {
          const baseAngle = angles[pointIndex] ?? 0;
          const firstAngle = angles[0] ?? 0;
          const angle = toRadians(
            sectionAngle * repetition +
              (repetition % 2 === 0
                ? baseAngle
                : sectionAngle - baseAngle + 2 * firstAngle)
          );
          const finalPoint = add(
            multiply(
              point(Math.cos(angle), Math.sin(angle)),
              distances[pointIndex] ?? 0
            ),
            center
          );
          const rounding = source[pointIndex]?.rounding;

          if (rounding !== undefined) {
            result.push({ point: finalPoint, rounding });
          }
        }
      }
    }

    return result;
  }

  const result: RepeatPoint[] = [];

  for (let index = 0; index < source.length * repetitions; index += 1) {
    const sourceIndex = index % source.length;
    const value = source[sourceIndex];

    if (value !== undefined) {
      result.push({
        point: rotateDegrees(
          value.point,
          Math.floor(index / source.length) * (360 / repetitions),
          center
        ),
        rounding: value.rounding,
      });
    }
  }

  return result;
};

const customPolygon = (
  source: readonly PointAndRounding[],
  repetitions: number,
  mirroring = false
): RoundedPolygon => {
  const center = point(0.5, 0.5);
  const repeated = doRepeat(
    source.map(([x, y, radius = 0, smoothing = 0]) => ({
      point: point(x, y),
      rounding: cornerRounding(radius, smoothing),
    })),
    repetitions,
    center,
    mirroring
  );

  return createRoundedPolygon(
    repeated.flatMap((value) => [value.point.x, value.point.y]),
    {
      centerX: center.x,
      centerY: center.y,
      perVertexRounding: repeated.map((value) => value.rounding),
    }
  );
};

const round15 = cornerRounding(0.15);
const round20 = cornerRounding(0.2);
const round30 = cornerRounding(0.3);
const round50 = cornerRounding(0.5);
const round100 = cornerRounding(1);
const rotateNegative45 = rotateZ(-45);
const rotateNegative90 = rotateZ(-90);
const rotateNegative135 = rotateZ(-135);

const normalized = (polygon: RoundedPolygon): RoundedPolygon =>
  polygon.normalized();

export type MaterialShapeName =
  | "Circle"
  | "Square"
  | "Slanted"
  | "Arch"
  | "Fan"
  | "Arrow"
  | "SemiCircle"
  | "Oval"
  | "Pill"
  | "Triangle"
  | "Diamond"
  | "ClamShell"
  | "Pentagon"
  | "Gem"
  | "Sunny"
  | "VerySunny"
  | "Cookie4Sided"
  | "Cookie6Sided"
  | "Cookie7Sided"
  | "Cookie9Sided"
  | "Cookie12Sided"
  | "Ghostish"
  | "Clover4Leaf"
  | "Clover8Leaf"
  | "Burst"
  | "SoftBurst"
  | "Boom"
  | "SoftBoom"
  | "Flower"
  | "Puffy"
  | "PuffyDiamond"
  | "PixelCircle"
  | "PixelTriangle"
  | "Bun"
  | "Heart";

export const materialShapeNames = [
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
] as const;

export const materialShapes: Readonly<
  Record<MaterialShapeName, RoundedPolygon>
> = Object.freeze({
  Circle: normalized(createCircle({ vertexCount: 10 })),
  Square: normalized(
    createRectangle({ height: 1, rounding: round30, width: 1 })
  ),
  Slanted: normalized(
    customPolygon(
      [
        [0.926, 0.97, 0.189, 0.811],
        [-0.021, 0.967, 0.187, 0.057],
      ],
      2
    )
  ),
  Arch: normalized(
    createRegularRoundedPolygon(4, {
      perVertexRounding: [round100, round100, round20, round20],
    }).transformed(rotateNegative135)
  ),
  Fan: normalized(
    customPolygon(
      [
        [1.004, 1, 0.148, 0.417],
        [0, 1, 0.151],
        [0, -0.003, 0.148],
        [0.978, 0.02, 0.803],
      ],
      1
    )
  ),
  Arrow: normalized(
    customPolygon(
      [
        [0.5, 0.892, 0.313],
        [-0.216, 1.05, 0.207],
        [0.499, -0.16, 0.215, 1],
        [1.225, 1.06, 0.211],
      ],
      1
    )
  ),
  SemiCircle: normalized(
    createRectangle({
      height: 1,
      perVertexRounding: [round20, round20, round100, round100],
      width: 1.6,
    })
  ),
  Oval: normalized(
    createCircle().transformed(scale(1, 0.64)).transformed(rotateNegative45)
  ),
  Pill: normalized(
    customPolygon(
      [
        [0.961, 0.039, 0.426],
        [1.001, 0.428],
        [1, 0.609, 1],
      ],
      2,
      true
    )
  ),
  Triangle: normalized(
    createRegularRoundedPolygon(3, { rounding: round20 }).transformed(
      rotateNegative90
    )
  ),
  Diamond: normalized(
    customPolygon(
      [
        [0.5, 1.096, 0.151, 0.524],
        [0.04, 0.5, 0.159],
      ],
      2
    )
  ),
  ClamShell: normalized(
    customPolygon(
      [
        [0.171, 0.841, 0.159],
        [-0.02, 0.5, 0.14],
        [0.17, 0.159, 0.159],
      ],
      2
    )
  ),
  Pentagon: normalized(
    customPolygon(
      [
        [0.5, -0.009, 0.172],
        [1.03, 0.365, 0.164],
        [0.828, 0.97, 0.169],
      ],
      1,
      true
    )
  ),
  Gem: normalized(
    customPolygon(
      [
        [0.499, 1.023, 0.241, 0.778],
        [-0.005, 0.792, 0.208],
        [0.073, 0.258, 0.228],
        [0.433, 0, 0.491],
      ],
      1,
      true
    )
  ),
  Sunny: normalized(createStar(8, { innerRadius: 0.8, rounding: round15 })),
  VerySunny: normalized(
    customPolygon(
      [
        [0.5, 1.08, 0.085],
        [0.358, 0.843, 0.085],
      ],
      8
    )
  ),
  Cookie4Sided: normalized(
    customPolygon(
      [
        [1.237, 1.236, 0.258],
        [0.5, 0.918, 0.233],
      ],
      4
    )
  ),
  Cookie6Sided: normalized(
    customPolygon(
      [
        [0.723, 0.884, 0.394],
        [0.5, 1.099, 0.398],
      ],
      6
    )
  ),
  Cookie7Sided: normalized(
    createStar(7, { innerRadius: 0.75, rounding: round50 }).transformed(
      rotateNegative90
    )
  ),
  Cookie9Sided: normalized(
    createStar(9, { innerRadius: 0.8, rounding: round50 }).transformed(
      rotateNegative90
    )
  ),
  Cookie12Sided: normalized(
    createStar(12, { innerRadius: 0.8, rounding: round50 }).transformed(
      rotateNegative90
    )
  ),
  Ghostish: normalized(
    customPolygon(
      [
        [0.5, 0, 1],
        [1, 0, 1],
        [1, 1.14, 0.254, 0.106],
        [0.575, 0.906, 0.253],
      ],
      1,
      true
    )
  ),
  Clover4Leaf: normalized(
    customPolygon(
      [
        [0.5, 0.074],
        [0.725, -0.099, 0.476],
      ],
      4,
      true
    )
  ),
  Clover8Leaf: normalized(
    customPolygon(
      [
        [0.5, 0.036],
        [0.758, -0.101, 0.209],
      ],
      8
    )
  ),
  Burst: normalized(
    customPolygon(
      [
        [0.5, -0.006, 0.006],
        [0.592, 0.158, 0.006],
      ],
      12
    )
  ),
  SoftBurst: normalized(
    customPolygon(
      [
        [0.193, 0.277, 0.053],
        [0.176, 0.055, 0.053],
      ],
      10
    )
  ),
  Boom: normalized(
    customPolygon(
      [
        [0.457, 0.296, 0.007],
        [0.5, -0.051, 0.007],
      ],
      15
    )
  ),
  SoftBoom: normalized(
    customPolygon(
      [
        [0.733, 0.454],
        [0.839, 0.437, 0.532],
        [0.949, 0.449, 0.439, 1],
        [0.998, 0.478, 0.174],
      ],
      16,
      true
    )
  ),
  Flower: normalized(
    customPolygon(
      [
        [0.37, 0.187],
        [0.416, 0.049, 0.381],
        [0.479, 0.001, 0.095],
      ],
      8,
      true
    )
  ),
  Puffy: normalized(
    customPolygon(
      [
        [0.5, 0.053],
        [0.545, -0.04, 0.405],
        [0.67, -0.035, 0.426],
        [0.717, 0.066, 0.574],
        [0.722, 0.128],
        [0.777, 0.002, 0.36],
        [0.914, 0.149, 0.66],
        [0.926, 0.289, 0.66],
        [0.881, 0.346],
        [0.94, 0.344, 0.126],
        [1.003, 0.437, 0.255],
      ],
      2,
      true
    ).transformed(scale(1, 0.742))
  ),
  PuffyDiamond: normalized(
    customPolygon(
      [
        [0.87, 0.13, 0.146],
        [0.818, 0.357],
        [1, 0.332, 0.853],
      ],
      4,
      true
    )
  ),
  PixelCircle: normalized(
    customPolygon(
      [
        [0.5, 0],
        [0.704, 0],
        [0.704, 0.065],
        [0.843, 0.065],
        [0.843, 0.148],
        [0.926, 0.148],
        [0.926, 0.296],
        [1, 0.296],
      ],
      2,
      true
    )
  ),
  PixelTriangle: normalized(
    customPolygon(
      [
        [0.11, 0.5],
        [0.113, 0],
        [0.287, 0],
        [0.287, 0.087],
        [0.421, 0.087],
        [0.421, 0.17],
        [0.56, 0.17],
        [0.56, 0.265],
        [0.674, 0.265],
        [0.675, 0.344],
        [0.789, 0.344],
        [0.789, 0.439],
        [0.888, 0.439],
      ],
      1,
      true
    )
  ),
  Bun: normalized(
    customPolygon(
      [
        [0.796, 0.5],
        [0.853, 0.518, 1],
        [0.992, 0.631, 1],
        [0.968, 1, 1],
      ],
      2,
      true
    )
  ),
  Heart: normalized(
    customPolygon(
      [
        [0.5, 0.268, 0.016],
        [0.792, -0.066, 0.958],
        [1.064, 0.276, 1],
        [0.501, 0.946, 0.129],
      ],
      1,
      true
    )
  ),
});
