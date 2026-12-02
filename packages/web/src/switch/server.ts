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

import { switchPrimitive } from "@ui-sdk/core/switch";

import { switchParts } from "../../../core/src/descriptions/switch/description.js";
import type { SwitchOptions } from "../../../core/src/descriptions/switch/description.js";
import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface SwitchProps extends SwitchOptions {
  readonly attributes?: Readonly<Record<string, string | undefined>>;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly disabled?: boolean;
  readonly form?: string;
  readonly name?: string;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly selectedIcon?: readonly MarkupNode[];
  readonly unselectedIcon?: readonly MarkupNode[];
  readonly value?: string;
}

const presence = (value: boolean | undefined): string | undefined =>
  value === true ? "" : undefined;

export const switchMarkup = ({
  attributes,
  checked,
  defaultChecked,
  disabled,
  form,
  icons,
  name,
  readOnly,
  required,
  selectedIcon,
  unselectedIcon,
  value,
}: SwitchProps): MarkupElement => {
  const initiallyChecked = checked ?? defaultChecked;
  const normalizedAttributes = Object.fromEntries(
    Object.entries(attributes ?? {}).map(([attribute, attributeValue]) => [
      attribute.toLowerCase(),
      attributeValue,
    ])
  );
  const instance = switchPrimitive({
    defaultChecked: initiallyChecked,
    disabled,
    form,
    id: normalizedAttributes.id ?? "",
    name,
    readOnly,
    required,
    value,
  });
  try {
    const formAttributes = {
      disabled: presence(disabled),
      form,
      name,
      required: presence(required),
      value,
    };
    const iconParts: MarkupElement[] = [];
    if (
      selectedIcon !== undefined &&
      (icons === "selected" || icons === "both")
    ) {
      iconParts.push({
        attributes: switchParts.selectedIcon,
        children: selectedIcon,
        tag: "span",
      });
    }
    if (
      unselectedIcon !== undefined &&
      (icons === "unselected" || icons === "both")
    ) {
      iconParts.push({
        attributes: switchParts.unselectedIcon,
        children: unselectedIcon,
        tag: "span",
      });
    }

    return {
      attributes: {
        ...formAttributes,
        "data-ui-m3e": "switch-wrapper",
        "data-ui-m3e-wrapper": "",
        "default-checked": presence(initiallyChecked),
        "read-only": presence(readOnly),
      },
      children: [
        {
          attributes: {
            ...normalizedAttributes,
            ...foundationPartAttributes(instance.part("root")),
            ...switchParts.root({ icons }),
          },
          children: [
            {
              attributes: { ...switchParts.track, "aria-hidden": "true" },
              children: [
                {
                  attributes: {
                    ...foundationPartAttributes(instance.part("thumb")),
                    ...switchParts.thumb,
                  },
                  children: iconParts,
                  tag: "span",
                },
              ],
              tag: "span",
            },
          ],
          tag: "button",
        },
        {
          attributes: {
            ...foundationPartAttributes(instance.part("input")),
            checked: presence(initiallyChecked),
          },
          tag: "input",
        },
      ],
      tag: "ui-m3e-switch",
    };
  } finally {
    instance.destroy();
  }
};

export const renderSwitch = (props: SwitchProps): string =>
  renderMarkup(switchMarkup(props));
