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

const preparedInputs = new WeakSet<HTMLInputElement>();
const preparedGroups = new WeakSet<HTMLElement>();
const preparedForms = new WeakSet<HTMLFormElement>();
const initialIndeterminate = new WeakMap<HTMLInputElement, boolean>();

const inputOf = (field: Element | null): HTMLInputElement | null => {
  if (field === null) {
    return null;
  }
  return field.querySelector<HTMLInputElement>(
    '[data-ui-m3e="checkbox-input"]'
  );
};

const setIndeterminate = (input: HTMLInputElement, mixed: boolean): void => {
  input.indeterminate = mixed;
  if (mixed) {
    input.dataset.indeterminate = "";
  } else {
    delete input.dataset.indeterminate;
  }
};

const prepareInput = (input: HTMLInputElement): void => {
  if (preparedInputs.has(input)) {
    return;
  }
  preparedInputs.add(input);
  const field = input.closest('[data-ui-m3e="checkbox-field"]');
  const state =
    field instanceof HTMLElement ? field.dataset.checkboxState : undefined;
  if (state === "checked" && !input.hasAttribute("checked")) {
    input.setAttribute("checked", "");
  } else if (
    state !== undefined &&
    state !== "checked" &&
    input.hasAttribute("checked")
  ) {
    input.removeAttribute("checked");
  }
  const initial = Object.hasOwn(input.dataset, "indeterminate");
  initialIndeterminate.set(input, initial);
  if (initial) {
    input.indeterminate = true;
  }
  const releasePress = (): void => {
    delete input.dataset.uiM3ePressed;
  };
  input.addEventListener("pointerdown", (event) => {
    if (event.isPrimary && !input.disabled) {
      input.dataset.uiM3ePressed = "";
    }
  });
  input.addEventListener("pointerup", releasePress);
  input.addEventListener("pointercancel", releasePress);
  input.addEventListener("pointerleave", releasePress);
  input.addEventListener("blur", releasePress);
  input.addEventListener("change", () => {
    if (!input.indeterminate && Object.hasOwn(input.dataset, "indeterminate")) {
      delete input.dataset.indeterminate;
    }
  });
};

const prepareGroup = (group: HTMLElement): void => {
  if (preparedGroups.has(group)) {
    return;
  }
  preparedGroups.add(group);
  const parentInput = inputOf(
    group.querySelector<HTMLElement>("[data-checkbox-parent]")
  );
  const childInputs = [
    ...group.querySelectorAll<HTMLElement>("[data-checkbox-child]"),
  ]
    .map((field) => inputOf(field))
    .filter((input): input is HTMLInputElement => input !== null);
  if (parentInput === null || childInputs.length === 0) {
    return;
  }
  prepareInput(parentInput);
  for (const child of childInputs) {
    prepareInput(child);
  }
  parentInput.addEventListener("change", () => {
    const { checked } = parentInput;
    setIndeterminate(parentInput, false);
    for (const child of childInputs) {
      child.checked = checked;
      setIndeterminate(child, false);
    }
  });
  for (const child of childInputs) {
    child.addEventListener("change", () => {
      const checkedCount = childInputs.filter(
        (candidate) => candidate.checked
      ).length;
      const all = checkedCount === childInputs.length;
      const none = checkedCount === 0;
      parentInput.checked = all;
      setIndeterminate(parentInput, !all && !none);
    });
  }
};

const prepareForm = (form: HTMLFormElement): void => {
  if (preparedForms.has(form)) {
    return;
  }
  preparedForms.add(form);
  form.addEventListener("reset", () => {
    queueMicrotask(() => {
      const inputs = form.querySelectorAll<HTMLInputElement>(
        '[data-ui-m3e="checkbox-input"]'
      );
      for (const input of inputs) {
        prepareInput(input);
        const initial = initialIndeterminate.get(input) === true;
        setIndeterminate(input, initial);
      }
    });
  });
};

export const attachCheckboxBehavior = (root: ParentNode): void => {
  const inputs = root.querySelectorAll<HTMLInputElement>(
    '[data-ui-m3e="checkbox-input"]'
  );
  for (const input of inputs) {
    prepareInput(input);
  }
  for (const group of root.querySelectorAll<HTMLElement>(
    "[data-checkbox-group]"
  )) {
    prepareGroup(group);
  }
  const forms = new Set<HTMLFormElement>();
  if (root instanceof HTMLFormElement) {
    forms.add(root);
  }
  if (root instanceof Element) {
    const ownerForm = root.closest("form");
    if (ownerForm !== null) {
      forms.add(ownerForm);
    }
  }
  for (const form of root.querySelectorAll<HTMLFormElement>("form")) {
    forms.add(form);
  }
  for (const input of inputs) {
    if (input.form !== null) {
      forms.add(input.form);
    }
  }
  for (const form of forms) {
    prepareForm(form);
  }
};
