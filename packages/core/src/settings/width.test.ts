import {
  widthRangeForWidth,
  widthRangeMediaFeature,
  widthRangeNames,
  widthRanges,
} from "@ui-m3e-sdk/core/settings";
import { describe, expect, it } from "vitest";

describe("width range constants", () => {
  it("provides the named Width Ranges of the Material Reference", () => {
    expect(widthRanges).toStrictEqual([
      { minWidth: 0, name: "compact" },
      { minWidth: 600, name: "medium" },
      { minWidth: 840, name: "expanded" },
    ]);
    expect(widthRangeNames).toStrictEqual(["compact", "medium", "expanded"]);
  });
});

describe("width range resolution", () => {
  it("matches the reference breakpoints exactly", () => {
    const cases: readonly (readonly [number, string])[] = [
      [0, "compact"],
      [1, "compact"],
      [599, "compact"],
      [599.5, "compact"],
      [600, "medium"],
      [600.5, "medium"],
      [839, "medium"],
      [839.999, "medium"],
      [840, "expanded"],
      [840.5, "expanded"],
      [3840, "expanded"],
    ];

    for (const [width, range] of cases) {
      expect(widthRangeForWidth(width)).toBe(range);
    }
  });

  it("rejects negative and non-finite widths", () => {
    expect(() => widthRangeForWidth(-1)).toThrow(RangeError);
    expect(() => widthRangeForWidth(Number.NaN)).toThrow(RangeError);
    expect(() => widthRangeForWidth(Number.POSITIVE_INFINITY)).toThrow(
      RangeError
    );
  });

  it("rejects an empty supported set", () => {
    expect(() => widthRangeForWidth(700, [])).toThrow(TypeError);
  });

  it("follows the reference behavior for narrowed supported sets", () => {
    expect(widthRangeForWidth(900, ["medium", "compact"])).toBe("medium");
    expect(widthRangeForWidth(500, ["expanded"])).toBe("expanded");
    expect(widthRangeForWidth(900, ["expanded"])).toBe("expanded");
    expect(widthRangeForWidth(0, ["expanded", "medium"])).toBe("medium");
    expect(widthRangeForWidth(100, ["compact"])).toBe("compact");
  });
});

describe("width range media features", () => {
  it("produces range media features at the design values", () => {
    expect(widthRangeMediaFeature("compact")).toBe("(width < 600px)");
    expect(widthRangeMediaFeature("medium")).toBe(
      "(width >= 600px) and (width < 840px)"
    );
    expect(widthRangeMediaFeature("expanded")).toBe("(width >= 840px)");
  });

  it("never leaves a gap or overlap at the boundaries", () => {
    // Range syntax compares exactly, so fractional widths like 599.5px land
    // in compact and 839.5px in medium with no uncovered or double-covered width.
    expect(widthRangeMediaFeature("compact")).not.toContain("max-width");
    expect(widthRangeMediaFeature("expanded")).not.toContain("<");
  });
});
