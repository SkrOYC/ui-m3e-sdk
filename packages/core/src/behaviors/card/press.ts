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

import { bindPress, pressAttribute } from "../../blocks/press.js";

const rippleAttribute = "data-ui-m3e-card-ripple";
const originProperty = "--ui-m3e-card-ripple-origin";
const releaseAnimation = "ui-m3e-card-ripple-release";
const disabledSelector = ":disabled, [aria-disabled='true']";

export const attachCardPress = (
  control: HTMLElement
): (() => void) | undefined => {
  const clearRipple = (): void => {
    control.removeAttribute(rippleAttribute);
    control.style.removeProperty(originProperty);
    if (control.getAttribute("style") === "") {
      control.removeAttribute("style");
    }
  };

  if (control.hasAttribute(rippleAttribute)) {
    clearRipple();
  }
  control.removeAttribute(pressAttribute);
  if (!control.matches("a, button")) {
    return undefined;
  }

  const binding = bindPress(control, {
    onRippleOrigin: ({ inputType, xFraction, yFraction }) => {
      if (inputType !== "pointer" || control.matches(disabledSelector)) {
        return;
      }
      if (control.hasAttribute(rippleAttribute)) {
        clearRipple();
        // Resolve the old animation before a second press can restart it.
        control.ownerDocument.defaultView
          ?.getComputedStyle(control, "::after")
          .getPropertyValue("animation-name");
      }
      control.style.setProperty(
        originProperty,
        `${xFraction * 100}% ${yFraction * 100}%`
      );
      control.setAttribute(rippleAttribute, "held");
    },
    onPressChange: (pressed) => {
      if (pressed && control.matches(disabledSelector)) {
        control.removeAttribute(pressAttribute);
      }
      if (!pressed && control.hasAttribute(rippleAttribute)) {
        control.setAttribute(rippleAttribute, "released");
      }
    },
  });

  const finish = (event: Event): void => {
    if (
      event.target === control &&
      "animationName" in event &&
      event.animationName === releaseAnimation &&
      control.getAttribute(rippleAttribute) === "released"
    ) {
      clearRipple();
    }
  };
  control.addEventListener("animationend", finish);
  control.addEventListener("animationcancel", finish);
  return () => {
    control.removeEventListener("animationend", finish);
    control.removeEventListener("animationcancel", finish);
    binding.unbind();
    clearRipple();
  };
};
