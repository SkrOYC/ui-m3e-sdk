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

import { progressButton } from "./pinned.js";
import type {
  ProgressKind,
  ProgressSpecimen,
  ProgressTreatment,
} from "./pinned.js";

export interface ProgressSection {
  readonly id: string;
  readonly title: string;
  readonly specimens: readonly ProgressSpecimen[];
  readonly variant: "adaptive" | "grid" | "transitions";
}

export interface ProgressPane {
  readonly id: "compact" | "expanded" | "fluid";
  readonly specimens: readonly ProgressSpecimen[];
  readonly title: string;
}

const valueList = [0, 1, 25, 50, 100] as const;

const valueGroup = (
  kind: ProgressKind,
  treatment: ProgressTreatment,
  label: string
): readonly ProgressSpecimen[] =>
  valueList.map((value) => ({
    id: `${kind}-${treatment}-value-${String(value)}`,
    kind,
    label,
    state: "determinate",
    treatment,
    value,
  }));

const linearValues = [
  ...valueGroup("linear", "flat", "Loading news article"),
  ...valueGroup("linear", "wavy", "Refreshing the page"),
] as const;

const circularValues = [
  ...valueGroup("circular", "flat", "Loading reports"),
  ...valueGroup("circular", "wavy", "Loading comments"),
] as const;

const indeterminate: readonly ProgressSpecimen[] = [
  {
    id: "linear-flat-indeterminate",
    kind: "linear",
    label: "Loading weather",
    state: "indeterminate",
    treatment: "flat",
  },
  {
    id: "linear-wavy-indeterminate",
    kind: "linear",
    label: "Preparing preview",
    state: "indeterminate",
    treatment: "wavy",
  },
  {
    id: "circular-flat-indeterminate",
    kind: "circular",
    label: "Syncing files",
    state: "indeterminate",
    treatment: "flat",
  },
  {
    id: "circular-wavy-indeterminate",
    kind: "circular",
    label: "Loading library",
    state: "indeterminate",
    treatment: "wavy",
  },
];

const sizes: readonly ProgressSpecimen[] = [
  {
    id: "linear-flat-min-width",
    kind: "linear",
    label: "Uploading thumbnail",
    state: "determinate",
    value: 50,
    width: 40,
  },
  {
    id: "linear-flat-wide",
    kind: "linear",
    label: "Uploading video",
    state: "determinate",
    value: 50,
    width: 480,
  },
  {
    id: "linear-flat-thick",
    kind: "linear",
    label: "Saving document",
    state: "determinate",
    thickness: 8,
    value: 50,
    width: 240,
  },
  {
    id: "linear-wavy-thick",
    kind: "linear",
    label: "Rendering timeline",
    state: "determinate",
    thickness: 8,
    treatment: "wavy",
    value: 50,
    width: 240,
  },
  {
    id: "circular-flat-min-size",
    kind: "circular",
    label: "Loading thumbnail",
    size: 24,
    state: "determinate",
    value: 50,
  },
  {
    id: "circular-flat-max-size",
    kind: "circular",
    label: "Preparing large preview",
    size: 240,
    state: "determinate",
    value: 50,
  },
  {
    id: "circular-flat-thick",
    kind: "circular",
    label: "Preparing export",
    size: 44,
    state: "determinate",
    thickness: 8,
    value: 50,
  },
  {
    id: "circular-wavy-min-size",
    kind: "circular",
    label: "Loading badge",
    size: 24,
    state: "determinate",
    treatment: "wavy",
    value: 50,
  },
  {
    id: "circular-wavy-thick",
    kind: "circular",
    label: "Preparing animation",
    size: 52,
    state: "determinate",
    thickness: 8,
    treatment: "wavy",
    value: 50,
  },
];

const transitions: readonly ProgressSpecimen[] = [
  {
    dual: true,
    id: "transition-linear",
    kind: "linear",
    label: "Loading reports",
    state: "indeterminate",
    transition: {
      action: "determine",
      actionLabel: "Mark progress known",
      targetValue: 50,
    },
  },
  {
    dual: true,
    id: "transition-circular",
    kind: "circular",
    label: "Loading analytics",
    state: "indeterminate",
    transition: {
      action: "determine",
      actionLabel: "Mark progress known",
      targetValue: 50,
    },
  },
  {
    id: "transition-value",
    kind: "linear",
    label: "Downloading manual",
    state: "determinate",
    transition: {
      action: "advance",
      actionLabel: "Advance to 75%",
      targetValue: 75,
    },
    value: 25,
    width: 240,
  },
];

export const adaptivePanes: readonly ProgressPane[] = [
  {
    id: "compact",
    specimens: [
      {
        id: "adaptive-compact-linear",
        kind: "linear",
        label: "Loading compact card",
        state: "determinate",
        value: 25,
        width: 320,
      },
      {
        id: "adaptive-compact-wavy",
        kind: "linear",
        label: "Loading compact timeline",
        state: "indeterminate",
        treatment: "wavy",
        width: 320,
      },
      {
        id: "adaptive-compact-circular",
        kind: "circular",
        label: "Loading compact panel",
        state: "indeterminate",
      },
    ],
    title: "Compact window",
  },
  {
    id: "expanded",
    specimens: [
      {
        id: "adaptive-expanded-linear",
        kind: "linear",
        label: "Loading expanded card",
        state: "determinate",
        value: 50,
        width: 608,
      },
      {
        id: "adaptive-expanded-wavy",
        kind: "linear",
        label: "Loading expanded timeline",
        state: "determinate",
        treatment: "wavy",
        value: 50,
        width: 608,
      },
      {
        id: "adaptive-expanded-circular",
        kind: "circular",
        label: "Loading expanded panel",
        state: "determinate",
        value: 50,
      },
    ],
    title: "Expanded window",
  },
  {
    id: "fluid",
    specimens: [
      {
        id: "adaptive-fluid-linear",
        kind: "linear",
        label: "Loading fluid banner",
        state: "determinate",
        value: 50,
        width: 720,
      },
    ],
    title: "Fluid window",
  },
] as const;

const buttonSpecimen: ProgressSpecimen = {
  context: "button",
  id: progressButton.indicatorId,
  kind: "circular",
  label: progressButton.label,
  size: 24,
  state: "indeterminate",
};

const composition: readonly ProgressSpecimen[] = [buttonSpecimen];

export const progressSections: readonly ProgressSection[] = [
  {
    id: "linear-values",
    specimens: linearValues,
    title: "Linear determinate values",
    variant: "grid",
  },
  {
    id: "circular-values",
    specimens: circularValues,
    title: "Circular determinate values",
    variant: "grid",
  },
  {
    id: "indeterminate",
    specimens: indeterminate,
    title: "Indeterminate",
    variant: "grid",
  },
  {
    id: "sizes",
    specimens: sizes,
    title: "Sizes and thickness",
    variant: "grid",
  },
  {
    id: "transitions",
    specimens: transitions,
    title: "Transitions",
    variant: "transitions",
  },
  {
    id: "adaptive",
    specimens: adaptivePanes.flatMap((pane) => pane.specimens),
    title: "Adaptive layouts",
    variant: "adaptive",
  },
  {
    id: "compositions",
    specimens: composition,
    title: "Button composition",
    variant: "grid",
  },
] as const;

export const allSpecimens: readonly ProgressSpecimen[] =
  progressSections.flatMap((section) => section.specimens);

export const specimenById = (id: string): ProgressSpecimen => {
  const specimen = allSpecimens.find((candidate) => candidate.id === id);
  if (specimen === undefined) {
    throw new RangeError(`Unknown Progress Indicator specimen: ${id}`);
  }
  return specimen;
};
