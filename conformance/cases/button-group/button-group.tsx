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

import type { JSX } from "react";
import { createElement } from "react";

import {
  groupHostAttributes,
  iconPaths,
  itemAccessibleName,
  itemAttributes,
} from "./shared.js";
import type { ButtonGroupProps, GroupItem } from "./shared.js";

const surfacePart = (item: GroupItem): string =>
  item.kind === "icon" ? "icon-button-surface" : "button-surface";

const childrenOf = (item: GroupItem): JSX.Element[] => {
  if (item.kind === "icon") {
    if (item.icon === undefined) {
      return [];
    }
    return [
      <span aria-hidden="true" data-ui-m3e="icon-button-icon" key="icon">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d={iconPaths[item.icon]} />
        </svg>
      </span>,
    ];
  }
  const children: JSX.Element[] = [];
  if (item.icon !== undefined) {
    children.push(
      <span aria-hidden="true" data-ui-m3e="button-leading-icon" key="leading">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
          <path d={iconPaths[item.icon]} />
        </svg>
      </span>
    );
  }
  children.push(
    <span data-ui-m3e="button-label" key="label">
      {item.label ?? itemAccessibleName(item)}
    </span>
  );
  return children;
};

export const ButtonGroup = ({
  group,
}: {
  readonly group: ButtonGroupProps;
}): JSX.Element => {
  const items = group.items.map((item, index) => {
    const attributes = itemAttributes(group, item, index);
    const { disabled, tabindex, ...rest } = attributes;
    return (
      <button
        {...rest}
        disabled={disabled !== undefined}
        key={item.id}
        tabIndex={tabindex === "0" ? 0 : -1}
        type="button"
      >
        <span data-ui-m3e={surfacePart(item)}>{childrenOf(item)}</span>
      </button>
    );
  });
  return createElement(
    "ui-m3e-button-group",
    groupHostAttributes(group),
    items
  );
};
