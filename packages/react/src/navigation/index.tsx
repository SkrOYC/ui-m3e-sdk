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
  NavigationDestination,
  NavigationOptions,
} from "@ui-m3e-sdk/core/behaviors/navigation";
import { navigationPrimitive } from "@ui-m3e-sdk/core/behaviors/navigation";
import {
  componentPartAttributes,
  readComponentOptions,
} from "@ui-m3e-sdk/core/descriptions/adapter";
import { navigationDescription } from "@ui-m3e-sdk/core/descriptions/navigation";
import { createParts } from "@ui-sdk/react/primitive";
import { Fragment } from "react";
import type { JSX, ReactNode } from "react";

export interface NavigationProps extends NavigationOptions {
  readonly destinations: readonly NavigationDestination[];
  readonly label: string;
  readonly header?: ReactNode;
  readonly secondaryLabel?: string;
  readonly "data-agent-confirm"?: string;
}

const { Root, Item } = createParts(navigationPrimitive, {
  root: "nav",
  item: "button",
});
const indicator = componentPartAttributes(navigationDescription, "indicator");
const icon = componentPartAttributes(navigationDescription, "icon");
const headerPart = componentPartAttributes(navigationDescription, "header");
const heading = componentPartAttributes(
  navigationDescription,
  "secondary-label"
);
const activeIcon = componentPartAttributes(
  navigationDescription,
  "active-icon"
);
const badge = componentPartAttributes(navigationDescription, "badge");
const text = componentPartAttributes(navigationDescription, "label");

export const Navigation = ({
  destinations,
  label,
  defaultValue,
  value,
  onValueChange,
  header,
  secondaryLabel,
  "data-agent-confirm": confirmation,
  ...appearance
}: NavigationProps): JSX.Element => (
  <Root
    {...readComponentOptions(navigationDescription, appearance)}
    aria-label={label}
    data-agent-confirm={confirmation}
    defaultValue={
      value === undefined ? (defaultValue ?? destinations[0]?.value) : undefined
    }
    onValueChange={onValueChange}
    value={value}
  >
    {header === undefined ? null : <div {...headerPart}>{header}</div>}
    {destinations.map((destination, index) => (
      <Fragment key={destination.value}>
        {destination.secondary === true &&
        destinations[index - 1]?.secondary !== true &&
        secondaryLabel !== undefined ? (
          <div {...heading}>{secondaryLabel}</div>
        ) : null}
        <Item
          badgeLabel={destination.badgeLabel}
          secondary={destination.secondary}
          label={destination.label}
          value={destination.value}
        >
          <span {...indicator} aria-hidden="true" />
          <span
            {...icon}
            aria-hidden="true"
            data-ui-m3e-symbol={destination.icon}
          />
          {destination.activeIcon === undefined ? null : (
            <span
              {...activeIcon}
              aria-hidden="true"
              data-ui-m3e-symbol={destination.activeIcon}
            />
          )}
          {destination.badge === undefined ? null : (
            <span {...badge} aria-hidden="true">
              {destination.badge}
            </span>
          )}
          <span {...text}>{destination.label}</span>
        </Item>
      </Fragment>
    ))}
  </Root>
);
