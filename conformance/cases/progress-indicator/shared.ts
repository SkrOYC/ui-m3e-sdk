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

import { progressGeometry } from "./geometry.js";
import type { ProgressGeometry } from "./geometry.js";
import { progressButton } from "./pinned.js";
import type { ProgressSpecimen, ProgressTreatment } from "./pinned.js";

export * from "./geometry.js";
export * from "./pinned.js";
export * from "./specimens.js";

export interface ProgressPart {
  readonly d: string;
  readonly piece: "a" | "b" | "c";
  readonly role: "active" | "track";
  readonly values?: readonly string[];
}

export interface ProgressModel {
  readonly active: readonly ProgressPart[];
  readonly button?: {
    readonly attributes: Readonly<Record<string, string | undefined>>;
    readonly label: string;
  };
  readonly geometry: ProgressGeometry;
  readonly rotations: boolean;
  readonly rootAttributes: Readonly<Record<string, string | undefined>>;
  readonly stop?: {
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
  };
  readonly track: readonly ProgressPart[];
  readonly viewBox: string;
}

const treatmentOf = (specimen: ProgressSpecimen): ProgressTreatment =>
  specimen.treatment ?? "flat";

export const rootAttributes = (
  specimen: ProgressSpecimen,
  geometry: ProgressGeometry
): Record<string, string | undefined> => {
  const determinate = specimen.state === "determinate";
  const value = specimen.value ?? 0;
  return {
    "aria-label": specimen.label,
    ...(determinate
      ? {
          "aria-valuemax": "100",
          "aria-valuemin": "0",
          "aria-valuenow": String(value),
        }
      : {}),
    ...(specimen.context === undefined
      ? {}
      : { "data-progress-context": specimen.context }),
    ...(determinate && value >= 100 ? { "data-complete": "true" } : {}),
    "data-kind": specimen.kind,
    "data-progress-geometry": geometry.geometryKey,
    "data-progress-id": specimen.id,
    "data-state": specimen.state,
    "data-treatment": treatmentOf(specimen),
    "data-ui-m3e": "progress-indicator",
    ...(determinate ? { "data-value": String(value) } : {}),
    role: "progressbar",
  };
};

const part = (
  role: "active" | "track",
  piece: "a" | "b" | "c",
  d: string,
  values?: readonly string[]
): ProgressPart => ({
  d,
  piece,
  role,
  ...(values === undefined ? {} : { values }),
});

export const progressModel = (specimen: ProgressSpecimen): ProgressModel => {
  const geometry = progressGeometry(specimen);
  const root = rootAttributes(specimen, geometry);
  if (geometry.kind === "linear") {
    const indeterminate = specimen.state === "indeterminate";
    const hasStop = specimen.state === "determinate" || specimen.dual === true;
    const activeCount = indeterminate || specimen.dual === true ? 2 : 1;
    const trackCount = indeterminate || specimen.dual === true ? 3 : 1;
    const active: ProgressPart[] = [];
    const track: ProgressPart[] = [];
    for (let index = 0; index < activeCount; index += 1) {
      const piece = index === 0 ? "a" : "b";
      active.push(
        part("active", piece, geometry.activePathD, geometry.activeValues)
      );
    }
    for (let index = 0; index < trackCount; index += 1) {
      let piece: "a" | "b" | "c" = "c";
      if (index === 0) {
        piece = "a";
      } else if (index === 1) {
        piece = "b";
      }
      track.push(part("track", piece, geometry.trackPathD));
    }
    return {
      active,
      geometry,
      rotations: false,
      rootAttributes: root,
      ...(hasStop
        ? {
            stop: {
              cx: geometry.stopCx ?? 0,
              cy: geometry.stopCy ?? 0,
              r: geometry.stopR ?? 0,
            },
          }
        : {}),
      track,
      viewBox: `0 0 ${String(geometry.contentWidth)} ${String(geometry.height)}`,
    };
  }
  const indeterminate = specimen.state === "indeterminate";
  const rotations = indeterminate || specimen.dual === true;
  const active = [
    part("active", "a", geometry.activePathD, geometry.activeValues),
  ];
  const track =
    specimen.context === "button"
      ? []
      : [part("track", "a", geometry.trackPathD)];
  const button =
    specimen.context === "button"
      ? {
          attributes: {
            "aria-busy": "true",
            "aria-label": progressButton.label,
            "data-progress-button": "download",
            type: "button",
          },
          label: progressButton.text,
        }
      : undefined;
  return {
    active,
    ...(button === undefined ? {} : { button }),
    geometry,
    rotations,
    rootAttributes: root,
    track,
    viewBox: `0 0 ${String(geometry.outer)} ${String(geometry.outer)}`,
  };
};

export const transitionControlAttributes = (
  specimen: ProgressSpecimen
): Readonly<Record<string, string>> | undefined => {
  if (specimen.transition === undefined) {
    return undefined;
  }
  return {
    "data-progress-action": specimen.transition.action,
    "data-progress-target": specimen.id,
    "data-progress-target-value": String(specimen.transition.targetValue),
    type: "button",
  };
};
