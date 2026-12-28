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

import { ProgressIndicator } from "./progress-indicator.js";
import {
  adaptivePanes,
  progressSections,
  transitionControlAttributes,
} from "./shared.js";
import type { ProgressSpecimen } from "./shared.js";

interface Props {
  readonly onReady?: () => void;
}

const Sample = ({
  specimen,
}: {
  readonly specimen: ProgressSpecimen;
}): JSX.Element => (
  <div data-progress-sample={specimen.id}>
    <ProgressIndicator specimen={specimen} />
    {specimen.transition === undefined ? null : (
      <button type="button" {...transitionControlAttributes(specimen)}>
        {specimen.transition.actionLabel}
      </button>
    )}
  </div>
);

export const Fixture = ({ onReady }: Props): JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      {progressSections.map((section) => (
        <section
          aria-label={section.title}
          data-progress-section={section.id}
          key={section.id}
        >
          <h2>{section.title}</h2>
          {section.variant === "adaptive" ? (
            <div data-progress-adaptive="">
              {adaptivePanes.map((pane) => (
                <div data-progress-pane={pane.id} key={pane.id}>
                  <h3>{pane.title}</h3>
                  <div data-progress-samples="">
                    {pane.specimens.map((specimen) => (
                      <Sample key={specimen.id} specimen={specimen} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              data-progress-layout={section.variant}
              data-progress-samples=""
            >
              {section.specimens.map((specimen) => (
                <Sample key={specimen.id} specimen={specimen} />
              ))}
            </div>
          )}
        </section>
      ))}
      <output aria-live="polite" data-count="0" id="progress-result" />
    </>
  );
};
