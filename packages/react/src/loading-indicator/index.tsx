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

import type { LoadingIndicatorProps } from "@ui-m3e-sdk/core/behaviors/loading-indicator";
import { loadingIndicatorPrimitive } from "@ui-m3e-sdk/core/behaviors/loading-indicator";
import { readComponentOption } from "@ui-m3e-sdk/core/descriptions/adapter";
import { loadingIndicatorDescription } from "@ui-m3e-sdk/core/descriptions/loading-indicator";
import { createParts } from "@ui-sdk/react/primitive";
import type { JSX } from "react";

export type { LoadingIndicatorProps } from "@ui-m3e-sdk/core/behaviors/loading-indicator";

const { Root, Shape } = createParts(loadingIndicatorPrimitive, {
  root: "div",
  shape: "span",
});

export const LoadingIndicator = (props: LoadingIndicatorProps): JSX.Element => (
  <Root
    {...props}
    contained={readComponentOption(
      loadingIndicatorDescription,
      "contained",
      props.contained
    )}
  >
    <Shape />
  </Root>
);
