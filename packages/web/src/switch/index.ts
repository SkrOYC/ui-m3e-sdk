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

import { attachSwitchInteractions } from "@ui-m3e-sdk/core/descriptions/switch";
import { switchPrimitive } from "@ui-sdk/core/switch";
import { createParts } from "@ui-sdk/web";

import type { MarkupNode } from "../server/markup.js";
import { switchMarkup } from "./server.js";

export { renderSwitch, switchMarkup } from "./server.js";
export type { SwitchProps } from "./server.js";

const controlOf = (host: HTMLElement): HTMLButtonElement | null =>
  host.querySelector(":scope > button");

const elementFromMarkup = (document: Document, node: MarkupNode): Node => {
  if (typeof node === "string") {
    return document.createTextNode(node);
  }
  const element = document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attributes ?? {})) {
    if (value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  for (const child of node.children ?? []) {
    element.append(elementFromMarkup(document, child));
  }
  return element;
};

const fill = (host: HTMLElement): void => {
  const attribute = (name: string): string | undefined =>
    host.getAttribute(name) ?? undefined;
  const enabled = (name: string): boolean =>
    host.hasAttribute(name) && host.getAttribute(name) !== "false";
  const icons = ["none", "selected", "unselected", "both"] as const;
  const selected = [
    ...host.querySelectorAll(':scope > [slot="selected-icon"]'),
  ];
  const unselected = [
    ...host.querySelectorAll(':scope > [slot="unselected-icon"]'),
  ];
  const excluded = new Set([
    "checked",
    "default-checked",
    "disabled",
    "form",
    "hidden",
    "icons",
    "name",
    "read-only",
    "required",
    "value",
    "data-ui-m3e",
    "data-ui-m3e-wrapper",
  ]);
  const attributes = Object.fromEntries(
    [...host.attributes]
      .filter(({ name }) => !excluded.has(name) && !name.startsWith("on"))
      .map(({ name, value }) => [name, value])
  );
  const markup = switchMarkup({
    attributes,
    checked: host.hasAttribute("checked")
      ? enabled("checked")
      : Reflect.get(host, "checked") === true,
    defaultChecked: enabled("default-checked"),
    disabled: host.hasAttribute("disabled"),
    form: attribute("form"),
    icons: icons.find((value) => value === attribute("icons")),
    name: attribute("name"),
    readOnly: enabled("read-only"),
    required: host.hasAttribute("required"),
    selectedIcon: selected.length > 0 ? [] : undefined,
    unselectedIcon: unselected.length > 0 ? [] : undefined,
    value: attribute("value"),
  });
  const children = (markup.children ?? []).map((node) =>
    elementFromMarkup(host.ownerDocument, node)
  );
  const [button] = children;
  if (!(button instanceof HTMLElement)) {
    throw new TypeError("Missing Switch control.");
  }
  const input = children.find((child) => child instanceof HTMLInputElement);
  if (input instanceof HTMLInputElement) {
    const { checked } = input;
    input.defaultChecked = host.hasAttribute("checked")
      ? enabled("checked")
      : enabled("default-checked");
    input.checked = checked;
  }
  button
    .querySelector('[data-ui-m3e="switch-selected-icon"]')
    ?.append(...selected);
  button
    .querySelector('[data-ui-m3e="switch-unselected-icon"]')
    ?.append(...unselected);
  host.removeAttribute("id");
  host.dataset.uiM3e = "switch-wrapper";
  host.dataset.uiM3eWrapper = "";
  host.append(...children);
};

const target = (host: HTMLElement): HTMLButtonElement | null => {
  const control = controlOf(host);
  const checked = Reflect.get(host, "checked") === true;
  if (
    control !== null &&
    (control.getAttribute("aria-checked") === "true") !== checked
  ) {
    const stale = checked ? "data-unchecked" : "data-checked";
    control.removeAttribute(stale);
    host.querySelector('[data-ui-m3e="switch-thumb"]')?.removeAttribute(stale);
  }
  if (
    !host.hasAttribute("checked") &&
    !host.hasAttribute("default-checked") &&
    checked
  ) {
    host.setAttribute("default-checked", "false");
    host.removeAttribute("default-checked");
  }
  if (
    control === null &&
    !Object.hasOwn(host.dataset, "uiM3eWrapper") &&
    host.ownerDocument.readyState !== "loading"
  ) {
    fill(host);
  }
  return controlOf(host);
};

createParts(switchPrimitive, {
  root: {
    api: ["focus", "getChecked", "setChecked", "toggle"],
    children: {
      input: (host) => host.querySelector(":scope > input"),
      thumb: (host) => host.querySelector("[data-ui-m3e='switch-thumb']"),
    },
    render: (host, instance): (() => void) => {
      let control: HTMLElement | null = null;
      let unbind: (() => void) | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const bind = (): void => {
        const next = controlOf(host);
        if (next === control) {
          return;
        }
        unbind?.();
        control = next;
        unbind =
          next instanceof HTMLButtonElement
            ? attachSwitchInteractions(next, instance.api)
            : undefined;
      };
      const observer = new MutationObserver(bind);
      observer.observe(host, { childList: true });
      bind();
      const schedule = (): void => {
        timer = setTimeout(() => {
          if (host.isConnected && controlOf(host) === null) {
            fill(host);
          }
        }, 0);
      };
      if (host.ownerDocument.readyState === "loading") {
        host.ownerDocument.addEventListener("DOMContentLoaded", schedule, {
          once: true,
        });
      } else {
        schedule();
      }
      return () => {
        observer.disconnect();
        host.ownerDocument.removeEventListener("DOMContentLoaded", schedule);
        clearTimeout(timer);
        unbind?.();
      };
    },
    state: {
      checked: {
        get: (api) => api.getChecked(),
        set: (api, checked: unknown) => {
          api.setChecked(checked === true);
        },
      },
    },
    tag: "ui-m3e-switch",
    target,
  },
});
