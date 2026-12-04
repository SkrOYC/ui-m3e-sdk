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

import type { ChangeDetails } from "@ui-sdk/core";
import type {
  MenuActionDetails,
  MenuCheckedChangeDetails,
  MenuOpenChangeReason,
  MenuValueChangeDetails,
} from "@ui-sdk/core/menu";

import type { AdapterOptionsFor } from "../parity.js";
import type { menuDescription } from "./description.js";

export interface MenuItemContent {
  readonly value: string;
  readonly label: string;
  readonly leadingIcon?: string;
  readonly trailingIcon?: string;
  readonly supportingText?: string;
  readonly trailingText?: string;
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly "data-agent-confirm"?: string;
}

export interface MenuAction extends MenuItemContent {
  readonly kind: "action";
}

export interface MenuCheckbox extends MenuItemContent {
  readonly kind: "checkbox";
  readonly defaultChecked?: boolean;
}

export interface MenuRadioGroup {
  readonly kind: "radio-group";
  readonly value: string;
  readonly label: string;
  readonly showLabel?: boolean;
  readonly items: readonly MenuItemContent[];
  readonly defaultValue?: string;
}

export interface MenuGroup {
  readonly kind: "group";
  readonly value: string;
  readonly label: string;
  readonly items: readonly MenuEntry[];
}

export interface MenuSubmenu extends MenuItemContent {
  readonly kind: "submenu";
  readonly items: readonly MenuEntry[];
}

export interface MenuDivider {
  readonly kind: "divider";
  readonly value: string;
}

export type MenuEntry =
  | MenuAction
  | MenuCheckbox
  | MenuGroup
  | MenuRadioGroup
  | MenuSubmenu
  | MenuDivider;
export type MenuIconPosition = "leading" | "trailing";

export interface MenuOptions extends AdapterOptionsFor<typeof menuDescription> {
  readonly label: string;
  readonly items: readonly MenuEntry[];
  readonly open?: boolean;
  readonly defaultOpen?: boolean;
  readonly onAction?: (value: string, details: MenuActionDetails) => unknown;
  readonly onCheckedChange?: (
    checked: boolean,
    details: MenuCheckedChangeDetails
  ) => void;
  readonly onOpenChange?: (
    open: boolean,
    details: ChangeDetails<MenuOpenChangeReason>
  ) => void;
  readonly onValueChange?: (
    value: string,
    details: MenuValueChangeDetails
  ) => void;
}
