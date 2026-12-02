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

import type { NavigationOptions } from "../../../packages/core/src/behaviors/navigation/navigation.js";
import { Navigation } from "../../../packages/react/src/navigation/index.js";
import { confirmation, destinations, navigationLabel } from "./shared.js";

interface Props extends NavigationOptions {
  readonly onReady?: () => void;
}

export const NavigationFixture = ({
  onReady,
  onValueChange,
}: Props): JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
  return (
    <Navigation
      data-agent-confirm={confirmation}
      destinations={destinations}
      label={navigationLabel}
      onValueChange={onValueChange}
    />
  );
};
