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
import { useEffect, useState } from "react";

import { LoadingIndicator } from "../../../packages/react/src/loading-indicator/index.js";
import { examples, placements, sizeLabel, sizes } from "./shared.js";

interface Props {
  readonly compositions?: boolean;
  readonly connect?: (setValue: (value: number | null) => void) => void;
}

export const LoadingIndicatorFixture = ({
  compositions = false,
  connect,
}: Props): JSX.Element => {
  const [value, setValue] = useState<number | null>();

  useEffect(() => {
    connect?.(setValue);
  }, [connect]);

  if (compositions) {
    return (
      <>
        <div data-loading-sizes="">
          {sizes.map((size) => (
            <div data-loading-size={size} key={size}>
              <LoadingIndicator label={sizeLabel(size, false)} />
              <LoadingIndicator contained label={sizeLabel(size, true)} />
            </div>
          ))}
        </div>
        <div data-loading-placement="action">
          <button
            type="button"
            aria-label="Scan device"
            aria-busy="true"
            disabled
          />
          <LoadingIndicator {...placements.action} />
        </div>
        <div data-loading-placement="tab">
          <a href="#library" aria-current="page">
            Library
          </a>
          <LoadingIndicator {...placements.tab} />
        </div>
        <div data-loading-placement="empty">
          <LoadingIndicator {...placements.empty} />
        </div>
        <div data-loading-placement="overlay">
          <article id="library" aria-busy="true">
            Recent articles
          </article>
          <LoadingIndicator {...placements.overlay} />
        </div>
      </>
    );
  }

  return (
    <>
      {examples.map((example) => (
        <LoadingIndicator
          key={example.label}
          {...example}
          value={
            example.value === undefined || value === undefined
              ? example.value
              : value
          }
        />
      ))}
    </>
  );
};
