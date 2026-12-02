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

import { reportThemeContrast } from "@ui-m3e-sdk/core/theme";
import type { Theme } from "@ui-m3e-sdk/core/theme";
import axe from "axe-core";

import { gateResult } from "./result.js";
import type { ReleaseGateResult } from "./result.js";

export const checkAccessibility = async (
  root: Document | Element = document
): Promise<ReleaseGateResult> => {
  try {
    const { violations } = await axe.run(root, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return gateResult(
      "accessibility",
      violations.flatMap(({ id, nodes }) =>
        nodes.map(({ target }) => `${id}: ${target.join(", ")}`)
      )
    );
  } catch (error) {
    return gateResult("accessibility", [
      error instanceof Error ? error.message : String(error),
    ]);
  }
};

export const checkThemeContrast = (theme: Theme): ReleaseGateResult =>
  gateResult(
    "theme-contrast",
    reportThemeContrast(theme).failures.map(
      ({ contrastLevel, scheme, pair, ratio, minimumRatio }) =>
        `${scheme}/${contrastLevel} ${pair.foreground} on ${pair.background}: ${ratio.toFixed(2)} < ${minimumRatio}`
    )
  );

export interface TouchTarget {
  readonly name: string;
  readonly control: Element;
  readonly area?: DOMRectReadOnly;
}

const minimumTargetSize = 48;
// Chromium can round half-pixel hit tests onto the adjacent control.
const targetOffsets = [1, 12, 24, 36, 47] as const;

const receivesTouch = (control: Element, hit: Element | null): boolean => {
  if (hit === null) {
    return false;
  }
  const label = hit.closest("label");
  return (
    control.contains(hit) ||
    (label instanceof HTMLLabelElement && label.control === control)
  );
};

export const checkTouchTargets = (
  targets: readonly TouchTarget[]
): ReleaseGateResult => {
  const failures: string[] = [];
  if (targets.length === 0) {
    failures.push("Provide at least one interactive control.");
  }
  for (const {
    name,
    control,
    area = control.getBoundingClientRect(),
  } of targets) {
    if (area.width < minimumTargetSize || area.height < minimumTargetSize) {
      failures.push(
        `${name}: ${area.width} × ${area.height} CSS px, expected at least 48 × 48.`
      );
      continue;
    }

    const left = area.left + (area.width - minimumTargetSize) / 2;
    const top = area.top + (area.height - minimumTargetSize) / 2;
    const { ownerDocument } = control;
    const blocked = targetOffsets.some((x) =>
      targetOffsets.some(
        (y) =>
          !receivesTouch(
            control,
            ownerDocument.elementFromPoint(left + x, top + y)
          )
      )
    );
    if (blocked) {
      failures.push(
        `${name}: the 48 × 48 CSS px center is clipped, obscured or does not receive input.`
      );
    }
  }
  return gateResult("touch-target", failures);
};
