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

import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

import tokens from "../../../../../reference/values/generated/comp-tokens.json" with { type: "json" };
import type { ShapeCubic, ShapePoint } from "../../blocks/shapes/core.js";
import { materialShapes } from "../../blocks/shapes/material.js";
import { createMorph } from "../../blocks/shapes/morph.js";
import {
  polygonCss,
  sampleCubicsAsPolygon,
} from "../../blocks/shapes/polygon.js";
import type { RoundedPolygon } from "../../blocks/shapes/rounded-polygon.js";
import { createSpring } from "../../blocks/spring.js";
import { determinateFrameCount } from "./description.js";

const animation = {
  intervalMs: 650,
  revolutionMs: 4666,
  spring: { dampingRatio: 0.6, stiffness: 200 },
  turnDegrees: 90,
} as const;

const indeterminateShapes = [
  materialShapes.SoftBurst,
  materialShapes.Cookie9Sided,
  materialShapes.Pentagon,
  materialShapes.Pill,
  materialShapes.Sunny,
  materialShapes.Cookie4Sided,
  materialShapes.Oval,
];
const radians = Math.PI / 10;
const determinateShapes = [
  materialShapes.Circle.transformed((x, y) => ({
    x: x * Math.cos(radians) - y * Math.sin(radians),
    y: x * Math.sin(radians) + y * Math.cos(radians),
  })),
  materialShapes.SoftBurst,
];

const cssDirectory = new URL("../../../css/components/", import.meta.url);
const source = new URL("loading-indicator.css", cssDirectory);
const output = new URL("loading-indicator.generated.css", cssDirectory);
const root = '[data-ui-m3e="loading-indicator"]';
const shape = '[data-ui-m3e="loading-indicator-shape"]';

const dimensions = ["active-size", "container-width", "container-height"];
const tokenDeclarations = dimensions.map((name) => {
  const value = tokens.tokens.find(
    (token) => token.customProperty === `--md-loading-indicator-${name}`
  )?.value;
  if (
    value?.kind !== "dimension" ||
    value.unit !== "dp" ||
    typeof value.numericValue !== "number"
  ) {
    throw new TypeError(
      `Expected a Material dp dimension for loading-indicator-${name}.`
    );
  }
  return `  --ui-m3e-loading-indicator-${name}: ${value.numericValue}px;`;
});

const scaleFor = (polygons: readonly RoundedPolygon[]): number =>
  Math.min(
    1,
    ...polygons.map((polygon) => {
      const [left, top, right, bottom] = polygon.calculateBounds();
      const [maxLeft, maxTop, maxRight, maxBottom] =
        polygon.calculateMaxBounds();
      return Math.max(
        (right - left) / (maxRight - maxLeft),
        (bottom - top) / (maxBottom - maxTop)
      );
    })
  );

const pointCount = 64;
const rays = Array.from({ length: pointCount }, (_, index) => {
  const angle = (2 * Math.PI * index) / pointCount;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

const cross = (a: ShapePoint, b: ShapePoint): number => a.x * b.y - a.y * b.x;

// Common angles give adjacent morphs the same vertex correspondence, even when Kotlin splits their curves differently.
const contour = (
  cubics: readonly ShapeCubic[],
  scale: number
): readonly ShapePoint[] => {
  const points = sampleCubicsAsPolygon(cubics, {
    precision: 8,
    segmentsPerCubic: 12,
  });
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const centered = points.map(({ x, y }) => ({ x: x - cx, y: y - cy }));

  return rays.map((ray) => {
    const intersections: number[] = [];
    let from = centered.at(-1);
    for (const to of centered) {
      if (from !== undefined && cross(from, ray) <= 0 !== cross(to, ray) <= 0) {
        const edge = { x: to.x - from.x, y: to.y - from.y };
        const distance = cross(from, edge) / cross(ray, edge);
        if (distance > 0) {
          intersections.push(distance);
        }
      }
      from = to;
    }
    const [distance] = intersections;
    if (intersections.length !== 1 || distance === undefined) {
      throw new Error(
        "The pinned loading contour must intersect every ray once."
      );
    }
    return {
      x: 0.5 + ray.x * distance * scale,
      y: 0.5 + ray.y * distance * scale,
    };
  });
};

const scale = scaleFor(indeterminateShapes);
const normalized = indeterminateShapes.map((polygon) => polygon.normalized());
const endpoints = normalized.map((polygon) => contour(polygon.cubics, scale));
const spring = createSpring(animation.spring, -1);
const springSamples = Array.from({ length: 25 }, (_, index) => {
  const fraction = index / 24;
  const progress =
    index === 24
      ? 1
      : 1 + spring.position((fraction * animation.intervalMs) / 1000);
  return { fraction, progress };
});

const offset = (ratio: number): string =>
  `${Number((ratio * 100).toFixed(6))}%`;

const keyframe = (percentage: string, declaration: string): string =>
  `  ${percentage} { ${declaration} }`;

const morphFrames = normalized.flatMap((start, index) => {
  const end = normalized[(index + 1) % normalized.length];
  const endpoint = endpoints[index];
  const nextEndpoint = endpoints[(index + 1) % endpoints.length];
  if (
    end === undefined ||
    endpoint === undefined ||
    nextEndpoint === undefined
  ) {
    throw new Error("Missing loading contour endpoint.");
  }

  const morph = createMorph(start, end);
  for (const [progress, boundary] of [
    [0, endpoint],
    [1, nextEndpoint],
  ] as const) {
    const actual = contour(morph.asCubics(progress), scale);
    if (
      actual.some((point, vertex) => {
        const expected = boundary[vertex];
        return (
          expected === undefined ||
          Math.hypot(point.x - expected.x, point.y - expected.y) > 0.002
        );
      })
    ) {
      throw new Error(
        `Pinned loading morph ${index + 1} disagrees with its contour at ${progress}.`
      );
    }
  }

  const frames = springSamples.slice(0, -1).map(({ fraction, progress }) => {
    let points = endpoint;
    if (progress >= 1) {
      points = nextEndpoint;
    } else if (fraction > 0) {
      points = contour(morph.asCubics(progress), scale);
    }
    return {
      percentage: offset((index + fraction) / normalized.length),
      polygon: polygonCss(points),
    };
  });

  return frames.flatMap(({ percentage, polygon }, frame) =>
    frames[frame - 1]?.polygon === polygon &&
    frames[frame + 1]?.polygon === polygon
      ? []
      : [keyframe(percentage, `clip-path: ${polygon};`)]
  );
});

const [firstEndpoint] = endpoints;
if (firstEndpoint === undefined) {
  throw new Error("Missing initial loading contour.");
}
const restingShape = polygonCss(firstEndpoint);
morphFrames.push(keyframe("100%", `clip-path: ${restingShape};`));

const turnsPerRevolution = 360 / animation.turnDegrees;
const rotation = (degrees: number): string =>
  `calc(${degrees}deg * var(--ui-m3e-loading-indicator-turn-direction))`;

const rotationFrames = Array.from({ length: turnsPerRevolution }, (_, turn) =>
  springSamples
    .slice(0, -1)
    .map(({ fraction, progress }) =>
      keyframe(
        offset((turn + fraction) / turnsPerRevolution),
        `transform: rotate(${rotation(Number(((turn + 1 + progress) * animation.turnDegrees).toFixed(4)))});`
      )
    )
).flat();
rotationFrames.push(
  keyframe(
    "100%",
    `transform: rotate(${rotation(360 + animation.turnDegrees)});`
  )
);

const [determinateStart, determinateEnd] = determinateShapes;
if (determinateStart === undefined || determinateEnd === undefined) {
  throw new Error("Missing determinate loading shapes.");
}
const determinate = createMorph(
  determinateStart.normalized(),
  determinateEnd.normalized()
);
const determinateScale = scaleFor(determinateShapes);
const determinateFrames = Array.from(
  { length: determinateFrameCount },
  (_, index) => {
    const progress = index / (determinateFrameCount - 1);
    const polygon = polygonCss(
      contour(determinate.asCubics(progress), determinateScale)
    );

    return `${root}:where([data-ui-m3e-progress-frame="${index}"]) {\n  --ui-m3e-loading-indicator-progress-shape: ${polygon};\n  --ui-m3e-loading-indicator-progress-angle: ${-180 * progress}deg;\n}`;
  }
);

const stylesheet = readFileSync(source, "utf-8");
const noticeEnd = stylesheet.indexOf("@import");
if (noticeEnd === -1 || !stylesheet.startsWith("/**")) {
  throw new Error("Missing the Loading Indicator stylesheet notice.");
}
const notice = stylesheet.slice(0, noticeEnd);
const generated = `${notice}/* Generated from pinned LoadingIndicator.kt, the component tokens, and Kotlin-verified shape math. */\n
${root} {
${tokenDeclarations.join("\n")}
  --ui-m3e-loading-indicator-morph-duration: ${animation.intervalMs * indeterminateShapes.length}ms;
  --ui-m3e-loading-indicator-turn-duration: ${animation.intervalMs * turnsPerRevolution}ms;
  --ui-m3e-loading-indicator-revolution-duration: ${animation.revolutionMs}ms;
}
\n${shape} {
  --ui-m3e-loading-indicator-turn-direction: 1;
  --ui-m3e-loading-indicator-resting-shape: ${restingShape};
}
${shape}:where(:dir(rtl)) {
  --ui-m3e-loading-indicator-turn-direction: -1;
}

\n${determinateFrames.join("\n\n")}
\n@keyframes ui-m3e-loading-indicator-morph {
${morphFrames.join("\n")}
}
\n@keyframes ui-m3e-loading-indicator-turn {
${rotationFrames.join("\n")}
}
\n@keyframes ui-m3e-loading-indicator-revolve {
  from { rotate: 0deg; }
  to { rotate: ${rotation(360)}; }
}
\n@keyframes ui-m3e-loading-indicator-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
`;

if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf-8") !== generated) {
    throw new Error(
      "Loading Indicator CSS differs from the pinned generators."
    );
  }
} else {
  writeFileSync(output, generated);
}
