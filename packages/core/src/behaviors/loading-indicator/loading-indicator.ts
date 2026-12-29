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

import type { BaseSlotProps, SlotDefinition, SlotFactory } from "@ui-sdk/core";
import { definePrimitive } from "@ui-sdk/core";

import {
  componentPartAttributes,
  readComponentOption,
} from "../../descriptions/adapter.js";
import type { LoadingIndicatorOptions } from "../../descriptions/loading-indicator/description.js";
import {
  determinateFrameCount,
  loadingIndicatorDescription,
} from "../../descriptions/loading-indicator/description.js";
import { uiM3eAttributePrefix } from "../../diagnostics/prefix.js";
import { markerAttributeName } from "../../theme/brands.js";

export interface LoadingIndicatorProps extends LoadingIndicatorOptions {
  readonly label: string;
  readonly value?: number | null;
}

type LoadingApi = Record<string, never>;

interface LoadingState {
  readonly contained: boolean;
  readonly label: string;
  readonly value: number | null;
}

const readState = (props: LoadingIndicatorProps): LoadingState => ({
  contained:
    readComponentOption(
      loadingIndicatorDescription,
      "contained",
      props.contained
    ) ?? false,
  label: props.label,
  value:
    props.value === undefined || props.value === null
      ? null
      : Math.min(1, Math.max(0, Number.isNaN(props.value) ? 0 : props.value)),
});

const shape = componentPartAttributes(loadingIndicatorDescription, "shape");
const progressAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-progress`
);
const progressFrameAttribute = markerAttributeName(
  `${uiM3eAttributePrefix}-progress-frame`
);

// The Foundation Library requires a Record of named slots.
// oxlint-disable-next-line typescript/consistent-type-definitions
type LoadingSlots = {
  readonly root: SlotDefinition<LoadingState, LoadingApi, BaseSlotProps>;
  readonly shape: SlotDefinition<LoadingState, LoadingApi, BaseSlotProps>;
};

const loadingSlots = (
  slot: SlotFactory<LoadingState, LoadingApi>
): LoadingSlots => ({
  root: slot({
    role: "progressbar",
    attrs: (state) => ({
      ...componentPartAttributes(loadingIndicatorDescription, "root", state),
      "aria-label": state.label,
      "aria-valuemax": state.value === null ? undefined : "1",
      "aria-valuemin": state.value === null ? undefined : "0",
      "aria-valuenow": state.value === null ? undefined : String(state.value),
      [progressAttribute]:
        state.value === null ? "indeterminate" : "determinate",
      [progressFrameAttribute]:
        state.value === null
          ? undefined
          : String(Math.round(state.value * (determinateFrameCount - 1))),
    }),
  }),
  shape: slot({ attrs: () => ({ ...shape, "aria-hidden": "true" }) }),
});

export const loadingIndicatorPrimitive: ReturnType<
  typeof definePrimitive<
    LoadingIndicatorProps,
    LoadingState,
    LoadingApi,
    LoadingSlots
  >
> = definePrimitive({
  name: loadingIndicatorDescription.name,
  options: { contained: "boolean", label: "string", value: "number" },
  state: ({ label }: LoadingIndicatorProps) => readState({ label }),
  sync: readState,
  controlled: [],
  api: (): LoadingApi => ({}),
  slots: loadingSlots,
  agent: { actions: [] },
});
