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

const preparedLists = new WeakSet<HTMLElement>();
const preparedButtons = new WeakSet<HTMLButtonElement>();

const interactiveSelector =
  '[data-ui-m3e="list-item"], [data-ui-m3e="list-item-primary"], [data-ui-m3e="list-action"]';

const buttonsIn = (list: HTMLElement): HTMLButtonElement[] =>
  [...list.querySelectorAll<HTMLButtonElement>(interactiveSelector)].filter(
    (button) => button.closest('[data-ui-m3e="list"]') === list
  );

const enabledButtonsIn = (list: HTMLElement): HTMLButtonElement[] =>
  buttonsIn(list).filter((button) => !button.disabled);

const setRoving = (list: HTMLElement, active: HTMLButtonElement): void => {
  for (const button of buttonsIn(list)) {
    const tabIndex = button === active && !button.disabled ? "0" : "-1";
    if (button.getAttribute("tabindex") !== tabIndex) {
      button.setAttribute("tabindex", tabIndex);
    }
  }
};

const setSelected = (option: HTMLButtonElement, selected: boolean): void => {
  option.setAttribute("aria-selected", selected ? "true" : "false");
  option.dataset.selected = selected ? "true" : "false";
};

const prepareButton = (button: HTMLButtonElement): void => {
  if (preparedButtons.has(button)) {
    return;
  }
  preparedButtons.add(button);
  const press = (): void => {
    if (!button.disabled) {
      button.dataset.uiM3ePressed = "";
    }
  };
  const release = (): void => {
    delete button.dataset.uiM3ePressed;
  };
  button.addEventListener("pointerdown", (event) => {
    if (event.button === 0) {
      press();
    }
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("blur", release);
  button.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      press();
    }
  });
  button.addEventListener("keyup", release);
};

const prepareList = (list: HTMLElement): void => {
  if (preparedLists.has(list)) {
    return;
  }
  preparedLists.add(list);
  for (const button of buttonsIn(list)) {
    prepareButton(button);
  }
  list.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const option = event.target.closest<HTMLButtonElement>(
      '[data-ui-m3e="list-item"]'
    );
    if (option === null || option.disabled || !list.contains(option)) {
      return;
    }
    if (option.getAttribute("role") !== "option") {
      return;
    }
    const mode = list.dataset.selection ?? "none";
    if (mode === "single") {
      for (const candidate of buttonsIn(list)) {
        if (candidate.getAttribute("role") === "option") {
          setSelected(candidate, candidate === option);
        }
      }
    } else if (mode === "multi") {
      setSelected(option, option.getAttribute("aria-selected") !== "true");
    }
    setRoving(list, option);
  });
  list.addEventListener("focusin", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const button = event.target.closest<HTMLButtonElement>(interactiveSelector);
    if (
      button !== null &&
      !button.disabled &&
      button.closest('[data-ui-m3e="list"]') === list
    ) {
      setRoving(list, button);
    }
  });
  list.addEventListener("keydown", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }
    const button = event.target.closest<HTMLButtonElement>(interactiveSelector);
    if (
      button === null ||
      button.closest('[data-ui-m3e="list"]') !== list ||
      button.disabled
    ) {
      return;
    }
    const buttons = enabledButtonsIn(list);
    if (buttons.length === 0) {
      return;
    }
    const current = buttons.indexOf(button);
    let next = current;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (current + 1) % buttons.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (current - 1 + buttons.length) % buttons.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = buttons.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const target = buttons[next];
    if (target === undefined) {
      return;
    }
    setRoving(list, target);
    target.focus();
  });
};

export const attachListBehavior = (root: ParentNode): void => {
  const lists = new Set<HTMLElement>();
  if (root instanceof HTMLElement && root.matches('[data-ui-m3e="list"]')) {
    lists.add(root);
  }
  for (const list of root.querySelectorAll<HTMLElement>(
    '[data-ui-m3e="list"]'
  )) {
    lists.add(list);
  }
  for (const list of lists) {
    prepareList(list);
  }
};
