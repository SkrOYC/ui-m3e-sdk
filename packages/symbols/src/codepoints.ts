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

import { outlinedCodePoints } from "./codepoints.generated.js";

const entries = outlinedCodePoints.matchAll(
  /(?<name>[a-z0-9_]+) (?<hex>[0-9a-f]+)/gu
);
const codePoints = new Map<string, number>();

for (const [, name, hex] of entries) {
  codePoints.set(name, Number.parseInt(hex, 16));
}

export const getCodePoint = (name: string): number | undefined =>
  codePoints.get(name);
