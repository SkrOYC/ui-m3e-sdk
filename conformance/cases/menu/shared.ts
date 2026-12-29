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
  {
    kind: "action",
    label: "Restore",
    value: "restore",
    leadingIcon: "restore",
    disabled: true,
  },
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

// Material Symbols Outlined 0.51.0 by Google, Apache-2.0. Omit empty contours.
const paths: Readonly<Record<string, string>> = {
  edit: "M200 799V856H257L648 465L591 408ZM290 936H120V766L648 239Q660 228 675 222Q689 216 705 216Q721 216 736 222Q751 228 762 240L817 296Q829 307 835 322Q840 337 840 352Q840 368 835 383Q829 397 817 409Z",
  archive:
    "M320 656L480 816L640 656L584 600L520 664V496H440V664L376 600ZM760 416H200V856H760ZM760 936H200Q167 936 144 913Q120 889 120 856V357Q120 343 125 330Q129 317 138 306L188 245Q199 231 216 224Q232 216 250 216H710Q728 216 745 224Q761 231 772 245L822 306Q831 317 836 330Q840 343 840 357V856Q840 889 817 913Q793 936 760 936ZM250 296L216 336H744L710 296Z",
  arrow_forward:
    "M423 840L647 616H160V536H647L423 312L480 256L800 576L480 896Z",
  download:
    "M680 536L480 736L280 536L336 478L440 582V256H520V582L624 478ZM720 896H240Q207 896 184 873Q160 849 160 816V696H240V816H720V696H800V816Q800 849 777 873Q753 896 720 896Z",
  file_copy:
    "M760 856H320Q287 856 264 833Q240 809 240 776V216Q240 183 264 160Q287 136 320 136H600L840 376V776Q840 809 817 833Q793 856 760 856ZM760 416H560V216H320V776H760ZM600 1016H160Q127 1016 104 993Q80 969 80 936V376H160V936H600Z",
  restore:
    "M480 936Q342 936 240 845Q137 753 122 616H204Q218 720 297 788Q375 856 480 856Q597 856 679 775Q760 693 760 576Q760 459 679 378Q597 296 480 296Q411 296 351 328Q291 360 250 416H360V496H120V256H200V350Q251 286 325 251Q398 216 480 216Q555 216 621 245Q686 273 735 322Q783 370 812 436Q840 501 840 576Q840 651 812 717Q783 782 735 831Q686 879 621 908Q555 936 480 936ZM648 688L592 744L440 592V376H520V560Z",
};

export const iconAttributes = {
  viewBox: "0 96 960 960",
  width: "100%",
  height: "100%",
  fill: "currentColor",
};

export const iconPath = (
  item: MenuItemContent,
  position: MenuIconPosition
): string => {
  const name = position === "leading" ? item.leadingIcon : item.trailingIcon;
  if (name === undefined || paths[name] === undefined) {
    throw new Error(`Missing Menu fixture icon ${name}`);
  }
  return paths[name];
};

export const fixtureIcon = (
  item: MenuItemContent,
  position: MenuIconPosition
) => ({
  tag: "svg",
  attributes: iconAttributes,
  children: [{ tag: "path", attributes: { d: iconPath(item, position) } }],
});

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
        leadingIcon: "download",
        items: [
          { kind: "action", label: "PDF", value: "pdf" },
          { kind: "action", label: "Plain text", value: "text" },
        ],
      },
      {
        kind: "action",
        label: "Duplicate",
        value: "duplicate",
        leadingIcon: "file_copy",
        supportingText: "Keep the original file",
        badge: "New",
      },
      {
        kind: "action",
        label: "Restore",
        value: "restore",
        leadingIcon: "restore",
        disabled: true,
      },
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
  detailed: [
    { kind: "action", label: "Save document", value: "save" },
    {
      kind: "submenu",
      label: "Export",
      value: "export",
      items: [
        { kind: "action", label: "Portable document format", value: "pdf" },
        { kind: "action", label: "Plain text", value: "text" },
      ],
    },
    { kind: "action", label: "Copy", value: "copy" },
  ],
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
