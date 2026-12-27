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

import { bindDrag, dragThreshold } from "@ui-sdk/core";
import type { SwitchController } from "@ui-sdk/core/switch";

import {
  cssCustomPropertyName,
  markerAttributeName,
} from "../../theme/brands.js";
import { bindSwitchPress } from "./press-motion.js";

const dragAttribute = markerAttributeName("data-ui-m3e-switch-dragging");
const selectionProperty = cssCustomPropertyName("--ui-m3e-switch-selection");

export const handleSwitchEnter = (
  control: HTMLButtonElement,
  event: Pick<
    KeyboardEvent,
    "key" | "defaultPrevented" | "repeat" | "preventDefault"
  >,
  controller: Pick<SwitchController, "toggle">,
  nativeEvent: KeyboardEvent
): void => {
  if (
    event.key !== "Enter" ||
    event.defaultPrevented ||
    nativeEvent.isComposing
  ) {
    return;
  }
  event.preventDefault();
  if (
    !event.repeat &&
    !control.matches(":disabled, [aria-disabled='true'], [data-readonly]")
  ) {
    controller.toggle({ event: nativeEvent, reason: "press" });
  }
};

export const attachSwitchInteractions = (
  control: HTMLButtonElement,
  controller: Pick<SwitchController, "getChecked" | "setChecked" | "toggle">,
  options?: { readonly enter?: boolean }
): (() => void) => {
  const press = bindSwitchPress(control);
  const unavailable = (): boolean =>
    control.matches(":disabled, [aria-disabled='true'], [data-readonly]");
  let stopTracking: (() => void) | undefined;

  const clearDrag = (): void => {
    control.removeAttribute(dragAttribute);
    control.style.removeProperty(selectionProperty);
    if (control.getAttribute("style") === "") {
      control.removeAttribute("style");
    }
  };

  const pointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary || unavailable()) {
      return;
    }
    const track = control.querySelector('[data-ui-m3e="switch-track"]');
    const view = control.ownerDocument.defaultView;
    if (track === null || view === null) {
      return;
    }
    stopTracking?.();
    clearDrag();
    press?.release();

    const { width, height } = track.getBoundingClientRect();
    const travel = width - height;
    if (travel <= 0) {
      return;
    }
    const start = controller.getChecked() ? 1 : 0;
    const direction =
      view.getComputedStyle(control).direction === "rtl" ? -1 : 1;
    const progress = (x: number): number =>
      Math.max(
        0,
        Math.min(1, start + ((x - event.clientX) * direction) / travel)
      );

    stopTracking = bindDrag(control, event, {
      cancelOnEscape: true,
      onEnd(up, canceled) {
        const dragged = control.hasAttribute(dragAttribute);
        clearDrag();
        press?.release();
        stopTracking = undefined;
        if (dragged && !canceled && !unavailable()) {
          const checked = progress(up.clientX) >= 0.5;
          if (checked !== controller.getChecked()) {
            controller.setChecked(checked, { event: up, reason: "press" });
          }
        }
      },
      onMove({ x }) {
        if (!unavailable()) {
          control.setAttribute(dragAttribute, "");
          control.style.setProperty(selectionProperty, String(progress(x)));
        }
      },
      onStart(move) {
        if (
          Math.abs(move.clientX - event.clientX) <
          Math.abs(move.clientY - event.clientY)
        ) {
          return false;
        }
        press?.press("pointer");
        return true;
      },
      threshold: dragThreshold,
    });
  };

  const keyDown = (event: KeyboardEvent): void => {
    handleSwitchEnter(control, event, controller, event);
  };

  control.addEventListener("pointerdown", pointerDown);
  if (options?.enter !== false) {
    control.addEventListener("keydown", keyDown, true);
  }
  return () => {
    control.removeEventListener("pointerdown", pointerDown);
    control.removeEventListener("keydown", keyDown, true);
    stopTracking?.();
    clearDrag();
    press?.unbind();
  };
};
