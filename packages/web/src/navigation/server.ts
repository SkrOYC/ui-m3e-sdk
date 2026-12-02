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
  NavigationDestination,
  NavigationSelection,
} from "../../../core/src/behaviors/navigation/navigation.js";
import { navigationPrimitive } from "../../../core/src/behaviors/navigation/navigation.js";
import { componentPartAttributes } from "../../../core/src/descriptions/adapter.js";
import { navigationDescription } from "../../../core/src/descriptions/navigation/description.js";
import { foundationPartAttributes } from "../server/foundation.js";
import type { MarkupElement } from "../server/markup.js";
import { renderMarkup } from "../server/markup.js";

export interface NavigationProps extends NavigationSelection {
  readonly destinations: readonly NavigationDestination[];
  readonly label: string;
  readonly "data-agent-confirm"?: string;
}

const indicator = componentPartAttributes(navigationDescription, "indicator");
const icon = componentPartAttributes(navigationDescription, "icon");
const label = componentPartAttributes(navigationDescription, "label");

export const navigationMarkup = (props: NavigationProps): MarkupElement => {
  const defaultValue =
    props.value === undefined
      ? (props.defaultValue ?? props.destinations[0]?.value)
      : undefined;
  const instance = navigationPrimitive({
    defaultValue,
    id: "ui-m3e-navigation",
    value: props.value,
  });
  try {
    return {
      tag: "ui-m3e-navigation",
      attributes: {
        "data-ui-m3e": "navigation-wrapper",
        "data-ui-m3e-wrapper": "",
        "default-value": defaultValue,
        value: props.value,
      },
      children: [
        {
          tag: "nav",
          attributes: {
            ...foundationPartAttributes(instance.part("root")),
            "aria-label": props.label,
            "data-agent-confirm": props["data-agent-confirm"],
          },
          children: props.destinations.map((destination) => ({
            tag: "ui-m3e-navigation-item",
            attributes: {
              "data-ui-m3e": "navigation-item-wrapper",
              "data-ui-m3e-wrapper": "",
              label: destination.label,
              value: destination.value,
            },
            children: [
              {
                tag: "button",
                attributes: foundationPartAttributes(
                  instance.part("item", destination)
                ),
                children: [
                  {
                    tag: "span",
                    attributes: { ...indicator, "aria-hidden": "true" },
                  },
                  {
                    tag: "span",
                    attributes: {
                      ...icon,
                      "aria-hidden": "true",
                      "data-ui-m3e-symbol": destination.icon,
                    },
                  },
                  {
                    tag: "span",
                    attributes: label,
                    children: [destination.label],
                  },
                ],
              },
            ],
          })),
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderNavigation = (props: NavigationProps): string =>
  renderMarkup(navigationMarkup(props));
