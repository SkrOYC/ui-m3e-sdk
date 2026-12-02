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

import type { LoadingIndicatorProps } from "../../../core/src/behaviors/loading-indicator/loading-indicator.js";
import { loadingIndicatorPrimitive } from "../../../core/src/behaviors/loading-indicator/loading-indicator.js";
import { foundationPartAttributes } from "../server/foundation.js";
import type { MarkupElement } from "../server/markup.js";
import { renderMarkup } from "../server/markup.js";

export const loadingIndicatorMarkup = (
  props: LoadingIndicatorProps
): MarkupElement => {
  const instance = loadingIndicatorPrimitive({
    ...props,
    id: "ui-m3e-loading-indicator",
  });
  try {
    const { contained, label, value } = instance.get();
    return {
      tag: "ui-m3e-loading-indicator",
      attributes: {
        ...foundationPartAttributes(instance.part("root")),
        contained: contained ? "" : undefined,
        label,
        value: value === null ? undefined : String(value),
      },
      children: [
        {
          tag: "ui-m3e-loading-indicator-shape",
          attributes: foundationPartAttributes(instance.part("shape")),
        },
      ],
    };
  } finally {
    instance.destroy();
  }
};

export const renderLoadingIndicator = (props: LoadingIndicatorProps): string =>
  renderMarkup(loadingIndicatorMarkup(props));
