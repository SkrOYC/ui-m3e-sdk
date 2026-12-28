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
import { useEffect } from "react";

import { Checkbox } from "./checkbox.js";
import {
  checkboxGroupAttributes,
  compactSpecimens,
  densityLevels,
  densitySpecimen,
  expandedSpecimens,
  formFields,
  formId,
  formOutputId,
  groupDefinitions,
  motionSpecimens,
  stateSpecimens,
} from "./shared.js";

interface Props {
  readonly onReady?: () => void;
}

export const Fixture = ({ onReady }: Props): JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      <section data-checkbox-section="states" aria-label="Checkbox states">
        <h2>Checkbox states</h2>
        <div data-checkbox-grid="">
          {stateSpecimens.map((specimen) => (
            <Checkbox key={specimen.id} specimen={specimen} />
          ))}
        </div>
      </section>
      <section data-checkbox-section="motion" aria-label="Checkbox motion">
        <h2>Checkbox motion</h2>
        <div data-checkbox-grid="">
          {motionSpecimens.map((specimen) => (
            <Checkbox key={specimen.id} specimen={specimen} />
          ))}
        </div>
      </section>
      <section data-checkbox-section="groups" aria-label="Checkbox groups">
        <h2>Checkbox groups</h2>
        {groupDefinitions.map((group) => (
          <fieldset key={group.id} {...checkboxGroupAttributes(group.id)}>
            <legend>{group.legend}</legend>
            <Checkbox groupRole="parent" specimen={group.parent} />
            <div data-checkbox-children="">
              {group.children.map((specimen) => (
                <Checkbox
                  groupRole="child"
                  key={specimen.id}
                  specimen={specimen}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </section>
      <section data-checkbox-section="form" aria-label="Checkbox form">
        <h2>Checkbox form</h2>
        <form data-checkbox-form="" id={formId}>
          {formFields.map((specimen) => (
            <Checkbox key={specimen.id} specimen={specimen} />
          ))}
          <div data-checkbox-actions="">
            <button type="submit">Submit choices</button>
            <button type="reset">Reset choices</button>
          </div>
        </form>
        <output data-checkbox-result="" id={formOutputId} />
      </section>
      <section
        data-checkbox-section="adaptive"
        aria-label="Adaptive checkbox arrangements"
      >
        <h2>Adaptive checkbox arrangements</h2>
        <div data-checkbox-adaptive="">
          <div data-checkbox-pane="compact">
            <h3>Compact window</h3>
            <div data-checkbox-list="">
              {compactSpecimens.map((specimen) => (
                <Checkbox key={specimen.id} specimen={specimen} />
              ))}
            </div>
          </div>
          <div data-checkbox-pane="expanded">
            <h3>Expanded window</h3>
            <div data-checkbox-list="">
              {expandedSpecimens.map((specimen) => (
                <Checkbox key={specimen.id} specimen={specimen} />
              ))}
            </div>
          </div>
          <div>
            <h3>Density levels</h3>
            <div data-checkbox-density="">
              {densityLevels.map((level) => (
                <div data-ui-m3e-density={level} key={level}>
                  <Checkbox specimen={densitySpecimen(level)} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
