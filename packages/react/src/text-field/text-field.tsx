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

"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import {
  textFieldPart,
  textFieldRootAttributes,
} from "../../../core/src/descriptions/text-field/description.js";
import {
  formatTextFieldCount,
  textFieldDescriptionReferences,
  watchTextFieldLocale,
} from "../../../core/src/descriptions/text-field/presentation.js";
import type {
  TextFieldConfiguration,
  TextFieldType,
} from "../../../core/src/descriptions/text-field/presentation.js";

export interface TextFieldProps
  extends
    TextFieldConfiguration,
    Omit<
      ComponentProps<typeof Input>,
      keyof TextFieldConfiguration | "children" | "render" | "type"
    > {
  readonly type?: TextFieldType;
  readonly leadingIcon?: ReactNode;
  readonly trailingIcon?: ReactNode;
}

export const TextField = ({
  defaultValue,
  disabled,
  errorText,
  invalid,
  label,
  leadingIcon,
  locale,
  maxLength,
  name,
  onValueChange,
  placeholder = " ",
  required,
  showCharacterCount,
  supportingText,
  trailingIcon,
  type = "text",
  value,
  variant,
  ...attributes
}: TextFieldProps): React.JSX.Element => {
  const surface = useRef<HTMLDivElement>(null);
  const [currentValue, setCurrentValue] = useState(defaultValue ?? "");
  const [inheritedLocale, setInheritedLocale] = useState<string>();

  useEffect(
    () =>
      surface.current !== null &&
      showCharacterCount === true &&
      locale === undefined
        ? watchTextFieldLocale(surface.current, setInheritedLocale)
        : undefined,
    [locale, showCharacterCount]
  );

  return (
    <Field
      {...textFieldRootAttributes({ variant })}
      disabled={disabled}
      invalid={invalid}
      name={name}
      render={(props, state) => (
        <div
          {...props}
          data-required={required === true || state.required ? "" : undefined}
        />
      )}
    >
      <div {...textFieldPart("surface")} ref={surface}>
        {variant === "outlined" && (
          <fieldset {...textFieldPart("outline")} aria-hidden="true">
            <legend {...textFieldPart("outline-gap")}>
              {label}
              {required === true ? " *" : ""}
            </legend>
          </fieldset>
        )}
        {leadingIcon !== undefined && leadingIcon !== null && (
          <span {...textFieldPart("leading-icon")} aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <Input
          {...attributes}
          {...textFieldPart("input")}
          defaultValue={defaultValue}
          maxLength={maxLength}
          name={name}
          onValueChange={(next, details) => {
            onValueChange?.(next, details);
            if (!details.canceled) {
              setCurrentValue(next);
            }
          }}
          placeholder={placeholder === "" ? " " : placeholder}
          required={required}
          render={(props) => (
            <input
              {...props}
              aria-describedby={textFieldDescriptionReferences(
                props["aria-describedby"],
                attributes["aria-describedby"],
                supportingText
              )}
            />
          )}
          type={type}
          value={value}
        />
        <FieldLabel
          {...textFieldPart("label")}
          render={(props, state) => (
            <label
              {...props}
              data-required={
                required === true || state.required ? "" : undefined
              }
              htmlFor={
                attributes.id ??
                (typeof props.htmlFor === "string" ? props.htmlFor : undefined)
              }
            />
          )}
        >
          {label}
          {required === true && (
            <span {...textFieldPart("required-mark")} aria-hidden="true">
              {" "}
              *
            </span>
          )}
        </FieldLabel>
        {trailingIcon !== undefined && trailingIcon !== null && (
          <span {...textFieldPart("trailing-icon")} aria-hidden="true">
            {trailingIcon}
          </span>
        )}
      </div>
      <div {...textFieldPart("details")}>
        {supportingText !== undefined && supportingText !== "" && (
          <FieldDescription
            {...textFieldPart("supporting-text")}
            render={(props, state) => (
              <p
                {...props}
                data-required={
                  required === true || state.required === true ? "" : undefined
                }
              />
            )}
          >
            {supportingText}
          </FieldDescription>
        )}
        <FieldError
          {...textFieldPart("error-text")}
          render={(props, state) => (
            <div
              {...props}
              data-required={
                required === true || state.required ? "" : undefined
              }
            />
          )}
        >
          {errorText}
        </FieldError>
        {showCharacterCount === true && (
          <span {...textFieldPart("count")}>
            {formatTextFieldCount(
              value ?? currentValue,
              maxLength,
              locale ?? inheritedLocale
            )}
          </span>
        )}
      </div>
    </Field>
  );
};
