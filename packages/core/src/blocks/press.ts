import { uiM3eAttributePrefix } from "../diagnostics/prefix.js";
import { createVelocitySpring, motionSprings } from "./spring.js";
import type {
  SpringParameters,
  VelocitySpring,
  VelocitySpringSnapshot,
} from "./spring.js";

// oxlint-disable-next-line typescript/no-inferrable-types
export const pressAttribute: "data-ui-m3e-pressed" = `${uiM3eAttributePrefix}-pressed`;

export interface RippleBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RippleInput {
  readonly clientX?: number;
  readonly clientY?: number;
  readonly inputType?: "keyboard" | "pointer" | "programmatic";
}

export interface RippleOrigin {
  readonly inputType: "keyboard" | "pointer" | "programmatic";
  readonly x: number;
  readonly y: number;
  readonly xFraction: number;
  readonly yFraction: number;
}

export const resolveRippleOrigin = (
  input: RippleInput,
  bounds: RippleBounds
): RippleOrigin => {
  const inputType = input.inputType ?? "programmatic";
  const hasPointer =
    inputType === "pointer" &&
    Number.isFinite(input.clientX) &&
    Number.isFinite(input.clientY);
  const x = hasPointer ? (input.clientX ?? 0) - bounds.x : bounds.width / 2;
  const y = hasPointer ? (input.clientY ?? 0) - bounds.y : bounds.height / 2;

  const resolvedInputType =
    !hasPointer && inputType === "pointer" ? "programmatic" : inputType;

  return {
    inputType: hasPointer ? "pointer" : resolvedInputType,
    x,
    xFraction: bounds.width === 0 ? 0.5 : x / bounds.width,
    y,
    yFraction: bounds.height === 0 ? 0.5 : y / bounds.height,
  };
};

export interface PressTarget {
  readonly setAttribute: (name: string, value: string) => void;
  readonly removeAttribute: (name: string) => void;
  readonly addEventListener: (
    type: string,
    listener: (event: object) => void,
    options?: AddEventListenerOptions
  ) => void;
  readonly removeEventListener: (
    type: string,
    listener: (event: object) => void,
    options?: AddEventListenerOptions
  ) => void;
  readonly getBoundingClientRect?: () => RippleBounds;
}

interface PressEventLike {
  readonly button?: number;
  readonly clientX?: number;
  readonly clientY?: number;
  readonly key?: string;
  readonly pointerId?: number;
  readonly repeat?: boolean;
}

export interface PressSpring {
  readonly setPressed: (pressed: boolean) => void;
  readonly setReducedMotion: (reducedMotion: boolean) => void;
  readonly snapshot: () => VelocitySpringSnapshot;
}

export interface PressSpringOptions {
  readonly restValue: number;
  readonly pressedValue: number;
  readonly parameters?: SpringParameters;
  readonly reducedMotion?: boolean;
  readonly nowMilliseconds?: () => number;
}

export const createPressSpring = (options: PressSpringOptions): PressSpring => {
  const spring: VelocitySpring = createVelocitySpring({
    initialTarget: options.restValue,
    initialValue: options.restValue,
    nowMilliseconds: options.nowMilliseconds,
    parameters: options.parameters ?? motionSprings.expressive.fast.spatial,
    reducedMotion: options.reducedMotion,
  });

  return {
    setPressed: (pressed) => {
      spring.setTarget(pressed ? options.pressedValue : options.restValue);
    },
    setReducedMotion: spring.setReducedMotion,
    snapshot: spring.snapshot,
  };
};

export interface BindPressOptions {
  readonly motion?: Pick<PressSpring, "setPressed">;
  readonly onPressChange?: (pressed: boolean) => void;
  readonly onRippleOrigin?: (origin: RippleOrigin) => void;
}

export interface PressBinding {
  readonly pressed: () => boolean;
  readonly press: (inputType?: RippleOrigin["inputType"]) => void;
  readonly release: () => void;
  readonly unbind: () => void;
}

const pressEvent = (event: object): PressEventLike => ({
  button:
    "button" in event && typeof event.button === "number"
      ? event.button
      : undefined,
  clientX:
    "clientX" in event && typeof event.clientX === "number"
      ? event.clientX
      : undefined,
  clientY:
    "clientY" in event && typeof event.clientY === "number"
      ? event.clientY
      : undefined,
  key: "key" in event && typeof event.key === "string" ? event.key : undefined,
  pointerId:
    "pointerId" in event && typeof event.pointerId === "number"
      ? event.pointerId
      : undefined,
  repeat: "repeat" in event && event.repeat === true,
});

const isActivationKey = (key: string | undefined): boolean =>
  key === " " || key === "Spacebar" || key === "Enter";

const pointerKey = (event: PressEventLike): string =>
  typeof event.pointerId === "number"
    ? `pointer:${String(event.pointerId)}`
    : "pointer";

export const bindPress = (
  target: PressTarget,
  options: BindPressOptions = {}
): PressBinding => {
  const active = new Set<string>();
  const keyboardKeys = new Set<string>();

  const ripple = (
    event: PressEventLike,
    inputType: RippleOrigin["inputType"]
  ): void => {
    if (options.onRippleOrigin === undefined) {
      return;
    }

    const bounds = target.getBoundingClientRect?.() ?? {
      height: 0,
      width: 0,
      x: 0,
      y: 0,
    };
    options.onRippleOrigin(
      resolveRippleOrigin(
        {
          clientX: event.clientX,
          clientY: event.clientY,
          inputType,
        },
        bounds
      )
    );
  };

  let notified = false;

  const update = (): void => {
    const pressed = active.size > 0;

    if (pressed === notified) {
      return;
    }

    notified = pressed;

    if (pressed) {
      target.setAttribute(pressAttribute, "");
    } else {
      target.removeAttribute(pressAttribute);
    }

    options.motion?.setPressed(pressed);
    options.onPressChange?.(pressed);
  };

  const pointerDown = (input: object): void => {
    const event = pressEvent(input);
    if ((event.button ?? 0) !== 0) {
      return;
    }

    active.add(pointerKey(event));
    ripple(event, "pointer");
    update();
  };
  const pointerEnd = (input: object): void => {
    const event = pressEvent(input);
    if (!active.delete(pointerKey(event))) {
      return;
    }

    update();
  };
  const keyDown = (input: object): void => {
    const event = pressEvent(input);
    if (!isActivationKey(event.key) || event.repeat === true) {
      return;
    }

    keyboardKeys.add(event.key ?? "");
    active.add("keyboard");
    ripple(event, "keyboard");
    update();
  };
  const keyUp = (input: object): void => {
    const event = pressEvent(input);
    if (event.key === undefined || !keyboardKeys.delete(event.key)) {
      return;
    }

    if (keyboardKeys.size === 0 && active.delete("keyboard")) {
      update();
    }
  };
  const cancel = (): void => {
    if (active.size === 0) {
      return;
    }

    active.clear();
    keyboardKeys.clear();
    update();
  };

  const listeners: [string, (event: object) => void][] = [
    ["pointerdown", pointerDown],
    ["pointerup", pointerEnd],
    ["pointercancel", pointerEnd],
    // A release outside the target never reaches it without pointer capture,
    // so a pointer leaving while pressed cancels the press instead of sticking.
    ["pointerleave", pointerEnd],
    ["keydown", keyDown],
    ["keyup", keyUp],
    ["blur", cancel],
  ];

  for (const [type, listener] of listeners) {
    target.addEventListener(type, listener, { passive: true });
  }

  return {
    press: (inputType = "programmatic") => {
      active.add("programmatic");
      ripple({}, inputType);
      update();
    },
    pressed: () => active.size > 0,
    release: () => {
      active.delete("programmatic");
      update();
    },
    unbind: () => {
      for (const [type, listener] of listeners) {
        target.removeEventListener(type, listener);
      }

      cancel();
    },
  };
};
