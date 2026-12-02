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

import type { DialogOptions } from "../../../packages/core/src/descriptions/dialog/options.js";
import type { DialogAnatomyPart } from "../../../packages/web/src/dialog/server.js";

export const triggerLabel = "Share project";
export const headline = "Share Project Alpha";
export const body = "Anyone with a link can view Project Alpha.";
export const confirmation = "Make Project Alpha public";
export const parts: readonly DialogAnatomyPart[] = [
  { part: "headline", text: headline },
  { part: "body", text: body },
  {
    part: "actions",
    actions: [
      { label: "Cancel", value: "cancel" },
      { label: "Share", value: "share", "data-agent-confirm": confirmation },
    ],
  },
];

export type FixtureOptions = Pick<
  DialogOptions,
  "defaultOpen" | "onOpenChange"
> & {
  readonly omitBody?: boolean;
  readonly multipleBodies?: boolean;
  readonly omitHeadline?: boolean;
  readonly multipleHeadlines?: boolean;
  readonly directBody?: boolean;
};
