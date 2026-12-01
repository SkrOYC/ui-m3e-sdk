// oxlint-disable eslint/prefer-destructuring, eslint/complexity
// Shape geometry ported from androidx.graphics:graphics-shapes 1.0.1, Apache-2.0.

import {
  addPoints,
  floatPi,
  interpolate,
  point,
  radialToCartesian,
  twoPi,
} from "./core.js";
import type { ShapePoint } from "./core.js";
import {
  createRegularRoundedPolygon,
  createRoundedPolygon,
  cornerRounding,
  unroundedCorner,
} from "./rounded-polygon.js";
import type { CornerRounding, RoundedPolygon } from "./rounded-polygon.js";

export interface CircleOptions {
  readonly vertexCount?: number;
  readonly radius?: number;
  readonly centerX?: number;
  readonly centerY?: number;
}

export const createCircle = (options: CircleOptions = {}): RoundedPolygon => {
  const vertexCount = options.vertexCount ?? 8;
  const radius = options.radius ?? 1;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;

  if (vertexCount < 3) {
    throw new Error("Circle must have at least three vertices");
  }

  const theta = floatPi / vertexCount;
  const polygonRadius = radius / Math.cos(theta);

  return createRegularRoundedPolygon(vertexCount, {
    centerX,
    centerY,
    radius: polygonRadius,
    rounding: cornerRounding(radius),
  });
};

export interface RectangleOptions {
  readonly width?: number;
  readonly height?: number;
  readonly rounding?: CornerRounding;
  readonly perVertexRounding?: readonly CornerRounding[];
  readonly centerX?: number;
  readonly centerY?: number;
}

export const createRectangle = (
  options: RectangleOptions = {}
): RoundedPolygon => {
  const width = options.width ?? 2;
  const height = options.height ?? 2;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;
  const left = centerX - width / 2;
  const top = centerY - height / 2;
  const right = centerX + width / 2;
  const bottom = centerY + height / 2;

  return createRoundedPolygon(
    [right, bottom, left, bottom, left, top, right, top],
    {
      centerX,
      centerY,
      perVertexRounding: options.perVertexRounding,
      rounding: options.rounding ?? unroundedCorner,
    }
  );
};

export interface StarOptions {
  readonly radius?: number;
  readonly innerRadius?: number;
  readonly rounding?: CornerRounding;
  readonly innerRounding?: CornerRounding;
  readonly perVertexRounding?: readonly CornerRounding[];
  readonly centerX?: number;
  readonly centerY?: number;
}

const starVertices = (
  verticesPerRadius: number,
  radius: number,
  innerRadius: number,
  centerX: number,
  centerY: number
): number[] => {
  const vertices: number[] = [];

  for (let index = 0; index < verticesPerRadius; index += 1) {
    let vertex = radialToCartesian(
      radius,
      (floatPi / verticesPerRadius) * 2 * index
    );
    vertices.push(vertex.x + centerX, vertex.y + centerY);
    vertex = radialToCartesian(
      innerRadius,
      (floatPi / verticesPerRadius) * (2 * index + 1)
    );
    vertices.push(vertex.x + centerX, vertex.y + centerY);
  }

  return vertices;
};

export const createStar = (
  verticesPerRadius: number,
  options: StarOptions = {}
): RoundedPolygon => {
  const radius = options.radius ?? 1;
  const innerRadius = options.innerRadius ?? 0.5;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;

  if (radius <= 0 || innerRadius <= 0) {
    throw new Error("Star radii must both be greater than 0");
  }

  if (innerRadius >= radius) {
    throw new Error("innerRadius must be less than radius");
  }

  let perVertexRounding = options.perVertexRounding;

  if (perVertexRounding === undefined && options.innerRounding !== undefined) {
    const rounding: CornerRounding[] = [];

    for (let index = 0; index < verticesPerRadius; index += 1) {
      rounding.push(options.rounding ?? unroundedCorner, options.innerRounding);
    }

    perVertexRounding = rounding;
  }

  return createRoundedPolygon(
    starVertices(verticesPerRadius, radius, innerRadius, centerX, centerY),
    {
      centerX,
      centerY,
      perVertexRounding,
      rounding: options.rounding ?? unroundedCorner,
    }
  );
};

export interface PillOptions {
  readonly width?: number;
  readonly height?: number;
  readonly smoothing?: number;
  readonly centerX?: number;
  readonly centerY?: number;
}

export const createPill = (options: PillOptions = {}): RoundedPolygon => {
  const width = options.width ?? 2;
  const height = options.height ?? 1;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;

  if (width <= 0 || height <= 0) {
    throw new Error("Pill shapes must have positive width and height");
  }

  const halfWidth = width / 2;
  const halfHeight = height / 2;

  return createRoundedPolygon(
    [
      halfWidth + centerX,
      halfHeight + centerY,
      -halfWidth + centerX,
      halfHeight + centerY,
      -halfWidth + centerX,
      -halfHeight + centerY,
      halfWidth + centerX,
      -halfHeight + centerY,
    ],
    {
      centerX,
      centerY,
      rounding: cornerRounding(
        Math.min(halfWidth, halfHeight),
        options.smoothing ?? 0
      ),
    }
  );
};

export interface PillStarOptions {
  readonly width?: number;
  readonly height?: number;
  readonly innerRadiusRatio?: number;
  readonly rounding?: CornerRounding;
  readonly innerRounding?: CornerRounding;
  readonly perVertexRounding?: readonly CornerRounding[];
  readonly vertexSpacing?: number;
  readonly startLocation?: number;
  readonly centerX?: number;
  readonly centerY?: number;
}

const pillStarVertices = (
  verticesPerRadius: number,
  width: number,
  height: number,
  innerRadiusRatio: number,
  vertexSpacing: number,
  startLocation: number,
  centerX: number,
  centerY: number
): number[] => {
  const endcapRadius = Math.min(width, height);
  const verticalSegmentLength = Math.max(height - width, 0);
  const horizontalSegmentLength = Math.max(width - height, 0);
  const verticalSegmentHalf = verticalSegmentLength / 2;
  const horizontalSegmentHalf = horizontalSegmentLength / 2;
  const circlePerimeter =
    twoPi * endcapRadius * interpolate(innerRadiusRatio, 1, vertexSpacing);
  const perimeter =
    2 * horizontalSegmentLength + 2 * verticalSegmentLength + circlePerimeter;
  const sections = Array.from({ length: 11 }, () => 0);
  sections[1] = verticalSegmentLength / 2;
  sections[2] = (sections[1] ?? 0) + circlePerimeter / 4;
  sections[3] = (sections[2] ?? 0) + horizontalSegmentLength;
  sections[4] = (sections[3] ?? 0) + circlePerimeter / 4;
  sections[5] = (sections[4] ?? 0) + verticalSegmentLength;
  sections[6] = (sections[5] ?? 0) + circlePerimeter / 4;
  sections[7] = (sections[6] ?? 0) + horizontalSegmentLength;
  sections[8] = (sections[7] ?? 0) + circlePerimeter / 4;
  sections[9] = (sections[8] ?? 0) + verticalSegmentLength / 2;
  sections[10] = perimeter;

  const lengthPerVertex = perimeter / (2 * verticesPerRadius);
  let inner = false;
  let currentSectionIndex = 0;
  let sectionStart = 0;
  let sectionEnd = sections[1] ?? 0;
  let length = startLocation * perimeter;
  const vertices: number[] = [];
  const rectangleBottomRight = point(
    horizontalSegmentHalf,
    verticalSegmentHalf
  );
  const rectangleBottomLeft = point(
    -horizontalSegmentHalf,
    verticalSegmentHalf
  );
  const rectangleTopLeft = point(-horizontalSegmentHalf, -verticalSegmentHalf);
  const rectangleTopRight = point(horizontalSegmentHalf, -verticalSegmentHalf);

  for (let index = 0; index < verticesPerRadius * 2; index += 1) {
    const boundedLength = length % perimeter;

    if (boundedLength < sectionStart) {
      currentSectionIndex = 0;
    }

    while (
      boundedLength >=
      (sections[(currentSectionIndex + 1) % sections.length] ?? 0)
    ) {
      currentSectionIndex = (currentSectionIndex + 1) % sections.length;
      sectionStart = sections[currentSectionIndex] ?? 0;
      sectionEnd = sections[(currentSectionIndex + 1) % sections.length] ?? 0;
    }

    const lengthInSection = boundedLength - sectionStart;
    const proportion = lengthInSection / (sectionEnd - sectionStart);
    const currentRadius = inner
      ? endcapRadius * innerRadiusRatio
      : endcapRadius;
    let vertex: ShapePoint;

    if (currentSectionIndex === 0) {
      vertex = point(currentRadius, proportion * verticalSegmentHalf);
    } else if (currentSectionIndex === 1) {
      vertex = addPoints(
        radialToCartesian(currentRadius, (proportion * floatPi) / 2),
        rectangleBottomRight
      );
    } else if (currentSectionIndex === 2) {
      vertex = point(
        horizontalSegmentHalf - proportion * horizontalSegmentLength,
        currentRadius
      );
    } else if (currentSectionIndex === 3) {
      vertex = addPoints(
        radialToCartesian(
          currentRadius,
          floatPi / 2 + (proportion * floatPi) / 2
        ),
        rectangleBottomLeft
      );
    } else if (currentSectionIndex === 4) {
      vertex = point(
        -currentRadius,
        verticalSegmentHalf - proportion * verticalSegmentLength
      );
    } else if (currentSectionIndex === 5) {
      vertex = addPoints(
        radialToCartesian(currentRadius, floatPi + (proportion * floatPi) / 2),
        rectangleTopLeft
      );
    } else if (currentSectionIndex === 6) {
      vertex = point(
        -horizontalSegmentHalf + proportion * horizontalSegmentLength,
        -currentRadius
      );
    } else if (currentSectionIndex === 7) {
      vertex = addPoints(
        radialToCartesian(
          currentRadius,
          floatPi * 1.5 + (proportion * floatPi) / 2
        ),
        rectangleTopRight
      );
    } else {
      vertex = point(
        currentRadius,
        -verticalSegmentHalf + proportion * verticalSegmentHalf
      );
    }

    vertices.push(vertex.x + centerX, vertex.y + centerY);
    length += lengthPerVertex;
    inner = !inner;
  }

  return vertices;
};

export const createPillStar = (
  verticesPerRadius = 8,
  options: PillStarOptions = {}
): RoundedPolygon => {
  const width = options.width ?? 2;
  const height = options.height ?? 1;
  const innerRadiusRatio = options.innerRadiusRatio ?? 0.5;
  const centerX = options.centerX ?? 0;
  const centerY = options.centerY ?? 0;

  if (width <= 0 || height <= 0) {
    throw new Error("Pill shapes must have positive width and height");
  }

  if (innerRadiusRatio <= 0 || innerRadiusRatio > 1) {
    throw new Error("innerRadius must be between 0 and 1");
  }

  let perVertexRounding = options.perVertexRounding;

  if (perVertexRounding === undefined && options.innerRounding !== undefined) {
    const rounding: CornerRounding[] = [];

    for (let index = 0; index < verticesPerRadius; index += 1) {
      rounding.push(options.rounding ?? unroundedCorner, options.innerRounding);
    }

    perVertexRounding = rounding;
  }

  return createRoundedPolygon(
    pillStarVertices(
      verticesPerRadius,
      width,
      height,
      innerRadiusRatio,
      options.vertexSpacing ?? 0.5,
      options.startLocation ?? 0,
      centerX,
      centerY
    ),
    {
      centerX,
      centerY,
      perVertexRounding,
      rounding: options.rounding ?? unroundedCorner,
    }
  );
};
