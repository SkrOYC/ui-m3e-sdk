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

const parts = [
  { marker: "navigation", name: "root", root: true, source: "library" },
  { marker: "navigation-item", name: "item", source: "library" },
  { marker: "navigation-indicator", name: "indicator", source: "library" },
  { marker: "navigation-icon", name: "icon", source: "library" },
  { marker: "navigation-label", name: "label", source: "library" },
] as const;

const agent = [
  {
    name: "setValue",
    description: "Select a primary destination.",
    parameters: [{ name: "value", required: true, type: "string" }],
  },
] as const;

interface NavigationDescription extends ComponentDescription {
  readonly agent: typeof agent;
  readonly forms: typeof forms;
  readonly options: readonly [];
  readonly parts: typeof parts;
}

export const navigationDescription: NavigationDescription =
  defineComponentDescription({
    agent,
    attributes: [],
    cases: [
      {
        name: "Primary destinations",
        options: {},
        parts: { label: "Home", icon: "home" },
      },
    ],
    forms,
    name: "navigation",
    options: [],
    parts,
    rules: [],
    status: "preview",
  });
