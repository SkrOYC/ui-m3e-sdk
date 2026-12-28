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

import {
  fabColors,
  fabContainerAttributes,
  fabControlAttributes,
  fabExtendedSizes,
  fabIconAttributes,
  fabIconPath,
  fabLabelAttributes,
  fabSquareSizes,
  fabWrapperAttributes,
  resolveFabProps,
} from "./shared.js";
import type { FabColor, FabProps, FabSize } from "./shared.js";

const tagName = "ui-m3e-fab";
const svgNamespace = "http://www.w3.org/2000/svg";

const attribute = (element: HTMLElement, name: string): string | undefined => {
  const value = element.getAttribute(name);
  return value === null || value === "" ? undefined : value;
};

const createIcon = (document: Document): HTMLSpanElement => {
  const icon = document.createElement("span");
  for (const [name, value] of Object.entries(fabIconAttributes)) {
    icon.setAttribute(name, value);
  }
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(svgNamespace, "path");
  path.setAttribute("d", fabIconPath);
  svg.append(path);
  icon.append(svg);
  return icon;
};

const createControl = (
  document: Document,
  props: FabProps
): HTMLButtonElement => {
  const resolved = resolveFabProps({
    color: props.color,
    extended: props.extended,
    icon: props.icon,
    label: props.label,
    size: props.size,
  });
  const control = document.createElement("button");
  for (const [name, value] of Object.entries(fabControlAttributes(resolved))) {
    if (value !== undefined) {
      control.setAttribute(name, value);
    }
  }
  const container = document.createElement("span");
  for (const [name, value] of Object.entries(fabContainerAttributes)) {
    container.setAttribute(name, value);
  }
  if (resolved.icon) {
    container.append(createIcon(document));
  }
  if (resolved.extended) {
    const label = document.createElement("span");
    for (const [name, value] of Object.entries(fabLabelAttributes)) {
      label.setAttribute(name, value);
    }
    label.textContent = resolved.label;
    container.append(label);
  }
  control.append(container);
  return control;
};

const parseSize = (host: HTMLElement): FabSize | undefined => {
  const value = attribute(host, "size");
  if (value === undefined) {
    return undefined;
  }
  const sizes: readonly FabSize[] = [...fabSquareSizes, ...fabExtendedSizes];
  return sizes.find((size) => size === value);
};

const parseColor = (host: HTMLElement): FabColor | undefined => {
  const value = attribute(host, "color");
  if (value === undefined) {
    return undefined;
  }
  return fabColors.find((color) => color === value);
};

class FabElement extends HTMLElement {
  connectedCallback(): void {
    if (this.querySelector(':scope > [data-ui-m3e="fab"]') !== null) {
      return;
    }
    const label = attribute(this, "label") ?? this.textContent?.trim() ?? "";
    const extended =
      this.hasAttribute("extended") && attribute(this, "extended") !== "false";
    const icon = attribute(this, "icon") !== "false";
    const control = createControl(this.ownerDocument, {
      color: parseColor(this),
      extended,
      icon,
      label,
      size: parseSize(this),
    });
    this.dataset.uiM3e = fabWrapperAttributes["data-ui-m3e"];
    this.dataset.uiM3eWrapper = "";
    this.replaceChildren(control);
  }
}

if (
  typeof customElements !== "undefined" &&
  customElements.get(tagName) === undefined
) {
  customElements.define(tagName, FabElement);
}
