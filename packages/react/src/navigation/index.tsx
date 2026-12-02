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

import { createParts } from "@ui-sdk/react/primitive";
import type { JSX } from "react";

import type {
  NavigationDestination,
  NavigationOptions,
} from "../../../core/src/behaviors/navigation/navigation.js";
import { navigationPrimitive } from "../../../core/src/behaviors/navigation/navigation.js";
import { componentPartAttributes } from "../../../core/src/descriptions/adapter.js";
import { navigationDescription } from "../../../core/src/descriptions/navigation/description.js";

export interface NavigationProps extends NavigationOptions {
  readonly destinations: readonly NavigationDestination[];
  readonly label: string;
  readonly "data-agent-confirm"?: string;
}

const { Root, Item } = createParts(navigationPrimitive, {
  root: "nav",
  item: "button",
});
const indicator = componentPartAttributes(navigationDescription, "indicator");
const icon = componentPartAttributes(navigationDescription, "icon");
const text = componentPartAttributes(navigationDescription, "label");

export const Navigation = ({
  destinations,
  label,
  defaultValue,
  value,
  onValueChange,
  "data-agent-confirm": confirmation,
}: NavigationProps): JSX.Element => (
  <Root
    aria-label={label}
    data-agent-confirm={confirmation}
    defaultValue={
      value === undefined ? (defaultValue ?? destinations[0]?.value) : undefined
    }
    onValueChange={onValueChange}
    value={value}
  >
    {destinations.map((destination) => (
      <Item
        key={destination.value}
        label={destination.label}
        value={destination.value}
      >
        <span {...indicator} aria-hidden="true" />
        <span
          {...icon}
          aria-hidden="true"
          data-ui-m3e-symbol={destination.icon}
        />
        <span {...text}>{destination.label}</span>
      </Item>
    ))}
  </Root>
);
