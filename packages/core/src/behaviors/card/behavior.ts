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

import { definePrimitive, dispatch } from "@ui-sdk/core";
import type {
  ChangeDetails,
  BaseSlotProps,
  SlotDefinition,
} from "@ui-sdk/core";

import {
  componentPartAttributes,
  readComponentOption,
} from "../../descriptions/adapter.js";
import { cardDescription } from "../../descriptions/card/description.js";
import type { CardOptions } from "../../descriptions/card/description.js";
import { attachCardPress } from "./press.js";

export interface CardBehaviorOptions extends CardOptions {
  readonly disabled?: boolean;
  readonly href?: string;
  readonly onActivate?: (
    event: Event | undefined,
    details: ChangeDetails<"press">
  ) => void;
}

interface CardState {
  readonly clickable: boolean;
  readonly disabled: boolean;
  readonly href: string | undefined;
  readonly variant: CardOptions["variant"];
}

interface CardApi {
  readonly activate: (event?: Event) => boolean;
}

type CardSlots = Record<
  "root",
  SlotDefinition<CardState, CardApi, BaseSlotProps, unknown>
>;

type CardTag = "a" | "button" | "div";

export const cardTag = ({
  clickable,
  href,
}: Pick<CardBehaviorOptions, "clickable" | "href">): CardTag => {
  if (href !== undefined) {
    return "a";
  }
  return clickable === true ? "button" : "div";
};

const readState = ({
  clickable,
  disabled,
  href,
  variant,
}: CardBehaviorOptions): CardState => {
  const interactive =
    readComponentOption(cardDescription, "clickable", clickable) === true ||
    href !== undefined;
  return {
    clickable: interactive,
    disabled: interactive && disabled === true,
    href,
    variant,
  };
};

export const cardBehavior: ReturnType<
  typeof definePrimitive<CardBehaviorOptions, CardState, CardApi, CardSlots>
> = definePrimitive<CardBehaviorOptions, CardState, CardApi, CardSlots>({
  name: cardDescription.name,
  options: {
    clickable: "boolean",
    disabled: "boolean",
    href: "string",
    onActivate: "callback",
    variant: "string",
  },
  state: () => readState({}),
  sync: readState,
  api: (context) => {
    let forwardingLinkClick = false;
    return {
      activate: (event) => {
        const { clickable, disabled } = context.store.get();
        const control = context.element("root");
        if (
          !clickable ||
          disabled ||
          control?.matches(":disabled, [aria-disabled='true']") === true
        ) {
          return false;
        }
        if (forwardingLinkClick) {
          return true;
        }
        if (
          dispatch(context, "onActivate", event, { event, reason: "press" })
        ) {
          return false;
        }
        if (event === undefined && control?.localName === "a") {
          forwardingLinkClick = true;
          try {
            control.click();
          } finally {
            forwardingLinkClick = false;
          }
        }
        return true;
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      attrs: ({ clickable, disabled, href, variant }) => {
        const disabledLink = href !== undefined && disabled;
        return {
          ...componentPartAttributes(cardDescription, "root", {
            clickable,
            variant,
          }),
          "aria-disabled": disabledLink ? "true" : undefined,
          disabled: href === undefined && disabled ? "" : undefined,
          href: disabled ? undefined : href,
          ...(disabledLink ? { tabindex: "-1" } : {}),
          type: href === undefined && clickable ? "button" : undefined,
        };
      },
      bind: (element, { store }) =>
        attachCardPress(
          element,
          () => store.get().disabled,
          () => store.get().href
        ),
      focus: ({ clickable, disabled }) =>
        clickable && !disabled
          ? "native"
          : { none: "Static and disabled Cards leave the tab order." },
      role: ({ disabled, href }) =>
        href !== undefined && disabled ? "link" : undefined,
      roles: ["link"],
      press: ({ api, el }, event) => {
        if (!api.activate(event) && el?.localName === "a") {
          event?.preventDefault();
        }
      },
    }),
  }),
  agent: {
    actions: cardDescription.agent.map(({ name }) => name),
    shown: ({ clickable, disabled }) => clickable && !disabled,
  },
});
