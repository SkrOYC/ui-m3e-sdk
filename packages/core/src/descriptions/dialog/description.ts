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

import { defineComponentDescription } from "../define.js";
import type { ComponentDescription } from "../schema.js";

const parts = [
  { name: "root", marker: "dialog", source: "library", root: true },
  { name: "trigger", marker: "dialog-trigger", source: "foundation-library" },
  { name: "backdrop", marker: "dialog-backdrop", source: "foundation-library" },
  { name: "content", marker: "dialog-content", source: "foundation-library" },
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
  readonly options: readonly [];
  readonly agent: typeof agent;
}

export const dialogDescription: DialogDescription = defineComponentDescription({
  agent,
  attributes: [],
  cases: [
    { name: "Share project", options: {}, parts: { trigger: "Share project" } },
  ],
  forms: { compact: "modal", medium: "modal", expanded: "modal" },
  name: "dialog",
  options: [],
  parts,
  rules: [],
  status: "preview",
});
