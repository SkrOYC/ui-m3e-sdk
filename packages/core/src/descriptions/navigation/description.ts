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
import type { ComponentDescription, ComponentForms } from "../schema.js";

interface NavigationForms extends ComponentForms {
  readonly compact: "bar";
  readonly medium: "rail";
  readonly expanded: "expanded-rail";
}

const forms: NavigationForms = {
  compact: "bar",
  medium: "rail",
  expanded: "expanded-rail",
};

const options = [
  {
    name: "layout",
    default: "adaptive",
    values: ["adaptive", "rail", "expanded-rail"],
  },
  { name: "mediumForm", default: "rail", values: ["rail", "horizontal-bar"] },
  { name: "railWidth", default: "standard", values: ["standard", "narrow"] },
  { name: "indicatorWidth", default: "content", values: ["content", "full"] },
  { name: "railAlignment", default: "start", values: ["start", "center"] },
  { name: "barHeight", default: "standard", values: ["standard", "tall"] },
] as const;

const attributes = [
  {
    option: "layout",
    attribute: markerAttributeName("data-ui-m3e-layout"),
    values: options[0].values.map((value) => ({ value, attribute: value })),
  },
  {
    option: "mediumForm",
    attribute: markerAttributeName("data-ui-m3e-medium-form"),
    values: options[1].values.map((value) => ({ value, attribute: value })),
  },
  {
    option: "railWidth",
    attribute: markerAttributeName("data-ui-m3e-rail-width"),
    values: options[2].values.map((value) => ({ value, attribute: value })),
  },
  {
    option: "indicatorWidth",
    attribute: markerAttributeName("data-ui-m3e-indicator-width"),
    values: options[3].values.map((value) => ({ value, attribute: value })),
  },
  {
    option: "railAlignment",
    attribute: markerAttributeName("data-ui-m3e-rail-alignment"),
    values: options[4].values.map((value) => ({ value, attribute: value })),
  },
  {
    option: "barHeight",
    attribute: markerAttributeName("data-ui-m3e-bar-height"),
    values: options[5].values.map((value) => ({ value, attribute: value })),
  },
] as const;

const parts = [
  { marker: "navigation", name: "root", root: true, source: "library" },
  { marker: "navigation-item", name: "item", source: "library" },
  { marker: "navigation-indicator", name: "indicator", source: "library" },
  { marker: "navigation-icon", name: "icon", source: "library" },
  { marker: "navigation-label", name: "label", source: "library" },
  { marker: "navigation-active-icon", name: "active-icon", source: "library" },
  { marker: "navigation-badge", name: "badge", source: "library" },
  { marker: "navigation-header", name: "header", source: "library" },
  {
    marker: "navigation-secondary-label",
    name: "secondary-label",
    source: "library",
  },
  { marker: "navigation-modal", name: "modal", source: "library" },
] as const;

const agent = [
  {
    name: "setValue",
    description: "Select a visible destination.",
    parameters: [{ name: "value", required: true, type: "string" }],
  },
] as const;

interface NavigationDescription extends ComponentDescription {
  readonly agent: typeof agent;
  readonly forms: typeof forms;
  readonly options: typeof options;
  readonly parts: typeof parts;
}

export const navigationDescription: NavigationDescription =
  defineComponentDescription({
    agent,
    attributes,
    cases: [
      {
        name: "Primary destinations",
        options: {},
        parts: { label: "Home", icon: "home" },
      },
      {
        name: "Medium horizontal bar",
        options: { mediumForm: "horizontal-bar" },
      },
      { name: "Tall bar", options: { barHeight: "tall" } },
      { name: "Narrow rail", options: { layout: "rail", railWidth: "narrow" } },
      { name: "Expanded rail", options: { layout: "expanded-rail" } },
    ],
    forms,
    name: "navigation",
    options,
    parts,
    rules: [],
    status: "preview",
  });

export type NavigationAppearance = AdapterOptionsFor<NavigationDescription>;
