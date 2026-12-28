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

import { renderMarkup } from "../../../packages/web/src/server/markup.js";
import { attachProgressBehavior } from "./behavior.js";
import { indicatorMarkup } from "./markup.js";
import type { ProgressSpecimen } from "./shared.js";

const attribute = (element: Element, name: string): string | undefined => {
  const value = element.getAttribute(name);
  return value === null || value === "" ? undefined : value;
};

const enabled = (element: Element, name: string): boolean =>
  element.hasAttribute(name) && element.getAttribute(name) !== "false";

const positiveNumber = (value: string | undefined): number | undefined => {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

// oxlint-disable-next-line complexity -- Attribute parsing mirrors the custom element surface.
const specimenFromHost = (host: HTMLElement): ProgressSpecimen => {
  const rawKind = attribute(host, "kind");
  const kind = rawKind === "circular" ? "circular" : "linear";
  const rawState = attribute(host, "state");
  const state = rawState === "determinate" ? "determinate" : "indeterminate";
  const rawTreatment = attribute(host, "treatment");
  const treatment = rawTreatment === "wavy" ? "wavy" : "flat";
  const rawThickness = attribute(host, "thickness");
  let thickness: 4 | 8 | undefined;
  if (rawThickness === "8") {
    thickness = 8;
  } else if (rawThickness === "4") {
    thickness = 4;
  }
  const size = positiveNumber(attribute(host, "size"));
  const width = positiveNumber(attribute(host, "width"));
  const valueText = attribute(host, "value");
  const value =
    state === "determinate"
      ? (positiveNumber(valueText) ?? (valueText === "0" ? 0 : 0))
      : undefined;
  const context =
    attribute(host, "context") === "button" ? "button" : undefined;
  const label =
    attribute(host, "label") ?? host.textContent?.trim() ?? "Progress";
  return {
    ...(context === undefined ? {} : { context }),
    ...(enabled(host, "dual") ? { dual: true } : {}),
    id: attribute(host, "data-progress-host") ?? "bare-progress",
    kind,
    label,
    ...(size === undefined ? {} : { size }),
    state,
    ...(thickness === undefined ? {} : { thickness }),
    ...(treatment === "flat" ? {} : { treatment }),
    ...(value === undefined ? {} : { value }),
    ...(width === undefined ? {} : { width }),
  };
};

class ProgressIndicatorElement extends HTMLElement {
  private initialized = false;

  static get observedAttributes(): readonly string[] {
    return [
      "context",
      "dual",
      "kind",
      "label",
      "size",
      "state",
      "thickness",
      "treatment",
      "value",
      "width",
    ];
  }

  connectedCallback(): void {
    if (!Object.hasOwn(this.dataset, "uiM3eWrapper")) {
      this.dataset.uiM3eWrapper = "";
    }
    if (!this.initialized) {
      this.initialized = true;
      if (
        this.querySelector(':scope > [data-ui-m3e="progress-indicator"]') ===
        null
      ) {
        this.innerHTML = renderMarkup(indicatorMarkup(specimenFromHost(this)));
      }
    }
    attachProgressBehavior(this);
  }

  attributeChangedCallback(
    _name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    if (!this.initialized || oldValue === newValue) {
      return;
    }
    this.innerHTML = renderMarkup(indicatorMarkup(specimenFromHost(this)));
    attachProgressBehavior(this);
  }
}

const tagName = "ui-m3e-progress-indicator";

if (
  typeof customElements !== "undefined" &&
  customElements.get(tagName) === undefined
) {
  customElements.define(tagName, ProgressIndicatorElement);
}
