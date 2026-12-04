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

import { componentPartAttributes } from "../adapter.js";
import { menuDescription } from "./description.js";
import type { MenuItemContent, MenuOptions } from "./options.js";

export const menuContextKeyDown = (
  event: Pick<
    KeyboardEvent,
    "key" | "shiftKey" | "defaultPrevented" | "preventDefault"
  >,
  trigger: Element
): void => {
  if (
    event.defaultPrevented ||
    (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey))
  ) {
    return;
  }
  // Some engines do not dispatch contextmenu for Shift+F10 on a focusable region.
  event.preventDefault();
  trigger.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      composed: true,
    })
  );
};

export const menuItemTextAttributes = (
  item: MenuItemContent
): {
  readonly "aria-label": string | undefined;
  readonly "aria-description": string | undefined;
} => {
  const description = [item.supportingText, item.badge]
    .filter((text) => text !== undefined)
    .join(". ");
  return {
    "aria-label": description === "" ? undefined : item.label,
    "aria-description": description === "" ? undefined : description,
  };
};

export const menuRootAttributes = (
  options: Pick<MenuOptions, "variant" | "motion" | "invoker">
): ReturnType<typeof componentPartAttributes> =>
  componentPartAttributes(menuDescription, "root", options);

export const menuParts: Readonly<
  Record<
    | "root"
    | "trigger"
    | "contextTrigger"
    | "submenu"
    | "submenuTrigger"
    | "content"
    | "item"
    | "group"
    | "divider"
    | "label"
    | "text"
    | "groupLabel"
    | "supportingText"
    | "trailingText"
    | "badge"
    | "checkmark"
    | "leadingIcon"
    | "trailingIcon",
    ReturnType<typeof componentPartAttributes>
  >
> = {
  root: componentPartAttributes(menuDescription, "root"),
  trigger: componentPartAttributes(menuDescription, "trigger"),
  contextTrigger: componentPartAttributes(menuDescription, "context-trigger"),
  submenu: componentPartAttributes(menuDescription, "submenu"),
  submenuTrigger: componentPartAttributes(menuDescription, "submenu-trigger"),
  content: componentPartAttributes(menuDescription, "content"),
  item: componentPartAttributes(menuDescription, "item"),
  group: componentPartAttributes(menuDescription, "group"),
  divider: componentPartAttributes(menuDescription, "divider"),
  label: componentPartAttributes(menuDescription, "label"),
  text: componentPartAttributes(menuDescription, "text"),
  groupLabel: componentPartAttributes(menuDescription, "group-label"),
  supportingText: componentPartAttributes(menuDescription, "supporting-text"),
  trailingText: componentPartAttributes(menuDescription, "trailing-text"),
  badge: componentPartAttributes(menuDescription, "badge"),
  checkmark: componentPartAttributes(menuDescription, "checkmark"),
  leadingIcon: componentPartAttributes(menuDescription, "leading-icon"),
  trailingIcon: componentPartAttributes(menuDescription, "trailing-icon"),
};
