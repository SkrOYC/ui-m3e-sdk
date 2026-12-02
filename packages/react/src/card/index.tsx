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
import type { HTMLAttributes, ReactNode } from "react";

import { cardBehavior } from "../../../core/src/behaviors/card/behavior.js";
import type { CardBehaviorOptions } from "../../../core/src/behaviors/card/behavior.js";

const { Root: StaticCard } = createParts(cardBehavior, { root: "div" });
const { Root: ClickableCard } = createParts(cardBehavior, { root: "button" });

export interface CardProps
  extends CardBehaviorOptions, HTMLAttributes<HTMLElement> {
  readonly children: ReactNode;
}

export const Card = ({
  clickable,
  ...attributes
}: CardProps): React.JSX.Element =>
  clickable === true ? (
    <ClickableCard {...attributes} clickable type="button" />
  ) : (
    <StaticCard {...attributes} />
  );
