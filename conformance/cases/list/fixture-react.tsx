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

import { List } from "./list.js";
import {
  compactAdaptive,
  expandedAdaptiveLeft,
  expandedAdaptiveRight,
  fluidAdaptive,
  listSections,
  surfaceFor,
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
      {listSections.map((section) => (
        <section
          aria-label={section.title}
          data-list-layout={section.layout}
          data-list-section={section.id}
          key={section.id}
        >
          <h2>{section.title}</h2>
          <div data-list-samples="">
            {section.specimens.map((specimen) => (
              <div
                data-list-panel={surfaceFor(specimen.variant)}
                data-list-sample={specimen.id}
                key={specimen.id}
              >
                <List specimen={specimen} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <section
        aria-label="Adaptive list layouts"
        data-list-layout="adaptive"
        data-list-section="adaptive"
      >
        <h2>Adaptive list layouts</h2>
        <div data-list-adaptive="">
          <div data-list-pane="compact">
            <h3>Compact window</h3>
            <div data-list-panel="surface">
              <List specimen={compactAdaptive} />
            </div>
          </div>
          <div data-list-pane="expanded">
            <h3>Expanded window</h3>
            <div data-list-columns="">
              <div data-list-column="" data-list-panel="surface">
                <List specimen={expandedAdaptiveLeft} />
              </div>
              <div data-list-column="" data-list-panel="surface">
                <List specimen={expandedAdaptiveRight} />
              </div>
            </div>
          </div>
          <div data-list-pane="fluid">
            <h3>Fluid window</h3>
            <div data-list-fluid="" data-list-panel="lowest">
              <List specimen={fluidAdaptive} />
            </div>
          </div>
        </div>
      </section>
      <output data-count="0" id="list-result" />
    </>
  );
};
