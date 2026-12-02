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

"use client";

import { Switch as FoundationSwitch, SwitchThumb } from "@ui-sdk/react/switch";
import type { ComponentProps, ReactNode } from "react";
import { useCallback } from "react";

import { switchParts } from "../../../core/src/descriptions/switch/description.js";
import type { SwitchOptions } from "../../../core/src/descriptions/switch/description.js";
import { attachSwitchPress } from "../../../core/src/descriptions/switch/press-motion.js";

export interface SwitchProps
  extends
    SwitchOptions,
    Omit<ComponentProps<typeof FoundationSwitch>, "children" | "render"> {
  readonly selectedIcon?: ReactNode;
  readonly unselectedIcon?: ReactNode;
}

export const Switch = ({
  icons,
  ref,
  selectedIcon,
  unselectedIcon,
  ...attributes
}: SwitchProps): React.JSX.Element => {
  const attach = useCallback(
    (control: HTMLButtonElement | null): (() => void) | undefined => {
      if (control === null) {
        return undefined;
      }
      const unbind = attachSwitchPress(control);
      const cleanup = typeof ref === "function" ? ref(control) : undefined;
      if (ref !== undefined && ref !== null && typeof ref === "object") {
        ref.current = control;
      }
      return () => {
        unbind?.();
        if (typeof cleanup === "function") {
          cleanup();
        } else if (typeof ref === "function") {
          ref(null);
        } else if (ref !== undefined && ref !== null) {
          ref.current = null;
        }
      };
    },
    [ref]
  );

  return (
    <FoundationSwitch
      {...attributes}
      {...switchParts.root({ icons })}
      ref={attach}
    >
      <span {...switchParts.track} aria-hidden="true">
        <SwitchThumb {...switchParts.thumb}>
          {selectedIcon !== null &&
            selectedIcon !== undefined &&
            (icons === "selected" || icons === "both") && (
              <span {...switchParts.selectedIcon}>{selectedIcon}</span>
            )}
          {unselectedIcon !== null &&
            unselectedIcon !== undefined &&
            (icons === "unselected" || icons === "both") && (
              <span {...switchParts.unselectedIcon}>{unselectedIcon}</span>
            )}
        </SwitchThumb>
      </span>
    </FoundationSwitch>
  );
};
