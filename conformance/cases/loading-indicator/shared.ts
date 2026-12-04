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

import type { LoadingIndicatorProps } from "../../../packages/core/src/behaviors/loading-indicator/loading-indicator.js";

export const labels = {
  contained: "Preparing & checking files",
  determinate: 'Exporting a "preview"',
  uncontained: "Loading reports",
} as const;

export const examples: readonly LoadingIndicatorProps[] = [
  { label: labels.uncontained },
  { contained: true, label: labels.contained },
  { label: labels.determinate, value: 0.42 },
  { contained: true, label: "Uploading photos", value: 0.76 },
];

export const sizes = [24, 48, 120, 240] as const;

export const sizeLabel = (size: number, contained: boolean): string =>
  `${contained ? "Contained" : "Uncontained"} at ${size} pixels`;

export const placements = {
  action: { contained: true, label: "Scanning device" },
  tab: { label: "Refreshing library" },
  empty: { label: "Loading more articles" },
  overlay: { contained: true, label: "Refreshing articles" },
} as const satisfies Record<string, LoadingIndicatorProps>;
