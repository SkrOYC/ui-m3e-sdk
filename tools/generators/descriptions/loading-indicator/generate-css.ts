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

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

import type {
  ShapeCubic,
  ShapePoint,
} from "../../../../packages/core/src/blocks/shapes/core.js";
import { materialShapes } from "../../../../packages/core/src/blocks/shapes/material.js";
import { createMorph } from "../../../../packages/core/src/blocks/shapes/morph.js";
import {
  polygonCss,
  sampleCubicsAsPolygon,
} from "../../../../packages/core/src/blocks/shapes/polygon.js";
import type { RoundedPolygon } from "../../../../packages/core/src/blocks/shapes/rounded-polygon.js";
import { createSpring } from "../../../../packages/core/src/blocks/spring.js";
import { determinateFrameCount } from "../../../../packages/core/src/descriptions/loading-indicator/description.js";
import shapeReference from "../../../../reference/shapes/generated/index.json" with { type: "json" };
import tokens from "../../../../reference/values/generated/comp-tokens.json" with { type: "json" };

const revision = "919e948eaa351c590e7e6fc89d4014fad7a6e78c";
const checksum =
  "5b369a09cf80401620e49387116dad4d49dd785eb086bd917a1d1f52142ce8b9";
if (
  shapeReference.inputs.composeMaterial3Commit !== revision ||
  shapeReference.inputs.loadingIndicatorSha256 !== checksum
) {
  throw new Error("The Loading Indicator and shape reference pins differ.");
}
const referenceUrl = `https://raw.githubusercontent.com/androidx/androidx/${revision}/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/LoadingIndicator.kt`;
const response = await fetch(referenceUrl);
if (!response.ok) {
  throw new Error(`Unable to read ${referenceUrl} (${response.status}).`);
}
const kotlin = await response.text();
if (createHash("sha256").update(kotlin).digest("hex") !== checksum) {
  throw new Error("The pinned LoadingIndicator.kt checksum differs.");
}

const extract = (pattern: RegExp, name: string): RegExpExecArray => {
  const match = pattern.exec(kotlin);
  if (match === null) {
    throw new Error(`Missing pinned LoadingIndicator.kt ${name}.`);
  }
  return match;
};
const number = (value: string | undefined, name: string): number => {
  if (value === undefined || !Number.isFinite(Number(value))) {
    throw new Error(`Invalid pinned LoadingIndicator.kt ${name}.`);
  }
  return Number(value);
};
const intervalMs = number(
  extract(
    /private const val MorphIntervalMillis = (?<value>\d+)L/u,
    "morph interval"
  ).groups?.value,
  "morph interval"
);
const revolutionMs = number(
  extract(
    /private const val GlobalRotationDurationMillis = (?<value>\d+)/u,
    "revolution duration"
  ).groups?.value,
  "revolution duration"
);
const springValues = extract(
  /spring\(dampingRatio = (?<damping>[\d.]+)f, stiffness = (?<stiffness>[\d.]+)f, visibilityThreshold = [\d.]+f\)/u,
  "spring"
);
const fullRotation = number(
  extract(/private const val FullRotation = (?<value>\d+)f/u, "full rotation")
    .groups?.value,
  "full rotation"
);
const turnDivisor = number(
  extract(
    /private const val QuarterRotation = FullRotation \/ (?<value>\d+)f/u,
    "quarter rotation"
  ).groups?.value,
  "quarter rotation"
);
const turnDegrees = number(
  extract(
    /rotate\(progress \* (?<value>\d+) \+ morphRotationTargetAngle \+ globalRotation.value\)/u,
    "morph rotation"
  ).groups?.value,
  "morph rotation"
);
if (turnDegrees !== fullRotation / turnDivisor) {
  throw new Error("The pinned loading rotation expressions disagree.");
}
const determinateRotation = number(
  extract(
    /val rotation = -progressValue \* (?<value>\d+)/u,
    "determinate rotation"
  ).groups?.value,
  "determinate rotation"
);
const animation = {
  intervalMs,
  revolutionMs,
  spring: {
    dampingRatio: number(springValues.groups?.damping, "spring damping"),
    stiffness: number(springValues.groups?.stiffness, "spring stiffness"),
  },
  turnDegrees,
};

const shapeByName = (name: string): RoundedPolygon => {
  const entry = Object.entries(materialShapes).find(([key]) => key === name);
  if (entry === undefined) {
    throw new Error(`Unknown pinned loading shape ${name}.`);
  }
  return entry[1];
};
const sequence = (name: string): string => {
  const pattern = new RegExp(
    `public val ${name}IndicatorPolygons: List<RoundedPolygon> =\\s*listOf\\((?<body>[\\s\\S]*?)\\n\\s*\\)`,
    "u"
  );
  const body = extract(pattern, `${name} sequence`).groups?.body;
  if (body === undefined) {
    throw new Error(`Missing pinned ${name} loading sequence.`);
  }
  return body.replaceAll(/\/\/[^\n]*/gu, "").trim();
};
const indeterminateBody = sequence("Indeterminate");
if (!/^(?:MaterialShapes\.\w+,\s*)+$/u.test(indeterminateBody)) {
  throw new Error("Unsupported pinned indeterminate loading sequence.");
}
const indeterminateNames = [
  ...indeterminateBody.matchAll(/MaterialShapes\.(?<name>\w+)/gu),
].map((match) => match.groups?.name ?? "");
const indeterminateShapes = indeterminateNames.map(shapeByName);
const determinateBody = sequence("Determinate");
const determinateMatch =
  /^(?:MaterialShapes\.(?<first>\w+)\.transformed\(Matrix\(\)\.apply \{ rotateZ\((?<degrees>\d+)f \/ (?<divisor>\d+)\) \}\)),\s*MaterialShapes\.(?<second>\w+),$/u.exec(
    determinateBody
  );
if (determinateMatch === null) {
  throw new Error("Unsupported pinned determinate loading sequence.");
}
const determinateNames = [
  determinateMatch.groups?.first ?? "",
  determinateMatch.groups?.second ?? "",
];
if (
  JSON.stringify(indeterminateNames) !==
    JSON.stringify(shapeReference.morphCoverage.indeterminateShapeNames) ||
  JSON.stringify(determinateNames) !==
    JSON.stringify(shapeReference.morphCoverage.determinateShapeNames)
) {
  throw new Error(
    "The pinned loading sequences differ from the shape vectors."
  );
}
const radians =
  (number(determinateMatch.groups?.degrees, "circle rotation") /
    number(determinateMatch.groups?.divisor, "circle rotation divisor") /
    fullRotation) *
  2 *
  Math.PI;
const determinateShapes = [
  shapeByName(determinateNames[0] ?? "").transformed((x, y) => ({
    x: x * Math.cos(radians) - y * Math.sin(radians),
    y: x * Math.sin(radians) + y * Math.cos(radians),
  })),
  shapeByName(determinateNames[1] ?? ""),
];

const cssDirectory = new URL(
  "../../../../packages/core/css/components/",
  import.meta.url
);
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

const centeredContour = (
  cubics: readonly ShapeCubic[],
  segmentsPerCubic = 12
): readonly ShapePoint[] => {
  const points = sampleCubicsAsPolygon(cubics, {
    precision: 8,
    segmentsPerCubic,
  });
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return points.map(({ x, y }) => ({ x: x - cx, y: y - cy }));
};

const placePoint = ({ x, y }: ShapePoint, scale: number): ShapePoint => ({
  x: 0.5 + x * scale,
  y: 0.5 + y * scale,
});

// Common angles give adjacent morphs the same vertex correspondence, even when Kotlin splits their curves differently.
const contour = (
  cubics: readonly ShapeCubic[],
  scale: number
): readonly ShapePoint[] => {
  const centered = centeredContour(cubics);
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
    return placePoint({ x: ray.x * distance, y: ray.y * distance }, scale);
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

const [firstShape] = normalized;
const [firstEndpoint] = endpoints;
if (firstShape === undefined || firstEndpoint === undefined) {
  throw new Error("Missing initial loading contour.");
}
// The still contour keeps the source curve junctions without adding vertices to every morph frame.
const restingShape = polygonCss(
  centeredContour(firstShape.cubics, 6).map((point) => placePoint(point, scale))
);
morphFrames.push(keyframe("100%", `clip-path: ${polygonCss(firstEndpoint)};`));

const turnsPerRevolution = fullRotation / animation.turnDegrees;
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
    `transform: rotate(${rotation(fullRotation + animation.turnDegrees)});`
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

    return `${root}:where([data-ui-m3e-progress-frame="${index}"]) {\n  --ui-m3e-loading-indicator-progress-shape: ${polygon};\n  --ui-m3e-loading-indicator-progress-angle: ${-determinateRotation * progress}deg;\n}`;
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
  to { rotate: ${rotation(fullRotation)}; }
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
