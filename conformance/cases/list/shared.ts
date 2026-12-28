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

export const listVariants = ["standard", "segmented"] as const;
export type ListVariant = (typeof listVariants)[number];

export const listSelections = ["none", "single", "multi"] as const;
export type ListSelection = (typeof listSelections)[number];

export const listKinds = [
  "static",
  "select",
  "action",
  "multi-action",
] as const;
export type ListKind = (typeof listKinds)[number];

export const listControlKinds = ["checkbox", "radio", "switch"] as const;
export type ListControlKind = (typeof listControlKinds)[number];

export const listIconPaths = {
  bookmark: "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z",
  chevron: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  image:
    "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z",
  lock: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM12 17c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z",
  more: "M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z",
  play: "M8 5v14l11-7z",
  star: "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
} as const;
export type ListIconName = keyof typeof listIconPaths;

export interface ListIconPart {
  readonly icon: ListIconName;
  readonly kind: "icon";
}

export interface ListAvatarPart {
  readonly kind: "avatar";
  readonly text: string;
}

export interface ListImagePart {
  readonly kind: "image";
}

export interface ListControlPart {
  readonly kind: ListControlKind;
}

export type ListLeading =
  | ListIconPart
  | ListAvatarPart
  | ListImagePart
  | ListControlPart;

export interface ListTrailingIconPart {
  readonly directional?: boolean;
  readonly icon: ListIconName;
  readonly kind: "icon";
}

export interface ListTrailingControlPart {
  readonly kind: ListControlKind;
}

export type ListTrailing = ListTrailingIconPart | ListTrailingControlPart;

export interface ListActionSpec {
  readonly disabled?: boolean;
  readonly icon: ListIconName;
  readonly id: string;
  readonly label: string;
}

export interface ListItemSpec {
  readonly actions?: readonly ListActionSpec[];
  readonly disabled?: boolean;
  readonly dividerAfter?: boolean;
  readonly dragged?: boolean;
  readonly id: string;
  readonly label: string;
  readonly leading?: ListLeading;
  readonly lines: 1 | 2 | 3;
  readonly overline?: string;
  readonly selected?: boolean;
  readonly supporting?: string;
  readonly trailing?: ListTrailing;
  readonly trailingText?: string;
}

export interface ListSpecimen {
  readonly id: string;
  readonly items: readonly ListItemSpec[];
  readonly kind: ListKind;
  readonly label: string;
  readonly selection: ListSelection;
  readonly variant: ListVariant;
}

export interface ListSection {
  readonly id: string;
  readonly layout: "grid" | "stack";
  readonly specimens: readonly ListSpecimen[];
  readonly title: string;
}

export const pinnedList = {
  containerShape: 16,
  disabledOpacity: 0.38,
  dividerBottomSpace: 0,
  dividerLeadingSpace: 16,
  dividerTopSpace: 0,
  dividerTrailingSpace: 16,
  focusGap: 2,
  focusThickness: 3,
  itemBetweenSpace: 12,
  itemBottomSpace: 10,
  itemContainerElevation: 0,
  itemDraggedElevation: 8,
  itemExpressiveShape: 4,
  itemFocusedShape: 16,
  itemHoveredShape: 12,
  itemLeadingSpace: 16,
  itemPressedShape: 16,
  itemTopSpace: 10,
  itemTrailingSpace: 16,
  leadingAvatarSize: 40,
  leadingIconSize: 20,
  leadingImageShape: 8,
  leadingImageSize: 56,
  oneLineHeight: 56,
  segmentedGap: 2,
  selectedShape: 16,
  threeLineHeight: 88,
  trailingIconSize: 20,
  twoLineHeight: 72,
} as const;

export const pinnedListMotion = {
  effectsMs: 183.33,
  spatialMs: 408.33,
} as const;

export const pinnedStateLayerOpacity = {
  focus: 0.1,
  hover: 0.08,
  pressed: 0.1,
} as const;

export const listColorRoles = {
  avatarContainer: "primary-container",
  avatarLabel: "on-primary-container",
  disabled: "on-surface",
  disabledContainer: "on-surface",
  divider: "outline-variant",
  focus: "secondary",
  leadingIcon: "on-surface-variant",
  label: "on-surface",
  overline: "on-surface-variant",
  selectedContainer: "secondary-container",
  selectedLabel: "on-secondary-container",
  supporting: "on-surface-variant",
  surface: "surface",
  trailingIcon: "on-surface-variant",
  trailingText: "on-surface-variant",
} as const;

const sizesStandard: ListSpecimen = {
  id: "sizes-standard",
  items: [
    { id: "size-one", label: "One-line item", lines: 1 },
    {
      id: "size-two",
      label: "Two-line item",
      lines: 2,
      supporting: "Supporting text",
    },
    {
      id: "size-three",
      label: "Three-line item",
      lines: 3,
      overline: "Overline",
      supporting: "Supporting text",
    },
  ],
  kind: "static",
  label: "Standard list sizes",
  selection: "none",
  variant: "standard",
};

const sizesSegmented: ListSpecimen = {
  id: "sizes-segmented",
  items: [
    { id: "size-seg-one", label: "One-line segment", lines: 1 },
    {
      id: "size-seg-two",
      label: "Two-line segment",
      lines: 2,
      supporting: "Supporting text",
    },
    {
      id: "size-seg-three",
      label: "Three-line segment",
      lines: 3,
      overline: "Overline",
      supporting: "Supporting text",
    },
  ],
  kind: "static",
  label: "Segmented list sizes",
  selection: "none",
  variant: "segmented",
};

const slotsStandard: ListSpecimen = {
  id: "slots-standard",
  items: [
    {
      id: "slot-icon",
      label: "Leading icon",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
      trailingText: "100+",
    },
    {
      id: "slot-avatar",
      label: "Leading avatar",
      leading: { kind: "avatar", text: "A" },
      lines: 2,
      supporting: "Supporting text",
      trailing: { directional: true, icon: "chevron", kind: "icon" },
    },
    {
      id: "slot-image",
      label: "Leading image",
      leading: { kind: "image" },
      lines: 2,
      supporting: "Supporting text",
      trailingText: "May 8",
    },
    {
      id: "slot-switch",
      label: "Trailing switch",
      lines: 2,
      supporting: "Supporting text",
      trailing: { kind: "switch" },
    },
  ],
  kind: "static",
  label: "Standard list slots",
  selection: "none",
  variant: "standard",
};

const slotsSegmented: ListSpecimen = {
  id: "slots-segmented",
  items: [
    {
      id: "slot-seg-checkbox",
      label: "Leading checkbox",
      leading: { kind: "checkbox" },
      lines: 1,
      trailingText: "100+",
    },
    {
      id: "slot-seg-radio",
      label: "Leading radio",
      leading: { kind: "radio" },
      lines: 1,
      trailingText: "Daily",
    },
    {
      id: "slot-seg-avatar",
      label: "Avatar and status",
      leading: { kind: "avatar", text: "B" },
      lines: 2,
      supporting: "Available",
      trailing: { icon: "lock", kind: "icon" },
    },
    {
      id: "slot-seg-image",
      label: "Album thumbnail",
      leading: { kind: "image" },
      lines: 2,
      supporting: "12 tracks",
      trailingText: "2026",
    },
  ],
  kind: "static",
  label: "Segmented list slots",
  selection: "none",
  variant: "segmented",
};

const dividerSpecimen: ListSpecimen = {
  id: "slots-dividers",
  items: [
    {
      dividerAfter: true,
      id: "divider-first",
      label: "First section item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      id: "divider-second",
      label: "Second section item",
      lines: 2,
      supporting: "Supporting text",
    },
  ],
  kind: "static",
  label: "Standard list with divider",
  selection: "none",
  variant: "standard",
};

const singleStandard: ListSpecimen = {
  id: "single-standard",
  items: [
    {
      id: "single-std-standard",
      label: "Standard",
      leading: { kind: "radio" },
      lines: 2,
      selected: true,
      supporting: "5-7 business days",
      trailingText: "Free",
    },
    {
      id: "single-std-express",
      label: "Express",
      leading: { kind: "radio" },
      lines: 2,
      supporting: "1-2 business days",
      trailingText: "$12",
    },
    {
      disabled: true,
      id: "single-std-overnight",
      label: "Overnight",
      leading: { kind: "radio" },
      lines: 2,
      supporting: "Unavailable",
      trailingText: "--",
    },
    {
      id: "single-std-pickup",
      label: "Pickup",
      leading: { kind: "radio" },
      lines: 2,
      supporting: "Today",
      trailingText: "Free",
    },
  ],
  kind: "select",
  label: "Choose a shipping speed",
  selection: "single",
  variant: "standard",
};

const singleSegmented: ListSpecimen = {
  id: "single-segmented",
  items: [
    {
      id: "single-seg-focus",
      label: "Focus mix",
      lines: 1,
      selected: true,
      trailing: { kind: "radio" },
    },
    {
      id: "single-seg-morning",
      label: "Morning mix",
      lines: 1,
      trailing: { kind: "radio" },
    },
    {
      id: "single-seg-evening",
      label: "Evening mix",
      lines: 1,
      trailing: { kind: "radio" },
    },
    {
      disabled: true,
      id: "single-seg-offline",
      label: "Offline mix",
      lines: 1,
      trailing: { kind: "radio" },
    },
  ],
  kind: "select",
  label: "Choose a playlist",
  selection: "single",
  variant: "segmented",
};

const multiStandard: ListSpecimen = {
  id: "multi-standard",
  items: [
    {
      id: "multi-std-email",
      label: "Email",
      leading: { kind: "checkbox" },
      lines: 1,
      selected: true,
    },
    {
      id: "multi-std-sms",
      label: "SMS",
      leading: { kind: "checkbox" },
      lines: 1,
    },
    {
      id: "multi-std-push",
      label: "Push",
      leading: { kind: "checkbox" },
      lines: 1,
      selected: true,
    },
    {
      disabled: true,
      id: "multi-std-fax",
      label: "Fax",
      leading: { kind: "checkbox" },
      lines: 1,
    },
  ],
  kind: "select",
  label: "Select notifications",
  selection: "multi",
  variant: "standard",
};

const multiSegmented: ListSpecimen = {
  id: "multi-segmented",
  items: [
    {
      id: "multi-seg-work",
      label: "Work",
      lines: 1,
      selected: true,
      trailing: { kind: "checkbox" },
    },
    {
      id: "multi-seg-home",
      label: "Home",
      lines: 1,
      trailing: { kind: "checkbox" },
    },
    {
      id: "multi-seg-travel",
      label: "Travel",
      lines: 1,
      selected: true,
      trailing: { kind: "checkbox" },
    },
    {
      disabled: true,
      id: "multi-seg-archive",
      label: "Archive",
      lines: 1,
      trailing: { kind: "checkbox" },
    },
  ],
  kind: "select",
  label: "Select labels",
  selection: "multi",
  variant: "segmented",
};

const actionStandard: ListSpecimen = {
  id: "action-standard",
  items: [
    {
      id: "action-profile",
      label: "Profile",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Name, photo, and account",
    },
    {
      id: "action-privacy",
      label: "Privacy",
      leading: { icon: "lock", kind: "icon" },
      lines: 2,
      supporting: "Passwords and permissions",
    },
    {
      disabled: true,
      id: "action-archive",
      label: "Archive",
      leading: { icon: "bookmark", kind: "icon" },
      lines: 2,
      supporting: "Unavailable offline",
    },
    {
      id: "action-notifications",
      label: "Notifications",
      leading: { icon: "play", kind: "icon" },
      lines: 2,
      supporting: "Alerts and sounds",
    },
  ],
  kind: "action",
  label: "Open settings",
  selection: "none",
  variant: "standard",
};

const multiActionStandard: ListSpecimen = {
  id: "multi-action-standard",
  items: [
    {
      actions: [
        { icon: "bookmark", id: "bookmark", label: "Bookmark Golden hour" },
        { icon: "more", id: "more", label: "More actions for Golden hour" },
      ],
      id: "multi-action-golden",
      label: "Golden hour",
      leading: { icon: "play", kind: "icon" },
      lines: 2,
      supporting: "Jazz - 4:12",
    },
    {
      actions: [
        { icon: "bookmark", id: "bookmark", label: "Bookmark Night drive" },
        { icon: "more", id: "more", label: "More actions for Night drive" },
      ],
      id: "multi-action-night",
      label: "Night drive",
      leading: { icon: "play", kind: "icon" },
      lines: 2,
      supporting: "Synth - 5:03",
    },
  ],
  kind: "multi-action",
  label: "Track actions",
  selection: "none",
  variant: "standard",
};

const statesStandard: ListSpecimen = {
  id: "states-standard",
  items: [
    {
      id: "state-std-enabled",
      label: "Enabled item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      id: "state-std-selected",
      label: "Selected item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      selected: true,
      supporting: "Supporting text",
    },
    {
      disabled: true,
      id: "state-std-disabled",
      label: "Disabled item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      disabled: true,
      id: "state-std-disabled-selected",
      label: "Disabled selected item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      selected: true,
      supporting: "Supporting text",
    },
    {
      dragged: true,
      id: "state-std-dragged",
      label: "Dragged item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      dragged: true,
      id: "state-std-dragged-selected",
      label: "Dragged selected item",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      selected: true,
      supporting: "Supporting text",
    },
  ],
  kind: "select",
  label: "Standard list states",
  selection: "multi",
  variant: "standard",
};

const statesSegmented: ListSpecimen = {
  id: "states-segmented",
  items: [
    {
      id: "state-seg-enabled",
      label: "Enabled segment",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      id: "state-seg-selected",
      label: "Selected segment",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      selected: true,
      supporting: "Supporting text",
    },
    {
      disabled: true,
      id: "state-seg-disabled",
      label: "Disabled segment",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
    {
      disabled: true,
      id: "state-seg-disabled-selected",
      label: "Disabled selected segment",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      selected: true,
      supporting: "Supporting text",
    },
    {
      dragged: true,
      id: "state-seg-dragged",
      label: "Dragged segment",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Supporting text",
    },
  ],
  kind: "select",
  label: "Segmented list states",
  selection: "multi",
  variant: "segmented",
};

const motionStandard: ListSpecimen = {
  id: "motion-standard",
  items: [
    {
      id: "motion-std-selected",
      label: "Selected track",
      lines: 1,
      selected: true,
    },
    { id: "motion-std-unselected", label: "Unselected track", lines: 1 },
    {
      disabled: true,
      id: "motion-std-disabled",
      label: "Disabled track",
      lines: 1,
    },
  ],
  kind: "select",
  label: "Motion standard list",
  selection: "single",
  variant: "standard",
};

const motionSegmented: ListSpecimen = {
  id: "motion-segmented",
  items: [
    {
      id: "motion-seg-selected",
      label: "Selected segment",
      lines: 1,
      selected: true,
    },
    { id: "motion-seg-unselected", label: "Unselected segment", lines: 1 },
    {
      disabled: true,
      id: "motion-seg-disabled",
      label: "Disabled segment",
      lines: 1,
    },
  ],
  kind: "select",
  label: "Motion segmented list",
  selection: "single",
  variant: "segmented",
};

const repeatedStandardItems: readonly ListItemSpec[] = Array.from(
  { length: 10 },
  (_, index) => ({
    id: `repeat-std-${String(index + 1)}`,
    label: `Track ${String(index + 1)}`,
    leading: { icon: "play", kind: "icon" },
    lines: 2,
    supporting: `Artist - ${String(index + 1)}:00`,
    trailingText: `${String(index + 1)} min`,
  })
);

const repeatedSegmentedItems: readonly ListItemSpec[] = Array.from(
  { length: 10 },
  (_, index) => ({
    id: `repeat-seg-${String(index + 1)}`,
    label: `Station ${String(index + 1)}`,
    leading: { icon: "star", kind: "icon" },
    lines: 1,
    trailingText: "Live",
  })
);

const repeatedStandard: ListSpecimen = {
  id: "repeated-standard",
  items: repeatedStandardItems,
  kind: "action",
  label: "Repeated standard actions",
  selection: "none",
  variant: "standard",
};

const repeatedSegmented: ListSpecimen = {
  id: "repeated-segmented",
  items: repeatedSegmentedItems,
  kind: "action",
  label: "Repeated segmented actions",
  selection: "none",
  variant: "segmented",
};

export const compactAdaptive: ListSpecimen = {
  id: "adaptive-compact",
  items: [
    {
      id: "compact-tickets",
      label: "Pre-sale concert tickets",
      leading: { kind: "avatar", text: "A" },
      lines: 3,
      supporting:
        "I just saw there are a couple good seats left for Friday evening",
      trailingText: "May 8",
    },
    {
      id: "compact-garden",
      label: "Community garden volunteer orientation and potluck",
      leading: { icon: "star", kind: "icon" },
      lines: 3,
      supporting: "Bring a dish to share and gloves for planting",
    },
    {
      id: "compact-book",
      label: "Library book club",
      leading: { kind: "avatar", text: "B" },
      lines: 2,
      supporting: "Thursday at 7 pm",
      trailingText: "May 9",
    },
    {
      id: "compact-market",
      label: "Farmers market",
      leading: { icon: "star", kind: "icon" },
      lines: 2,
      supporting: "Saturday morning",
    },
  ],
  kind: "static",
  label: "Compact upcoming events",
  selection: "none",
  variant: "standard",
};

export const expandedAdaptiveLeft: ListSpecimen = {
  id: "adaptive-expanded-left",
  items: [
    {
      id: "expanded-left-1",
      label: "Festivals",
      leading: { kind: "avatar", text: "F" },
      lines: 2,
      supporting: "Food, music, and art",
      trailingText: "May 8",
    },
    {
      id: "expanded-left-2",
      label: "Arts",
      leading: { kind: "avatar", text: "A" },
      lines: 2,
      supporting: "Literature and games",
      trailingText: "May 7",
    },
    {
      id: "expanded-left-3",
      label: "Family and friends",
      leading: { kind: "avatar", text: "C" },
      lines: 2,
      supporting: "Reunions and gatherings",
      trailingText: "May 4",
    },
  ],
  kind: "static",
  label: "Expanded list column one",
  selection: "none",
  variant: "standard",
};

export const expandedAdaptiveRight: ListSpecimen = {
  id: "adaptive-expanded-right",
  items: [
    {
      id: "expanded-right-1",
      label: "Releases",
      leading: { kind: "avatar", text: "R" },
      lines: 2,
      supporting: "New music every Friday",
      trailingText: "May 2",
    },
    {
      id: "expanded-right-2",
      label: "Discover",
      leading: { kind: "avatar", text: "D" },
      lines: 2,
      supporting: "Curated playlists",
      trailingText: "May 1",
    },
    {
      id: "expanded-right-3",
      label: "Radio",
      leading: { kind: "avatar", text: "S" },
      lines: 2,
      supporting: "Stations and shows",
      trailingText: "April 30",
    },
  ],
  kind: "static",
  label: "Expanded list column two",
  selection: "none",
  variant: "standard",
};

export const fluidAdaptive: ListSpecimen = {
  id: "adaptive-fluid",
  items: [
    {
      id: "fluid-1",
      label: "Fluid reading list",
      leading: { icon: "bookmark", kind: "icon" },
      lines: 2,
      supporting:
        "A comfortable line length keeps long supporting text readable when the window grows wider",
      trailingText: "May 10",
    },
    {
      id: "fluid-2",
      label: "Second reading item",
      lines: 2,
      supporting: "Additional supporting copy for the fluid arrangement",
      trailingText: "May 11",
    },
  ],
  kind: "static",
  label: "Fluid reading list",
  selection: "none",
  variant: "segmented",
};

export const listSections: readonly ListSection[] = [
  {
    id: "sizes",
    layout: "stack",
    specimens: [sizesStandard, sizesSegmented],
    title: "List sizes and variants",
  },
  {
    id: "slots",
    layout: "stack",
    specimens: [slotsStandard, slotsSegmented, dividerSpecimen],
    title: "Leading and trailing content",
  },
  {
    id: "selection",
    layout: "stack",
    specimens: [
      singleStandard,
      singleSegmented,
      multiStandard,
      multiSegmented,
      actionStandard,
      multiActionStandard,
    ],
    title: "Selection and action lists",
  },
  {
    id: "states",
    layout: "stack",
    specimens: [statesStandard, statesSegmented],
    title: "List item states",
  },
  {
    id: "motion",
    layout: "stack",
    specimens: [motionStandard, motionSegmented],
    title: "List motion",
  },
  {
    id: "repeated",
    layout: "grid",
    specimens: [repeatedStandard, repeatedSegmented],
    title: "Repeated rows",
  },
];

export const allSpecimens: readonly ListSpecimen[] = [
  ...listSections.flatMap((section) => section.specimens),
  compactAdaptive,
  expandedAdaptiveLeft,
  expandedAdaptiveRight,
  fluidAdaptive,
];

export const allItems: readonly ListItemSpec[] = allSpecimens.flatMap(
  (specimen) => specimen.items
);

export const surfaceFor = (variant: ListVariant): string =>
  variant === "segmented" ? "lowest" : "surface";

export const interactiveKey = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  actionId?: string
): string => {
  if (actionId !== undefined) {
    return `${item.id}:${actionId}`;
  }
  return specimen.kind === "multi-action" ? `${item.id}:primary` : item.id;
};

export const initialTabStop = (specimen: ListSpecimen): string | undefined => {
  if (specimen.kind === "static") {
    return undefined;
  }
  if (specimen.kind === "select") {
    const selected = specimen.items.find(
      (item) => item.selected === true && item.disabled !== true
    );
    if (selected !== undefined) {
      return interactiveKey(specimen, selected);
    }
  }
  for (const item of specimen.items) {
    if (item.disabled === true) {
      continue;
    }
    if (specimen.kind === "multi-action") {
      return interactiveKey(specimen, item, "primary");
    }
    return interactiveKey(specimen, item);
  }
  return undefined;
};

export const listContainerAttributes = (
  specimen: ListSpecimen
): Record<string, string | undefined> => ({
  "aria-label": specimen.label,
  ...(specimen.selection === "multi" ? { "aria-multiselectable": "true" } : {}),
  "data-list-id": specimen.id,
  "data-list-kind": specimen.kind,
  "data-selection": specimen.selection,
  "data-ui-m3e": "list",
  "data-variant": specimen.variant,
  role: specimen.kind === "select" ? "listbox" : "list",
});

export const listItemBaseAttributes = (
  item: ListItemSpec
): Record<string, string | undefined> => ({
  ...(item.dragged === true ? { "data-dragged": "true" } : {}),
  "data-list-item-id": item.id,
  "data-list-lines": String(item.lines),
  "data-selected": item.selected === true ? "true" : "false",
  "data-ui-m3e": "list-item",
});

export const listRowAttributes = (
  item: ListItemSpec
): Record<string, string | undefined> => ({
  "data-list-row": item.id,
  role: "listitem",
});

export const selectOptionAttributes = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  tabStop: string | undefined
): Record<string, string | undefined> => ({
  ...listItemBaseAttributes(item),
  ...(item.disabled === true ? { disabled: "" } : {}),
  "aria-selected": item.selected === true ? "true" : "false",
  role: "option",
  tabindex:
    item.disabled === true || interactiveKey(specimen, item) !== tabStop
      ? "-1"
      : "0",
  type: "button",
});

export const actionButtonAttributes = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  tabStop: string | undefined
): Record<string, string | undefined> => ({
  ...listItemBaseAttributes(item),
  ...(item.disabled === true ? { disabled: "" } : {}),
  tabindex:
    item.disabled === true || interactiveKey(specimen, item) !== tabStop
      ? "-1"
      : "0",
  type: "button",
});

export const multiActionPrimaryAttributes = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  tabStop: string | undefined
): Record<string, string | undefined> => ({
  ...(item.disabled === true ? { disabled: "" } : {}),
  "data-ui-m3e": "list-item-primary",
  tabindex:
    item.disabled === true ||
    interactiveKey(specimen, item, "primary") !== tabStop
      ? "-1"
      : "0",
  type: "button",
});

export const multiActionButtonAttributes = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  action: ListActionSpec,
  tabStop: string | undefined
): Record<string, string | undefined> => ({
  ...(action.disabled === true || item.disabled === true
    ? { disabled: "" }
    : {}),
  "aria-label": action.label,
  "data-list-action-id": action.id,
  "data-ui-m3e": "list-action",
  tabindex:
    action.disabled === true ||
    item.disabled === true ||
    interactiveKey(specimen, item, action.id) !== tabStop
      ? "-1"
      : "0",
  type: "button",
});

export const listPartAttributes = {
  actions: { "data-ui-m3e": "list-actions" },
  content: { "data-ui-m3e": "list-content" },
  control: { "aria-hidden": "true", "data-ui-m3e": "list-selection-control" },
  divider: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-divider",
    role: "presentation",
  },
  label: { "data-ui-m3e": "list-label" },
  leading: { "data-ui-m3e": "list-leading" },
  leadingAvatar: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-leading-avatar",
  },
  leadingIcon: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-leading-icon",
  },
  leadingImage: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-leading-image",
  },
  overline: { "data-ui-m3e": "list-overline" },
  stateLayer: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-state-layer",
  },
  supporting: { "data-ui-m3e": "list-supporting" },
  trailing: { "data-ui-m3e": "list-trailing" },
  trailingIcon: {
    "aria-hidden": "true",
    "data-ui-m3e": "list-trailing-icon",
  },
  trailingText: { "data-ui-m3e": "list-trailing-text" },
} as const;
