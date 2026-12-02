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

export const fixtureFields = (
  ssrStates: boolean
): typeof fields | typeof ssrStateFields =>
  ssrStates ? ssrStateFields : fields;

export const authoredDescription = {
  id: "authored-state-note",
  text: "Use the name shown on your record.",
} as const;

const authoredReferenceFields = [
  {
    "aria-describedby": authoredDescription.id,
    defaultValue: "Taylor",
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
