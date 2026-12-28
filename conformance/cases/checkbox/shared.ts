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

export const checkboxStates = [
  "unchecked",
  "checked",
  "indeterminate",
] as const;
export type CheckboxState = (typeof checkboxStates)[number];

export type CheckboxGroupRole = "child" | "parent";

export interface CheckboxSpecimen {
  readonly disabled?: boolean;
  readonly error?: boolean;
  readonly id: string;
  readonly label: string;
  readonly name?: string;
  readonly required?: boolean;
  readonly state: CheckboxState;
  readonly value?: string;
}

export interface CheckboxGroupDefinition {
  readonly children: readonly CheckboxSpecimen[];
  readonly id: string;
  readonly legend: string;
  readonly parent: CheckboxSpecimen;
}

export const pinnedCheckbox = {
  containerShape: 2,
  containerSize: 18,
  disabledOpacity: 0.38,
  focusGap: 2,
  focusThickness: 3,
  iconSize: 18,
  selectedOutlineWidth: 0,
  stateLayerSize: 40,
  targetSize: 48,
  unselectedOutlineWidth: 2,
} as const;

export const pinnedCheckboxMotion = {
  checkedColorMs: 266.67,
  checkDrawMs: 487.5,
  stateLayerFadeMs: 183.33,
  uncheckColorMs: 183.33,
  uncheckDelayMs: 100,
} as const;

export const pinnedStateLayerOpacity = {
  focus: 0.1,
  hover: 0.08,
  pressed: 0.1,
} as const;

// Path coordinates reproduce Compose Material3 1.5.0 Checkbox.kt drawCheck on an 18-unit box.
export const checkboxIconPaths = {
  check: "M3.6 9L7.2 12.6L14.4 5.4",
  dash: "M3.6 9H14.4",
} as const;

export const checkboxColorRoles = {
  checkedContainer: "primary",
  checkedIcon: "on-primary",
  errorContainer: "error",
  errorIcon: "on-error",
  focus: "secondary",
  label: "on-surface",
  uncheckedOutline: "on-surface-variant",
  uncheckedInteractiveOutline: "on-surface",
} as const;

export const stateSpecimens: readonly CheckboxSpecimen[] = [
  { id: "state-unchecked", label: "SMS notifications", state: "unchecked" },
  { id: "state-checked", label: "Email notifications", state: "checked" },
  {
    id: "state-indeterminate",
    label: "All notifications",
    state: "indeterminate",
  },
  {
    disabled: true,
    id: "state-disabled-checked",
    label: "Legacy alerts",
    state: "checked",
  },
  {
    disabled: true,
    id: "state-disabled-unchecked",
    label: "Archived alerts",
    state: "unchecked",
  },
  {
    disabled: true,
    id: "state-disabled-indeterminate",
    label: "Partial digest",
    state: "indeterminate",
  },
  {
    error: true,
    id: "state-error-checked",
    label: "Invalid selection",
    state: "checked",
  },
  {
    error: true,
    id: "state-error-unchecked",
    label: "Missing choice",
    state: "unchecked",
  },
  {
    error: true,
    id: "state-error-indeterminate",
    label: "Incomplete selection",
    state: "indeterminate",
  },
];

export const motionSpecimens: readonly CheckboxSpecimen[] = [
  { id: "motion-toggle", label: "Animate selection", state: "unchecked" },
  { id: "motion-checked", label: "Animate selected", state: "checked" },
  {
    id: "motion-indeterminate",
    label: "Animate mixed",
    state: "indeterminate",
  },
];

export const groupDefinitions: readonly CheckboxGroupDefinition[] = [
  {
    children: [
      { id: "group-pickles", label: "Pickles", state: "checked" },
      { id: "group-tomato", label: "Tomato", state: "unchecked" },
      { id: "group-lettuce", label: "Lettuce", state: "unchecked" },
      { id: "group-cheese", label: "Cheese", state: "unchecked" },
    ],
    id: "meal",
    legend: "Meal options",
    parent: {
      id: "group-all-extras",
      label: "All extras",
      state: "indeterminate",
    },
  },
  {
    children: [
      { id: "group-dark-mode", label: "Dark mode", state: "checked" },
      { id: "group-large-text", label: "Large text mode", state: "checked" },
    ],
    id: "appearance",
    legend: "Appearance",
    parent: {
      id: "group-all-appearance",
      label: "All appearance options",
      state: "checked",
    },
  },
];

export const formId = "checkbox-form";
export const formOutputId = "checkbox-result";

export const formFields: readonly CheckboxSpecimen[] = [
  {
    id: "form-newsletter",
    label: "Weekly newsletter",
    name: "newsletter",
    state: "checked",
    value: "weekly",
  },
  {
    id: "form-terms",
    label: "Accept terms",
    name: "terms",
    required: true,
    state: "unchecked",
    value: "accepted",
  },
  {
    id: "form-updates",
    label: "Product updates",
    name: "updates",
    state: "indeterminate",
    value: "all",
  },
  {
    disabled: true,
    id: "form-legacy",
    label: "Legacy digest",
    name: "legacy",
    state: "checked",
    value: "ignored",
  },
];

export const compactSpecimens: readonly CheckboxSpecimen[] = [
  {
    id: "compact-long",
    label:
      "Send me product announcements, release notes, and occasional research invitations by email",
    state: "checked",
  },
  {
    id: "compact-terms",
    label: "I agree to the terms of service",
    state: "unchecked",
  },
];

export const expandedSpecimens: readonly CheckboxSpecimen[] = [
  { id: "expanded-jazz", label: "Jazz", state: "checked" },
  { id: "expanded-rock", label: "Rock", state: "unchecked" },
  { id: "expanded-classical", label: "Classical", state: "checked" },
];

export const densityLevels = ["0", "-1", "-2", "-3"] as const;

export const densitySpecimen = (level: string): CheckboxSpecimen => ({
  id: `density-${level}`,
  label: `Density ${level}`,
  state: "unchecked",
});

export const allSpecimens: readonly CheckboxSpecimen[] = [
  ...stateSpecimens,
  ...motionSpecimens,
  ...groupDefinitions.flatMap((group) => [group.parent, ...group.children]),
  ...formFields,
  ...compactSpecimens,
  ...expandedSpecimens,
  ...densityLevels.map(densitySpecimen),
];

export interface CheckboxFieldAttributes {
  readonly [name: string]: string | undefined;
  readonly "data-checkbox-child"?: "";
  readonly "data-checkbox-id": string;
  readonly "data-checkbox-parent"?: "";
  readonly "data-checkbox-state": CheckboxState;
  readonly "data-ui-m3e": "checkbox-field";
}

export const checkboxFieldAttributes = (
  specimen: CheckboxSpecimen,
  groupRole?: CheckboxGroupRole
): CheckboxFieldAttributes => ({
  ...(groupRole === "child" ? { "data-checkbox-child": "" } : {}),
  ...(groupRole === "parent" ? { "data-checkbox-parent": "" } : {}),
  "data-checkbox-id": specimen.id,
  "data-checkbox-state": specimen.state,
  "data-ui-m3e": "checkbox-field",
});

export interface CheckboxInputAttributes {
  readonly [name: string]: string | undefined;
  readonly "aria-invalid"?: "true";
  readonly checked?: "";
  readonly "data-indeterminate"?: "";
  readonly "data-ui-m3e": "checkbox-input";
  readonly disabled?: "";
  readonly name?: string;
  readonly required?: "";
  readonly type: "checkbox";
  readonly value?: string;
}

export const checkboxInputAttributes = (
  specimen: CheckboxSpecimen
): CheckboxInputAttributes => ({
  ...(specimen.error === true ? { "aria-invalid": "true" } : {}),
  ...(specimen.state === "checked" ? { checked: "" } : {}),
  ...(specimen.state === "indeterminate" ? { "data-indeterminate": "" } : {}),
  ...(specimen.disabled === true ? { disabled: "" } : {}),
  "data-ui-m3e": "checkbox-input",
  ...(specimen.name === undefined ? {} : { name: specimen.name }),
  ...(specimen.required === true ? { required: "" } : {}),
  type: "checkbox",
  ...(specimen.value === undefined ? {} : { value: specimen.value }),
});

export const checkboxControlAttributes = {
  "data-ui-m3e": "checkbox-control",
} as const;

export const checkboxStateLayerAttributes = {
  "aria-hidden": "true",
  "data-ui-m3e": "checkbox-state-layer",
} as const;

export const checkboxContainerAttributes = {
  "aria-hidden": "true",
  "data-ui-m3e": "checkbox-container",
} as const;

export const checkboxIconAttributes = {
  "aria-hidden": "true",
  "data-ui-m3e": "checkbox-icon",
  focusable: "false",
  viewBox: "0 0 18 18",
} as const;

export const checkboxLabelAttributes = {
  "data-ui-m3e": "checkbox-label",
} as const;

export const checkboxGroupAttributes = (id: string) =>
  ({
    "data-checkbox-group": id,
    "data-ui-m3e": "checkbox-group",
  }) as const;
