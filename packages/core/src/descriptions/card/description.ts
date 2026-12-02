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

import { optionAttribute, toggleValues } from "../button/options.js";
import { defineComponentDescription } from "../define.js";
import type { AdapterOptionsFor } from "../parity.js";
import type { ComponentDescription, ComponentOption } from "../schema.js";

const variants = ["elevated", "filled", "outlined"] as const;
const options: readonly [
  ComponentOption<"variant", (typeof variants)[number]>,
  ComponentOption<"clickable", boolean>,
] = [
  { default: "filled", name: "variant", values: variants },
  { default: false, name: "clickable", values: toggleValues },
] as const;
const parts = [
  { marker: "card", name: "root", root: true, source: "library" },
] as const;

interface CardDescription extends ComponentDescription {
  readonly options: typeof options;
  readonly parts: typeof parts;
}

export const cardDescription: CardDescription = defineComponentDescription({
  agent: [
    { description: "Activate the card.", name: "activate", parameters: [] },
  ],
  attributes: [
    optionAttribute("variant", variants),
    optionAttribute("clickable", toggleValues),
  ],
  cases: [
    {
      name: "Elevated",
      options: { variant: "elevated" },
      parts: { root: "Elevated card" },
    },
    {
      name: "Filled",
      options: { variant: "filled" },
      parts: { root: "Filled card" },
    },
    {
      name: "Outlined",
      options: { variant: "outlined" },
      parts: { root: "Outlined card" },
    },
    {
      name: "Clickable",
      options: { clickable: true },
      parts: { root: "Open details" },
    },
  ],
  forms: { compact: "card", expanded: "card", medium: "card" },
  name: "card",
  options,
  parts,
  rules: [],
  status: "preview",
});

export type CardOptions = AdapterOptionsFor<typeof cardDescription>;
