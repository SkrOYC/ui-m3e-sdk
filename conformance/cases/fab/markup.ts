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
  fabContainerAttributes,
  fabControlAttributes,
  fabIconAttributes,
  fabIconPath,
  fabLabelAttributes,
  fabWrapperAttributes,
  resolveFabProps,
} from "./shared.js";
import type { FabProps } from "./shared.js";

const iconMarkup = (): MarkupElement => ({
  tag: "span",
  attributes: fabIconAttributes,
  children: [
    {
      tag: "svg",
      attributes: {
        "aria-hidden": "true",
        focusable: "false",
        viewBox: "0 0 24 24",
      },
      children: [{ tag: "path", attributes: { d: fabIconPath } }],
    },
  ],
});

export const fabMarkup = (props: FabProps): MarkupElement => {
  const resolved = resolveFabProps(props);
  const children: MarkupNode[] = [];
  if (resolved.icon) {
    children.push(iconMarkup());
  }
  if (resolved.extended) {
    children.push({
      tag: "span",
      attributes: fabLabelAttributes,
      children: [resolved.label],
    });
  }
  return {
    tag: "ui-m3e-fab",
    attributes: {
      ...fabWrapperAttributes,
      color: resolved.color,
      extended: resolved.extended ? "true" : "false",
      icon: resolved.icon ? "true" : "false",
      label: resolved.label,
      size: resolved.size,
    },
    children: [
      {
        tag: "button",
        attributes: fabControlAttributes(resolved),
        children: [
          {
            tag: "span",
            attributes: fabContainerAttributes,
            children,
          },
        ],
      },
    ],
  };
};

export const renderFab = (props: FabProps): string =>
  renderMarkup(fabMarkup(props));
