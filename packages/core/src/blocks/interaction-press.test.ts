// oxlint-disable vitest/max-expects, eslint/class-methods-use-this
import {
  bindPress,
  elevationLevels,
  interactionFeedback,
  pressAttribute,
  resolveElevation,
  resolveRippleOrigin,
} from "@ui-m3e-sdk/core/blocks";
import type { RippleOrigin } from "@ui-m3e-sdk/core/blocks";
import { describe, expect, it, vi } from "vitest";

class FakeTarget {
  public readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, (event: never) => void>();

  public setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  public removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  public addEventListener(
    type: string,
    listener: (event: never) => void
  ): void {
    this.listeners.set(type, listener);
  }

  public removeEventListener(type: string): void {
    this.listeners.delete(type);
  }

  public dispatch(type: string, event: object): void {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    this.listeners.get(type)?.(event as never);
  }

  public getBoundingClientRect(): {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } {
    return { height: 40, width: 100, x: 10, y: 20 };
  }
}

describe("press building block", () => {
  it("scripts pointer and keyboard pressed state through the canonical attribute", () => {
    const target = new FakeTarget();
    const motion = { setPressed: vi.fn<(pressed: boolean) => void>() };
    const changes: boolean[] = [];
    const binding = bindPress(target, {
      motion,
      onPressChange: (pressed) => {
        changes.push(pressed);
      },
    });

    target.dispatch("pointerdown", { button: 0, clientX: 35, clientY: 30 });
    expect(target.attributes.get(pressAttribute)).toBe("");
    expect(binding.pressed()).toBeTruthy();
    target.dispatch("pointerup", {});
    expect(target.attributes.has(pressAttribute)).toBeFalsy();

    target.dispatch("keydown", { key: "Enter" });
    expect(target.attributes.has(pressAttribute)).toBeTruthy();
    target.dispatch("keydown", { key: "Enter", repeat: true });
    target.dispatch("keyup", { key: "Enter" });
    expect(target.attributes.has(pressAttribute)).toBeFalsy();
    expect(changes).toStrictEqual([true, false, true, false]);
    expect(motion.setPressed).toHaveBeenCalledTimes(4);
    binding.unbind();
  });

  it("keeps only earliest overlapping input active until both end", () => {
    const target = new FakeTarget();
    const binding = bindPress(target);

    target.dispatch("keydown", { key: " " });
    target.dispatch("pointerdown", { button: 0 });
    target.dispatch("keyup", { key: " " });
    expect(target.attributes.has(pressAttribute)).toBeTruthy();
    target.dispatch("pointerup", {});
    expect(target.attributes.has(pressAttribute)).toBeFalsy();
    binding.unbind();
  });

  it("notifies press changes only when the pressed state flips", () => {
    const target = new FakeTarget();
    const motion = { setPressed: vi.fn<(pressed: boolean) => void>() };
    const changes: boolean[] = [];
    const binding = bindPress(target, {
      motion,
      onPressChange: (pressed) => {
        changes.push(pressed);
      },
    });

    target.dispatch("keydown", { key: "Enter" });
    target.dispatch("keydown", { key: " " });
    target.dispatch("pointerdown", { button: 0 });
    expect(changes).toStrictEqual([true]);
    target.dispatch("keyup", { key: "Enter" });
    target.dispatch("keyup", { key: " " });
    expect(changes).toStrictEqual([true]);
    binding.release();
    expect(changes).toStrictEqual([true]);
    target.dispatch("pointerup", {});
    expect(changes).toStrictEqual([true, false]);
    binding.release();
    expect(changes).toStrictEqual([true, false]);
    expect(motion.setPressed).toHaveBeenCalledTimes(2);
    binding.unbind();
    expect(changes).toStrictEqual([true, false]);
  });

  it("cancels a pointer press when the pointer leaves without releasing inside", () => {
    const target = new FakeTarget();
    const changes: boolean[] = [];
    const binding = bindPress(target, {
      onPressChange: (pressed) => {
        changes.push(pressed);
      },
    });

    target.dispatch("pointerdown", { button: 0 });
    expect(target.attributes.has(pressAttribute)).toBeTruthy();
    expect(binding.pressed()).toBeTruthy();

    // The release happens outside the target, so no pointerup ever reaches
    // it; without the leave handling the press would stick.
    target.dispatch("pointerleave", {});
    expect(target.attributes.has(pressAttribute)).toBeFalsy();
    expect(binding.pressed()).toBeFalsy();
    expect(changes).toStrictEqual([true, false]);

    // A later unrelated pointerup, inside or outside, must not corrupt state.
    target.dispatch("pointerup", {});
    expect(changes).toStrictEqual([true, false]);
    binding.unbind();
  });

  it("ends only the pointer that owns an active press", () => {
    const target = new FakeTarget();
    const binding = bindPress(target);

    target.dispatch("pointerdown", { button: 0, pointerId: 2 });
    target.dispatch("pointerleave", { pointerId: 1 });
    target.dispatch("pointerup", { pointerId: 1 });
    target.dispatch("pointercancel", { pointerId: 1 });
    expect(binding.pressed()).toBeTruthy();

    target.dispatch("pointerdown", { button: 0, pointerId: 1 });
    target.dispatch("pointerup", { pointerId: 2 });
    expect(binding.pressed()).toBeTruthy();

    target.dispatch("pointerleave", { pointerId: 1 });
    expect(binding.pressed()).toBeFalsy();

    target.dispatch("pointerdown", { button: 0, pointerId: 2 });
    expect(binding.pressed()).toBeTruthy();
    target.dispatch("pointerup", { pointerId: 2 });
    expect(binding.pressed()).toBeFalsy();
    binding.unbind();
  });

  it("keeps a keyboard press when the pointer leaves", () => {
    const target = new FakeTarget();
    const binding = bindPress(target);

    target.dispatch("keydown", { key: "Enter" });
    target.dispatch("pointerleave", {});
    expect(target.attributes.has(pressAttribute)).toBeTruthy();
    expect(binding.pressed()).toBeTruthy();

    target.dispatch("keyup", { key: "Enter" });
    expect(target.attributes.has(pressAttribute)).toBeFalsy();
    binding.unbind();
  });

  it("ignores a pointer leave while no pointer press is active", () => {
    const target = new FakeTarget();
    const changes: boolean[] = [];
    const binding = bindPress(target, {
      onPressChange: (pressed) => {
        changes.push(pressed);
      },
    });

    target.dispatch("pointerleave", {});
    expect(binding.pressed()).toBeFalsy();
    expect(changes).toStrictEqual([]);
    binding.unbind();
  });

  it("observes exact pointer-origin fractions and keyboard center origin", () => {
    const target = new FakeTarget();
    const origins: RippleOrigin[] = [];
    const binding = bindPress(target, {
      onRippleOrigin: (origin) => {
        origins.push(origin);
      },
    });

    target.dispatch("pointerdown", { button: 0, clientX: 35, clientY: 30 });
    target.dispatch("pointerup", {});
    target.dispatch("keydown", { key: "Enter" });

    expect(origins[0]).toStrictEqual({
      inputType: "pointer",
      x: 25,
      xFraction: 0.25,
      y: 10,
      yFraction: 0.25,
    });
    expect(origins[1]).toStrictEqual({
      inputType: "keyboard",
      x: 50,
      xFraction: 0.5,
      y: 20,
      yFraction: 0.5,
    });
    binding.unbind();
  });

  it("maps degenerate bounds programmatically to the center", () => {
    expect(
      resolveRippleOrigin(
        { inputType: "programmatic" },
        { height: 0, width: 0, x: 4, y: 5 }
      )
    ).toStrictEqual({
      inputType: "programmatic",
      x: 0,
      xFraction: 0.5,
      y: 0,
      yFraction: 0.5,
    });
  });
});

describe("elevation and focus indication contracts", () => {
  it("exposes the exact pinned elevation scale", () => {
    expect(elevationLevels).toStrictEqual({
      level0: 0,
      level1: 1,
      level2: 3,
      level3: 6,
      level4: 8,
      level5: 12,
    });
  });

  it("resolves state-layer opacity, elevation, and secondary focus indication", () => {
    expect(interactionFeedback({ pressed: true }).stateLayerOpacity).toBe(0.1);
    expect(interactionFeedback({ hovered: true }).stateLayerOpacity).toBe(0.08);
    expect(interactionFeedback({ focused: true })).toStrictEqual({
      focusIndication: {
        color: "var(--md-sys-color-secondary)",
        stateLayerOpacity: 0.1,
        visible: true,
      },
      state: "focused",
      stateLayerOpacity: 0.1,
    });
    expect(
      resolveElevation(
        {
          dragged: "level4",
          focused: "level2",
          hovered: "level2",
          pressed: "level1",
          rest: "level0",
        },
        { pressed: true }
      )
    ).toBe("level1");
  });

  it("keeps the focus indication visible while a focused control is pressed", () => {
    const feedback = interactionFeedback({ focused: true, pressed: true });

    expect(feedback.state).toBe("pressed");
    expect(feedback.stateLayerOpacity).toBe(0.1);
    expect(feedback.focusIndication).toStrictEqual({
      color: "var(--md-sys-color-secondary)",
      stateLayerOpacity: 0.1,
      visible: true,
    });
    expect(
      interactionFeedback({ focused: true, dragged: true }).focusIndication
        .visible
    ).toBeTruthy();
    expect(
      interactionFeedback({ pressed: true }).focusIndication.visible
    ).toBeFalsy();
  });
});
