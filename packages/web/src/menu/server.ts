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

import { menu } from "@ui-sdk/core/menu";

import type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "../../../core/src/descriptions/menu/options.js";
import { menuParts } from "../../../core/src/descriptions/menu/parts.js";
import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface MenuProps extends Pick<
  MenuOptions,
  "label" | "items" | "open" | "defaultOpen"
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
  slot: "item" | "separator" | "group" | "trigger" | "content",
  props?: MenuItemContent | { readonly keepMounted: boolean }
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
    children: [
      ...iconMarkup(item, "leading", renderIcon),
      { tag: "span", attributes: menuParts.label, children: [item.label] },
      ...iconMarkup(item, "trailing", renderIcon),
    ],
  };
};

const entryMarkup = (
  instance: Instance,
  entry: MenuEntry,
  renderIcon: MenuProps["icon"]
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
      children: entry.items.map((item) =>
        itemMarkup(instance, item, renderIcon, {
          slot: "radio-item",
          checked: item.value === entry.defaultValue,
        })
      ),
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
}: MenuProps): MarkupElement => {
  const instance = menu({ id, open, defaultOpen });

  try {
    const trigger = menuPartAttributes(instance, "trigger");

    return {
      tag: "ui-menu",
      attributes: {
        ...menuParts.root,
        id,
        role: "none",
        open: open === undefined ? undefined : String(open),
        "default-open":
          defaultOpen === undefined ? undefined : String(defaultOpen),
      },
      children: [
        {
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
            "aria-labelledby": trigger.id,
          },
          children: items.map((entry) => entryMarkup(instance, entry, icon)),
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderMenu = (props: MenuProps): string =>
  renderMarkup(menuMarkup(props));
