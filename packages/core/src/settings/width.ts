export type WidthRangeName = "compact" | "expanded" | "medium";

export interface WidthRange {
  readonly name: WidthRangeName;
  readonly minWidth: number;
}

// The named Width Ranges and their breakpoints are the width size classes of
// the pinned Material Reference (WindowSizeClass.kt at the pinned Compose
// Material3 commit): Compact from 0, Medium from 600, Expanded from 840. The
// reference measures density-independent pixels, which are CSS pixels on the
// web. Height size classes are out of scope: CAP-027 covers width only.
export const widthRanges: readonly WidthRange[] = [
  { minWidth: 0, name: "compact" },
  { minWidth: 600, name: "medium" },
  { minWidth: 840, name: "expanded" },
] as const;

export const widthRangeNames: readonly WidthRangeName[] = widthRanges.map(
  (range) => range.name
);

export const widthRangeForWidth = (
  width: number,
  supported: readonly WidthRangeName[] = widthRangeNames
): WidthRangeName => {
  if (!Number.isFinite(width) || width < 0) {
    throw new RangeError("width must not be negative");
  }

  if (supported.length === 0) {
    throw new TypeError("must support at least one width range");
  }

  let smallestSupported: WidthRangeName | undefined;

  for (const range of widthRanges.toReversed()) {
    if (!supported.includes(range.name)) {
      continue;
    }

    smallestSupported = range.name;

    if (width >= range.minWidth) {
      return range.name;
    }
  }

  // No breakpoint reached: the reference returns the smallest supported class,
  // which is compact unless the caller narrowed the supported set away from it.
  if (smallestSupported === undefined) {
    throw new TypeError("supported names must be width range names");
  }

  return smallestSupported;
};

export const widthRangeMediaFeature = (name: WidthRangeName): string => {
  const index = widthRanges.findIndex((range) => range.name === name);
  const range = widthRanges[index];
  const next = widthRanges[index + 1];

  if (range === undefined) {
    throw new TypeError(`unknown width range: ${name}`);
  }

  if (next === undefined) {
    return `(width >= ${range.minWidth}px)`;
  }

  if (range.minWidth === 0) {
    return `(width < ${next.minWidth}px)`;
  }

  return `(width >= ${range.minWidth}px) and (width < ${next.minWidth}px)`;
};
