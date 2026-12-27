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
import type { ComponentDescription } from "../schema.js";

const parts = [
  { name: "root", marker: "menu", source: "library", root: true },
  { name: "trigger", marker: "menu-trigger", source: "foundation-library" },
  {
    name: "context-trigger",
    marker: "menu-context-trigger",
    source: "foundation-library",
  },
  { name: "content", marker: "menu-content", source: "foundation-library" },
  { name: "submenu", marker: "menu-submenu", source: "library" },
  {
    name: "submenu-trigger",
    marker: "menu-submenu-trigger",
    source: "foundation-library",
  },
  { name: "item", marker: "menu-item", source: "foundation-library" },
  { name: "group", marker: "menu-group", source: "foundation-library" },
  { name: "divider", marker: "menu-divider", source: "foundation-library" },
  { name: "label", marker: "menu-label", source: "library" },
  { name: "text", marker: "menu-text", source: "library" },
  { name: "group-label", marker: "menu-group-label", source: "library" },
  {
    name: "supporting-text",
    marker: "menu-supporting-text",
    source: "library",
  },
  { name: "trailing-text", marker: "menu-trailing-text", source: "library" },
  { name: "badge", marker: "menu-badge", source: "library" },
  { name: "checkmark", marker: "menu-checkmark", source: "library" },
  { name: "leading-icon", marker: "menu-leading-icon", source: "library" },
  { name: "trailing-icon", marker: "menu-trailing-icon", source: "library" },
] as const;

const options = [
  { name: "variant", default: "standard", values: ["standard", "vibrant"] },
  { name: "motion", default: "animated", values: ["animated", "instant"] },
  { name: "invoker", default: "button", values: ["button", "context"] },
] as const;

const agent = [
  {
    name: "setOpen",
    description: "Open or dismiss the menu.",
    parameters: [{ name: "open", required: true, type: "boolean" }],
  },
  {
    name: "press",
    description: "Press the trigger or an action named in the menu.",
    parameters: [{ name: "label", required: false, type: "string" }],
  },
] as const;

interface MenuDescription extends ComponentDescription {
  readonly parts: typeof parts;
  readonly options: typeof options;
  readonly agent: typeof agent;
}

export const menuDescription: MenuDescription = defineComponentDescription({
  agent,
  attributes: options.map(({ name, values }) => ({
    attribute: markerAttributeName(`data-${name}`),
    option: name,
    values: values.map((value) => ({ attribute: value, value })),
  })),
  cases: [
    { name: "File actions", options: {}, parts: { trigger: "File actions" } },
    {
      name: "Vibrant file actions",
      options: { variant: "vibrant" },
      parts: { trigger: "File actions" },
    },
  ],
  forms: { compact: "anchored", medium: "anchored", expanded: "anchored" },
  name: "menu",
  options,
  parts,
  rules: [],
  status: "preview",
});
