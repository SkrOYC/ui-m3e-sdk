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
import {
  currencyField,
  disabledAffixField,
  fixedAreas,
  frameworkFixtureFields,
  longFields,
  stateMatrix,
} from "./fields.js";

const ExpressiveFields = (): React.JSX.Element => (
  <>
    {stateMatrix.map((field) => (
      <TextField
        {...field}
        key={field.id}
        trailingAdornment={
          "invalid" in field ? (
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The CSS symbol inherits the field's error color.
            <span role="img" aria-label="Error" data-ui-m3e-symbol="error" />
          ) : undefined
        }
      />
    ))}
    {fixedAreas.map((field) => (
      <TextField {...field} key={field.id} />
    ))}
    <TextField
      {...currencyField}
      trailingAdornment={
        <button type="button" aria-label="Clear amount" data-clear-amount>
          <span data-ui-m3e-symbol="cancel" />
        </button>
      }
    />
    <TextField {...disabledAffixField} />
    {longFields.map((field, position) => (
      <TextField
        {...field}
        key={field.id}
        leadingIcon={
          position === 0 ? <span data-ui-m3e-symbol="person" /> : undefined
        }
        trailingIcon={
          position === 1 ? <span data-ui-m3e-symbol="info" /> : undefined
        }
      />
    ))}
  </>
);

export const TextFields = ({
  onReady,
  locale,
  ssrStates = false,
  expressive = false,
}: {
  readonly onReady?: () => void;
  readonly locale?: string;
  readonly ssrStates?: boolean;
  readonly expressive?: boolean;
}): React.JSX.Element => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  if (expressive) {
    return <ExpressiveFields />;
  }
  return (
    <>
      {frameworkFixtureFields(ssrStates).map((field) => (
        <TextField
          {...field}
          locale={locale}
          key={field.id}
          leadingIcon={<span data-ui-m3e-symbol="person" />}
          trailingIcon={<span data-ui-m3e-symbol="info" />}
        />
      ))}
    </>
  );
};
