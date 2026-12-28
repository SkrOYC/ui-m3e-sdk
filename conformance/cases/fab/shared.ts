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

export const fabColors = ["primary-container", "secondary-container"] as const;
export type FabColor = (typeof fabColors)[number];

export const fabSquareSizes = ["small", "baseline", "medium", "large"] as const;
export type FabSquareSize = (typeof fabSquareSizes)[number];

export const fabExtendedSizes = ["small", "medium", "large"] as const;
export type FabExtendedSize = (typeof fabExtendedSizes)[number];

export type FabSize = FabSquareSize | FabExtendedSize;

export interface FabProps {
  readonly color?: FabColor;
  readonly extended?: boolean;
  readonly icon?: boolean;
  readonly label: string;
  readonly size?: FabSize;
}

export interface ResolvedFabProps {
  readonly color: FabColor;
  readonly extended: boolean;
  readonly icon: boolean;
  readonly label: string;
  readonly size: FabSize;
}

export const resolveFabProps = (props: FabProps): ResolvedFabProps => {
  const extended = props.extended === true;
  const size = props.size ?? (extended ? "small" : "baseline");
  if (extended && size === "baseline") {
    throw new RangeError("Extended FABs use the small, medium, or large size.");
  }
  if (!extended && props.icon === false) {
    throw new RangeError("Standard FABs require an icon.");
  }
  return {
    color: props.color ?? "primary-container",
    extended,
    icon: extended ? props.icon !== false : true,
    label: props.label,
    size,
  };
};

export interface FabControlAttributes {
  readonly [name: string]: string | undefined;
  readonly "aria-label"?: string;
  readonly "data-color": FabColor;
  readonly "data-extended": "false" | "true";
  readonly "data-size": FabSize;
  readonly "data-ui-m3e": "fab";
  readonly type: "button";
}

export const fabControlAttributes = (
  props: ResolvedFabProps
): FabControlAttributes => ({
  ...(props.extended ? {} : { "aria-label": props.label }),
  "data-color": props.color,
  "data-extended": props.extended ? "true" : "false",
  "data-size": props.size,
  "data-ui-m3e": "fab",
  type: "button",
});

export const fabWrapperAttributes = {
  "data-ui-m3e": "fab-wrapper",
  "data-ui-m3e-wrapper": "",
} as const;

export const fabContainerAttributes = {
  "data-ui-m3e": "fab-container",
} as const;

export const fabIconAttributes = {
  "aria-hidden": "true",
  "data-ui-m3e": "fab-icon",
} as const;

export const fabLabelAttributes = {
  "data-ui-m3e": "fab-label",
} as const;

export const fabIconPath =
  "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.9959.9959 0 0 0 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z";

export interface FabSpecimen extends FabProps {
  readonly label: string;
  readonly size: FabSize;
}

export const sizeSpecimens = [
  { extended: false, label: "Add small note", size: "small" },
  { extended: false, label: "Compose message", size: "baseline" },
  { extended: false, label: "Scan document", size: "medium" },
  { extended: false, label: "Start recording", size: "large" },
] as const satisfies readonly FabSpecimen[];

export const colorSpecimens = [
  {
    color: "secondary-container",
    extended: false,
    label: "Create secondary item",
    size: "baseline",
  },
  {
    color: "secondary-container",
    extended: true,
    label: "Share update",
    size: "medium",
  },
] as const satisfies readonly FabSpecimen[];

export const extendedSpecimens = [
  { extended: true, icon: true, label: "New note", size: "small" },
  { extended: true, icon: true, label: "Compose email", size: "medium" },
  { extended: true, icon: true, label: "Start broadcast", size: "large" },
  { extended: true, icon: false, label: "Save draft", size: "medium" },
] as const satisfies readonly FabSpecimen[];

export const adaptiveSpecimens = {
  compact: { label: "Create in compact window", size: "medium" },
  expanded: { label: "Create in expanded window", size: "large" },
} as const satisfies Record<string, FabProps>;

export const allSpecimens: readonly FabSpecimen[] = [
  ...sizeSpecimens,
  ...colorSpecimens,
  ...extendedSpecimens,
];

export const pinnedSquareMetrics = {
  small: { height: 40, icon: 24, shape: 12, width: 40 },
  baseline: { height: 56, icon: 24, shape: 16, width: 56 },
  medium: { height: 80, icon: 28, shape: 20, width: 80 },
  large: { height: 96, icon: 32, shape: 28, width: 96 },
} as const satisfies Record<
  FabSquareSize,
  {
    readonly height: number;
    readonly icon: number;
    readonly shape: number;
    readonly width: number;
  }
>;

export const pinnedExtendedMetrics = {
  small: {
    gap: 8,
    height: 56,
    icon: 24,
    labelFontSize: 16,
    labelLineHeight: 24,
    labelWeight: 500,
    leading: 16,
    shape: 16,
    trailing: 16,
  },
  medium: {
    gap: 16,
    height: 80,
    icon: 28,
    labelFontSize: 22,
    labelLineHeight: 28,
    labelWeight: 400,
    leading: 26,
    shape: 20,
    trailing: 26,
  },
  large: {
    gap: 20,
    height: 96,
    icon: 32,
    labelFontSize: 24,
    labelLineHeight: 32,
    labelWeight: 400,
    leading: 28,
    shape: 28,
    trailing: 28,
  },
} as const satisfies Record<
  FabExtendedSize,
  {
    readonly gap: number;
    readonly height: number;
    readonly icon: number;
    readonly labelFontSize: number;
    readonly labelLineHeight: number;
    readonly labelWeight: number;
    readonly leading: number;
    readonly shape: number;
    readonly trailing: number;
  }
>;

export const pinnedFabElevation = { focus: 6, hover: 8, rest: 6 } as const;

export const pinnedStateLayerOpacity = {
  focus: 0.1,
  hover: 0.08,
  pressed: 0.1,
} as const;

export const fabColorRoles = {
  "primary-container": {
    container: "primary-container",
    content: "on-primary-container",
  },
  "secondary-container": {
    container: "secondary-container",
    content: "on-secondary-container",
  },
} as const satisfies Record<
  FabColor,
  { readonly container: string; readonly content: string }
>;

export const fabFocusRole = "secondary";
