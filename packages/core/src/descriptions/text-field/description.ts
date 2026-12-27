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

import { markerAttributeName } from "../../theme/brands.js";
import { componentPartAttributes } from "../adapter.js";
import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";

const variants = ["filled", "outlined"] as const;

const options: readonly [
  ComponentOption<"variant", (typeof variants)[number]>,
] = [{ default: "filled", name: "variant", values: variants }];

const parts = [
  {
    marker: "text-field",
    name: "root",
    root: true,
    source: "foundation-library",
  },
  { marker: "text-field-surface", name: "surface", source: "library" },
  { marker: "text-field-editor", name: "editor", source: "library" },
  { marker: "text-field-outline", name: "outline", source: "library" },
  { marker: "text-field-outline-gap", name: "outline-gap", source: "library" },
  { marker: "text-field-label", name: "label", source: "foundation-library" },
  {
    marker: "text-field-required-mark",
    name: "required-mark",
    source: "library",
  },
  { marker: "text-field-input", name: "input", source: "foundation-library" },
  { marker: "text-field-prefix", name: "prefix", source: "library" },
  { marker: "text-field-suffix", name: "suffix", source: "library" },
  {
    marker: "text-field-leading-icon",
    name: "leading-icon",
    source: "library",
  },
  {
    marker: "text-field-trailing-icon",
    name: "trailing-icon",
    source: "library",
  },
  { marker: "text-field-details", name: "details", source: "library" },
  {
    marker: "text-field-supporting-text",
    name: "supporting-text",
    source: "foundation-library",
  },
  {
    marker: "text-field-error-text",
    name: "error-text",
    source: "foundation-library",
  },
  { marker: "text-field-count", name: "count", source: "library" },
  {
    marker: "text-field-count-description",
    name: "count-description",
    source: "library",
  },
  {
    marker: "text-field-announcement",
    name: "announcement",
    source: "library",
  },
] as const;

const cases = [
  {
    name: "Filled",
    options: {},
    parts: {
      label: "Display name",
      "supporting-text": "Shown on your profile.",
    },
  },
  {
    name: "Outlined",
    options: { variant: "outlined" },
    parts: { label: "Email address", "error-text": "Enter an email address." },
  },
] as const;

interface TextFieldDescription extends ComponentDescription {
  readonly options: typeof options;
  readonly parts: typeof parts;
  readonly cases: typeof cases;
}

export const textFieldDescription: TextFieldDescription =
  defineComponentDescription({
    agent: [
      {
        description: "Set the text field's value.",
        name: "setValue",
        parameters: [{ name: "value", required: true, type: "string" }],
      },
    ],
    attributes: [
      {
        attribute: markerAttributeName("data-variant"),
        option: "variant",
        values: variants.map((variant) => ({
          attribute: variant,
          value: variant,
        })),
      },
    ],
    cases,
    forms: {
      compact: "text-field",
      expanded: "text-field",
      medium: "text-field",
    },
    name: "text-field",
    options,
    parts,
    rules: [],
    status: "preview",
  });

export type TextFieldOptions = AdapterOptionsFor<typeof textFieldDescription>;

export const textFieldRootAttributes = (
  appearance: TextFieldOptions
): ReturnType<typeof componentPartAttributes> =>
  componentPartAttributes(textFieldDescription, "root", appearance);

type OtherPart = Exclude<(typeof parts)[number]["name"], "root">;

export const textFieldPart = (
  name: OtherPart
): ReturnType<typeof componentPartAttributes> =>
  componentPartAttributes(textFieldDescription, name);
