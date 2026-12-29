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
} from "@ui-m3e-sdk/core/behaviors/navigation";
import { navigationPrimitive } from "@ui-m3e-sdk/core/behaviors/navigation";
import {
  componentPartAttributes,
  readComponentOptions,
} from "@ui-m3e-sdk/core/descriptions/adapter";
import type { NavigationAppearance } from "@ui-m3e-sdk/core/descriptions/navigation";
import { navigationDescription } from "@ui-m3e-sdk/core/descriptions/navigation";

import { foundationPartAttributes } from "../server/foundation.js";
import type { MarkupElement } from "../server/markup.js";
import { renderMarkup } from "../server/markup.js";

export interface NavigationProps
  extends NavigationAppearance, NavigationSelection {
  readonly destinations: readonly NavigationDestination[];
  readonly label: string;
  readonly header?: MarkupElement | readonly MarkupElement[];
  readonly secondaryLabel?: string;
  readonly "data-agent-confirm"?: string;
}

const indicator = componentPartAttributes(navigationDescription, "indicator");
const icon = componentPartAttributes(navigationDescription, "icon");
const header = componentPartAttributes(navigationDescription, "header");
const heading = componentPartAttributes(
  navigationDescription,
  "secondary-label"
);
const activeIcon = componentPartAttributes(
  navigationDescription,
  "active-icon"
);
const badge = componentPartAttributes(navigationDescription, "badge");
const label = componentPartAttributes(navigationDescription, "label");

export const navigationMarkup = (props: NavigationProps): MarkupElement => {
  const content = props.header;
  const headerContent =
    content !== undefined && "tag" in content ? [content] : content;
  const defaultValue =
    props.value === undefined
      ? (props.defaultValue ?? props.destinations[0]?.value)
      : undefined;
  const appearance = readComponentOptions(navigationDescription, props);
  const instance = navigationPrimitive({
    ...appearance,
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
        "bar-height": appearance.barHeight,
        "default-value": defaultValue,
        "indicator-width": appearance.indicatorWidth,
        layout: appearance.layout,
        "medium-form": appearance.mediumForm,
        "rail-alignment": appearance.railAlignment,
        "rail-width": appearance.railWidth,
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
          children: [
            ...(headerContent === undefined
              ? []
              : [{ tag: "div", attributes: header, children: headerContent }]),
            ...props.destinations.flatMap(
              (destination, index): MarkupElement[] => [
                ...(destination.secondary === true &&
                props.destinations[index - 1]?.secondary !== true &&
                props.secondaryLabel !== undefined
                  ? [
                      {
                        tag: "div",
                        attributes: heading,
                        children: [props.secondaryLabel],
                      },
                    ]
                  : []),
                {
                  tag: "ui-m3e-navigation-item",
                  attributes: {
                    "data-ui-m3e": "navigation-item-wrapper",
                    "data-ui-m3e-wrapper": "",
                    "badge-label": destination.badgeLabel,
                    label: destination.label,
                    secondary: destination.secondary === true ? "" : undefined,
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
                        ...(destination.activeIcon === undefined
                          ? []
                          : [
                              {
                                tag: "span",
                                attributes: {
                                  ...activeIcon,
                                  "aria-hidden": "true",
                                  "data-ui-m3e-symbol": destination.activeIcon,
                                },
                              },
                            ]),
                        ...(destination.badge === undefined
                          ? []
                          : [
                              {
                                tag: "span",
                                attributes: { ...badge, "aria-hidden": "true" },
                                children: [destination.badge],
                              },
                            ]),
                        {
                          tag: "span",
                          attributes: label,
                          children: [destination.label],
                        },
                      ],
                    },
                  ],
                },
              ]
            ),
          ],
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderNavigation = (props: NavigationProps): string =>
  renderMarkup(navigationMarkup(props));
