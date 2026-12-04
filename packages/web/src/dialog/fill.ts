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
  dialogParts,
  dialogRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/dialog";
import type { UiAlertDialogElement } from "@ui-sdk/web/alert-dialog";
import type { UiDialogElement } from "@ui-sdk/web/dialog";

const rootTags = "ui-dialog, ui-alert-dialog";
const rootSelector = `:scope > :is(${rootTags})`;
const owners = `${rootTags}, ui-m3e-dialog`;
type FoundationDialogElement = UiDialogElement | UiAlertDialogElement;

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
      const replacement = new CustomEvent(event.type, {
        bubbles: true,
        cancelable: event.cancelable,
        composed: event.composed,
        detail,
      });
      if (event.defaultPrevented) {
        replacement.preventDefault();
      }
      const proceed = dispatch(replacement);
      if (!proceed) {
        event.preventDefault();
      }
      return proceed;
    }
    return dispatch(event);
  };
};

let nextPartId = 0;

const fillAlertScrollDescription = (root: HTMLElement): void => {
  if (root.localName !== "ui-alert-dialog") {
    return;
  }
  const owned = (element: Element): boolean => element.closest(owners) === root;
  const description = [
    ...root.querySelectorAll("ui-alert-dialog-description"),
  ].find(owned);
  const scrollBody = [
    ...root.querySelectorAll<HTMLElement>('[data-ui-m3e="dialog-scroll-body"]'),
  ].findLast(owned);
  if (description === undefined && scrollBody !== undefined) {
    const wrapper = root.ownerDocument.createElement(
      "ui-alert-dialog-description"
    );
    wrapper.append(...scrollBody.childNodes);
    scrollBody.append(wrapper);
  }
};

export const registerDialogFill = (): void => {
  class DialogFillElement extends HTMLElement {
    static readonly observedAttributes = ["open", "dismissible"];

    #pendingOpen: boolean | undefined;
    #timer: ReturnType<typeof setTimeout> | undefined;
    #observer: MutationObserver | undefined;

    get open(): boolean {
      return (
        this.querySelector<FoundationDialogElement>(rootSelector)?.open ??
        this.#pendingOpen ??
        (this.hasAttribute("open") && this.getAttribute("open") !== "false")
      );
    }

    set open(value: boolean) {
      const root = this.querySelector<FoundationDialogElement>(rootSelector);
      if (root === null) {
        this.#pendingOpen = value;
      } else {
        root.open = value;
      }
    }

    get dismissible(): boolean {
      const root = this.querySelector<FoundationDialogElement>(rootSelector);
      return root?.dismissible ?? this.getAttribute("dismissible") !== "false";
    }

    set dismissible(value: boolean) {
      const root = this.querySelector<FoundationDialogElement>(rootSelector);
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
      const root = this.querySelector<FoundationDialogElement>(rootSelector);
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
      if (this.querySelector(rootSelector) !== null) {
        return;
      }
      this.#observer = new MutationObserver(() => {
        this.#fill();
        if (this.querySelector(rootSelector) !== null) {
          this.#observer?.disconnect();
          this.#observer = undefined;
        }
      });
      this.#observer.observe(this, { childList: true });
    }

    #fill(): void {
      if (
        !this.isConnected ||
        this.querySelector(rootSelector) !== null ||
        this.querySelector(":scope > template") === null
      ) {
        return;
      }
      const form = this.getAttribute("form");
      const alert = form === "alert";
      const root = alert
        ? this.ownerDocument.createElement("ui-alert-dialog")
        : this.ownerDocument.createElement("ui-dialog");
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
      if (!alert && !root.hasAttribute("modal")) {
        root.setAttribute("modal", "true");
      }
      if (!alert && !root.hasAttribute("close-on-outside-press")) {
        root.setAttribute("close-on-outside-press", "true");
      }
      mark(
        root,
        dialogRootAttributes(
          form === "adaptive" || form === "alert" ? form : "basic"
        )
      );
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
      const triggerTag = `${root.localName}-trigger`;
      if (
        nativeTrigger !== null &&
        root.querySelector(`:scope > ${triggerTag}`) === null
      ) {
        const wrapper = this.ownerDocument.createElement(triggerTag);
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
      const tag = root.localName;
      fillAlertScrollDescription(root);
      for (const [selector, wrapper, part] of [
        [`${tag}-trigger`, "dialog-trigger-wrapper", dialogParts.trigger],
        [`${tag}-close`, "dialog-action-wrapper", dialogParts.action],
      ] as const) {
        for (const element of root.querySelectorAll<HTMLElement>(selector)) {
          if (element.closest(owners) !== root) {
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
      const tree = this.getRootNode();
      const idScope =
        tree instanceof Document || tree instanceof ShadowRoot
          ? tree
          : this.ownerDocument;
      for (const element of root.querySelectorAll<HTMLElement>(
        `${tag}-title, ${tag}-description`
      )) {
        if (element.closest(owners) !== root) {
          continue;
        }
        const idInUse = (id: string): boolean =>
          [
            ...idScope.querySelectorAll("[id]"),
            ...root.querySelectorAll("[id]"),
          ].some((other) => other !== element && other.id === id);
        if (!element.id || /\s/u.test(element.id) || idInUse(element.id)) {
          do {
            nextPartId += 1;
            element.id = `ui-m3e-dialog-part-${nextPartId}`;
          } while (idInUse(element.id));
        }
      }
      for (const [selector, part] of [
        [`${tag}-backdrop`, dialogParts.backdrop],
        [`${tag}-content`, dialogParts.content],
        [`${tag}-title`, dialogParts.headline],
        [`${tag}-description`, dialogParts.body],
      ] as const) {
        for (const element of root.querySelectorAll(selector)) {
          if (element.closest(owners) === root) {
            mark(element, part);
          }
        }
      }
      const content = [...root.querySelectorAll(`${tag}-content`)].find(
        (element) => element.closest(owners) === root
      );
      if (content !== undefined) {
        let wrapper: HTMLElement | undefined;
        const children = [...content.children];
        for (const child of children) {
          if (child.localName !== `${tag}-close`) {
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
