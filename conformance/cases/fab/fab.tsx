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

import type { JSX } from "react";

import {
  fabContainerAttributes,
  fabControlAttributes,
  fabIconAttributes,
  fabIconPath,
  fabLabelAttributes,
  resolveFabProps,
} from "./shared.js";
import type { FabProps } from "./shared.js";

export const Fab = (props: FabProps): JSX.Element => {
  const resolved = resolveFabProps(props);
  return (
    <button {...fabControlAttributes(resolved)} type="button">
      <span {...fabContainerAttributes}>
        {resolved.icon && (
          <span {...fabIconAttributes}>
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
              <path d={fabIconPath} />
            </svg>
          </span>
        )}
        {resolved.extended && (
          <span {...fabLabelAttributes}>{resolved.label}</span>
        )}
      </span>
    </button>
  );
};
