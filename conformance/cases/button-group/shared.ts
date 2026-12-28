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

export const groupVariants = ["standard", "connected"] as const;
export type GroupVariant = (typeof groupVariants)[number];

export const groupSizes = [
  "x-small",
  "small",
  "medium",
  "large",
  "x-large",
] as const;
export type GroupSize = (typeof groupSizes)[number];

export const groupShapes = ["round", "square"] as const;
export type GroupShape = (typeof groupShapes)[number];

export const groupSelections = ["none", "single", "multi", "required"] as const;
export type GroupSelection = (typeof groupSelections)[number];

export const buttonVariants = [
  "filled",
  "tonal",
  "outlined",
  "elevated",
] as const;
export type ButtonVariant = (typeof buttonVariants)[number];

export const iconButtonVariants = ["filled", "tonal", "outlined"] as const;
export type IconButtonVariant = (typeof iconButtonVariants)[number];

export type ItemVariant = ButtonVariant | IconButtonVariant;

export const iconPaths = {
  bookmark: "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z",
  delete:
    "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.9959.9959 0 0 0 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  mic: "M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  play: "M8 5v14l11-7z",
  share:
    "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z",
  videocam:
    "M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z",
} as const;

export type IconName = keyof typeof iconPaths;

export interface GroupItem {
  readonly accessibleName?: string;
  readonly disabled?: boolean;
  readonly icon?: IconName;
  readonly id: string;
  readonly kind: "button" | "icon";
  readonly label?: string;
  readonly selected?: boolean;
  readonly variant?: ItemVariant;
}

export interface ButtonGroupProps {
  readonly id: string;
  readonly items: readonly GroupItem[];
  readonly selection: GroupSelection;
  readonly shape: GroupShape;
  readonly size: GroupSize;
  readonly variant: GroupVariant;
}

export interface FixtureSection {
  readonly id: string;
  readonly layout: "grid" | "stack";
  readonly specimens: readonly ButtonGroupSpecimen[];
  readonly title: string;
}

export interface ButtonGroupSpecimen extends ButtonGroupProps {
  readonly pane: "compact" | "default" | "expanded" | "fluid";
}

export const pinnedStandardSmall = {
  betweenSpace: 12,
  betweenSpaceToken: "--md-button-group-small-between-space",
  containerHeight: 40,
  containerHeightToken: "--md-button-group-small-container-height",
} as const;

export const pinnedConnectedSmall = {
  betweenSpace: 2,
  betweenSpaceToken: "--md-connected-button-group-small-between-space",
  containerHeight: 40,
  containerHeightToken: "--md-connected-button-group-small-container-height",
  containerShapeReference: "md.sys.shape.corner-full",
  containerShapeToken: "--md-connected-button-group-small-container-shape",
  innerCorner: 8,
  innerCornerToken:
    "--md-connected-button-group-small-inner-corner-corner-size",
  pressedInnerCorner: 4,
  pressedInnerCornerToken:
    "--md-connected-button-group-small-pressed-inner-corner-corner-size",
  selectedInnerPercent: 50,
  selectedInnerPercentToken:
    "--md-connected-button-group-small-selected-inner-corner-corner-size-percent",
} as const;

export interface GroupSizeMetrics {
  readonly connectedBetweenSpace: number;
  readonly connectedInnerCorner: number;
  readonly connectedOuterSquare: number;
  readonly containerHeight: number;
  readonly standardBetweenSpace: number;
}

export const groupSizeMetrics = {
  large: {
    connectedBetweenSpace: 2,
    connectedInnerCorner: 16,
    connectedOuterSquare: 16,
    containerHeight: 96,
    standardBetweenSpace: 8,
  },
  medium: {
    connectedBetweenSpace: 2,
    connectedInnerCorner: 8,
    connectedOuterSquare: 8,
    containerHeight: 56,
    standardBetweenSpace: 8,
  },
  small: {
    connectedBetweenSpace: 2,
    connectedInnerCorner: 8,
    connectedOuterSquare: 8,
    containerHeight: 40,
    standardBetweenSpace: 12,
  },
  "x-large": {
    connectedBetweenSpace: 2,
    connectedInnerCorner: 20,
    connectedOuterSquare: 20,
    containerHeight: 136,
    standardBetweenSpace: 8,
  },
  "x-small": {
    connectedBetweenSpace: 2,
    connectedInnerCorner: 4,
    connectedOuterSquare: 4,
    containerHeight: 32,
    standardBetweenSpace: 18,
  },
} as const satisfies Record<GroupSize, GroupSizeMetrics>;

export const buttonItem = (
  id: string,
  label: string,
  icon?: IconName,
  variant?: ButtonVariant
): GroupItem => ({
  ...(icon === undefined ? {} : { icon }),
  id,
  kind: "button",
  label,
  ...(variant === undefined ? {} : { variant }),
});

export const iconItem = (
  id: string,
  accessibleName: string,
  icon: IconName,
  options: {
    readonly disabled?: boolean;
    readonly selected?: boolean;
    readonly variant?: IconButtonVariant;
  } = {}
): GroupItem => ({
  ...(options.disabled === true ? { disabled: true } : {}),
  ...(options.selected === true ? { selected: true } : {}),
  ...(options.variant === undefined ? {} : { variant: options.variant }),
  accessibleName,
  icon,
  id,
  kind: "icon",
});

const standardSizeItems: readonly GroupItem[] = [
  buttonItem("edit", "Edit", "edit"),
  buttonItem("share", "Share", "share"),
  buttonItem("save", "Save", "bookmark"),
];

const standardColorItems: readonly GroupItem[] = [
  buttonItem("edit", "Edit"),
  buttonItem("share", "Share"),
  buttonItem("save", "Save"),
];

const connectedSizeItems: readonly GroupItem[] = [
  buttonItem("files", "Files", "bookmark"),
  { ...buttonItem("shared", "Shared", "share"), selected: true },
  buttonItem("recent", "Recent", "edit"),
];

const connectedSelectionItems: readonly GroupItem[] = [
  buttonItem("files", "Files", "bookmark"),
  buttonItem("shared", "Shared", "share"),
  buttonItem("recent", "Recent", "edit"),
];

const standardSizesSection: FixtureSection = {
  id: "standard-sizes",
  layout: "grid",
  specimens: groupSizes.map((size) => ({
    id: `standard-size-${size}`,
    items: standardSizeItems,
    pane: "default",
    selection: "none",
    shape: "round",
    size,
    variant: "standard",
  })),
  title: "Standard button groups — sizes",
};

const standardLayoutsSection: FixtureSection = {
  id: "standard-layouts",
  layout: "grid",
  specimens: [
    {
      id: "standard-layout-label",
      items: [
        buttonItem("start", "Start"),
        buttonItem("directions", "Directions"),
        buttonItem("share", "Share"),
      ],
      pane: "default",
      selection: "none",
      shape: "round",
      size: "small",
      variant: "standard",
    },
    {
      id: "standard-layout-label-icon",
      items: [
        buttonItem("edit", "Edit", "edit"),
        { ...buttonItem("share", "Share", "share"), disabled: true },
        buttonItem("save", "Save", "bookmark"),
      ],
      pane: "default",
      selection: "none",
      shape: "round",
      size: "small",
      variant: "standard",
    },
    {
      id: "standard-layout-icons-small",
      items: [
        iconItem("mic", "Microphone", "mic"),
        iconItem("camera", "Camera", "videocam"),
        iconItem("bookmark", "Bookmark", "bookmark"),
      ],
      pane: "default",
      selection: "none",
      shape: "round",
      size: "x-small",
      variant: "standard",
    },
    {
      id: "standard-layout-icons-large",
      items: [
        iconItem("edit", "Edit", "edit", { variant: "tonal" }),
        iconItem("share", "Share", "share", { variant: "tonal" }),
        iconItem("delete", "Delete", "delete", { variant: "tonal" }),
      ],
      pane: "default",
      selection: "none",
      shape: "round",
      size: "large",
      variant: "standard",
    },
  ],
  title: "Standard button groups — common layouts",
};

const standardColorsSection: FixtureSection = {
  id: "standard-colors",
  layout: "grid",
  specimens: buttonVariants.map((variant) => ({
    id: `standard-color-${variant}`,
    items: standardColorItems.map((item) => ({ ...item, variant })),
    pane: "default",
    selection: "none",
    shape: "round",
    size: "small",
    variant: "standard",
  })),
  title: "Standard button groups — color styles",
};

const standardTogglesSection: FixtureSection = {
  id: "standard-toggles",
  layout: "grid",
  specimens: [
    {
      id: "standard-toggle-single",
      items: [
        iconItem("camera", "Camera", "videocam", {
          selected: true,
          variant: "filled",
        }),
        iconItem("mic", "Microphone", "mic", { variant: "filled" }),
        iconItem("bookmark", "Bookmark", "bookmark", { variant: "filled" }),
      ],
      pane: "default",
      selection: "single",
      shape: "round",
      size: "small",
      variant: "standard",
    },
    {
      id: "standard-toggle-multi",
      items: [
        iconItem("camera", "Camera", "videocam", {
          disabled: true,
          variant: "tonal",
        }),
        iconItem("mic", "Microphone", "mic", {
          selected: true,
          variant: "tonal",
        }),
        iconItem("bookmark", "Bookmark", "bookmark", {
          selected: true,
          variant: "tonal",
        }),
      ],
      pane: "default",
      selection: "multi",
      shape: "square",
      size: "small",
      variant: "standard",
    },
  ],
  title: "Standard button groups — toggle states",
};

const connectedSizesSection: FixtureSection = {
  id: "connected-sizes",
  layout: "grid",
  specimens: groupSizes.flatMap((size) =>
    groupShapes.map((shape) => ({
      id: `connected-size-${size}-${shape}`,
      items: connectedSizeItems,
      pane: "default",
      selection: "single",
      shape,
      size,
      variant: "connected",
    }))
  ),
  title: "Connected button groups — sizes and shapes",
};

const connectedSelectionSection: FixtureSection = {
  id: "connected-selection",
  layout: "grid",
  specimens: [
    {
      id: "connected-single",
      items: connectedSelectionItems.map((item) =>
        item.id === "shared" ? { ...item, selected: true } : item
      ),
      pane: "default",
      selection: "single",
      shape: "round",
      size: "small",
      variant: "connected",
    },
    {
      id: "connected-multi",
      items: connectedSelectionItems.map((item) =>
        item.id === "files" || item.id === "recent"
          ? { ...item, selected: true }
          : item
      ),
      pane: "default",
      selection: "multi",
      shape: "square",
      size: "small",
      variant: "connected",
    },
    {
      id: "connected-required",
      items: connectedSelectionItems.map((item) =>
        item.id === "files" ? { ...item, selected: true } : item
      ),
      pane: "default",
      selection: "required",
      shape: "round",
      size: "small",
      variant: "connected",
    },
  ],
  title: "Connected button groups — selection modes",
};

const connectedIconsSection: FixtureSection = {
  id: "connected-icons",
  layout: "grid",
  specimens: [
    {
      id: "connected-icons-small",
      items: [
        iconItem("camera", "Camera", "videocam", {
          selected: true,
          variant: "filled",
        }),
        iconItem("mic", "Microphone", "mic", { variant: "filled" }),
        iconItem("bookmark", "Bookmark", "bookmark", { variant: "filled" }),
      ],
      pane: "default",
      selection: "single",
      shape: "round",
      size: "small",
      variant: "connected",
    },
    {
      id: "connected-icons-x-small",
      items: [
        iconItem("play", "Play", "play", {
          selected: true,
          variant: "outlined",
        }),
        iconItem("pause", "Pause", "pause", { variant: "outlined" }),
        iconItem("delete", "Delete", "delete", { variant: "outlined" }),
      ],
      pane: "default",
      selection: "multi",
      shape: "square",
      size: "x-small",
      variant: "connected",
    },
  ],
  title: "Connected button groups — icon buttons",
};

const adaptiveSection: FixtureSection = {
  id: "adaptive",
  layout: "stack",
  specimens: [
    {
      id: "adaptive-standard-compact",
      items: [
        buttonItem("back", "Back"),
        buttonItem("next", "Next"),
        buttonItem("skip", "Skip"),
      ],
      pane: "compact",
      selection: "none",
      shape: "round",
      size: "x-small",
      variant: "standard",
    },
    {
      id: "adaptive-connected-compact",
      items: connectedSelectionItems.map((item) =>
        item.id === "files" ? { ...item, selected: true } : item
      ),
      pane: "compact",
      selection: "single",
      shape: "round",
      size: "small",
      variant: "connected",
    },
    {
      id: "adaptive-standard-expanded",
      items: [
        buttonItem("back", "Back"),
        buttonItem("next", "Next"),
        buttonItem("skip", "Skip"),
      ],
      pane: "expanded",
      selection: "none",
      shape: "round",
      size: "medium",
      variant: "standard",
    },
    {
      id: "adaptive-connected-expanded",
      items: connectedSelectionItems.map((item) =>
        item.id === "shared" ? { ...item, selected: true } : item
      ),
      pane: "expanded",
      selection: "single",
      shape: "round",
      size: "medium",
      variant: "connected",
    },
    {
      id: "adaptive-connected-fluid",
      items: connectedSelectionItems.map((item) =>
        item.id === "files" ? { ...item, selected: true } : item
      ),
      pane: "fluid",
      selection: "single",
      shape: "square",
      size: "small",
      variant: "connected",
    },
  ],
  title: "Adaptive button group arrangements",
};

export const fixtureSections: readonly FixtureSection[] = [
  standardSizesSection,
  standardLayoutsSection,
  standardColorsSection,
  standardTogglesSection,
  connectedSizesSection,
  connectedSelectionSection,
  connectedIconsSection,
  adaptiveSection,
];

export const allSpecimens: readonly ButtonGroupSpecimen[] =
  fixtureSections.flatMap((section) => section.specimens);

export const isToggleGroup = (group: ButtonGroupProps): boolean =>
  group.selection !== "none";

export const initialButtonTabIndex = (
  group: ButtonGroupProps,
  item: GroupItem,
  index: number
): number => {
  if (item.disabled === true) {
    return -1;
  }
  const firstEnabled = group.items.findIndex(
    (candidate) => candidate.disabled !== true
  );
  return index === firstEnabled ? 0 : -1;
};

export const resolvedItemVariant = (
  item: GroupItem,
  group: ButtonGroupProps
): ItemVariant => {
  if (item.variant !== undefined) {
    return item.variant;
  }
  if (item.kind === "icon") {
    return group.variant === "connected" ? "tonal" : "filled";
  }
  return group.variant === "connected" ? "tonal" : "filled";
};

export const itemPart = (item: GroupItem): "button" | "icon-button" =>
  item.kind === "icon" ? "icon-button" : "button";

export interface GroupHostAttributes {
  readonly [name: string]: string | undefined;
  readonly "data-group-id": string;
  readonly "data-selection": GroupSelection;
  readonly "data-shape": GroupShape;
  readonly "data-size": GroupSize;
  readonly "data-ui-m3e": "button-group";
  readonly "data-variant": GroupVariant;
}

export const groupHostAttributes = (
  group: ButtonGroupProps
): GroupHostAttributes => ({
  "data-group-id": group.id,
  "data-selection": group.selection,
  "data-shape": group.shape,
  "data-size": group.size,
  "data-ui-m3e": "button-group",
  "data-variant": group.variant,
});

export interface ItemAttributes {
  readonly [name: string]: string | undefined;
  readonly "aria-label"?: string;
  readonly "aria-pressed"?: "false" | "true";
  readonly "data-group-item": string;
  readonly "data-pressed"?: "";
  readonly "data-shape": GroupShape;
  readonly "data-size": GroupSize;
  readonly "data-toggle"?: "true";
  readonly "data-ui-m3e": "button" | "icon-button";
  readonly "data-variant": ItemVariant;
  readonly disabled?: "";
  readonly tabindex: "0" | "-1";
  readonly type: "button";
}

export const itemAttributes = (
  group: ButtonGroupProps,
  item: GroupItem,
  index: number
): ItemAttributes => {
  const toggle = isToggleGroup(group);
  return {
    ...(item.kind === "icon" && item.accessibleName !== undefined
      ? { "aria-label": item.accessibleName }
      : {}),
    ...(toggle
      ? { "aria-pressed": item.selected === true ? "true" : "false" }
      : {}),
    "data-group-item": item.id,
    ...(toggle && item.selected === true ? { "data-pressed": "" } : {}),
    "data-shape": group.shape,
    "data-size": group.size,
    ...(toggle ? { "data-toggle": "true" } : {}),
    "data-ui-m3e": itemPart(item),
    "data-variant": resolvedItemVariant(item, group),
    ...(item.disabled === true ? { disabled: "" } : {}),
    tabindex: initialButtonTabIndex(group, item, index) === 0 ? "0" : "-1",
    type: "button",
  };
};

export const itemAccessibleName = (item: GroupItem): string => {
  if (item.kind === "icon") {
    return item.accessibleName ?? "Icon button";
  }
  return item.label ?? "Button";
};
