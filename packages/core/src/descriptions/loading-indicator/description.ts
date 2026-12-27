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
import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";

const options: readonly [ComponentOption<"contained", boolean>] = [
  { default: false, name: "contained", values: [false, true] },
];

const parts = [
  { marker: "loading-indicator", name: "root", root: true, source: "library" },
  { marker: "loading-indicator-shape", name: "shape", source: "library" },
] as const;

interface LoadingIndicatorDescription extends ComponentDescription {
  readonly options: typeof options;
  readonly parts: typeof parts;
}

export const loadingIndicatorDescription: LoadingIndicatorDescription =
  defineComponentDescription({
    agent: [],
    attributes: [
      {
        attribute: markerAttributeName("data-ui-m3e-contained"),
        option: "contained",
        values: [
          { attribute: "false", value: false },
          { attribute: "true", value: true },
        ],
      },
    ],
    cases: [
      { name: "Uncontained", options: { contained: false } },
      { name: "Contained", options: { contained: true } },
    ],
    forms: {
      compact: "loading-indicator",
      expanded: "loading-indicator",
      medium: "loading-indicator",
    },
    name: "loading-indicator",
    options,
    parts,
    rules: [],
    status: "preview",
  });

export type LoadingIndicatorOptions = AdapterOptionsFor<
  typeof loadingIndicatorDescription
>;

export const determinateFrameCount = 17;
