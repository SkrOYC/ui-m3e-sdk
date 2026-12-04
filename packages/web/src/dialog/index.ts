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

import "@ui-sdk/web/dialog";
import "@ui-sdk/web/alert-dialog";
import { registerDialogFill } from "./fill.js";

export { dialogMarkup, renderDialog } from "./server.js";
export type { DialogAction, DialogAnatomyPart, DialogProps } from "./server.js";
export type { DialogEvents, UiDialogElement } from "@ui-sdk/web/dialog";

if (typeof customElements !== "undefined") {
  registerDialogFill();
  class DialogAdoptionElement extends HTMLElement {
    #observer: MutationObserver | undefined;

    connectedCallback(): void {
      const root = this.parentElement;
      if (root === null) {
        return;
      }
      this.#observer = new MutationObserver((records) => {
        if (
          records.some(
            ({ target, oldValue }) =>
              target instanceof HTMLElement &&
              target.parentElement === root &&
              target.dataset.uiM3e === "dialog-content" &&
              (oldValue !== null || Object.hasOwn(target.dataset, "closed"))
          )
        ) {
          delete root.dataset.uiM3eDialogInitialOpen;
          this.remove();
        }
      });
      this.#observer.observe(root, {
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ["data-closed"],
      });
    }

    disconnectedCallback(): void {
      this.#observer?.disconnect();
      this.#observer = undefined;
    }
  }
  if (!customElements.get("ui-m3e-dialog-adoption")) {
    customElements.define("ui-m3e-dialog-adoption", DialogAdoptionElement);
  }
}
