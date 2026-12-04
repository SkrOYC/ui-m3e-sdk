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

import { cardBehavior, cardTag } from "@ui-m3e-sdk/core/behaviors/card";
import { createParts } from "@ui-sdk/web";

import { cardMarkup } from "./server.js";

export { cardMarkup, renderCard } from "./server.js";
export type { CardProps } from "./server.js";

const controlOf = (host: HTMLElement): HTMLElement | null =>
  host.querySelector(':scope > [data-ui-m3e="card"]');

const isClickable = (host: HTMLElement): boolean =>
  host.hasAttribute("clickable") && host.getAttribute("clickable") !== "false";

const fill = (host: HTMLElement): void => {
  const excluded = new Set([
    "clickable",
    "disabled",
    "hidden",
    "href",
    "variant",
    "data-ui-m3e",
    "data-ui-m3e-wrapper",
  ]);
  const attributes = Object.fromEntries(
    [...host.attributes]
      .filter(({ name }) => !excluded.has(name) && !name.startsWith("on"))
      .map(({ name, value }) => [name, value])
  );
  const variants = ["elevated", "filled", "outlined"] as const;
  const markup = cardMarkup({
    attributes,
    children: [],
    clickable: isClickable(host),
    disabled: host.hasAttribute("disabled"),
    href: host.getAttribute("href") ?? undefined,
    variant: variants.find((value) => value === host.getAttribute("variant")),
  });
  const root = markup.children?.[0];
  if (root === undefined || typeof root === "string") {
    throw new TypeError("Missing Card control.");
  }
  const control = host.ownerDocument.createElement(root.tag);
  for (const [name, value] of Object.entries(root.attributes ?? {})) {
    if (value !== undefined) {
      control.setAttribute(name, value);
    }
  }
  control.append(...host.childNodes);
  host.removeAttribute("id");
  host.dataset.uiM3e = "card-wrapper";
  host.dataset.uiM3eWrapper = "";
  host.append(control);
};

const updateControl = (host: HTMLElement): void => {
  const current = controlOf(host);
  const tag = cardTag({
    clickable: isClickable(host),
    href: host.getAttribute("href") ?? undefined,
  });
  if (current === null || current.localName === tag) {
    return;
  }
  const next = host.ownerDocument.createElement(tag);
  for (const { name, value } of current.attributes) {
    next.setAttribute(name, value);
  }
  next.append(...current.childNodes);
  current.replaceWith(next);
};

const target = (host: HTMLElement): HTMLElement | null => {
  if (
    controlOf(host) === null &&
    !Object.hasOwn(host.dataset, "uiM3eWrapper") &&
    host.ownerDocument.readyState !== "loading"
  ) {
    fill(host);
  }
  return controlOf(host);
};

createParts(cardBehavior, {
  root: {
    api: ["activate"],
    render: (host): (() => void) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const observer = new MutationObserver(() => {
        updateControl(host);
      });
      observer.observe(host, {
        attributes: true,
        attributeFilter: ["clickable", "href"],
      });
      const schedule = (): void => {
        timer = setTimeout(() => {
          if (!host.isConnected) {
            return;
          }
          if (controlOf(host) === null) {
            fill(host);
          }
          updateControl(host);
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
      };
    },
    tag: "ui-m3e-card",
    target,
  },
});
