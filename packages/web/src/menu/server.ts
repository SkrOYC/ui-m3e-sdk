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
  MenuSubmenu,
} from "@ui-m3e-sdk/core/descriptions/menu";
import {
  menuItemTextAttributes,
  menuParts,
  menuRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/menu";
import { menu } from "@ui-sdk/core/menu";

import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface MenuProps extends Pick<
  MenuOptions,
  "label" | "items" | "open" | "defaultOpen" | "variant" | "motion" | "invoker"
> {
  readonly id: string;
  readonly icon?: (
    item: MenuItemContent,
    position: MenuIconPosition
  ) => MarkupNode;
}

type Instance = ReturnType<typeof menu>;

const menuPartAttributes = (
  instance: Instance,
  slot:
    | "item"
    | "separator"
    | "group"
    | "trigger"
    | "context-trigger"
    | "content",
  props?:
    | MenuItemContent
    | { readonly keepMounted: boolean }
    | { readonly disabled?: boolean }
): ReturnType<typeof foundationPartAttributes> =>
  // The generic beta.17 Menu primitive erases the return type of part().
  // oxlint-disable-next-line typescript/no-unsafe-argument
  foundationPartAttributes(instance.part(slot, props));

const itemRoles = {
  item: "menuitem",
  "checkbox-item": "menuitemcheckbox",
  "radio-item": "menuitemradio",
} as const;

const iconMarkup = (
  item: MenuItemContent,
  position: MenuIconPosition,
  renderIcon: MenuProps["icon"]
): readonly MarkupNode[] => {
  const symbol = position === "leading" ? item.leadingIcon : item.trailingIcon;
  if (symbol === undefined) {
    return [];
  }
  const part =
    position === "leading" ? menuParts.leadingIcon : menuParts.trailingIcon;
  return [
    {
      tag: "span",
      attributes: {
        ...part,
        "aria-hidden": "true",
        "data-ui-m3e-symbol": symbol,
      },
      children: renderIcon === undefined ? [] : [renderIcon(item, position)],
    },
  ];
};

interface CheckedItem {
  readonly slot: "checkbox-item" | "radio-item";
  readonly checked: boolean;
}

const itemChildren = (
  item: MenuItemContent,
  icon: MenuProps["icon"],
  checkable = false,
  submenu = false
): readonly MarkupNode[] => [
  ...(checkable
    ? [
        {
          tag: "span",
          attributes: { ...menuParts.checkmark, "aria-hidden": "true" },
          children: ["✓"],
        },
      ]
    : []),
  ...iconMarkup(item, "leading", icon),
  {
    tag: "span",
    attributes: menuParts.text,
    children: [
      { tag: "span", attributes: menuParts.label, children: [item.label] },
      ...(item.supportingText === undefined
        ? []
        : [
            {
              tag: "span",
              attributes: menuParts.supportingText,
              children: [item.supportingText],
            },
          ]),
    ],
  },
  ...(item.badge === undefined
    ? []
    : [{ tag: "span", attributes: menuParts.badge, children: [item.badge] }]),
  ...(item.trailingText === undefined
    ? []
    : [
        {
          tag: "span",
          attributes: { ...menuParts.trailingText, "aria-hidden": "true" },
          children: [item.trailingText],
        },
      ]),
  ...iconMarkup(item, "trailing", icon),
  ...(submenu && item.trailingIcon === undefined
    ? [
        {
          tag: "span",
          attributes: {
            ...menuParts.trailingIcon,
            "aria-hidden": "true",
            "data-menu-submenu-arrow": "",
          },
          children: [],
        },
      ]
    : []),
];

const groupLabelMarkup = (label: string): MarkupElement => ({
  tag: "div",
  attributes: { ...menuParts.groupLabel, "aria-hidden": "true" },
  children: [label],
});

const itemMarkup = (
  instance: Instance,
  item: MenuItemContent,
  renderIcon: MenuProps["icon"],
  selection?: CheckedItem
): MarkupElement => {
  const slot = selection?.slot ?? "item";
  return {
    tag: `ui-menu-${slot}`,
    attributes: {
      ...menuPartAttributes(instance, "item", item),
      ...menuParts.item,
      ...menuItemTextAttributes(item),
      "data-slot": `menu-${slot}`,
      role: itemRoles[slot],
      "aria-checked":
        selection === undefined ? undefined : String(selection.checked),
      "data-checked": selection?.checked === true ? "" : undefined,
      "data-unchecked": selection?.checked === false ? "" : undefined,
      "default-checked":
        slot === "checkbox-item" && selection?.checked === true
          ? ""
          : undefined,
      "data-agent-confirm": item["data-agent-confirm"],
      disabled: item.disabled === true ? "" : undefined,
      label: item.label,
      value: item.value,
    },
    children: itemChildren(item, renderIcon, selection !== undefined),
  };
};

const submenuMarkup = (
  instance: Instance,
  entry: MenuSubmenu,
  icon: MenuProps["icon"],
  id: string
): MarkupElement => {
  const submenu = menu({ id, parent: instance.api });
  try {
    return {
      tag: "ui-menu-sub",
      attributes: { ...menuParts.submenu, id, role: "none" },
      children: [
        {
          tag: "ui-menu-sub-trigger",
          attributes: {
            ...menuPartAttributes(submenu, "trigger", {
              disabled: entry.disabled,
            }),
            ...menuParts.submenuTrigger,
            ...menuItemTextAttributes(entry),
            "data-agent-confirm": entry["data-agent-confirm"],
            disabled: entry.disabled === true ? "" : undefined,
          },
          children: itemChildren(entry, icon, false, true),
        },
        {
          tag: "ui-menu-sub-content",
          attributes: {
            ...menuPartAttributes(submenu, "content", { keepMounted: true }),
            ...menuParts.content,
            "aria-label": entry.label,
            "keep-mounted": "",
          },
          children: entry.items.map((item, index) =>
            entryMarkup(submenu, item, icon, `${id}-${index}`)
          ),
        },
      ],
    };
  } finally {
    submenu.destroy();
  }
};

const entryMarkup = (
  instance: Instance,
  entry: MenuEntry,
  renderIcon: MenuProps["icon"],
  id: string
): MarkupElement => {
  if (entry.kind === "divider") {
    return {
      tag: "ui-menu-separator",
      attributes: {
        ...menuPartAttributes(instance, "separator"),
        ...menuParts.divider,
      },
    };
  }
  if (entry.kind === "group") {
    return {
      tag: "ui-menu-group",
      attributes: {
        ...menuPartAttributes(instance, "group"),
        ...menuParts.group,
        role: "group",
        "aria-label": entry.label,
      },
      children: [
        groupLabelMarkup(entry.label),
        ...entry.items.map((item, index) =>
          entryMarkup(instance, item, renderIcon, `${id}-${index}`)
        ),
      ],
    };
  }
  if (entry.kind === "submenu") {
    return submenuMarkup(instance, entry, renderIcon, id);
  }
  if (entry.kind === "radio-group") {
    return {
      tag: "ui-menu-radio-group",
      attributes: {
        ...menuPartAttributes(instance, "group"),
        ...menuParts.group,
        "data-slot": "menu-radio-group",
        "aria-label": entry.label,
        "default-value": entry.defaultValue,
        name: entry.value,
      },
      children: [
        ...(entry.showLabel === true ? [groupLabelMarkup(entry.label)] : []),
        ...entry.items.map((item) =>
          itemMarkup(instance, item, renderIcon, {
            slot: "radio-item",
            checked: item.value === entry.defaultValue,
          })
        ),
      ],
    };
  }
  return itemMarkup(
    instance,
    entry,
    renderIcon,
    entry.kind === "checkbox"
      ? {
          slot: "checkbox-item",
          checked: entry.defaultChecked ?? false,
        }
      : undefined
  );
};

export const menuMarkup = ({
  id,
  label,
  items,
  icon,
  open,
  defaultOpen,
  variant,
  motion,
  invoker,
}: MenuProps): MarkupElement => {
  const instance = menu({ id, open, defaultOpen });

  try {
    const trigger = menuPartAttributes(instance, "trigger");

    return {
      tag: "ui-menu",
      attributes: {
        ...menuRootAttributes({ variant, motion, invoker }),
        "data-ui-m3e-menu-initial-open":
          (open ?? defaultOpen) === true ? "" : undefined,
        id,
        role: "none",
        open: open === undefined ? undefined : String(open),
        "default-open":
          defaultOpen === undefined ? undefined : String(defaultOpen),
      },
      children: [
        { tag: "ui-m3e-menu-press", attributes: { hidden: "" } },
        ...((open ?? defaultOpen) === true
          ? [{ tag: "ui-m3e-menu-adoption", attributes: { hidden: "" } }]
          : []),
        invoker === "context"
          ? {
              tag: "ui-menu-context-trigger",
              attributes: {
                ...menuParts.contextTrigger,
                tabindex: "0",
              },
              children: [label],
            }
          : {
              tag: "ui-menu-trigger",
              attributes: {
                "data-ui-m3e": "menu-trigger-wrapper",
                "data-ui-m3e-wrapper": "",
                role: "none",
              },
              children: [
                {
                  tag: "button",
                  attributes: {
                    ...trigger,
                    ...menuParts.trigger,
                  },
                  children: [label],
                },
              ],
            },
        {
          tag: "ui-menu-content",
          attributes: {
            ...menuPartAttributes(instance, "content", { keepMounted: true }),
            ...menuParts.content,
            "keep-mounted": "",
            "aria-label": label,
            "aria-labelledby": invoker === "context" ? undefined : trigger.id,
          },
          children: items.map((entry, index) =>
            entryMarkup(instance, entry, icon, `${id}-submenu-${index}`)
          ),
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderMenu = (props: MenuProps): string =>
  renderMarkup(menuMarkup(props));
