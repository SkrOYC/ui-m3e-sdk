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

/* oxlint-disable unicorn/prefer-number-coercion */

const attached = new WeakSet<HTMLElement>();
const expandedRatio = 0.15;
const restoreDelayMs = 500;
const pressedAttribute = "data-ui-m3e-pressed";

interface SurfaceWidth {
  readonly element: HTMLElement;
  readonly origin: number;
}

interface PressState {
  readonly button: HTMLButtonElement;
  readonly pointerId?: number;
  readonly surfaces: readonly SurfaceWidth[];
}

const buttonsIn = (host: HTMLElement): HTMLButtonElement[] =>
  [...host.querySelectorAll<HTMLButtonElement>(":scope > button")].filter(
    (button) => button.matches("[data-ui-m3e]")
  );

const isDisabled = (button: HTMLButtonElement): boolean =>
  button.disabled || button.getAttribute("aria-disabled") === "true";

const surfaceOf = (button: HTMLButtonElement): HTMLElement | null =>
  button.querySelector<HTMLElement>(
    '[data-ui-m3e="button-surface"], [data-ui-m3e="icon-button-surface"]'
  );

const selectedOf = (button: HTMLButtonElement): boolean =>
  button.getAttribute("aria-pressed") === "true";

const setSelected = (button: HTMLButtonElement, selected: boolean): void => {
  button.setAttribute("aria-pressed", selected ? "true" : "false");
  if (selected) {
    button.dataset.pressed = "";
  } else {
    delete button.dataset.pressed;
  }
};

const setRoving = (host: HTMLElement, active: HTMLButtonElement): void => {
  for (const button of buttonsIn(host)) {
    const tabIndex = button === active ? "0" : "-1";
    if (button.getAttribute("tabindex") !== tabIndex) {
      button.setAttribute("tabindex", tabIndex);
    }
  }
};

const applySelection = (
  host: HTMLElement,
  clicked: HTMLButtonElement
): void => {
  const mode = host.dataset.selection ?? "none";
  if (mode === "none") {
    return;
  }
  if (mode === "multi") {
    setSelected(clicked, !selectedOf(clicked));
    return;
  }
  const wasSelected = selectedOf(clicked);
  if (wasSelected && mode === "required") {
    return;
  }
  const next = !wasSelected;
  for (const button of buttonsIn(host)) {
    if (!isDisabled(button)) {
      setSelected(button, next && button === clicked);
    }
  }
};

const parsePx = (value: string): number => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const compressionLimit = (view: Window, button: HTMLButtonElement): number => {
  const style = view.getComputedStyle(button);
  const trailing = parsePx(
    style.getPropertyValue("--ui-m3e-button-trailing-space")
  );
  if (trailing > 0) {
    return trailing;
  }
  return parsePx(style.getPropertyValue("--ui-m3e-button-leading-space"));
};

interface WidthTarget {
  readonly element: HTMLElement;
  readonly origin: number;
  readonly target: number;
}

const standardWidthPlan = (
  host: HTMLElement,
  view: Window,
  button: HTMLButtonElement
): readonly WidthTarget[] => {
  const buttons = buttonsIn(host);
  const index = buttons.indexOf(button);
  if (buttons.length <= 1 || index === -1) {
    return [];
  }
  const widths = buttons.map((candidate) => {
    const surface = surfaceOf(candidate);
    return surface === null ? 0 : surface.getBoundingClientRect().width;
  });
  const current = widths[index] ?? 0;
  const delta = new Map<number, number>();
  if (index === 0) {
    const limit = compressionLimit(view, buttons[1]);
    const growth = Math.min(expandedRatio * current, limit, widths[1] ?? 0);
    if (growth > 0) {
      delta.set(0, growth);
      delta.set(1, -growth);
    }
  } else if (index === buttons.length - 1) {
    const previous = buttons[index - 1];
    const limit = compressionLimit(view, previous);
    const growth = Math.min(
      expandedRatio * current,
      limit,
      widths[index - 1] ?? 0
    );
    if (growth > 0) {
      delta.set(index, growth);
      delta.set(index - 1, -growth);
    }
  } else {
    const previous = buttons[index - 1];
    const next = buttons[index + 1];
    const limit = Math.min(
      compressionLimit(view, previous),
      compressionLimit(view, next)
    );
    const halfGrowth = Math.min(
      (expandedRatio * current) / 2,
      limit,
      widths[index - 1] ?? 0,
      widths[index + 1] ?? 0
    );
    if (halfGrowth > 0) {
      delta.set(index, halfGrowth * 2);
      delta.set(index - 1, -halfGrowth);
      delta.set(index + 1, -halfGrowth);
    }
  }
  const plan: WidthTarget[] = [];
  for (const [position, amount] of delta) {
    const candidate = buttons[position];
    const surface = candidate === undefined ? null : surfaceOf(candidate);
    const origin = widths[position];
    if (surface === null || origin === undefined) {
      continue;
    }
    plan.push({ element: surface, origin, target: origin + amount });
  }
  return plan;
};

const applyWidthPlan = (
  host: HTMLElement,
  plan: readonly WidthTarget[]
): readonly SurfaceWidth[] => {
  for (const { element, origin } of plan) {
    element.style.inlineSize = `${origin}px`;
  }
  if (plan.length > 0) {
    host.getBoundingClientRect();
    for (const { element, target } of plan) {
      element.style.inlineSize = `${target}px`;
    }
  }
  return plan.map(({ element, origin }) => ({ element, origin }));
};

export const attachButtonGroup = (host: HTMLElement): void => {
  if (attached.has(host)) {
    return;
  }
  const view = host.ownerDocument.defaultView;
  if (view === null) {
    return;
  }
  attached.add(host);

  let pressState: PressState | undefined;
  let cleanupTimer: number | undefined;

  const clearCleanup = (): void => {
    if (cleanupTimer !== undefined) {
      view.clearTimeout(cleanupTimer);
      cleanupTimer = undefined;
    }
  };

  const clearSurfaceWidths = (): void => {
    for (const button of buttonsIn(host)) {
      surfaceOf(button)?.style.removeProperty("inline-size");
    }
  };

  const finishPress = (): void => {
    if (pressState === undefined) {
      return;
    }
    const { button, surfaces } = pressState;
    button.removeAttribute(pressedAttribute);
    pressState = undefined;
    if (surfaces.length === 0) {
      return;
    }
    for (const { element, origin } of surfaces) {
      element.style.inlineSize = `${origin}px`;
    }
    cleanupTimer = view.setTimeout(() => {
      cleanupTimer = undefined;
      clearSurfaceWidths();
    }, restoreDelayMs);
  };

  const startPress = (button: HTMLButtonElement, pointerId?: number): void => {
    if (isDisabled(button) || pressState !== undefined) {
      return;
    }
    clearCleanup();
    clearSurfaceWidths();
    button.setAttribute(pressedAttribute, "");
    const surfaces =
      host.dataset.variant === "standard"
        ? applyWidthPlan(host, standardWidthPlan(host, view, button))
        : [];
    pressState = {
      button,
      ...(pointerId === undefined ? {} : { pointerId }),
      surfaces,
    };
  };

  const focusableButtons = (): HTMLButtonElement[] =>
    buttonsIn(host).filter((button) => !isDisabled(button));

  const moveFocus = (from: HTMLButtonElement, direction: -1 | 1): void => {
    const buttons = focusableButtons();
    if (buttons.length === 0) {
      return;
    }
    const index = buttons.indexOf(from);
    if (index === -1) {
      return;
    }
    const next = buttons[(index + direction + buttons.length) % buttons.length];
    if (next === undefined || next === from) {
      return;
    }
    setRoving(host, next);
    next.focus();
  };

  const buttonFromEvent = (event: Event): HTMLButtonElement | null => {
    if (!(event.target instanceof Element)) {
      return null;
    }
    const button = event.target.closest("button");
    if (
      !(button instanceof HTMLButtonElement) ||
      button.parentElement !== host
    ) {
      return null;
    }
    if (!buttonsIn(host).includes(button)) {
      return null;
    }
    return button;
  };

  const initialRoving =
    buttonsIn(host).find(
      (button) => !isDisabled(button) && button.getAttribute("tabindex") === "0"
    ) ?? buttonsIn(host).find((button) => !isDisabled(button));
  if (initialRoving !== undefined) {
    setRoving(host, initialRoving);
  }

  host.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    const button = buttonFromEvent(event);
    if (button === null) {
      return;
    }
    startPress(button, event.pointerId);
  });
  host.addEventListener("pointerleave", () => {
    if (pressState?.pointerId !== undefined) {
      finishPress();
    }
  });
  host.addEventListener("pointercancel", () => {
    finishPress();
  });
  view.addEventListener("pointerup", (event) => {
    if (
      pressState?.pointerId === undefined ||
      event.pointerId !== pressState.pointerId
    ) {
      return;
    }
    finishPress();
  });
  view.addEventListener("pointercancel", (event) => {
    if (
      pressState?.pointerId === undefined ||
      event.pointerId !== pressState.pointerId
    ) {
      return;
    }
    finishPress();
  });

  host.addEventListener("focusin", (event) => {
    const button = buttonFromEvent(event);
    if (button !== null && !isDisabled(button)) {
      setRoving(host, button);
    }
  });
  host.addEventListener("keydown", (event) => {
    const button = buttonFromEvent(event);
    if (button === null) {
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const rtl = view.getComputedStyle(host).direction === "rtl";
      const forward = event.key === "ArrowRight" ? !rtl : rtl;
      moveFocus(button, forward ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const buttons = focusableButtons();
      const target = event.key === "Home" ? buttons[0] : buttons.at(-1);
      if (target !== undefined) {
        setRoving(host, target);
        target.focus();
      }
      return;
    }
    if (
      (event.key === " " || event.key === "Enter") &&
      !event.repeat &&
      !isDisabled(button)
    ) {
      startPress(button);
    }
  });
  host.addEventListener("keyup", (event) => {
    if (event.key !== " " && event.key !== "Enter") {
      return;
    }
    if (pressState?.button === buttonFromEvent(event)) {
      finishPress();
    }
  });
  host.addEventListener("focusout", (event) => {
    if (
      event.relatedTarget instanceof Node &&
      host.contains(event.relatedTarget)
    ) {
      return;
    }
    if (pressState !== undefined) {
      finishPress();
    }
  });
  host.addEventListener("click", (event) => {
    const button = buttonFromEvent(event);
    if (button === null || isDisabled(button)) {
      return;
    }
    setRoving(host, button);
    applySelection(host, button);
  });
};
