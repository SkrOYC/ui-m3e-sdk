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

import { useEffect } from "react";

import { TextField } from "../../../packages/react/src/text-field/text-field.js";
import { frameworkFixtureFields } from "./fields.js";

export const TextFields = ({
  onReady,
  locale,
  ssrStates = false,
}: {
  readonly onReady?: () => void;
  readonly locale?: string;
  readonly ssrStates?: boolean;
}): React.JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      {frameworkFixtureFields(ssrStates).map((field) => (
        <TextField
          {...field}
          locale={locale}
          key={"id" in field ? field.id : field.label}
          leadingIcon={<span data-ui-m3e-symbol="person" />}
          trailingIcon={<span data-ui-m3e-symbol="info" />}
        />
      ))}
    </>
  );
};
