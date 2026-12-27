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
import {
  cssCustomPropertyName,
  markerAttributeName,
} from "../../theme/brands.js";

const pressedAttribute = markerAttributeName(pressAttribute);
const rippleAttribute = markerAttributeName("data-ui-m3e-card-ripple");
const originProperty = cssCustomPropertyName("--ui-m3e-card-ripple-origin");
const releaseAnimation = "ui-m3e-card-ripple-release";
const disabledSelector = ":disabled, [aria-disabled='true']";

export const attachCardPress = (
  control: HTMLElement,
  isManagedDisabled: () => boolean,
  destination: () => string | undefined
): (() => void) | undefined => {
  const isDisabled = (): boolean =>
    isManagedDisabled() || control.matches(disabledSelector);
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
  control.removeAttribute(pressedAttribute);
  if (!control.matches("a, button")) {
    return undefined;
  }

  let disabledLink:
    | {
        href: string;
        role: string | null;
        tabIndex: string | null;
      }
    | undefined;
  let initialSync = true;
  const restoreLink = (): void => {
    if (disabledLink === undefined) {
      return;
    }
    if (!control.hasAttribute("href")) {
      control.setAttribute("href", disabledLink.href);
    }
    for (const [name, original, managed] of [
      ["role", disabledLink.role, "link"],
      ["tabindex", disabledLink.tabIndex, "-1"],
    ] as const) {
      if (control.getAttribute(name) === managed) {
        if (original === null) {
          control.removeAttribute(name);
        } else {
          control.setAttribute(name, original);
        }
      }
    }
    disabledLink = undefined;
  };
  const syncLink = (): void => {
    if (control.localName !== "a") {
      return;
    }
    if (isManagedDisabled()) {
      if (control.getAttribute("aria-disabled") !== "true") {
        control.setAttribute("aria-disabled", "true");
      }
    } else if (control.getAttribute("aria-disabled") !== "true") {
      restoreLink();
      return;
    }
    const href = control.getAttribute("href");
    if (href === null && disabledLink === undefined) {
      const initialHref = destination();
      if (initialHref !== undefined) {
        disabledLink = {
          href: initialHref,
          role:
            control.getAttribute("role") === "link"
              ? null
              : control.getAttribute("role"),
          tabIndex:
            control.getAttribute("tabindex") === "-1"
              ? null
              : control.getAttribute("tabindex"),
        };
      }
    }
    if (href !== null) {
      if (disabledLink === undefined) {
        disabledLink = {
          href,
          role:
            initialSync && control.getAttribute("role") === "link"
              ? null
              : control.getAttribute("role"),
          tabIndex:
            initialSync && control.getAttribute("tabindex") === "-1"
              ? null
              : control.getAttribute("tabindex"),
        };
      } else {
        disabledLink.href = href;
      }
      control.setAttribute("role", "link");
      control.setAttribute("tabindex", "-1");
      control.removeAttribute("href");
    }
  };
  const preventDisabledNavigation = (event: MouseEvent): void => {
    if (
      control.localName === "a" &&
      (isManagedDisabled() ||
        control.getAttribute("aria-disabled") === "true") &&
      event.target instanceof Element &&
      event.target.closest("a, button, input, select, textarea, summary") ===
        control
    ) {
      event.preventDefault();
    }
  };
  control.addEventListener("click", preventDisabledNavigation, true);
  syncLink();
  initialSync = false;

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
        if (inputType !== "pointer" || isDisabled()) {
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
        if (pressed && isDisabled()) {
          control.removeAttribute(pressedAttribute);
        }
        if (!pressed && control.hasAttribute(rippleAttribute)) {
          if (isDisabled()) {
            clearRipple();
          } else {
            control.setAttribute(rippleAttribute, "released");
          }
        }
      },
    });

  let binding = bind();
  let observedDisabled = isDisabled();
  const observer = new MutationObserver((records) => {
    const wasDisabled = records.some((record) => {
      if (record.target === control) {
        return record.attributeName === "disabled"
          ? control.localName === "button" && record.oldValue !== null
          : record.attributeName === "aria-disabled" &&
              record.oldValue === "true";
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
    const disabled = isDisabled();
    syncLink();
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
    attributeFilter: ["disabled", "aria-disabled", "href"],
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
    control.removeEventListener("click", preventDisabledNavigation, true);
    control.removeEventListener("animationend", finish);
    control.removeEventListener("animationcancel", finish);
    binding.unbind();
    clearRipple();
    if (
      !isManagedDisabled() &&
      control.getAttribute("aria-disabled") !== "true"
    ) {
      restoreLink();
    }
  };
};
