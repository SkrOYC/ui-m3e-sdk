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

import { bindPress } from "../../blocks/press.js";
import { componentPartAttributes } from "../../descriptions/adapter.js";
import { cardDescription } from "../../descriptions/card/description.js";
import type { CardOptions } from "../../descriptions/card/description.js";

export interface CardBehaviorOptions extends CardOptions {
  readonly disabled?: boolean;
  readonly onActivate?: (
    event: Event | undefined,
    details: ChangeDetails<"press">
  ) => void;
}

interface CardState {
  readonly clickable: boolean;
  readonly disabled: boolean;
  readonly variant: CardOptions["variant"];
}

interface CardApi {
  readonly activate: (event?: Event) => boolean;
}

type CardSlots = Record<
  "root",
  SlotDefinition<CardState, CardApi, BaseSlotProps, unknown>
>;

const readState = ({
  clickable,
  disabled,
  variant,
}: CardBehaviorOptions): CardState => ({
  clickable: clickable === true,
  disabled: clickable === true && disabled === true,
  variant,
});

export const cardBehavior: ReturnType<
  typeof definePrimitive<CardBehaviorOptions, CardState, CardApi, CardSlots>
> = definePrimitive<CardBehaviorOptions, CardState, CardApi, CardSlots>({
  name: cardDescription.name,
  options: {
    clickable: "boolean",
    disabled: "boolean",
    onActivate: "callback",
    variant: "string",
  },
  state: readState,
  sync: readState,
  api: (context) => ({
    activate: (event) => {
      const { clickable, disabled } = context.store.get();
      if (
        !clickable ||
        disabled ||
        context.element("root")?.matches(":disabled") === true
      ) {
        return false;
      }
      return !dispatch(context, "onActivate", event, {
        event,
        reason: "press",
      });
    },
  }),
  slots: (slot) => ({
    root: slot({
      attrs: ({ clickable, disabled, variant }) => ({
        ...componentPartAttributes(cardDescription, "root", {
          clickable,
          variant,
        }),
        disabled: disabled ? "" : undefined,
        type: clickable ? "button" : undefined,
      }),
      bind: (el): (() => void) | undefined => {
        if (el instanceof HTMLButtonElement) {
          return bindPress(el).unbind;
        }
        return undefined;
      },
      press: ({ api }, event) => {
        api.activate(event);
      },
    }),
  }),
  agent: {
    actions: cardDescription.agent.map(({ name }) => name),
    shown: ({ clickable }) => clickable,
  },
});
