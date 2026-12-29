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

import { resolveRippleOrigin } from "../../blocks/press.js";
import {
  cssCustomPropertyName,
  markerAttributeName,
} from "../../theme/brands.js";

const origin = cssCustomPropertyName("--ui-m3e-menu-ripple-origin");
const ripple = markerAttributeName("data-ui-m3e-menu-ripple");
const duration = cssCustomPropertyName("--ui-m3e-menu-spatial-duration");

export const attachMenuPress = (root: HTMLElement): (() => void) => {
  let active: { row: HTMLElement; pointer: number } | undefined;
  const clear = () => {
    if (active === undefined) {
      return;
    }
    const { row } = active;
    row.removeAttribute(ripple);
    row.style.removeProperty(origin);
    if (row.getAttribute("style") === "") {
      row.removeAttribute("style");
    }
    active = undefined;
  };

  const start = (event: PointerEvent) => {
    if (
      !event.isPrimary ||
      event.pointerType !== "touch" ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const row = event.target.closest<HTMLElement>(
      '[data-ui-m3e="menu-item"], [data-ui-m3e="menu-submenu-trigger"]'
    );
    if (
      row === null ||
      row.closest('[data-ui-m3e="menu"]') !== root ||
      row.matches('[aria-disabled="true"], :disabled')
    ) {
      return;
    }
    clear();
    if (
      ["", "0s", "0ms"].includes(
        getComputedStyle(row).getPropertyValue(duration).trim()
      )
    ) {
      return;
    }
    const bounds = row.getBoundingClientRect();
    const { xFraction, yFraction } = resolveRippleOrigin(
      { inputType: "pointer", clientX: event.clientX, clientY: event.clientY },
      {
        x: bounds.x + row.clientLeft,
        y: bounds.y + row.clientTop,
        width: row.clientWidth,
        height: row.clientHeight,
      }
    );
    row.style.setProperty(origin, `${xFraction * 100}% ${yFraction * 100}%`);
    const press = { row, pointer: event.pointerId };
    active = press;
    row.setAttribute(ripple, "");
    const animation = row
      .getAnimations({ subtree: true })
      .find(
        (candidate) =>
          "animationName" in candidate &&
          candidate.animationName === "ui-m3e-menu-ripple"
      );
    if (animation === undefined) {
      clear();
      return;
    }
    const finish = () => {
      if (active === press) {
        clear();
      }
    };
    void animation.finished.then(finish).catch(finish);
  };
  const cancel = (event: PointerEvent) => {
    if (active?.pointer === event.pointerId) {
      clear();
    }
  };
  root.addEventListener("pointerdown", start);
  root.addEventListener("pointercancel", cancel);
  return () => {
    root.removeEventListener("pointerdown", start);
    root.removeEventListener("pointercancel", cancel);
    clear();
  };
};
