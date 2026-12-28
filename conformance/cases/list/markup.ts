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
  actionButtonAttributes,
  initialTabStop,
  listContainerAttributes,
  listIconPaths,
  listItemBaseAttributes,
  listPartAttributes,
  listRowAttributes,
  multiActionButtonAttributes,
  multiActionPrimaryAttributes,
  selectOptionAttributes,
} from "./shared.js";
import type {
  ListControlKind,
  ListIconName,
  ListItemSpec,
  ListSpecimen,
} from "./shared.js";

const iconMarkup = (
  name: ListIconName,
  part: "leading" | "trailing",
  directional = false
): MarkupElement => ({
  attributes:
    part === "leading"
      ? listPartAttributes.leadingIcon
      : {
          ...listPartAttributes.trailingIcon,
          ...(directional ? { "data-list-directional": "true" } : {}),
        },
  children: [
    {
      attributes: {
        "aria-hidden": "true",
        focusable: "false",
        viewBox: "0 0 24 24",
      },
      children: [{ attributes: { d: listIconPaths[name] }, tag: "path" }],
      tag: "svg",
    },
  ],
  tag: "span",
});

const controlMarkup = (kind: ListControlKind): MarkupElement => {
  if (kind === "checkbox") {
    return {
      attributes: { ...listPartAttributes.control, "data-control": kind },
      children: [
        {
          attributes: { "data-ui-m3e": "list-control-box" },
          children: [
            {
              attributes: {
                "aria-hidden": "true",
                focusable: "false",
                viewBox: "0 0 18 18",
              },
              children: [
                {
                  attributes: {
                    "data-ui-m3e": "list-control-glyph",
                    d: "M3.6 9L7.2 12.6L14.4 5.4",
                    pathLength: "1",
                  },
                  tag: "path",
                },
              ],
              tag: "svg",
            },
          ],
          tag: "span",
        },
      ],
      tag: "span",
    };
  }
  if (kind === "radio") {
    return {
      attributes: { ...listPartAttributes.control, "data-control": kind },
      children: [
        {
          attributes: { "data-ui-m3e": "list-control-box" },
          children: [
            {
              attributes: { "data-ui-m3e": "list-control-dot" },
              tag: "span",
            },
          ],
          tag: "span",
        },
      ],
      tag: "span",
    };
  }
  return {
    attributes: { ...listPartAttributes.control, "data-control": kind },
    children: [
      {
        attributes: { "data-ui-m3e": "list-control-track" },
        children: [
          {
            attributes: { "data-ui-m3e": "list-control-thumb" },
            tag: "span",
          },
        ],
        tag: "span",
      },
    ],
    tag: "span",
  };
};

const leadingMarkup = (item: ListItemSpec): MarkupElement | undefined => {
  const { leading } = item;
  if (leading === undefined) {
    return undefined;
  }
  let child: MarkupElement;
  if (leading.kind === "icon") {
    child = iconMarkup(leading.icon, "leading");
  } else if (leading.kind === "avatar") {
    child = {
      attributes: listPartAttributes.leadingAvatar,
      children: [leading.text],
      tag: "span",
    };
  } else if (leading.kind === "image") {
    child = {
      attributes: listPartAttributes.leadingImage,
      children: [
        {
          attributes: {
            "aria-hidden": "true",
            focusable: "false",
            viewBox: "0 0 24 24",
          },
          children: [
            {
              attributes: { d: listIconPaths.image },
              tag: "path",
            },
          ],
          tag: "svg",
        },
      ],
      tag: "span",
    };
  } else {
    child = controlMarkup(leading.kind);
  }
  return {
    attributes: listPartAttributes.leading,
    children: [child],
    tag: "span",
  };
};

const trailingMarkup = (item: ListItemSpec): MarkupElement | undefined => {
  const children: MarkupNode[] = [];
  if (item.trailingText !== undefined) {
    children.push({
      attributes: listPartAttributes.trailingText,
      children: [item.trailingText],
      tag: "span",
    });
  }
  const { trailing } = item;
  if (trailing !== undefined) {
    if (trailing.kind === "icon") {
      children.push(
        iconMarkup(trailing.icon, "trailing", trailing.directional === true)
      );
    } else {
      children.push(controlMarkup(trailing.kind));
    }
  }
  if (children.length === 0) {
    return undefined;
  }
  return {
    attributes: listPartAttributes.trailing,
    children,
    tag: "span",
  };
};

const contentMarkup = (item: ListItemSpec): MarkupElement => {
  const children: MarkupNode[] = [];
  if (item.overline !== undefined) {
    children.push({
      attributes: listPartAttributes.overline,
      children: [item.overline],
      tag: "span",
    });
  }
  children.push({
    attributes: listPartAttributes.label,
    children: [item.label],
    tag: "span",
  });
  if (item.supporting !== undefined) {
    children.push({
      attributes: listPartAttributes.supporting,
      children: [item.supporting],
      tag: "span",
    });
  }
  return {
    attributes: listPartAttributes.content,
    children,
    tag: "span",
  };
};

const itemChildren = (
  item: ListItemSpec,
  interactive: boolean
): MarkupNode[] => {
  const children: MarkupNode[] = [];
  const leading = leadingMarkup(item);
  if (leading !== undefined) {
    children.push(leading);
  }
  children.push(contentMarkup(item));
  const trailing = trailingMarkup(item);
  if (trailing !== undefined) {
    children.push(trailing);
  }
  if (interactive) {
    children.push({
      attributes: listPartAttributes.stateLayer,
      tag: "span",
    });
  }
  return children;
};

const dividerMarkup = (): MarkupElement => ({
  attributes: listPartAttributes.divider,
  tag: "div",
});

const multiActionItemMarkup = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  tabStop: string | undefined
): MarkupElement => ({
  attributes: listItemBaseAttributes(item),
  children: [
    {
      attributes: multiActionPrimaryAttributes(specimen, item, tabStop),
      children: itemChildren(item, true),
      tag: "button",
    },
    {
      attributes: listPartAttributes.actions,
      children: (item.actions ?? []).map((action) => ({
        attributes: multiActionButtonAttributes(
          specimen,
          item,
          action,
          tabStop
        ),
        children: [iconMarkup(action.icon, "trailing")],
        tag: "button",
      })),
      tag: "span",
    },
  ],
  tag: "div",
});

const itemNodes = (
  specimen: ListSpecimen,
  item: ListItemSpec,
  tabStop: string | undefined
): MarkupNode[] => {
  const nodes: MarkupNode[] = [];
  if (specimen.kind === "static") {
    nodes.push({
      attributes: {
        ...listItemBaseAttributes(item),
        role: "listitem",
      },
      children: itemChildren(item, false),
      tag: "div",
    });
  } else if (specimen.kind === "select") {
    nodes.push({
      attributes: selectOptionAttributes(specimen, item, tabStop),
      children: itemChildren(item, true),
      tag: "button",
    });
  } else if (specimen.kind === "action") {
    nodes.push({
      attributes: listRowAttributes(item),
      children: [
        {
          attributes: actionButtonAttributes(specimen, item, tabStop),
          children: itemChildren(item, true),
          tag: "button",
        },
      ],
      tag: "div",
    });
  } else {
    nodes.push({
      attributes: listRowAttributes(item),
      children: [multiActionItemMarkup(specimen, item, tabStop)],
      tag: "div",
    });
  }
  if (item.dividerAfter === true) {
    nodes.push(dividerMarkup());
  }
  return nodes;
};

export const listMarkup = (specimen: ListSpecimen): MarkupElement => {
  const tabStop = initialTabStop(specimen);
  const children = specimen.items.flatMap((item) =>
    itemNodes(specimen, item, tabStop)
  );
  return {
    attributes: listContainerAttributes(specimen),
    children,
    tag: "ui-m3e-list",
  };
};

export const renderList = (specimen: ListSpecimen): string =>
  renderMarkup(listMarkup(specimen));

export const renderListChildren = (specimen: ListSpecimen): string =>
  (listMarkup(specimen).children ?? []).map(renderMarkup).join("");
