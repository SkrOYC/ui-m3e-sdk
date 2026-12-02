import { gateResult } from "./result.js";
import type { ReleaseGateResult } from "./result.js";

interface StyleValue {
  readonly property: string;
  readonly value: string;
}

export const captureHostStyle = (
  element: Element,
  properties?: readonly string[]
): readonly StyleValue[] => {
  const style = getComputedStyle(element);
  return (properties ?? [...style]).map((property) => ({
    property,
    value: style.getPropertyValue(property),
  }));
};

export interface HostStyleCase {
  readonly name: string;
  readonly before: readonly StyleValue[];
  readonly after: readonly StyleValue[];
}

export const checkHostStyleIsolation = (
  cases: readonly HostStyleCase[]
): ReleaseGateResult => {
  if (cases.length === 0) {
    return gateResult("host-style-isolation", [
      "Provide at least one host element.",
    ]);
  }

  const failures: string[] = [];
  for (const { name, before, after } of cases) {
    const current = new Map(
      after.map(({ property, value }) => [property, value])
    );
    if (before.length === 0 || current.size !== before.length) {
      failures.push(
        `${name}: provide the same computed properties before and after adoption.`
      );
    }
    for (const { property, value } of before) {
      const next = current.get(property);
      if (next !== value) {
        failures.push(
          `${name}: ${property} changed from "${value}" to "${next ?? "(missing)"}".`
        );
      }
    }
  }
  return gateResult("host-style-isolation", failures);
};

export interface DirectionCase {
  readonly start: Element;
  readonly end: Element;
}

export const checkRtl = (
  pairs: readonly DirectionCase[]
): ReleaseGateResult => {
  if (pairs.length === 0) {
    return gateResult("rtl", ["Provide at least one inline start/end pair."]);
  }
  const failures: string[] = [];
  for (const { start, end } of pairs) {
    if (
      getComputedStyle(start).direction !== "rtl" ||
      getComputedStyle(end).direction !== "rtl"
    ) {
      failures.push(
        "The start and end elements must inherit right-to-left direction."
      );
    }
    const leading = start.getBoundingClientRect();
    const trailing = end.getBoundingClientRect();
    if (
      leading.width === 0 ||
      leading.height === 0 ||
      trailing.width === 0 ||
      trailing.height === 0 ||
      leading.left < trailing.right
    ) {
      failures.push(
        "The inline start element must be visible to the right of the inline end element."
      );
    }
  }
  return gateResult("rtl", failures);
};

export interface ReducedMotionCase {
  readonly root: Element;
  readonly activate: () => void | Promise<void>;
  readonly hasFeedback: () => boolean;
  readonly maximumFadeMs: number;
}

const keyframeMetadata = new Set([
  "offset",
  "computedOffset",
  "easing",
  "composite",
]);

export const checkReducedMotion = async ({
  root,
  activate,
  hasFeedback,
  maximumFadeMs,
}: ReducedMotionCase): Promise<ReleaseGateResult> => {
  const failures: string[] = [];
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return gateResult("reduced-motion", [
      "Enable the reduced motion preference before running the check.",
    ]);
  }

  await activate();
  for (const animation of root.getAnimations({ subtree: true })) {
    if (animation.playState === "finished" || animation.playState === "idle") {
      continue;
    }
    const { effect } = animation;
    if (!(effect instanceof KeyframeEffect)) {
      failures.push("An active animation has no inspectable keyframes.");
      continue;
    }
    const properties = new Set(
      effect
        .getKeyframes()
        .flatMap((frame) =>
          Object.keys(frame).filter(
            (property) => !keyframeMetadata.has(property)
          )
        )
    );
    const { endTime } = effect.getComputedTiming();
    if (
      properties.size !== 1 ||
      !properties.has("opacity") ||
      typeof endTime !== "number" ||
      endTime > maximumFadeMs
    ) {
      failures.push(
        `Expected an immediate change or a short opacity fade. Active properties: ${[...properties].join(", ")}.`
      );
    }
  }
  if (!hasFeedback()) {
    failures.push("The action did not produce the expected feedback.");
  }
  return gateResult("reduced-motion", failures);
};

export interface ForcedColorsCase {
  readonly control: Element;
  readonly name: string;
  readonly systemColors: readonly StyleValue[];
}

export const checkForcedColors = (
  cases: readonly ForcedColorsCase[]
): ReleaseGateResult => {
  if (!matchMedia("(forced-colors: active)").matches) {
    return gateResult("forced-colors", [
      "Enable the forced colors preference before running the check.",
    ]);
  }
  if (cases.length === 0) {
    return gateResult("forced-colors", ["Provide at least one control."]);
  }

  const failures: string[] = [];
  for (const { control, name, systemColors } of cases) {
    const style = getComputedStyle(control);
    const bounds = control.getBoundingClientRect();
    if (
      style.display === "none" ||
      style.visibility !== "visible" ||
      Number(style.opacity) === 0 ||
      bounds.width === 0 ||
      bounds.height === 0
    ) {
      failures.push(`${name} is hidden in forced colors mode.`);
    }
    if (systemColors.length === 0) {
      failures.push(`${name}: provide at least one expected system color.`);
      continue;
    }

    const probe = control.ownerDocument.createElement("span");
    probe.style.forcedColorAdjust = "none";
    control.ownerDocument.body.append(probe);
    try {
      for (const { property, value } of systemColors) {
        probe.style.removeProperty(property);
        probe.style.setProperty(property, value);
        const expected = getComputedStyle(probe).getPropertyValue(property);
        const actual = style.getPropertyValue(property);
        if (!probe.style.getPropertyValue(property) || actual !== expected) {
          failures.push(
            `${name}: expected ${property} to use ${value} (${expected}), got ${actual}.`
          );
        }
      }
    } finally {
      probe.remove();
    }
  }
  return gateResult("forced-colors", failures);
};
