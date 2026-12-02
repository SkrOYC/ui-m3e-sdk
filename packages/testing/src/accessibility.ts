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
const targetOffsets = [0.5, 12, 24, 36, 47.5] as const;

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
