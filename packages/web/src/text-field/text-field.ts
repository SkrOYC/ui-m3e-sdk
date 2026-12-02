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

import "@ui-sdk/web/field";
import "@ui-sdk/web/input";
import {
  formatTextFieldCount,
  watchTextFieldLocale,
} from "../../../core/src/descriptions/text-field/presentation.js";
import { renderTextField } from "./server.js";

const inputMarker = '[data-ui-m3e="text-field-input"]';
const countMarker = '[data-ui-m3e="text-field-count"]';
const fieldTypes = [
  "text",
  "email",
  "password",
  "search",
  "tel",
  "url",
] as const;
let nextId = 0;

const readLength = (host: Element, attribute: string): number | undefined => {
  const raw = host.getAttribute(attribute);
  const value = Number(raw);
  return raw !== null &&
    raw.trim() !== "" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : undefined;
};

export class TextFieldElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "autocomplete",
      "disabled",
      "form",
      "maxlength",
      "minlength",
      "name",
      "pattern",
      "placeholder",
      "readonly",
      "required",
      "type",
      "value",
    ];
  }

  #cleanup: (() => void) | undefined;
  #value: string | undefined;
  #inheritedLocale: string | undefined;

  get input(): HTMLInputElement | null {
    return this.querySelector(inputMarker);
  }

  get value(): string {
    return this.#value ?? this.input?.value ?? this.getAttribute("value") ?? "";
  }

  set value(value: string) {
    const input = this.querySelector("ui-input");
    if (input && this.#value === undefined) {
      input.value = value;
      this.#updateCount();
    } else {
      this.#value = value;
    }
  }

  attributeChangedCallback(
    name: string,
    oldValue: string | null,
    value: string | null
  ): void {
    if (oldValue === value) {
      return;
    }
    const { input } = this;
    if (input === null) {
      return;
    }
    const field = this.querySelector("ui-field");
    if (name === "disabled" || name === "name") {
      if (value === null) {
        field?.removeAttribute(name);
      } else {
        field?.setAttribute(name, value);
      }
    }
    if (name === "placeholder") {
      input.setAttribute(name, value === null || value === "" ? " " : value);
    } else if (name === "type") {
      input.setAttribute(
        name,
        fieldTypes.find((type) => type === value) ?? "text"
      );
    } else if (name === "maxlength" || name === "minlength") {
      const length = readLength(this, name);
      if (length === undefined) {
        input.removeAttribute(name);
      } else {
        input.setAttribute(name, String(length));
      }
    } else if (value === null) {
      input.removeAttribute(name);
    } else {
      input.setAttribute(name, value);
    }
    if (name === "value" || name === "maxlength") {
      this.#updateCount();
    }
    if (name === "required") {
      this.#updateRequired(value !== null);
    }
  }

  connectedCallback(): void {
    this.dataset.uiM3e = "text-field-web-wrapper";
    this.dataset.uiM3eWrapper = "";
    if (Object.hasOwn(this, "value")) {
      const value: unknown = Reflect.get(this, "value");
      Reflect.deleteProperty(this, "value");
      this.#value = String(value);
    }
    if (this.input === null && this.ownerDocument.readyState === "loading") {
      this.ownerDocument.addEventListener("DOMContentLoaded", this.#connect, {
        once: true,
      });
    } else {
      queueMicrotask(this.#connect);
    }
  }

  disconnectedCallback(): void {
    this.ownerDocument.removeEventListener("DOMContentLoaded", this.#connect);
    this.#cleanup?.();
    this.#cleanup = undefined;
  }

  readonly #connect = (): void => {
    if (!this.isConnected || this.#cleanup) {
      return;
    }
    if (this.input === null) {
      this.#fill();
    }
    const foundation = this.querySelector("ui-input");
    if (foundation === null) {
      return;
    }
    if (this.#value !== undefined) {
      queueMicrotask(() => {
        const pending = this.#value;
        if (!this.isConnected || pending === undefined) {
          return;
        }
        this.#value = undefined;
        foundation.value = pending;
        this.#updateCount();
      });
    }

    if (this.querySelector(countMarker) === null) {
      return;
    }

    const update = (): void => {
      queueMicrotask(() => {
        this.#updateCount();
      });
    };
    foundation.addEventListener("valuechange", update);
    const stopWatching = watchTextFieldLocale(this, (locale) => {
      this.#inheritedLocale = locale;
      this.#updateCount();
    });
    const localeObserver = new MutationObserver(this.#updateCount);
    localeObserver.observe(this, { attributeFilter: ["locale"] });
    this.#cleanup = () => {
      foundation.removeEventListener("valuechange", update);
      localeObserver.disconnect();
      stopWatching();
    };
  };

  readonly #updateCount = (): void => {
    const count = this.querySelector(countMarker);
    const { input } = this;
    if (count === null || input === null) {
      return;
    }
    const locale = this.getAttribute("locale") ?? this.#inheritedLocale;
    count.textContent = formatTextFieldCount(
      input.value,
      input.maxLength < 0 ? undefined : input.maxLength,
      locale
    );
  };

  #updateRequired(required: boolean): void {
    const label = this.querySelector('[data-ui-m3e="text-field-label"]');
    if (label === null) {
      return;
    }
    const mark = label.querySelector(
      '[data-ui-m3e="text-field-required-mark"]'
    );
    if (!required) {
      mark?.remove();
    } else if (mark === null) {
      const nextMark = this.ownerDocument.createElement("span");
      nextMark.dataset.uiM3e = "text-field-required-mark";
      nextMark.setAttribute("aria-hidden", "true");
      nextMark.textContent = " *";
      label.append(nextMark);
    }
    const legend = this.querySelector('[data-ui-m3e="text-field-outline-gap"]');
    if (legend !== null) {
      const currentMark = label.querySelector(
        '[data-ui-m3e="text-field-required-mark"]'
      );
      const labelText = [...label.childNodes]
        .filter((node) => node !== currentMark)
        .map((node) => node.textContent ?? "")
        .join("");
      const text = `${labelText}${required ? " *" : ""}`;
      if (legend.textContent !== text) {
        legend.textContent = text;
      }
    }
    for (const part of this.querySelectorAll(
      'ui-field, ui-field-label, [data-ui-m3e="text-field-supporting-text"]'
    )) {
      part.toggleAttribute("data-required", required);
    }
    const error = this.querySelector('[data-ui-m3e="text-field-error-text"]');
    error?.toggleAttribute(
      "data-required",
      required && !error.hasAttribute("hidden")
    );
  }

  #fill(): void {
    const attribute = (name: string): string | undefined =>
      this.getAttribute(name) ?? undefined;
    const leadingIcon = this.querySelector(':scope > [slot="leading-icon"]');
    const trailingIcon = this.querySelector(':scope > [slot="trailing-icon"]');
    nextId += 1;
    const html = renderTextField({
      autocomplete: attribute("autocomplete"),
      defaultValue: attribute("value"),
      disabled: this.hasAttribute("disabled"),
      errorText: attribute("error-text"),
      form: attribute("form"),
      id: attribute("control-id") ?? `ui-m3e-text-field-${String(nextId)}`,
      invalid: this.hasAttribute("invalid")
        ? attribute("invalid") !== "false"
        : undefined,
      label: attribute("label") ?? "",
      leadingIcon: leadingIcon === null ? undefined : [],
      locale: attribute("locale"),
      maxLength: readLength(this, "maxlength"),
      minLength: readLength(this, "minlength"),
      name: attribute("name"),
      pattern: attribute("pattern"),
      placeholder: attribute("placeholder"),
      readOnly: this.hasAttribute("readonly"),
      required: this.hasAttribute("required"),
      showCharacterCount: this.hasAttribute("show-character-count"),
      supportingText: attribute("supporting-text"),
      trailingIcon: trailingIcon === null ? undefined : [],
      type: fieldTypes.find((type) => type === attribute("type")),
      variant: attribute("variant") === "outlined" ? "outlined" : undefined,
    });
    const template = this.ownerDocument.createElement("template");
    template.innerHTML = html;
    if (leadingIcon) {
      template.content
        .querySelector('[data-ui-m3e="text-field-leading-icon"]')
        ?.append(leadingIcon);
    }
    if (trailingIcon) {
      template.content
        .querySelector('[data-ui-m3e="text-field-trailing-icon"]')
        ?.append(trailingIcon);
    }
    const wrapper = template.content.firstElementChild;
    if (wrapper !== null) {
      this.replaceChildren(...wrapper.childNodes);
    }
  }
}

if (!customElements.get("ui-m3e-text-field")) {
  customElements.define("ui-m3e-text-field", TextFieldElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "ui-m3e-text-field": TextFieldElement;
  }
}
