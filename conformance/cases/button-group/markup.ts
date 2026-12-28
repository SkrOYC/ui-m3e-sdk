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

import { renderMarkup } from "../../../packages/web/src/server/markup.js";
import type {
  MarkupElement,
  MarkupNode,
} from "../../../packages/web/src/server/markup.js";
import {
  groupHostAttributes,
  iconPaths,
  itemAccessibleName,
  itemAttributes,
  itemPart,
} from "./shared.js";
import type { ButtonGroupProps, GroupItem, IconName } from "./shared.js";

export const iconElement = (name: IconName): MarkupElement => ({
  tag: "span",
  attributes: {
    "aria-hidden": "true",
    "data-ui-m3e": "button-leading-icon",
  },
  children: [
    {
      tag: "svg",
      attributes: {
        "aria-hidden": "true",
        focusable: "false",
        viewBox: "0 0 24 24",
      },
      children: [{ tag: "path", attributes: { d: iconPaths[name] } }],
    },
  ],
});

export const iconOnlyElement = (name: IconName): MarkupElement => ({
  tag: "span",
  attributes: {
    "aria-hidden": "true",
    "data-ui-m3e": "icon-button-icon",
  },
  children: [
    {
      tag: "svg",
      attributes: {
        "aria-hidden": "true",
        focusable: "false",
        viewBox: "0 0 24 24",
      },
      children: [{ tag: "path", attributes: { d: iconPaths[name] } }],
    },
  ],
});

const itemChildren = (item: GroupItem): MarkupNode[] => {
  if (item.kind === "icon") {
    return item.icon === undefined ? [] : [iconOnlyElement(item.icon)];
  }
  const children: MarkupNode[] = [];
  if (item.icon !== undefined) {
    children.push(iconElement(item.icon));
  }
  children.push({
    tag: "span",
    attributes: { "data-ui-m3e": "button-label" },
    children: [item.label ?? itemAccessibleName(item)],
  });
  return children;
};

const itemElement = (
  group: ButtonGroupProps,
  item: GroupItem,
  index: number
): MarkupElement => ({
  tag: "button",
  attributes: itemAttributes(group, item, index),
  children: [
    {
      tag: "span",
      attributes: {
        "data-ui-m3e":
          itemPart(item) === "icon-button"
            ? "icon-button-surface"
            : "button-surface",
      },
      children: itemChildren(item),
    },
  ],
});

export const buttonGroupMarkup = (group: ButtonGroupProps): MarkupElement => ({
  tag: "ui-m3e-button-group",
  attributes: groupHostAttributes(group),
  children: group.items.map((item, index) => itemElement(group, item, index)),
});

export const renderButtonGroup = (group: ButtonGroupProps): string =>
  renderMarkup(buttonGroupMarkup(group));
