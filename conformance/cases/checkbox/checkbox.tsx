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
  checkboxContainerAttributes,
  checkboxControlAttributes,
  checkboxFieldAttributes,
  checkboxIconAttributes,
  checkboxIconPaths,
  checkboxLabelAttributes,
  checkboxStateLayerAttributes,
} from "./shared.js";
import type { CheckboxGroupRole, CheckboxSpecimen } from "./shared.js";

export const Checkbox = ({
  groupRole,
  specimen,
}: {
  readonly groupRole?: CheckboxGroupRole;
  readonly specimen: CheckboxSpecimen;
}): JSX.Element => (
  <label {...checkboxFieldAttributes(specimen, groupRole)}>
    <span {...checkboxControlAttributes}>
      <input
        aria-invalid={specimen.error === true ? "true" : undefined}
        data-indeterminate={specimen.state === "indeterminate" ? "" : undefined}
        data-ui-m3e="checkbox-input"
        defaultChecked={specimen.state === "checked"}
        disabled={specimen.disabled === true}
        name={specimen.name}
        required={specimen.required === true}
        type="checkbox"
        value={specimen.value}
      />
      <span {...checkboxStateLayerAttributes} />
      <span {...checkboxContainerAttributes}>
        <svg {...checkboxIconAttributes}>
          <path
            d={checkboxIconPaths.check}
            data-checkbox-glyph="check"
            pathLength="1"
          />
          <path
            d={checkboxIconPaths.dash}
            data-checkbox-glyph="dash"
            pathLength="1"
          />
        </svg>
      </span>
    </span>
    <span {...checkboxLabelAttributes}>{specimen.label}</span>
  </label>
);
