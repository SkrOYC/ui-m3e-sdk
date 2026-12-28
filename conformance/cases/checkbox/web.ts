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

import { attachCheckboxBehavior } from "./behavior.js";
import {
  checkboxContainerAttributes,
  checkboxControlAttributes,
  checkboxFieldAttributes,
  checkboxIconAttributes,
  checkboxIconPaths,
  checkboxInputAttributes,
  checkboxLabelAttributes,
  checkboxStateLayerAttributes,
} from "./shared.js";
import type { CheckboxSpecimen } from "./shared.js";

const svgNamespace = "http://www.w3.org/2000/svg";

const attribute = (element: HTMLElement, name: string): string | undefined => {
  const value = element.getAttribute(name);
  return value === null || value === "" ? undefined : value;
};

const enabled = (element: HTMLElement, name: string): boolean =>
  element.hasAttribute(name) && element.getAttribute(name) !== "false";

const specimenFromHost = (host: HTMLElement): CheckboxSpecimen => {
  const label = attribute(host, "label") ?? host.textContent?.trim() ?? "";
  let state: CheckboxSpecimen["state"] = "unchecked";
  if (enabled(host, "indeterminate")) {
    state = "indeterminate";
  } else if (enabled(host, "checked")) {
    state = "checked";
  }
  const error =
    enabled(host, "error") ||
    enabled(host, "invalid") ||
    host.getAttribute("aria-invalid") === "true";
  return {
    ...(enabled(host, "disabled") ? { disabled: true } : {}),
    ...(error ? { error: true } : {}),
    id:
      attribute(host, "id") ??
      attribute(host, "name") ??
      attribute(host, "label") ??
      "bare",
    label,
    ...(attribute(host, "name") === undefined
      ? {}
      : { name: attribute(host, "name") }),
    ...(enabled(host, "required") ? { required: true } : {}),
    state,
    ...(attribute(host, "value") === undefined
      ? {}
      : { value: attribute(host, "value") }),
  };
};

const setAttributes = (
  element: Element,
  attributes: Readonly<Record<string, string | undefined>>
): void => {
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
};

const createField = (
  document: Document,
  specimen: CheckboxSpecimen
): Element => {
  const field = document.createElement("label");
  setAttributes(field, checkboxFieldAttributes(specimen));

  const control = document.createElement("span");
  setAttributes(control, checkboxControlAttributes);

  const input = document.createElement("input");
  setAttributes(input, checkboxInputAttributes(specimen));
  if (specimen.state === "checked") {
    input.checked = true;
    input.defaultChecked = true;
  }

  const stateLayer = document.createElement("span");
  setAttributes(stateLayer, checkboxStateLayerAttributes);

  const container = document.createElement("span");
  setAttributes(container, checkboxContainerAttributes);

  const svg = document.createElementNS(svgNamespace, "svg");
  setAttributes(svg, checkboxIconAttributes);
  for (const kind of ["check", "dash"] as const) {
    const path = document.createElementNS(svgNamespace, "path");
    setAttributes(path, {
      "data-checkbox-glyph": kind,
      d: checkboxIconPaths[kind],
      pathLength: "1",
    });
    svg.append(path);
  }
  container.append(svg);
  control.append(input, stateLayer, container);

  const label = document.createElement("span");
  setAttributes(label, checkboxLabelAttributes);
  label.textContent = specimen.label;

  field.append(control, label);
  return field;
};

const fillHost = (host: HTMLElement): void => {
  const specimen = specimenFromHost(host);
  host.dataset.uiM3e = "checkbox-host";
  host.dataset.uiM3eWrapper = "";
  if (!Object.hasOwn(host.dataset, "checkboxHost")) {
    host.dataset.checkboxHost = specimen.id;
  }
  host.replaceChildren(createField(host.ownerDocument, specimen));
};

class CheckboxElement extends HTMLElement {
  connectedCallback(): void {
    if (
      this.querySelector(':scope > [data-ui-m3e="checkbox-field"]') === null
    ) {
      fillHost(this);
    }
    attachCheckboxBehavior(this);
  }
}

const tagName = "ui-m3e-checkbox";

if (
  typeof customElements !== "undefined" &&
  customElements.get(tagName) === undefined
) {
  customElements.define(tagName, CheckboxElement);
}
