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

import {
  attachSwitchInteractions,
  handleSwitchEnter,
  switchParts,
} from "@ui-m3e-sdk/core/descriptions/switch";
import type { SwitchOptions } from "@ui-m3e-sdk/core/descriptions/switch";
import {
  createSwitchController,
  Switch as FoundationSwitch,
  SwitchThumb,
} from "@ui-sdk/react/switch";
import type { ComponentProps, ReactNode } from "react";
import { useCallback, useState } from "react";

export interface SwitchProps
  extends
    SwitchOptions,
    Omit<ComponentProps<typeof FoundationSwitch>, "children" | "render"> {
  readonly selectedIcon?: ReactNode;
  readonly unselectedIcon?: ReactNode;
}

export const Switch = ({
  controller,
  icons,
  onKeyDown,
  ref,
  selectedIcon,
  unselectedIcon,
  ...attributes
}: SwitchProps): React.JSX.Element => {
  // Keep one fallback controller for the lifetime of the Switch.
  // oxlint-disable-next-line react/hook-use-state
  const [defaultController] = useState(createSwitchController);
  const activeController = controller ?? defaultController;
  const attach = useCallback(
    (control: HTMLButtonElement | null): (() => void) | undefined => {
      if (control === null) {
        return undefined;
      }
      const unbind = attachSwitchInteractions(control, activeController, {
        enter: false,
      });
      const cleanup = typeof ref === "function" ? ref(control) : undefined;
      if (ref !== undefined && ref !== null && typeof ref === "object") {
        ref.current = control;
      }
      return () => {
        unbind();
        if (typeof cleanup === "function") {
          cleanup();
        } else if (typeof ref === "function") {
          ref(null);
        } else if (ref !== undefined && ref !== null) {
          ref.current = null;
        }
      };
    },
    [activeController, ref]
  );

  return (
    <FoundationSwitch
      {...attributes}
      {...switchParts.root({ icons })}
      controller={activeController}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        handleSwitchEnter(
          event.currentTarget,
          event,
          activeController,
          event.nativeEvent
        );
      }}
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
