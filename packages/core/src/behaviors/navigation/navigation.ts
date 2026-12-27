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
  BaseSlotProps,
  ChangeDetails,
  SlotDefinition,
  SlotFactory,
} from "@ui-sdk/core";
import { createChange, definePrimitive, elements } from "@ui-sdk/core";

import { componentPartAttributes } from "../../descriptions/adapter.js";
import type { NavigationAppearance } from "../../descriptions/navigation/description.js";
import { navigationDescription } from "../../descriptions/navigation/description.js";
import { uiM3eAttributePrefix } from "../../diagnostics/prefix.js";
import { markerAttributeName } from "../../theme/brands.js";

export interface NavigationDestination {
  readonly value: string;
  readonly label: string;
  readonly icon: string;
  readonly activeIcon?: string;
  readonly badge?: string;
  readonly badgeLabel?: string;
  readonly secondary?: boolean;
}

export interface NavigationSelection {
  readonly value?: string;
  readonly defaultValue?: string;
}

export interface NavigationOptions
  extends NavigationAppearance, NavigationSelection {
  readonly onValueChange?: (
    value: string,
    details: ChangeDetails<"item-press">
  ) => void;
}

interface NavigationState extends NavigationAppearance {
  readonly value: string | undefined;
}

interface NavigationItemProps {
  readonly value: string;
  readonly label: string;
  readonly badgeLabel?: string;
  readonly secondary?: boolean;
}

interface NavigationApi {
  readonly items: () => readonly NavigationItemProps[];
  readonly activate: (value: string, event?: Event) => boolean;
  readonly setValue: (value: string) => boolean;
}

const { forms } = navigationDescription;

const compactFormAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-compact-form`
);
const expandedFormAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-expanded-form`
);
const secondaryAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-secondary`
);
const item = componentPartAttributes(navigationDescription, "item");

// The Foundation Library requires a Record of named slots.
// oxlint-disable-next-line typescript/consistent-type-definitions
type NavigationSlots = {
  readonly root: SlotDefinition<NavigationState, NavigationApi, BaseSlotProps>;
  readonly item: SlotDefinition<
    NavigationState,
    NavigationApi,
    NavigationItemProps & BaseSlotProps
  >;
};

const appearance = ({
  barHeight,
  indicatorWidth,
  layout,
  mediumForm,
  railAlignment,
  railWidth,
}: NavigationAppearance): NavigationAppearance => ({
  barHeight,
  indicatorWidth,
  layout,
  mediumForm,
  railAlignment,
  railWidth,
});

const navigationSlots = (
  slot: SlotFactory<NavigationState, NavigationApi>
): NavigationSlots => ({
  root: slot({
    attrs: (state) => ({
      ...componentPartAttributes(navigationDescription, "root", state),
      [compactFormAttribute]: forms.compact,
      [expandedFormAttribute]: forms.expanded,
    }),
  }),
  item: slot<NavigationItemProps>({
    props: {
      badgeLabel: "string",
      label: "string",
      secondary: "boolean",
      value: "string",
    },
    attrs: (state, { props }) => ({
      ...item,
      type: "button",
      "aria-current": state.value === props.value ? "page" : undefined,
      "aria-label":
        props.badgeLabel === undefined
          ? undefined
          : `${props.label}, ${props.badgeLabel}`,
      [secondaryAttribute]: props.secondary === true ? "" : undefined,
    }),
    press: ({ api, props }, event) => {
      api.activate(props.value, event);
    },
  }),
});

export const navigationPrimitive: ReturnType<
  typeof definePrimitive<
    NavigationOptions,
    NavigationState,
    NavigationApi,
    ReturnType<typeof navigationSlots>
  >
> = definePrimitive({
  name: navigationDescription.name,
  options: {
    barHeight: "string",
    defaultValue: "string",
    indicatorWidth: "string",
    layout: "string",
    mediumForm: "string",
    railAlignment: "string",
    railWidth: "string",
    onValueChange: "callback",
    value: "string",
  },
  state: (options: NavigationOptions): NavigationState => ({
    ...appearance(options),
    value: options.value ?? options.defaultValue,
  }),
  sync: (options) => ({
    ...appearance(options),
    ...(options.value === undefined ? {} : { value: options.value }),
  }),
  controlled: ["value"],
  api: (context): NavigationApi => {
    const change = createChange(context);
    const items = (): readonly NavigationItemProps[] =>
      elements<NavigationItemProps>(context, "item")
        .filter(
          ({ el, props }) =>
            props.secondary !== true || el.getClientRects().length > 0
        )
        .map(({ props }) => ({
          label: props.label,
          value: props.value,
        }));
    const activate = (value: string, event?: Event): boolean =>
      items().some((destination) => destination.value === value) &&
      change("value", value, { event, reason: "item-press" });
    return { activate, items, setValue: (value) => activate(value) };
  },
  slots: navigationSlots,
  agent: {
    actions: navigationDescription.agent.map(({ name }) => name),
    closed: true,
    items: (api) => api.items(),
  },
});
