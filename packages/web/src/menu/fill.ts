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
  menuContextKeyDown,
  menuDescription,
  menuParts,
  menuRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/menu";
import type { UiMenuElement } from "@ui-sdk/web/menu";

import { createFillScheduler } from "../internal/fill-scheduler.js";
import type { FillScheduler } from "../internal/fill-scheduler.js";
import { readChoice } from "../internal/read-choice.js";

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

const bubbleEvents = (element: HTMLElement, types: readonly string[]): void => {
  const dispatch = element.dispatchEvent.bind(element);
  element.dispatchEvent = (event: Event): boolean => {
    if (
      event instanceof CustomEvent &&
      !event.bubbles &&
      types.includes(event.type)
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

export const registerMenuFill = (): void => {
  class MenuFillElement extends HTMLElement {
    static readonly observedAttributes = ["open", "variant", "motion"];

    #pendingOpen: boolean | undefined;
    #fillScheduler: FillScheduler | undefined;
    #observer: MutationObserver | undefined;

    get open(): boolean {
      return (
        this.querySelector<UiMenuElement>(":scope > ui-menu")?.open ??
        this.#pendingOpen ??
        (this.hasAttribute("open") && this.getAttribute("open") !== "false")
      );
    }

    set open(value: boolean) {
      const root = this.querySelector<UiMenuElement>(":scope > ui-menu");
      if (root === null) {
        this.#pendingOpen = value;
      } else {
        root.open = value;
      }
    }

    attributeChangedCallback(
      name: string,
      oldValue: string | null,
      value: string | null
    ): void {
      const root = this.querySelector<UiMenuElement>(":scope > ui-menu");
      if (name !== "open") {
        if (root !== null && oldValue !== value) {
          this.#applyOptions(root, name);
        }
      } else if (root === null) {
        this.#pendingOpen = undefined;
      } else if (value === null) {
        root.removeAttribute(name);
      } else {
        root.setAttribute(name, value);
      }
    }

    connectedCallback(): void {
      this.#fillScheduler = createFillScheduler(
        this.ownerDocument,
        () => {
          this.#watch();
        },
        { deferWhenReady: false }
      );
      this.#fillScheduler.schedule();
    }

    disconnectedCallback(): void {
      this.#fillScheduler?.cancel();
      this.#fillScheduler = undefined;
      this.#observer?.disconnect();
      this.#observer = undefined;
    }

    #watch(): void {
      this.#fill();
      if (this.querySelector(":scope > ui-menu") !== null) {
        return;
      }
      this.#observer = new MutationObserver(() => {
        this.#fill();
        if (this.querySelector(":scope > ui-menu") !== null) {
          this.#observer?.disconnect();
          this.#observer = undefined;
        }
      });
      this.#observer.observe(this, { childList: true });
    }

    #fill(): void {
      if (
        !this.isConnected ||
        this.querySelector(":scope > ui-menu") !== null ||
        this.querySelector(":scope > template") === null
      ) {
        return;
      }
      const root = this.ownerDocument.createElement("ui-menu");
      for (const name of ["open", "default-open"]) {
        const value = this.getAttribute(name);
        if (value !== null) {
          root.setAttribute(name, value);
        }
      }
      bubbleEvents(root, ["openchange", "action"]);
      for (const name of ["open", "defaultOpen"]) {
        if (Object.hasOwn(this, name)) {
          Reflect.set(root, name, Reflect.get(this, name));
          Reflect.deleteProperty(this, name);
        }
      }
      if (this.#pendingOpen !== undefined) {
        root.open = this.#pendingOpen;
        this.#pendingOpen = undefined;
      }
      if (root.open) {
        root.dataset.uiM3eMenuInitialOpen = "";
        const adoption = this.ownerDocument.createElement(
          "ui-m3e-menu-adoption"
        );
        adoption.hidden = true;
        root.append(adoption);
      }
      this.#transfer(root);
      this.#applyOptions(root);
      const press = this.ownerDocument.createElement("ui-m3e-menu-press");
      press.hidden = true;
      root.append(press);
      const nativeTrigger = root.querySelector(":scope > button");
      if (
        nativeTrigger !== null &&
        root.querySelector(":scope > ui-menu-trigger") === null
      ) {
        const wrapper = this.ownerDocument.createElement("ui-menu-trigger");
        nativeTrigger.before(wrapper);
        wrapper.append(nativeTrigger);
      }
      const trigger = [
        ...root.querySelectorAll<HTMLElement>("ui-menu-trigger"),
      ].find(
        (element) =>
          element.closest("ui-menu, ui-menu-sub, ui-m3e-menu") === root
      );
      if (trigger !== undefined) {
        trigger.dataset.uiM3e = "menu-trigger-wrapper";
        trigger.dataset.uiM3eWrapper = "";
        let button = trigger.querySelector(":scope > button");
        if (button === null) {
          button = this.ownerDocument.createElement("button");
          button.append(...trigger.childNodes);
          trigger.append(button);
        }
        mark(button, menuParts.trigger);
      }
      this.#fillContent(root);
      this.append(root);
    }

    #applyOptions(root: HTMLElement, changed?: string): void {
      const contextTrigger = root.querySelector(
        ":scope > ui-menu-context-trigger"
      );
      mark(
        root,
        menuRootAttributes({
          variant: readChoice(
            this,
            menuDescription,
            "variant",
            changed === undefined || changed === "variant"
          ),
          motion: readChoice(
            this,
            menuDescription,
            "motion",
            changed === undefined || changed === "motion"
          ),
          invoker: contextTrigger === null ? "button" : "context",
        })
      );
      if (contextTrigger !== null) {
        mark(contextTrigger, menuParts.contextTrigger);
        if (!contextTrigger.hasAttribute("tabindex")) {
          contextTrigger.setAttribute("tabindex", "0");
        }
      }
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

    #fillItem(item: Element): void {
      mark(item, menuParts.item);
      if (
        item.localName === "ui-menu-checkbox-item" &&
        item instanceof HTMLElement
      ) {
        bubbleEvents(item, ["checkedchange"]);
      }
      if (
        item.querySelector(
          ':scope > [data-ui-m3e="menu-label"], :scope > [data-ui-m3e="menu-text"]'
        ) === null
      ) {
        const label = this.ownerDocument.createElement("span");
        mark(label, menuParts.label);
        label.append(
          ...[...item.childNodes].filter(
            (node) =>
              !(node instanceof Element && node.matches("[data-ui-m3e]"))
          )
        );
        const trailing = item.querySelector(
          ':scope > [data-ui-m3e="menu-trailing-icon"], :scope > [data-ui-m3e="menu-trailing-text"], :scope > [data-ui-m3e="menu-badge"]'
        );
        if (trailing === null) {
          item.append(label);
        } else {
          trailing.before(label);
        }
      }
      for (const position of ["leading", "trailing"] as const) {
        const symbol = item.getAttribute(`${position}-icon`);
        if (
          symbol === null ||
          item.querySelector(
            `:scope > [data-ui-m3e="menu-${position}-icon"]`
          ) !== null
        ) {
          continue;
        }
        const icon = this.ownerDocument.createElement("span");
        mark(
          icon,
          position === "leading"
            ? menuParts.leadingIcon
            : menuParts.trailingIcon
        );
        icon.setAttribute("aria-hidden", "true");
        icon.dataset.uiM3eSymbol = symbol;
        if (position === "leading") {
          item.prepend(icon);
        } else {
          item.append(icon);
        }
      }
      if (
        (item.localName === "ui-menu-checkbox-item" ||
          item.localName === "ui-menu-radio-item") &&
        item.querySelector(':scope > [data-ui-m3e="menu-checkmark"]') === null
      ) {
        const checkmark = this.ownerDocument.createElement("span");
        mark(checkmark, menuParts.checkmark);
        checkmark.setAttribute("aria-hidden", "true");
        checkmark.textContent = "✓";
        item.prepend(checkmark);
      }
    }

    #fillContent(root: HTMLElement): void {
      const content = [
        ...root.querySelectorAll("ui-menu-content, ui-menu-sub-content"),
      ].find(
        (element) =>
          element.closest("ui-menu, ui-menu-sub, ui-m3e-menu") === root
      );
      if (content !== undefined) {
        mark(content, menuParts.content);
        for (const item of content.querySelectorAll(
          "ui-menu-item, ui-menu-checkbox-item, ui-menu-radio-item"
        )) {
          if (item.closest("ui-menu, ui-menu-sub, ui-m3e-menu") !== root) {
            continue;
          }
          this.#fillItem(item);
        }
        for (const group of content.querySelectorAll(
          "ui-menu-group, ui-menu-radio-group"
        )) {
          if (group.closest("ui-menu, ui-menu-sub, ui-m3e-menu") !== root) {
            continue;
          }
          mark(group, menuParts.group);
          const label = group.querySelector(":scope > ui-menu-group-label");
          if (label !== null) {
            mark(label, menuParts.groupLabel);
          }
          if (
            group.localName === "ui-menu-radio-group" &&
            group instanceof HTMLElement
          ) {
            bubbleEvents(group, ["valuechange"]);
          }
        }
        for (const divider of content.querySelectorAll("ui-menu-separator")) {
          if (divider.closest("ui-menu, ui-menu-sub, ui-m3e-menu") === root) {
            mark(divider, menuParts.divider);
          }
        }
        for (const submenu of content.querySelectorAll<HTMLElement>(
          "ui-menu-sub"
        )) {
          if (
            submenu.parentElement?.closest(
              "ui-menu, ui-menu-sub, ui-m3e-menu"
            ) !== root
          ) {
            continue;
          }
          mark(submenu, menuParts.submenu);
          const trigger = submenu.querySelector(":scope > ui-menu-sub-trigger");
          if (trigger !== null) {
            this.#fillItem(trigger);
            mark(trigger, menuParts.submenuTrigger);
            if (
              trigger.querySelector(
                ':scope > [data-ui-m3e="menu-trailing-icon"]'
              ) === null
            ) {
              const arrow = this.ownerDocument.createElement("span");
              mark(arrow, menuParts.trailingIcon);
              arrow.setAttribute("aria-hidden", "true");
              arrow.dataset.menuSubmenuArrow = "";
              trigger.append(arrow);
            }
          }
          this.#fillContent(submenu);
        }
      }
    }
  }
  if (!customElements.get("ui-m3e-menu")) {
    customElements.define("ui-m3e-menu", MenuFillElement);
    document.addEventListener("keydown", (event) => {
      const [trigger] = event.composedPath();
      if (
        trigger instanceof Element &&
        trigger.matches('[data-ui-m3e="menu-context-trigger"]:not([disabled])')
      ) {
        menuContextKeyDown(event, trigger);
      }
    });
  }
};
