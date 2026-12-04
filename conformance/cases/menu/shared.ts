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

import type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "../../../packages/core/src/descriptions/menu/options.js";

export const menuLabel = "File actions";
export const confirmation = "Archive the file";

export const items: readonly MenuEntry[] = [
  {
    kind: "action",
    label: "Rename",
    value: "rename",
    leadingIcon: "edit",
    trailingIcon: "arrow_forward",
  },
  {
    kind: "action",
    label: "Archive",
    value: "archive",
    leadingIcon: "archive",
    "data-agent-confirm": confirmation,
  },
  { kind: "action", label: "Restore", value: "restore", disabled: true },
  { kind: "divider", value: "options" },
  {
    kind: "checkbox",
    label: "Show preview",
    value: "preview",
    defaultChecked: true,
  },
  {
    kind: "radio-group",
    label: "Layout",
    value: "layout",
    defaultValue: "list",
    items: [
      { label: "List", value: "list" },
      { label: "Grid", value: "grid" },
    ],
  },
];

export const fixtureIcon = (
  item: MenuItemContent,
  position: MenuIconPosition
): string => {
  if (position === "trailing") {
    return "→";
  }
  return item.value === "rename" ? "✎" : "▣";
};

export const expressiveItems: readonly MenuEntry[] = [
  {
    kind: "group",
    label: "Manage file",
    value: "manage",
    items: [
      {
        kind: "action",
        label: "Rename",
        value: "rename",
        leadingIcon: "edit",
        trailingText: "F2",
      },
      {
        kind: "submenu",
        label: "Export",
        value: "export",
        items: [
          { kind: "action", label: "PDF", value: "pdf" },
          { kind: "action", label: "Plain text", value: "text" },
        ],
      },
      {
        kind: "action",
        label: "Duplicate",
        value: "duplicate",
        supportingText: "Keep the original file",
        badge: "New",
      },
      { kind: "action", label: "Restore", value: "restore", disabled: true },
    ],
  },
  { kind: "divider", value: "view" },
  {
    kind: "checkbox",
    label: "Show preview",
    value: "preview",
    defaultChecked: true,
  },
  { kind: "checkbox", label: "Show details", value: "details" },
  {
    kind: "radio-group",
    label: "Layout",
    value: "layout",
    showLabel: true,
    defaultValue: "list",
    items: [
      { label: "List", value: "list" },
      { label: "Grid", value: "grid" },
    ],
  },
];

export const longItems: readonly MenuEntry[] = Array.from(
  { length: 10 },
  (_, index) => ({
    kind: "action",
    label: `Download a copy of the quarterly operations report, version ${index + 1}`,
    value: `report-${index + 1}`,
  })
);

export const fixtureEntries: Readonly<Record<string, readonly MenuEntry[]>> = {
  default: items,
  expressive: expressiveItems,
  long: longItems,
};

export type FixtureOptions = Pick<
  MenuOptions,
  | "defaultOpen"
  | "open"
  | "items"
  | "invoker"
  | "variant"
  | "motion"
  | "onAction"
  | "onCheckedChange"
  | "onOpenChange"
  | "onValueChange"
> & { readonly controlled?: boolean };
