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
  Menu as FoundationMenu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type { ReactElement, ReactNode } from "react";

import type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "../../../core/src/descriptions/menu/options.js";
import { menuParts } from "../../../core/src/descriptions/menu/parts.js";

export type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "../../../core/src/descriptions/menu/options.js";

export interface MenuProps extends MenuOptions {
  readonly icon?: (
    item: MenuItemContent,
    position: MenuIconPosition
  ) => ReactNode;
}

const ItemIcon = ({
  item,
  position,
  icon,
}: {
  readonly item: MenuItemContent;
  readonly position: MenuIconPosition;
  readonly icon?: MenuProps["icon"];
}): ReactElement | null => {
  const name = position === "leading" ? item.leadingIcon : item.trailingIcon;
  const part =
    position === "leading" ? menuParts.leadingIcon : menuParts.trailingIcon;
  return name === undefined ? null : (
    <span {...part} aria-hidden="true" data-ui-m3e-symbol={name}>
      {icon?.(item, position)}
    </span>
  );
};

const ItemContent = ({
  item,
  icon,
}: {
  readonly item: MenuItemContent;
  readonly icon?: MenuProps["icon"];
}): ReactElement => (
  <>
    <ItemIcon item={item} position="leading" icon={icon} />
    <span {...menuParts.label}>{item.label}</span>
    <ItemIcon item={item} position="trailing" icon={icon} />
  </>
);

const itemProps = (item: MenuItemContent) => ({
  ...menuParts.item,
  value: item.value,
  label: item.label,
  disabled: item.disabled,
  "data-agent-confirm": item["data-agent-confirm"],
});

const Entry = ({
  entry,
  icon,
}: {
  readonly entry: MenuEntry;
  readonly icon?: MenuProps["icon"];
}): ReactElement => {
  if (entry.kind === "divider") {
    return <MenuSeparator {...menuParts.divider} />;
  }
  if (entry.kind === "radio-group") {
    return (
      <MenuRadioGroup
        {...menuParts.group}
        name={entry.value}
        aria-label={entry.label}
        defaultValue={entry.defaultValue}
      >
        {entry.items.map((choice) => (
          <MenuRadioItem {...itemProps(choice)} key={choice.value}>
            <ItemContent item={choice} icon={icon} />
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    );
  }
  if (entry.kind === "checkbox") {
    return (
      <MenuCheckboxItem
        {...itemProps(entry)}
        defaultChecked={entry.defaultChecked}
      >
        <ItemContent item={entry} icon={icon} />
      </MenuCheckboxItem>
    );
  }
  return (
    <MenuItem {...itemProps(entry)}>
      <ItemContent item={entry} icon={icon} />
    </MenuItem>
  );
};

export const Menu = ({
  label,
  items,
  icon,
  ...options
}: MenuProps): ReactElement => (
  <div {...menuParts.root}>
    <FoundationMenu {...options}>
      <MenuTrigger {...menuParts.trigger}>{label}</MenuTrigger>
      <MenuContent {...menuParts.content} aria-label={label} keepMounted>
        {items.map((entry) => (
          <Entry key={entry.value} entry={entry} icon={icon} />
        ))}
      </MenuContent>
    </FoundationMenu>
  </div>
);
