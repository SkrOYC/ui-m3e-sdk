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
import type { ComponentDescription, ComponentOption } from "../schema.js";

const options: readonly [
  ComponentOption<"form", "basic" | "alert" | "adaptive">,
] = [
  {
    default: "basic",
    name: "form",
    values: ["basic", "alert", "adaptive"],
    description:
      "Use an alert for urgent acknowledgment or confirmation. Adaptive tasks fill compact screens.",
  },
];
const parts = [
  { name: "root", marker: "dialog", source: "library", root: true },
  { name: "trigger", marker: "dialog-trigger", source: "foundation-library" },
  { name: "backdrop", marker: "dialog-backdrop", source: "foundation-library" },
  { name: "content", marker: "dialog-content", source: "foundation-library" },
  { name: "header", marker: "dialog-header", source: "library" },
  { name: "hero-icon", marker: "dialog-hero-icon", source: "library" },
  { name: "divider", marker: "dialog-divider", source: "library" },
  { name: "scroll-body", marker: "dialog-scroll-body", source: "library" },
  { name: "headline", marker: "dialog-headline", source: "foundation-library" },
  { name: "body", marker: "dialog-body", source: "foundation-library" },
  { name: "actions", marker: "dialog-actions", source: "library" },
  { name: "action", marker: "dialog-action", source: "foundation-library" },
] as const;

const agent = [
  {
    name: "setOpen",
    description: "Open or dismiss the dialog.",
    parameters: [{ name: "open", required: true, type: "boolean" }],
  },
  {
    name: "press",
    description: "Press the trigger or an action named in the dialog.",
    parameters: [{ name: "label", required: false, type: "string" }],
  },
] as const;

interface DialogDescription extends ComponentDescription {
  readonly parts: typeof parts;
  readonly options: typeof options;
  readonly agent: typeof agent;
}

export const dialogDescription: DialogDescription = defineComponentDescription({
  agent,
  attributes: [
    {
      attribute: markerAttributeName("data-form"),
      option: "form",
      values: [
        { attribute: "basic", value: "basic" },
        { attribute: "alert", value: "alert" },
        { attribute: "adaptive", value: "adaptive" },
      ],
    },
  ],
  cases: [
    { name: "Share project", options: {}, parts: { trigger: "Share project" } },
    {
      name: "Scrollable selection",
      options: { form: "basic" },
      parts: { trigger: "Choose a network", headline: "Available networks" },
    },
    {
      name: "Acknowledge connection error",
      options: { form: "alert" },
      parts: { trigger: "View status", headline: "Connection lost" },
    },
    {
      name: "Edit event",
      options: { form: "adaptive" },
      parts: { trigger: "Edit event", headline: "Edit event" },
    },
  ],
  forms: {
    compact: "basic, alert, or full-screen modal",
    medium: "basic, alert, or bounded task modal",
    expanded: "basic, alert, or bounded task modal",
  },
  name: "dialog",
  options,
  parts,
  rules: [],
  status: "preview",
});
