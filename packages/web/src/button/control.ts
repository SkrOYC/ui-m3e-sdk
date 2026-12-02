import { attachButtonPress } from "@ui-m3e-sdk/core/descriptions";
import "@ui-sdk/web/button";
import "@ui-sdk/web/toggle";
import type { ToggleEvents, UiToggleElement } from "@ui-sdk/web/toggle";

import { fillButton } from "./fill.js";

export abstract class ButtonControl extends HTMLElement {
  static readonly observedAttributes: readonly string[] = ["pressed"];

  #unbind: (() => void) | undefined;
  #observer: MutationObserver | undefined;
  #fillTimer: ReturnType<typeof setTimeout> | undefined;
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
      fillButton(this, this.localName === "ui-m3e-icon-button");
    }, 0);
  }

  disconnectedCallback(): void {
    this.#observer?.disconnect();
    clearTimeout(this.#fillTimer);
    this.#fillTimer = undefined;
    this.#observer = undefined;
    this.#unbind?.();
    this.#unbind = undefined;
    this.#toggle = null;
  }

  get pressed(): boolean {
    return this.#toggle?.pressed ?? this.#requestedPressed() ?? false;
  }

  set pressed(value: boolean) {
    this.setAttribute("pressed", String(value));
  }

  attributeChangedCallback(
    _name: string,
    _previous: string | null,
    next: string | null
  ): void {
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
