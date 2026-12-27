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

import {
  bindPress,
  createPressSpring,
  pressAttribute,
} from "../../blocks/press.js";
import type { PressBinding, PressSpring } from "../../blocks/press.js";
import { motionSprings } from "../../blocks/spring.js";
import { regionMotionAttribute } from "../../settings/attributes.js";
import {
  cssCustomPropertyName,
  markerAttributeName,
} from "../../theme/brands.js";

const pressedAttribute = markerAttributeName(pressAttribute);
const motionAttribute = markerAttributeName("data-ui-m3e-switch-press-motion");
const progressProperty = cssCustomPropertyName(
  "--ui-m3e-switch-press-progress"
);
const fastSpatialEasingProperty = cssCustomPropertyName(
  "--md-sys-motion-spring-fast-spatial"
);
const standardFastSpatialEasingProperty = cssCustomPropertyName(
  "--md-sys-motion-spring-fast-spatial-standard"
);

export const bindSwitchPress = (
  control: HTMLButtonElement
): PressBinding | undefined => {
  const view = control.ownerDocument.defaultView;
  if (view === null) {
    return undefined;
  }

  const preference = view.matchMedia("(prefers-reduced-motion: reduce)");
  const reducedMotion = (): boolean => {
    const motion = control
      .closest(`[${regionMotionAttribute}]`)
      ?.getAttribute(regionMotionAttribute);
    return motion === "reduced" || (motion !== "full" && preference.matches);
  };
  const makeSpring = (): PressSpring => {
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
      pressedValue: 1,
      reducedMotion: reducedMotion(),
      restValue: 0,
    });
  };
  const unavailable = (): boolean =>
    control.matches(":disabled, [aria-disabled='true'], [data-readonly]");

  let spring: PressSpring | undefined;
  let frame = 0;
  const clear = (): void => {
    spring = undefined;
    control.removeAttribute(motionAttribute);
    control.style.removeProperty(progressProperty);
    if (control.getAttribute("style") === "") {
      control.removeAttribute("style");
    }
  };
  const paint = (): void => {
    frame = 0;
    if (spring === undefined) {
      return;
    }
    if (unavailable()) {
      control.removeAttribute(pressedAttribute);
      clear();
      return;
    }
    spring.setReducedMotion(reducedMotion());
    const { position, velocity, target } = spring.snapshot();
    const settled =
      Math.abs(position - target) < 0.0005 && Math.abs(velocity) < 0.02;
    if (settled && target === 0) {
      clear();
      return;
    }
    control.style.setProperty(
      progressProperty,
      String(settled ? target : position)
    );
    if (!settled) {
      frame = view.requestAnimationFrame(paint);
    }
  };

  const binding = bindPress(control, {
    onPressChange(pressed) {
      if (unavailable()) {
        control.removeAttribute(pressedAttribute);
        clear();
        return;
      }
      if (!pressed && spring === undefined) {
        return;
      }
      spring ??= makeSpring();
      control.setAttribute(motionAttribute, "");
      spring.setReducedMotion(reducedMotion());
      spring.setPressed(pressed);
      view.cancelAnimationFrame(frame);
      paint();
    },
  });

  return {
    ...binding,
    unbind() {
      binding.unbind();
      view.cancelAnimationFrame(frame);
      clear();
    },
  };
};

export const attachSwitchPress = (
  control: HTMLButtonElement
): (() => void) | undefined => bindSwitchPress(control)?.unbind;
