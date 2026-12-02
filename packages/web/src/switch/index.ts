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

import { switchPrimitive } from "@ui-sdk/core/switch";
import { createParts, wrappedButton } from "@ui-sdk/web";

import { attachSwitchPress } from "../../../core/src/descriptions/switch/press-motion.js";

export { renderSwitch, switchMarkup } from "./server.js";
export type { SwitchProps } from "./server.js";

createParts(switchPrimitive, {
  root: {
    api: ["focus", "getChecked", "setChecked", "toggle"],
    children: {
      input: (host) => host.querySelector(":scope > input"),
      thumb: (host) => host.querySelector("[data-ui-m3e='switch-thumb']"),
    },
    render: (host): (() => void) | undefined => {
      const control = wrappedButton(host);
      if (control instanceof HTMLButtonElement) {
        return attachSwitchPress(control);
      }
      return undefined;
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
    target: wrappedButton,
  },
});
