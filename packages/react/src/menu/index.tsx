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

import type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "@ui-m3e-sdk/core/descriptions/menu";
import {
  menuContextKeyDown,
  menuItemTextAttributes,
  menuParts,
  menuRootAttributes,
  attachMenuPress,
  observeMenuInitialClose,
} from "@ui-m3e-sdk/core/descriptions/menu";
import {
  Menu as FoundationMenu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type { ReactElement, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

export type {
  MenuEntry,
  MenuIconPosition,
  MenuItemContent,
  MenuOptions,
} from "@ui-m3e-sdk/core/descriptions/menu";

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
  checkable,
  submenu,
}: {
  readonly item: MenuItemContent;
  readonly icon?: MenuProps["icon"];
  readonly checkable?: boolean;
  readonly submenu?: boolean;
}): ReactElement => (
  <>
    {checkable === true && (
      <span {...menuParts.checkmark} aria-hidden="true">
        ✓
      </span>
    )}
    <ItemIcon item={item} position="leading" icon={icon} />
    <span {...menuParts.text}>
      <span {...menuParts.label}>{item.label}</span>
      {item.supportingText !== undefined && (
        <span {...menuParts.supportingText}>{item.supportingText}</span>
      )}
    </span>
    {item.badge !== undefined && <span {...menuParts.badge}>{item.badge}</span>}
    {item.trailingText !== undefined && (
      <span {...menuParts.trailingText} aria-hidden="true">
        {item.trailingText}
      </span>
    )}
    <ItemIcon item={item} position="trailing" icon={icon} />
    {submenu === true && item.trailingIcon === undefined && (
      <span
        {...menuParts.trailingIcon}
        aria-hidden="true"
        data-menu-submenu-arrow=""
      />
    )}
  </>
);

const itemProps = (item: MenuItemContent) => ({
  ...menuParts.item,
  ...menuItemTextAttributes(item),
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
        {entry.showLabel === true && (
          <div {...menuParts.groupLabel} aria-hidden="true">
            {entry.label}
          </div>
        )}
        {entry.items.map((choice) => (
          <MenuRadioItem {...itemProps(choice)} key={choice.value}>
            <ItemContent item={choice} icon={icon} checkable />
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    );
  }
  if (entry.kind === "group") {
    return (
      <MenuGroup {...menuParts.group} aria-label={entry.label}>
        <div {...menuParts.groupLabel} aria-hidden="true">
          {entry.label}
        </div>
        {entry.items.map((item) => (
          <Entry key={item.value} entry={item} icon={icon} />
        ))}
      </MenuGroup>
    );
  }
  if (entry.kind === "submenu") {
    return (
      <div {...menuParts.submenu} role="none">
        <MenuSub>
          <MenuSubTrigger
            {...menuParts.submenuTrigger}
            {...menuItemTextAttributes(entry)}
            disabled={entry.disabled}
            data-agent-confirm={entry["data-agent-confirm"]}
          >
            <ItemContent item={entry} icon={icon} submenu />
          </MenuSubTrigger>
          <MenuSubContent
            {...menuParts.content}
            aria-label={entry.label}
            keepMounted
          >
            {entry.items.map((item) => (
              <Entry key={item.value} entry={item} icon={icon} />
            ))}
          </MenuSubContent>
        </MenuSub>
      </div>
    );
  }
  if (entry.kind === "checkbox") {
    return (
      <MenuCheckboxItem
        {...itemProps(entry)}
        defaultChecked={entry.defaultChecked}
      >
        <ItemContent item={entry} icon={icon} checkable />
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
  variant,
  motion,
  invoker,
  ...options
}: MenuProps): ReactElement => {
  const [initiallyOpen, setInitiallyOpen] = useState(
    () => options.open ?? options.defaultOpen ?? false
  );
  const root = useRef<HTMLDivElement>(null);
  useEffect(
    () => (root.current === null ? undefined : attachMenuPress(root.current)),
    []
  );
  useEffect(() => {
    let stop: (() => void) | undefined;
    if (initiallyOpen && root.current !== null) {
      stop = observeMenuInitialClose(root.current, () => {
        setInitiallyOpen(false);
      });
    }
    return () => {
      stop?.();
    };
  }, [initiallyOpen]);
  return (
    <div
      {...menuRootAttributes({ variant, motion, invoker })}
      data-ui-m3e-menu-initial-open={initiallyOpen ? "" : undefined}
      ref={root}
    >
      <FoundationMenu {...options}>
        {invoker === "context" ? (
          <MenuContextTrigger
            {...menuParts.contextTrigger}
            onKeyDown={(event) => {
              menuContextKeyDown(event, event.currentTarget);
            }}
            tabIndex={0}
          >
            {label}
          </MenuContextTrigger>
        ) : (
          <MenuTrigger {...menuParts.trigger}>{label}</MenuTrigger>
        )}
        <MenuContent {...menuParts.content} aria-label={label} keepMounted>
          {items.map((entry) => (
            <Entry key={entry.value} entry={entry} icon={icon} />
          ))}
        </MenuContent>
      </FoundationMenu>
    </div>
  );
};
