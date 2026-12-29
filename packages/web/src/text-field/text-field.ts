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
import "@ui-sdk/web/textarea";
import {
  defaultCharacterCountLabel,
  formatTextFieldCount,
  textFieldDescription,
  watchTextFieldLocale,
} from "@ui-m3e-sdk/core/descriptions/text-field";

import { readChoice } from "../internal/read-choice.js";
import { renderTextField } from "./server.js";

const inputMarker = '[data-ui-m3e="text-field-input"]';
const countMarker = '[data-ui-m3e="text-field-count"]';
const countDescriptionMarker = '[data-ui-m3e="text-field-count-description"]';
const foundationMarker = "ui-input, ui-textarea";
type FoundationControl = HTMLElementTagNameMap["ui-input" | "ui-textarea"];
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

const setOptionalAttribute = (
  element: Element | null,
  name: string,
  value: string | null
): void => {
  if (value === null) {
    element?.removeAttribute(name);
  } else {
    element?.setAttribute(name, value);
  }
};

const mirrorControlAttribute = (
  host: Element,
  control: HTMLInputElement | HTMLTextAreaElement,
  name: string,
  value: string | null
): void => {
  switch (name) {
    case "placeholder": {
      control.setAttribute(name, value === null || value === "" ? " " : value);
      break;
    }
    case "type": {
      if (control instanceof HTMLInputElement) {
        control.type = fieldTypes.find((type) => type === value) ?? "text";
      }
      break;
    }
    case "value": {
      if (control instanceof HTMLTextAreaElement) {
        control.defaultValue = value ?? "";
      } else {
        setOptionalAttribute(control, name, value);
      }
      break;
    }
    case "rows": {
      const rows = readLength(host, name);
      if (control instanceof HTMLTextAreaElement) {
        setOptionalAttribute(
          control,
          name,
          rows === undefined || rows < 1 ? null : String(rows)
        );
      }
      break;
    }
    case "minlength":
    case "maxlength": {
      const length = readLength(host, name);
      setOptionalAttribute(
        control,
        name,
        length === undefined ? null : String(length)
      );
      break;
    }
    default: {
      setOptionalAttribute(control, name, value);
    }
  }
};

export class TextFieldElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      "autocomplete",
      "disabled",
      "form",
      "character-count-label",
      "maxlength",
      "minlength",
      "name",
      "pattern",
      "placeholder",
      "readonly",
      "required",
      "rows",
      "type",
      "value",
    ];
  }

  #cleanup: (() => void) | undefined;
  #value: string | undefined;
  #inheritedLocale: string | undefined;

  get input(): HTMLInputElement | null {
    return this.querySelector(`input${inputMarker}`);
  }

  get control(): HTMLInputElement | HTMLTextAreaElement | null {
    return this.querySelector(inputMarker);
  }

  get value(): string {
    return (
      this.#value ?? this.control?.value ?? this.getAttribute("value") ?? ""
    );
  }

  set value(value: string) {
    const input = this.querySelector<FoundationControl>(foundationMarker);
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
    const { control } = this;
    if (control === null) {
      return;
    }
    if (name === "disabled" || name === "name") {
      setOptionalAttribute(this.querySelector("ui-field"), name, value);
    }
    if (name === "character-count-label") {
      this.#updateCount();
      return;
    }
    if (
      name === "type" &&
      (value === "textarea") !== control instanceof HTMLTextAreaElement
    ) {
      this.#replaceControl(control, value);
      return;
    }
    mirrorControlAttribute(this, control, name, value);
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
    if (this.control === null && this.ownerDocument.readyState === "loading") {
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
    if (this.control === null) {
      this.#fill();
    }
    const foundation = this.querySelector<FoundationControl>(foundationMarker);
    if (foundation === null) {
      return;
    }
    if (this.#value !== undefined) {
      queueMicrotask(() => {
        const pending = this.#value;
        if (!this.isConnected || pending === undefined) {
          return;
        }
        const current = this.querySelector<FoundationControl>(foundationMarker);
        if (current === null) {
          return;
        }
        this.#value = undefined;
        current.value = pending;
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

  #replaceControl(
    control: HTMLInputElement | HTMLTextAreaElement,
    type: string | null
  ): void {
    const foundation = control.closest(foundationMarker);
    if (foundation === null) {
      return;
    }
    const multiline = type === "textarea";
    const next = this.ownerDocument.createElement(
      multiline ? "textarea" : "input"
    );
    for (const attribute of control.attributes) {
      if (
        !["data-slot", "pattern", "rows", "type", "value"].includes(
          attribute.name
        )
      ) {
        next.setAttribute(attribute.name, attribute.value);
      }
    }
    next.dataset.slot = multiline ? "textarea" : "input";
    mirrorControlAttribute(
      this,
      next,
      multiline ? "rows" : "pattern",
      this.getAttribute(multiline ? "rows" : "pattern")
    );
    if (!multiline) {
      mirrorControlAttribute(this, next, "type", type);
    }
    const copy = control.cloneNode(true);
    if (!(
      copy instanceof HTMLInputElement || copy instanceof HTMLTextAreaElement
    )) {
      return;
    }
    const { value: liveValue, defaultValue } = control;
    // Cloning preserves the native dirty-value flag without mutating the live control.
    copy.defaultValue = `${liveValue}x`;
    const dirty = copy.value === liveValue;
    next.defaultValue = defaultValue;
    const normalized = next.cloneNode(true);
    if (!(
      normalized instanceof HTMLInputElement ||
      normalized instanceof HTMLTextAreaElement
    )) {
      return;
    }
    normalized.value = liveValue;
    if (dirty || next.value !== normalized.value) {
      next.value = liveValue;
    }
    const wrapper = this.ownerDocument.createElement(
      multiline ? "ui-textarea" : "ui-input"
    );
    for (const attribute of foundation.attributes) {
      wrapper.setAttribute(attribute.name, attribute.value);
    }
    wrapper.append(next);
    this.#cleanup?.();
    this.#cleanup = undefined;
    foundation.replaceWith(wrapper);
    this.#updateCount();
    if (this.isConnected) {
      queueMicrotask(this.#connect);
    }
  }

  readonly #updateCount = (): void => {
    const count = this.querySelector(countMarker);
    const { control } = this;
    if (count === null || control === null) {
      return;
    }
    const locale = this.getAttribute("locale") ?? this.#inheritedLocale;
    const formatted = formatTextFieldCount(
      control.value,
      control.maxLength < 0 ? undefined : control.maxLength,
      locale
    );
    count.textContent = formatted;
    const description = this.querySelector(countDescriptionMarker);
    if (description !== null) {
      const label =
        this.getAttribute("character-count-label") ??
        defaultCharacterCountLabel;
      description.textContent = `${label} ${formatted}`;
    }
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
    const leadingAdornment = this.querySelector(
      ':scope > [slot="leading-adornment"]'
    );
    const trailingAdornment = this.querySelector(
      ':scope > [slot="trailing-adornment"]'
    );
    nextId += 1;
    const html = renderTextField({
      "aria-describedby": attribute("aria-describedby"),
      adjacentLabel: this.hasAttribute("adjacent-label"),
      autocomplete: attribute("autocomplete"),
      characterCountLabel: attribute("character-count-label"),
      defaultValue: attribute("value"),
      disabled: this.hasAttribute("disabled"),
      errorText: attribute("error-text"),
      form: attribute("form"),
      id: attribute("control-id") ?? `ui-m3e-text-field-${String(nextId)}`,
      invalid: this.hasAttribute("invalid")
        ? attribute("invalid") !== "false"
        : undefined,
      label: attribute("label") ?? "",
      leadingAdornment: leadingAdornment === null ? undefined : [],
      leadingIcon: leadingIcon === null ? undefined : [],
      locale: attribute("locale"),
      maxLength: readLength(this, "maxlength"),
      minLength: readLength(this, "minlength"),
      name: attribute("name"),
      pattern: attribute("pattern"),
      placeholder: attribute("placeholder"),
      prefix: attribute("prefix"),
      readOnly: this.hasAttribute("readonly"),
      required: this.hasAttribute("required"),
      rows: readLength(this, "rows"),
      showCharacterCount: this.hasAttribute("show-character-count"),
      suffix: attribute("suffix"),
      supportOnFocus: this.hasAttribute("support-on-focus"),
      supportingText: attribute("supporting-text"),
      trailingAdornment: trailingAdornment === null ? undefined : [],
      trailingIcon: trailingIcon === null ? undefined : [],
      type:
        attribute("type") === "textarea"
          ? "textarea"
          : fieldTypes.find((type) => type === attribute("type")),
      variant: readChoice(this, textFieldDescription, "variant"),
    });
    const template = this.ownerDocument.createElement("template");
    template.innerHTML = html;
    const leading = leadingAdornment ?? leadingIcon;
    const trailing = trailingAdornment ?? trailingIcon;
    if (leading !== null) {
      template.content
        .querySelector('[data-ui-m3e="text-field-leading-icon"]')
        ?.append(leading);
    }
    if (trailing !== null) {
      template.content
        .querySelector('[data-ui-m3e="text-field-trailing-icon"]')
        ?.append(trailing);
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
