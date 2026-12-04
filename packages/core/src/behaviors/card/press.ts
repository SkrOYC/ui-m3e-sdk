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

  const bind = () =>
    bindPress(control, {
      onRippleOrigin: ({ inputType, xFraction, yFraction }) => {
        for (
          let ancestor = control.parentElement;
          ancestor !== null;
          ancestor = ancestor.parentElement
        ) {
          if (
            control.localName === "button" &&
            ancestor.localName === "fieldset"
          ) {
            observer.observe(ancestor, {
              attributeFilter: ["disabled"],
              attributeOldValue: true,
            });
          }
        }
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
          if (control.matches(disabledSelector)) {
            clearRipple();
          } else {
            control.setAttribute(rippleAttribute, "released");
          }
        }
      },
    });

  let binding = bind();
  let observedDisabled = control.matches(disabledSelector);
  const observer = new MutationObserver((records) => {
    const wasDisabled = records.some((record) => {
      if (record.target === control) {
        return record.attributeName === "disabled"
          ? control.localName === "button" && record.oldValue !== null
          : record.oldValue === "true";
      }
      for (
        let ancestor = control.parentElement;
        ancestor !== null;
        ancestor = ancestor.parentElement
      ) {
        if (
          ancestor === record.target &&
          ancestor.localName === "fieldset" &&
          record.oldValue !== null
        ) {
          const legend = [...ancestor.children].find(
            (child) => child.localName === "legend"
          );
          return legend?.contains(control) !== true;
        }
      }
      return false;
    });
    const disabled = control.matches(disabledSelector);
    if (
      (disabled || (!observedDisabled && wasDisabled)) &&
      (binding.pressed() || control.hasAttribute(rippleAttribute))
    ) {
      binding.unbind();
      clearRipple();
      binding = bind();
    }
    observedDisabled = disabled;
  });
  observer.observe(control, {
    attributeFilter: ["disabled", "aria-disabled"],
    attributeOldValue: true,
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
    observer.disconnect();
    control.removeEventListener("animationend", finish);
    control.removeEventListener("animationcancel", finish);
    binding.unbind();
    clearRipple();
  };
};
