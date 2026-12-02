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

import type { UiDialogElement } from "@ui-sdk/web/dialog";

import { dialogParts } from "../../../core/src/descriptions/dialog/parts.js";

const mark = (
  element: Element,
  attributes: Readonly<Record<string, string | undefined>>
): void => {
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
};

const bubbleOpenChange = (element: HTMLElement): void => {
  const dispatch = element.dispatchEvent.bind(element);
  element.dispatchEvent = (event: Event): boolean => {
    if (
      event instanceof CustomEvent &&
      event.type === "openchange" &&
      !event.bubbles
    ) {
      const detail: unknown = event.detail;
      const proceed = dispatch(
        new CustomEvent(event.type, {
          bubbles: true,
          cancelable: event.cancelable,
          composed: event.composed,
          detail,
        })
      );
      if (!proceed) {
        event.preventDefault();
      }
      return proceed;
    }
    return dispatch(event);
  };
};

let nextPartId = 0;

export const registerDialogFill = (): void => {
  class DialogFillElement extends HTMLElement {
    static readonly observedAttributes = ["open", "dismissible"];

    #pendingOpen: boolean | undefined;
    #timer: ReturnType<typeof setTimeout> | undefined;
    #observer: MutationObserver | undefined;

    get open(): boolean {
      return (
        this.querySelector<UiDialogElement>(":scope > ui-dialog")?.open ??
        this.#pendingOpen ??
        (this.hasAttribute("open") && this.getAttribute("open") !== "false")
      );
    }

    set open(value: boolean) {
      const root = this.querySelector<UiDialogElement>(":scope > ui-dialog");
      if (root === null) {
        this.#pendingOpen = value;
      } else {
        root.open = value;
      }
    }

    get dismissible(): boolean {
      const root = this.querySelector<UiDialogElement>(":scope > ui-dialog");
      return root?.dismissible ?? this.getAttribute("dismissible") !== "false";
    }

    set dismissible(value: boolean) {
      const root = this.querySelector<UiDialogElement>(":scope > ui-dialog");
      if (root === null) {
        this.setAttribute("dismissible", String(value));
      } else {
        root.dismissible = value;
      }
    }

    attributeChangedCallback(
      name: string,
      _oldValue: string | null,
      value: string | null
    ): void {
      const root = this.querySelector<UiDialogElement>(":scope > ui-dialog");
      if (name === "open" && root === null) {
        this.#pendingOpen = undefined;
      } else if (root !== null) {
        if (value === null) {
          root.removeAttribute(name);
        } else {
          root.setAttribute(name, value);
        }
      }
    }

    connectedCallback(): void {
      if (this.ownerDocument.readyState === "loading") {
        this.ownerDocument.addEventListener(
          "DOMContentLoaded",
          this.#schedule,
          {
            once: true,
          }
        );
      } else {
        this.#watch();
      }
    }

    disconnectedCallback(): void {
      this.ownerDocument.removeEventListener(
        "DOMContentLoaded",
        this.#schedule
      );
      clearTimeout(this.#timer);
      this.#observer?.disconnect();
      this.#observer = undefined;
    }

    readonly #schedule = (): void => {
      this.#timer = setTimeout(() => {
        this.#watch();
      }, 0);
    };

    #watch(): void {
      this.#fill();
      if (this.querySelector(":scope > ui-dialog") !== null) {
        return;
      }
      this.#observer = new MutationObserver(() => {
        this.#fill();
        if (this.querySelector(":scope > ui-dialog") !== null) {
          this.#observer?.disconnect();
          this.#observer = undefined;
        }
      });
      this.#observer.observe(this, { childList: true });
    }

    #fill(): void {
      if (
        !this.isConnected ||
        this.querySelector(":scope > ui-dialog") !== null ||
        this.querySelector(":scope > template") === null
      ) {
        return;
      }
      const root = this.ownerDocument.createElement("ui-dialog");
      for (const name of [
        "open",
        "default-open",
        "dismissible",
        "modal",
        "close-on-outside-press",
      ]) {
        const value = this.getAttribute(name);
        if (value !== null) {
          root.setAttribute(name, value);
        }
      }
      bubbleOpenChange(root);
      if (!root.hasAttribute("modal")) {
        root.setAttribute("modal", "true");
      }
      if (!root.hasAttribute("close-on-outside-press")) {
        root.setAttribute("close-on-outside-press", "true");
      }
      mark(root, dialogParts.root);
      for (const name of ["open", "defaultOpen", "dismissible"]) {
        if (Object.hasOwn(this, name)) {
          Reflect.set(root, name, Reflect.get(this, name));
          Reflect.deleteProperty(this, name);
        }
      }
      if (this.#pendingOpen !== undefined) {
        root.open = this.#pendingOpen;
        this.#pendingOpen = undefined;
      }
      this.#transfer(root);
      const nativeTrigger = root.querySelector(":scope > button");
      if (
        nativeTrigger !== null &&
        root.querySelector(":scope > ui-dialog-trigger") === null
      ) {
        const wrapper = this.ownerDocument.createElement("ui-dialog-trigger");
        nativeTrigger.before(wrapper);
        wrapper.append(nativeTrigger);
      }
      this.#fillParts(root);
      this.append(root);
    }

    #transfer(root: HTMLElement): void {
      while (this.firstChild !== null) {
        const child = this.firstChild;
        if (child instanceof HTMLTemplateElement) {
          root.append(child.content);
          child.remove();
        } else {
          root.append(child);
        }
      }
    }

    #fillParts(root: HTMLElement): void {
      for (const [selector, wrapper, part] of [
        ["ui-dialog-trigger", "dialog-trigger-wrapper", dialogParts.trigger],
        ["ui-dialog-close", "dialog-action-wrapper", dialogParts.action],
      ] as const) {
        for (const element of root.querySelectorAll<HTMLElement>(selector)) {
          if (element.closest("ui-dialog, ui-m3e-dialog") !== root) {
            continue;
          }
          element.dataset.uiM3e = wrapper;
          element.dataset.uiM3eWrapper = "";
          let button = element.querySelector(":scope > button");
          if (button === null) {
            button = this.ownerDocument.createElement("button");
            button.append(...element.childNodes);
            element.append(button);
          }
          mark(button, part);
        }
      }
      for (const [selector, tag] of [
        ["ui-dialog-title", "h2"],
        ["ui-dialog-description", "p"],
      ] as const) {
        const parts = [...root.querySelectorAll(selector)].filter(
          (element) => element.closest("ui-dialog, ui-m3e-dialog") === root
        );
        for (const element of parts.slice(0, -1)) {
          const replacement = this.ownerDocument.createElement(tag);
          for (const { name, value } of element.attributes) {
            replacement.setAttribute(name, value);
          }
          if (!replacement.id) {
            do {
              nextPartId += 1;
              replacement.id = `ui-m3e-dialog-part-${nextPartId}`;
            } while (
              this.ownerDocument.querySelector(`[id="${replacement.id}"]`) !==
                null ||
              root.querySelector(`[id="${replacement.id}"]`) !== null
            );
          }
          mark(
            replacement,
            tag === "h2" ? dialogParts.headline : dialogParts.body
          );
          replacement.append(...element.childNodes);
          element.replaceWith(replacement);
        }
      }
      for (const [selector, part] of [
        ["ui-dialog-backdrop", dialogParts.backdrop],
        ["ui-dialog-content", dialogParts.content],
        ["ui-dialog-title", dialogParts.headline],
        ["ui-dialog-description", dialogParts.body],
      ] as const) {
        for (const element of root.querySelectorAll(selector)) {
          if (element.closest("ui-dialog, ui-m3e-dialog") === root) {
            mark(element, part);
          }
        }
      }
      const content = [...root.querySelectorAll("ui-dialog-content")].find(
        (element) => element.closest("ui-dialog, ui-m3e-dialog") === root
      );
      if (content !== undefined) {
        let wrapper: HTMLElement | undefined;
        const children = [...content.children];
        for (const child of children) {
          if (child.localName !== "ui-dialog-close") {
            wrapper = undefined;
            continue;
          }
          if (wrapper === undefined) {
            wrapper = this.ownerDocument.createElement("div");
            mark(wrapper, dialogParts.actions);
            child.before(wrapper);
          }
          wrapper.append(child);
        }
      }
    }
  }
  if (!customElements.get("ui-m3e-dialog")) {
    customElements.define("ui-m3e-dialog", DialogFillElement);
  }
};
