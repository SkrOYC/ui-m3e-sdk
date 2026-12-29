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

import "@ui-sdk/web/menu";
import {
  attachMenuPress,
  observeMenuInitialClose,
} from "@ui-m3e-sdk/core/descriptions/menu";

import { registerMenuFill } from "./fill.js";

export { menuMarkup, renderMenu } from "./server.js";
export type { MenuProps } from "./server.js";
export type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "@ui-m3e-sdk/core/descriptions/menu";
export type { MenuEvents, UiMenuElement } from "@ui-sdk/web/menu";

const registerMenuHelper = (
  name: string,
  attach: (root: HTMLElement, helper: HTMLElement) => () => void
): void => {
  if (customElements.get(name)) {
    return;
  }
  class MenuHelper extends HTMLElement {
    #stop: (() => void) | undefined;

    connectedCallback(): void {
      const root = this.parentElement;
      if (root !== null && root.matches('ui-menu[data-ui-m3e="menu"]')) {
        this.#stop = attach(root, this);
      }
    }

    disconnectedCallback(): void {
      this.#stop?.();
      this.#stop = undefined;
    }
  }
  customElements.define(name, MenuHelper);
};

if (typeof customElements !== "undefined") {
  registerMenuFill();
  registerMenuHelper("ui-m3e-menu-press", attachMenuPress);
  registerMenuHelper("ui-m3e-menu-adoption", (root, helper) =>
    observeMenuInitialClose(root, () => {
      delete root.dataset.uiM3eMenuInitialOpen;
      helper.remove();
    })
  );
}
