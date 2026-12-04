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

import { navigationPrimitive } from "@ui-m3e-sdk/core/behaviors/navigation";
import { createParts, wrappedButton } from "@ui-sdk/web";

export { navigationMarkup, renderNavigation } from "./server.js";
export type { NavigationProps } from "./server.js";

const navigationTarget = (host: HTMLElement): HTMLElement => {
  const existing = host.querySelector<HTMLElement>(":scope > nav");
  if (existing !== null) {
    return existing;
  }
  const nav = host.ownerDocument.createElement("nav");
  for (const name of ["aria-label", "data-agent-confirm"]) {
    const value = host.getAttribute(name);
    if (value !== null) {
      nav.setAttribute(name, value);
      host.removeAttribute(name);
    }
  }
  host.dataset.uiM3e = "navigation-wrapper";
  host.dataset.uiM3eWrapper = "";
  nav.append(...host.childNodes);
  host.append(nav);
  return nav;
};

const registerNavigation = (): void => {
  createParts(navigationPrimitive, {
    root: {
      tag: "ui-m3e-navigation",
      target: navigationTarget,
      options: (host) => {
        if (
          host.hasAttribute("value") ||
          host.hasAttribute("default-value") ||
          Object.hasOwn(host, "value") ||
          Object.hasOwn(host, "defaultValue")
        ) {
          return {};
        }
        const value = host
          .querySelector("ui-m3e-navigation-item")
          ?.getAttribute("value");
        return value === null || value === undefined
          ? {}
          : { defaultValue: value };
      },
      render: (host) => {
        const target = navigationTarget(host);
        const observer = new MutationObserver((records) => {
          for (const record of records) {
            for (const node of record.addedNodes) {
              if (node !== target && node.parentNode === host) {
                target.append(node);
              }
            }
          }
        });
        observer.observe(host, { childList: true });
        return () => {
          observer.disconnect();
        };
      },
      display: "contents",
      api: ["setValue"],
    },
    item: {
      tag: "ui-m3e-navigation-item",
      target: (host) => {
        const existing = host.querySelector(":scope > button, :scope > a");
        if (
          existing !== null &&
          existing.querySelector('[data-ui-m3e="navigation-label"]') !== null
        ) {
          return wrappedButton(host);
        }
        const button = existing ?? host.ownerDocument.createElement("button");
        const content =
          existing === null ? [...host.childNodes] : [...button.childNodes];
        const indicator = host.ownerDocument.createElement("span");
        indicator.dataset.uiM3e = "navigation-indicator";
        indicator.setAttribute("aria-hidden", "true");
        const icon = host.ownerDocument.createElement("span");
        icon.dataset.uiM3e = "navigation-icon";
        icon.setAttribute("aria-hidden", "true");
        const symbol = host.getAttribute("icon");
        if (symbol !== null) {
          icon.dataset.uiM3eSymbol = symbol;
        }
        const label = host.ownerDocument.createElement("span");
        label.dataset.uiM3e = "navigation-label";
        if (content.length === 0) {
          label.textContent = host.getAttribute("label") ?? "";
        } else {
          label.append(...content);
        }
        button.append(indicator, icon);
        const activeSymbol = host.getAttribute("active-icon");
        if (activeSymbol !== null) {
          const activeIcon = host.ownerDocument.createElement("span");
          activeIcon.dataset.uiM3e = "navigation-active-icon";
          activeIcon.dataset.uiM3eSymbol = activeSymbol;
          activeIcon.setAttribute("aria-hidden", "true");
          button.append(activeIcon);
        }
        const badgeText = host.getAttribute("badge");
        if (badgeText !== null) {
          const badge = host.ownerDocument.createElement("span");
          badge.dataset.uiM3e = "navigation-badge";
          badge.setAttribute("aria-hidden", "true");
          badge.textContent = badgeText;
          button.append(badge);
        }
        button.append(label);
        host.dataset.uiM3e = "navigation-item-wrapper";
        host.dataset.uiM3eWrapper = "";
        if (existing === null) {
          host.append(button);
        }
        return wrappedButton(host);
      },
      display: "contents",
    },
  });
};

if (typeof customElements !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", registerNavigation, {
      once: true,
    });
  } else {
    registerNavigation();
  }
}
