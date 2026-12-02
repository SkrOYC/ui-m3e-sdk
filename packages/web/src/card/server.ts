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

import { cardBehavior } from "../../../core/src/behaviors/card/behavior.js";
import type { CardOptions } from "../../../core/src/descriptions/card/description.js";
import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface CardProps extends CardOptions {
  readonly attributes?: Readonly<Record<string, string | undefined>>;
  readonly children: readonly MarkupNode[];
  readonly disabled?: boolean;
}

export const cardMarkup = ({
  attributes,
  children,
  clickable,
  disabled,
  variant,
}: CardProps): MarkupElement => {
  const normalizedAttributes = Object.fromEntries(
    Object.entries(attributes ?? {}).map(([name, value]) => [
      name.toLowerCase(),
      value,
    ])
  );
  const instance = cardBehavior({
    clickable,
    disabled,
    id: normalizedAttributes.id ?? "",
    variant,
  });
  try {
    const partAttributes = foundationPartAttributes(instance.part("root"));
    return {
      attributes: {
        "data-ui-m3e": "card-wrapper",
        "data-ui-m3e-wrapper": "",
        clickable: clickable === true ? "" : undefined,
        disabled: disabled === true ? "" : undefined,
        variant,
      },
      children: [
        {
          attributes: { ...normalizedAttributes, ...partAttributes },
          children,
          tag: clickable === true ? "button" : "div",
        },
      ],
      tag: "ui-m3e-card",
    };
  } finally {
    instance.destroy();
  }
};

export const renderCard = (props: CardProps): string =>
  renderMarkup(cardMarkup(props));
