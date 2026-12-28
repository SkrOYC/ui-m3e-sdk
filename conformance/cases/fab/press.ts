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

const pressedAttribute = "data-ui-m3e-pressed";

export const attachFabPress = (control: HTMLButtonElement): (() => void) => {
  let pointerId: number | undefined;

  const unavailable = (): boolean =>
    control.matches(":disabled, [aria-disabled='true']");

  const press = (): void => {
    if (!unavailable()) {
      control.setAttribute(pressedAttribute, "");
    }
  };

  const release = (): void => {
    pointerId = undefined;
    control.removeAttribute(pressedAttribute);
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) {
      return;
    }
    const { pointerId: eventPointerId } = event;
    pointerId = eventPointerId;
    press();
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (pointerId === undefined || event.pointerId === pointerId) {
      release();
    }
  };

  const onPointerCancel = (): void => {
    release();
  };

  const onPointerLeave = (): void => {
    if (pointerId !== undefined) {
      release();
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === " " || event.key === "Enter") {
      press();
    }
  };

  const onKeyUp = (event: KeyboardEvent): void => {
    if (event.key === " " || event.key === "Enter") {
      release();
    }
  };

  const onBlur = (): void => {
    if (pointerId === undefined) {
      release();
    }
  };

  control.addEventListener("pointerdown", onPointerDown);
  control.addEventListener("pointerup", onPointerUp);
  control.addEventListener("pointercancel", onPointerCancel);
  control.addEventListener("pointerleave", onPointerLeave);
  control.addEventListener("keydown", onKeyDown);
  control.addEventListener("keyup", onKeyUp);
  control.addEventListener("blur", onBlur);

  return () => {
    control.removeEventListener("pointerdown", onPointerDown);
    control.removeEventListener("pointerup", onPointerUp);
    control.removeEventListener("pointercancel", onPointerCancel);
    control.removeEventListener("pointerleave", onPointerLeave);
    control.removeEventListener("keydown", onKeyDown);
    control.removeEventListener("keyup", onKeyUp);
    control.removeEventListener("blur", onBlur);
    release();
  };
};
