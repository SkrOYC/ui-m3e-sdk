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

export const fields = [
  {
    defaultValue: "Ada",
    errorText: "Enter your display name.",
    id: "profile-display-name",
    label: "Display name",
    maxLength: 1200,
    name: "display-name",
    required: true,
    showCharacterCount: true,
    supportingText: "Shown on your profile.",
    type: "text",
    variant: "filled",
  },
  {
    defaultValue: "reader@example.test",
    errorText: "Enter a valid email address.",
    id: "profile-email",
    label: "Email address",
    maxLength: 1200,
    name: "email",
    required: true,
    showCharacterCount: true,
    supportingText: "Used for account messages.",
    type: "email",
    variant: "outlined",
  },
] as const;

const ssrStateFields = [
  {
    errorText: "Enter a state name.",
    id: "state-name",
    invalid: true,
    label: "State name",
    name: "state-name",
    required: true,
    supportingText: "Shown on your state record.",
    variant: "filled",
  },
  {
    defaultValue: "Draft",
    id: "optional-note",
    label: "Optional note",
    name: "optional-note",
    variant: "outlined",
  },
] as const;

export const authoredDescription = {
  id: "authored-state-note",
  text: "Use the name shown on your record.",
} as const;

const authoredReferenceFields = [
  {
    "aria-describedby": authoredDescription.id,
    defaultValue: "Taylor",
    id: "authored-note",
    label: "Authored note only",
    name: "authored-note",
    variant: "filled",
  },
  {
    "aria-describedby": authoredDescription.id,
    errorText: "Enter the registered name.",
    id: "authored-invalid",
    invalid: true,
    label: "Authored invalid name",
    name: "authored-invalid",
    required: true,
    variant: "outlined",
  },
  {
    id: "native-validation",
    label: "Native validation",
    name: "native-validation",
    required: true,
    variant: "filled",
  },
] as const;

export const frameworkFixtureFields = (ssrStates: boolean) =>
  ssrStates ? [...ssrStateFields, ...authoredReferenceFields] : fields;

const variants = ["filled", "outlined"] as const;
const states = [
  { name: "Empty" },
  { name: "Populated", defaultValue: "Ada Lovelace" },
  { name: "Invalid empty", invalid: true },
  { name: "Invalid populated", invalid: true, defaultValue: "Ada" },
  { name: "Disabled empty", disabled: true },
  { name: "Disabled populated", disabled: true, defaultValue: "Ada" },
  { name: "Read-only", readOnly: true, defaultValue: "Ada Lovelace" },
] as const;

export const stateMatrix = variants.flatMap((variant) =>
  states.map(({ name, ...state }) => ({
    ...state,
    errorText: "Enter your full name.",
    id: `${variant}-${name.toLowerCase().replaceAll(" ", "-")}`,
    label: `${name} ${variant}`,
    supportingText: "Use the name shown on your record.",
    variant,
  }))
);

export const fixedAreas = variants.map(
  (variant) =>
    ({
      defaultValue:
        "First line\nSecond line\nThird line\nFourth line\nFifth line",
      id: `${variant}-notes`,
      label: `Notes ${variant}`,
      maxLength: 300,
      name: `${variant}-notes`,
      rows: 3,
      showCharacterCount: true,
      type: "textarea",
      variant,
    }) as const
);

export const currencyField = {
  characterCountLabel: `Amount character count ${"long description ".repeat(50)}`,
  id: "amount",
  label: "Amount",
  maxLength: 20,
  name: "amount",
  prefix: "$",
  showCharacterCount: true,
  suffix: "USD",
  supportOnFocus: true,
  supportingText: "Enter a whole amount.",
  variant: "outlined",
} as const;

export const disabledAffixField = {
  defaultValue: "123",
  disabled: true,
  id: "disabled-amount",
  label: "Disabled amount",
  prefix: "$",
  suffix: "USD",
  variant: "filled",
} as const;

export const longFields = [
  {
    adjacentLabel: true,
    defaultValue: "A title",
    id: "adjacent-label",
    label: "Title shown on your profile",
    variant: "filled",
  },
  {
    defaultValue: "One long line ".repeat(25).trim(),
    id: "long-label",
    label:
      "A long outlined label for a field with a value that scrolls on a single line",
    variant: "outlined",
  },
] as const;
