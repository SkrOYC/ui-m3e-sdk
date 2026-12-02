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
import { examples } from "./shared.js";

interface Props {
  readonly connect?: (setValue: (value: number | null) => void) => void;
}

export const LoadingIndicatorFixture = ({ connect }: Props): JSX.Element => {
  const [value, setValue] = useState<number | null>();

  useEffect(() => {
    connect?.(setValue);
  }, [connect]);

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
