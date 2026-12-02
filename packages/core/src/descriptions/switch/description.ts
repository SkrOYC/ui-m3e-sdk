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

import { componentPartAttributes } from "../adapter.js";
import { optionAttribute } from "../button/options.js";
import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";

const iconStates = ["none", "selected", "unselected", "both"] as const;
const options: readonly [
  ComponentOption<"icons", (typeof iconStates)[number]>,
] = [{ default: "none", name: "icons", values: iconStates }] as const;
const parts = [
  { marker: "switch", name: "root", root: true, source: "foundation-library" },
  { marker: "switch-track", name: "track", source: "library" },
  { marker: "switch-thumb", name: "thumb", source: "foundation-library" },
  { marker: "switch-selected-icon", name: "selected-icon", source: "library" },
  {
    marker: "switch-unselected-icon",
    name: "unselected-icon",
    source: "library",
  },
] as const;

interface SwitchDescription extends ComponentDescription {
  readonly options: typeof options;
  readonly parts: typeof parts;
}

export const switchDescription: SwitchDescription = defineComponentDescription({
  agent: [
    { description: "Toggle the switch.", name: "toggle", parameters: [] },
    {
      description: "Set whether the switch is checked.",
      name: "setChecked",
      parameters: [{ name: "checked", required: true, type: "boolean" }],
    },
  ],
  attributes: [optionAttribute("icons", iconStates)],
  cases: [
    { name: "Without icons", options: {}, parts: { root: "Notifications" } },
    {
      name: "Selected icon",
      options: { icons: "selected" },
      parts: { root: "Location" },
    },
    {
      name: "Unselected icon",
      options: { icons: "unselected" },
      parts: { root: "Bluetooth" },
    },
    {
      name: "Both icons",
      options: { icons: "both" },
      parts: { root: "Wi-Fi" },
    },
  ],
  forms: { compact: "switch", expanded: "switch", medium: "switch" },
  name: "switch",
  options,
  parts,
  rules: [],
  status: "preview",
});

export type SwitchOptions = AdapterOptionsFor<typeof switchDescription>;

type PartAttributes = ReturnType<typeof componentPartAttributes>;

interface SwitchParts {
  readonly root: (options: SwitchOptions) => PartAttributes;
  readonly track: PartAttributes;
  readonly thumb: PartAttributes;
  readonly selectedIcon: PartAttributes;
  readonly unselectedIcon: PartAttributes;
}

export const switchParts: SwitchParts = {
  root: (settings) =>
    componentPartAttributes(switchDescription, "root", settings),
  track: componentPartAttributes(switchDescription, "track"),
  thumb: componentPartAttributes(switchDescription, "thumb"),
  selectedIcon: componentPartAttributes(switchDescription, "selected-icon"),
  unselectedIcon: componentPartAttributes(switchDescription, "unselected-icon"),
};
