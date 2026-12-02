import { attachButtonPress } from "@ui-m3e-sdk/core/descriptions/button";
import "@ui-sdk/web/button";
import "@ui-sdk/web/toggle";
import type { ToggleEvents, UiToggleElement } from "@ui-sdk/web/toggle";

import { fillButton } from "./fill.js";
import { preparedAttribute } from "./prepared.js";

export abstract class ButtonControl extends HTMLElement {
  static readonly observedAttributes: readonly string[] = [
    "pressed",
    "disabled",
    "focusable-when-disabled",
  ];

  #unbind: (() => void) | undefined;
  #observer: MutationObserver | undefined;
  #fillTimer: ReturnType<typeof setTimeout> | undefined;
  #foundation: HTMLElement | null = null;
  #control: HTMLButtonElement | null = null;
  #controlType: HTMLButtonElement["type"] | undefined;
  readonly #pendingOptions = new Set<string>();
  #toggle: UiToggleElement | null = null;
  #proposing = false;
  #syncing = false;

  connectedCallback(): void {
    if (Object.hasOwn(this, "pressed")) {
      const value: unknown = Reflect.get(this, "pressed");
      Reflect.deleteProperty(this, "pressed");
      this.pressed = Boolean(value);
    }
    if (this.#connect()) {
      return;
    }
    this.#observer = new MutationObserver(() => {
      if (this.#connect()) {
        this.#observer?.disconnect();
        this.#observer = undefined;
      }
    });
    this.#observer.observe(this, { childList: true, subtree: true });
    if (this.ownerDocument.readyState === "loading") {
      this.ownerDocument.addEventListener(
        "DOMContentLoaded",
        this.#scheduleFill,
        { once: true }
      );
    } else {
      this.#scheduleFill();
    }
  }

  readonly #scheduleFill = (): void => {
    this.#fillTimer = setTimeout(() => {
      this.#fillTimer = undefined;
      if (
        !this.isConnected ||
        this.querySelector(":scope > :is(ui-button, ui-toggle)") !== null
      ) {
        return;
      }
      this.dataset.uiM3e =
        this.localName === "ui-m3e-icon-button"
          ? "icon-button-wrapper"
          : "button-wrapper";
      this.dataset.uiM3eWrapper = "";
      fillButton(this, this.localName === "ui-m3e-icon-button");
    }, 0);
  };

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    this.ownerDocument.removeEventListener(
      "DOMContentLoaded",
      this.#scheduleFill
    );
    clearTimeout(this.#fillTimer);
    this.#fillTimer = undefined;
    this.#observer = undefined;
    this.#unbind?.();
    this.#unbind = undefined;
    this.#toggle = null;
    this.#foundation = null;
    this.#control = null;
  }

  get pressed(): boolean {
    return this.#toggle?.pressed ?? this.#requestedPressed() ?? false;
  }

  set pressed(value: boolean) {
    this.setAttribute("pressed", String(value));
  }

  attributeChangedCallback(
    name: string,
    _previous: string | null,
    next: string | null
  ): void {
    if (name !== "pressed") {
      if (this.#foundation === null) {
        this.#pendingOptions.add(name);
      } else {
        if (next === null || next === "false") {
          this.#foundation.removeAttribute(name);
        } else {
          this.#foundation.setAttribute(name, next);
        }
        this.#syncDisabled();
      }
      return;
    }
    if (!this.#proposing && next !== null && this.#toggle !== null) {
      this.#syncing = true;
      try {
        this.#toggle.pressed = next !== "false";
      } finally {
        this.#syncing = false;
      }
    }
  }

  protected abstract checkControl(control: HTMLButtonElement): void;

  #syncDisabled(): void {
    const foundation = this.#foundation;
    const control = this.#control;
    if (foundation === null || control === null) {
      return;
    }
    const disabled = foundation.hasAttribute("disabled");
    const focusable = foundation.hasAttribute("focusable-when-disabled");
    control.type =
      disabled && focusable ? "button" : (this.#controlType ?? control.type);
  }

  #requestedPressed(): boolean | undefined {
    const value = this.getAttribute("pressed");
    return value === null ? undefined : value !== "false";
  }

  readonly #onPressedChange = (event: ToggleEvents["pressedchange"]): void => {
    if (this.#syncing) {
      return;
    }
    const controlled = this.hasAttribute("pressed");
    this.#proposing = true;
    try {
      const accepted = this.dispatchEvent(
        new CustomEvent("pressedchange", {
          cancelable: true,
          detail: event.detail,
        })
      );
      if (
        !accepted ||
        (controlled && this.#requestedPressed() !== event.detail.value)
      ) {
        event.preventDefault();
      }
    } finally {
      this.#proposing = false;
    }
  };

  #connect(): boolean {
    const control = this.querySelector(
      ":scope > :is(ui-button, ui-toggle) > button"
    );
    if (!(control instanceof HTMLButtonElement)) {
      return false;
    }
    const foundation = control.parentElement;
    if (foundation === null) {
      return false;
    }
    this.#foundation = foundation;
    this.#control = control;
    const requestedType = this.getAttribute("type");
    if (this.#controlType === undefined) {
      if (foundation.localName === "ui-toggle") {
        this.#controlType = "button";
      } else if (
        requestedType === "submit" ||
        requestedType === "reset" ||
        requestedType === "button"
      ) {
        this.#controlType = requestedType;
      } else {
        this.#controlType = control.type;
      }
    }
    for (const name of ["disabled", "focusable-when-disabled"]) {
      if (
        this.hasAttribute(preparedAttribute) ||
        this.hasAttribute(name) ||
        this.#pendingOptions.has(name)
      ) {
        const value = this.getAttribute(name);
        if (value === null || value === "false") {
          foundation.removeAttribute(name);
        } else {
          foundation.setAttribute(name, value);
        }
      } else if (foundation.hasAttribute(name)) {
        const value = foundation.getAttribute(name);
        if (value !== null && value !== "false") {
          this.setAttribute(name, value);
        }
      }
    }
    this.#pendingOptions.clear();
    this.#syncDisabled();
    this.ownerDocument.removeEventListener(
      "DOMContentLoaded",
      this.#scheduleFill
    );
    clearTimeout(this.#fillTimer);
    this.#fillTimer = undefined;
    this.checkControl(control);
    const unbind = attachButtonPress(control);
    const toggle = this.querySelector<UiToggleElement>(":scope > ui-toggle");
    this.#toggle = toggle;
    const requested = this.#requestedPressed();
    if (toggle !== null && requested !== undefined) {
      this.#syncing = true;
      try {
        toggle.pressed = requested;
      } finally {
        this.#syncing = false;
      }
    }
    toggle?.addEventListener("pressedchange", this.#onPressedChange);
    const blockDisabled = (event: MouseEvent): void => {
      if (
        control.contains(event.target instanceof Node ? event.target : null) &&
        control.matches(':disabled, [aria-disabled="true"]')
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.addEventListener("click", blockDisabled, true);
    this.#unbind = () => {
      unbind();
      toggle?.removeEventListener("pressedchange", this.#onPressedChange);
      this.removeEventListener("click", blockDisabled, true);
    };
    return true;
  }
}

export const defineControl = (
  tag: string,
  element: CustomElementConstructor
): void => {
  if (!customElements.get(tag)) {
    customElements.define(tag, element);
  }
};
