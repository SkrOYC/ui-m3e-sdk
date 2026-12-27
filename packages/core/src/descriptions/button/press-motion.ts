import {
  bindPress,
  createPressSpring,
  pressAttribute,
} from "../../blocks/press.js";
import type { PressSpring } from "../../blocks/press.js";
import { motionSprings } from "../../blocks/spring.js";
import { uiM3eAttributePrefix } from "../../diagnostics/prefix.js";
import { regionMotionAttribute } from "../../settings/attributes.js";
import {
  cssCustomPropertyName,
  markerAttributeName,
} from "../../theme/brands.js";

const pressedAttribute = markerAttributeName(pressAttribute);
const motionAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-press-motion`
);
const progressProperty = cssCustomPropertyName(
  "--ui-m3e-button-press-progress"
);
const fastSpatialEasingProperty = cssCustomPropertyName(
  "--md-sys-motion-spring-fast-spatial"
);
const standardFastSpatialEasingProperty = cssCustomPropertyName(
  "--md-sys-motion-spring-fast-spatial-standard"
);
const restPosition = 0;
const pressedPosition = 1;

export const attachButtonPress = (control: HTMLButtonElement): (() => void) => {
  const view = control.ownerDocument.defaultView;
  if (view === null) {
    return () => {
      // A detached document has no animation scheduler.
    };
  }

  const preference = view.matchMedia("(prefers-reduced-motion: reduce)");
  const reducedMotion = (): boolean => {
    const motion = control
      .closest(`[${regionMotionAttribute}]`)
      ?.getAttribute(regionMotionAttribute);
    return motion === "reduced" || (motion !== "full" && preference.matches);
  };

  const createSpring = (): PressSpring => {
    const style = view.getComputedStyle(control);
    const easing = style.getPropertyValue(fastSpatialEasingProperty).trim();
    const standard = style
      .getPropertyValue(standardFastSpatialEasingProperty)
      .trim();
    const scheme =
      easing !== "" && easing === standard ? "standard" : "expressive";
    return createPressSpring({
      nowMilliseconds: () => view.performance.now(),
      parameters: motionSprings[scheme].fast.spatial,
      pressedValue: pressedPosition,
      reducedMotion: reducedMotion(),
      restValue: restPosition,
    });
  };

  let frame: number | undefined;
  let releaseFrame: number | undefined;
  let spring: PressSpring | undefined;
  const unavailable = (): boolean =>
    control.matches(":disabled, [aria-disabled='true']");

  const clearMotion = (): void => {
    control.removeAttribute(motionAttribute);
    control.style.removeProperty(progressProperty);
    if (control.getAttribute("style") === "") {
      control.removeAttribute("style");
    }
    spring = undefined;
  };

  const paint = (): void => {
    frame = undefined;
    if (spring === undefined) {
      return;
    }
    if (unavailable()) {
      control.removeAttribute(pressedAttribute);
      clearMotion();
      return;
    }
    spring.setReducedMotion(reducedMotion());
    const { position, target, velocity } = spring.snapshot();
    if (Math.abs(position - target) < 0.0005 && Math.abs(velocity) < 0.02) {
      if (target === restPosition) {
        clearMotion();
      } else {
        control.style.setProperty(progressProperty, String(target));
      }
      return;
    }
    control.style.setProperty(progressProperty, String(position));
    frame = view.requestAnimationFrame(paint);
  };

  const binding = bindPress(control, {
    onPressChange(pressed) {
      if (pressed && unavailable()) {
        control.removeAttribute(pressedAttribute);
        return;
      }
      if (!pressed && spring === undefined) {
        return;
      }
      spring ??= createSpring();
      control.setAttribute(motionAttribute, "");
      spring.setReducedMotion(reducedMotion());
      spring.setPressed(pressed);
      if (frame !== undefined) {
        view.cancelAnimationFrame(frame);
      }
      paint();
    },
  });

  const scriptedClick = (event: MouseEvent): void => {
    if (
      event.isTrusted ||
      event.detail !== 0 ||
      unavailable() ||
      binding.pressed()
    ) {
      return;
    }
    if (releaseFrame !== undefined) {
      view.cancelAnimationFrame(releaseFrame);
    }
    binding.press();
    releaseFrame = view.requestAnimationFrame(() => {
      releaseFrame = undefined;
      binding.release();
    });
  };
  control.addEventListener("click", scriptedClick);

  return () => {
    control.removeEventListener("click", scriptedClick);
    binding.unbind();
    if (releaseFrame !== undefined) {
      view.cancelAnimationFrame(releaseFrame);
    }
    if (frame !== undefined) {
      view.cancelAnimationFrame(frame);
    }
    clearMotion();
  };
};
