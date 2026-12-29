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

import { cardBehavior } from "@ui-m3e-sdk/core/behaviors/card";
import type { CardBehaviorOptions } from "@ui-m3e-sdk/core/behaviors/card";
import { readComponentOptions } from "@ui-m3e-sdk/core/descriptions/adapter";
import { cardDescription } from "@ui-m3e-sdk/core/descriptions/card";
import { createParts } from "@ui-sdk/react/primitive";
import type { AnchorHTMLAttributes, ReactNode } from "react";

const { Root: StaticCard } = createParts(cardBehavior, { root: "div" });
const { Root: ClickableCard } = createParts(cardBehavior, { root: "button" });
const { Root: LinkCard } = createParts(cardBehavior, { root: "a" });

export interface CardProps
  extends CardBehaviorOptions, Omit<AnchorHTMLAttributes<HTMLElement>, "href"> {
  readonly children: ReactNode;
}

export const Card = ({
  clickable: suppliedClickable,
  variant: suppliedVariant,
  disabled,
  href,
  ...attributes
}: CardProps): React.JSX.Element => {
  const { clickable, variant } = readComponentOptions(cardDescription, {
    clickable: suppliedClickable,
    variant: suppliedVariant,
  });
  if (href !== undefined) {
    return (
      <LinkCard
        {...attributes}
        variant={variant}
        clickable={clickable}
        disabled={
          disabled === true ||
          attributes["aria-disabled"] === true ||
          attributes["aria-disabled"] === "true"
        }
        href={href}
      />
    );
  }
  return clickable === true ? (
    <ClickableCard
      {...attributes}
      variant={variant}
      clickable
      disabled={disabled}
      type="button"
    />
  ) : (
    <StaticCard {...attributes} variant={variant} />
  );
};
