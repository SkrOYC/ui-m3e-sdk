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
  defaultCharacterCountLabel,
  formatTextFieldCount,
  textFieldDescriptionReferences,
  textFieldPart,
  textFieldRootAttributes,
  watchTextFieldLocale,
} from "@ui-m3e-sdk/core/descriptions/text-field";
import type {
  TextFieldConfiguration,
  TextFieldType,
} from "@ui-m3e-sdk/core/descriptions/text-field";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { Textarea } from "@ui-sdk/react/textarea";
import { useEffect, useId, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

interface TextFieldContent extends TextFieldConfiguration {
  readonly leadingIcon?: ReactNode;
  readonly trailingIcon?: ReactNode;
  readonly leadingAdornment?: ReactNode;
  readonly trailingAdornment?: ReactNode;
}

type NativeProps<T> = Omit<
  T,
  keyof TextFieldConfiguration | "children" | "render" | "type"
>;

export interface TextFieldProps
  extends TextFieldContent, NativeProps<ComponentProps<typeof Input>> {
  readonly type?: TextFieldType;
}

export interface TextAreaProps
  extends
    TextFieldContent,
    Omit<
      NativeProps<ComponentProps<typeof Textarea>>,
      "autoResize" | "submitShortcut" | "onSubmit"
    > {
  readonly type: "textarea";
}

type ControlProps = TextFieldProps | TextAreaProps;

const nativeAttributes = <T extends ControlProps>(props: T) => {
  const {
    adjacentLabel,
    characterCountLabel,
    defaultValue,
    disabled,
    errorText,
    invalid,
    label,
    leadingAdornment,
    leadingIcon,
    locale,
    maxLength,
    name,
    onValueChange,
    placeholder,
    prefix,
    required,
    showCharacterCount,
    suffix,
    supportOnFocus,
    supportingText,
    trailingAdornment,
    trailingIcon,
    type,
    value,
    variant,
    ...attributes
  } = props;
  return {
    adjacentLabel,
    attributes,
    characterCountLabel,
    defaultValue,
    disabled,
    errorText,
    invalid,
    label,
    leadingAdornment,
    leadingIcon,
    locale,
    maxLength,
    name,
    onValueChange,
    placeholder,
    prefix,
    required,
    showCharacterCount,
    suffix,
    supportOnFocus,
    supportingText,
    trailingAdornment,
    trailingIcon,
    type,
    value,
    variant,
  };
};

const renderIcon = (
  part: "leading-icon" | "trailing-icon",
  icon: ReactNode,
  adornment: ReactNode
): React.JSX.Element | null => {
  const content = adornment ?? icon;
  if (content === undefined || content === null) {
    return null;
  }
  return (
    <span
      {...textFieldPart(part)}
      aria-hidden={
        adornment === undefined || adornment === null ? "true" : undefined
      }
    >
      {content}
    </span>
  );
};

const affixId = (
  fieldId: string,
  part: "prefix" | "suffix",
  content?: string
): string | undefined =>
  content === undefined || content === "" ? undefined : `${fieldId}-${part}`;

const renderOutline = (
  label: string,
  adjacentLabel: boolean | undefined,
  required: boolean | undefined
): React.JSX.Element => (
  <fieldset {...textFieldPart("outline")} aria-hidden="true">
    {adjacentLabel !== true && (
      <legend {...textFieldPart("outline-gap")}>
        {label}
        {required === true ? " *" : ""}
      </legend>
    )}
  </fieldset>
);

interface DetailsProps {
  readonly characterCountLabel: string;
  readonly count: string;
  readonly countId?: string;
  readonly errorText?: string;
  readonly required?: boolean;
  readonly supportingText?: string;
}

const renderDetails = ({
  characterCountLabel,
  count,
  countId,
  errorText,
  required,
  supportingText,
}: DetailsProps): React.JSX.Element => (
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
    <div {...textFieldPart("announcement")} role="alert" aria-atomic="true">
      <FieldError
        {...textFieldPart("error-text")}
        render={(part, state) => (
          <div
            {...part}
            data-required={required === true || state.required ? "" : undefined}
          >
            {errorText === "" ? state.message : (errorText ?? state.message)}
          </div>
        )}
      />
    </div>
    {countId !== undefined && (
      <>
        <span {...textFieldPart("count")} aria-hidden="true">
          {count}
        </span>
        <span {...textFieldPart("count-description")} id={countId}>
          {characterCountLabel} {count}
        </span>
      </>
    )}
  </div>
);

export const TextField = (props: ControlProps): React.JSX.Element => {
  const {
    adjacentLabel,
    characterCountLabel = defaultCharacterCountLabel,
    defaultValue,
    disabled,
    errorText,
    invalid,
    label,
    leadingAdornment,
    leadingIcon,
    locale,
    maxLength,
    name,
    onValueChange,
    placeholder = " ",
    prefix,
    required,
    showCharacterCount,
    suffix,
    supportOnFocus,
    supportingText,
    trailingAdornment,
    trailingIcon,
    value,
    variant,
    attributes,
  } = nativeAttributes(props);
  const surface = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const fieldId = attributes.id ?? generatedId;
  const countId = showCharacterCount === true ? `${fieldId}-count` : undefined;
  const prefixId = affixId(fieldId, "prefix", prefix);
  const suffixId = affixId(fieldId, "suffix", suffix);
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

  const count =
    countId === undefined
      ? ""
      : formatTextFieldCount(
          value ?? currentValue,
          maxLength,
          locale ?? inheritedLocale
        );
  const labelPart = (
    <FieldLabel
      {...textFieldPart("label")}
      render={(part, state) => (
        <label
          {...part}
          data-required={required === true || state.required ? "" : undefined}
          htmlFor={
            attributes.id ??
            (typeof part.htmlFor === "string" ? part.htmlFor : undefined)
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
  );
  const control = {
    ...textFieldPart("input"),
    defaultValue,
    maxLength,
    name,
    onValueChange: ((next, details) => {
      onValueChange?.(next, details);
      if (!details.canceled) {
        setCurrentValue(next);
      }
    }) satisfies NonNullable<ComponentProps<typeof Input>["onValueChange"]>,
    placeholder: placeholder || " ",
    required,
    value,
  };
  const description = (references: unknown) =>
    textFieldDescriptionReferences(
      references,
      attributes["aria-describedby"],
      supportingText,
      prefixId,
      suffixId,
      countId
    );

  return (
    <Field
      {...textFieldRootAttributes({ variant })}
      disabled={disabled}
      invalid={invalid}
      name={name}
      render={(part, state) => (
        <div
          {...part}
          data-adjacent-label={adjacentLabel === true ? "" : undefined}
          data-required={required === true || state.required ? "" : undefined}
          data-support-on-focus={supportOnFocus === true ? "" : undefined}
        />
      )}
    >
      {adjacentLabel === true && labelPart}
      <div {...textFieldPart("surface")} ref={surface}>
        {variant === "outlined" &&
          renderOutline(label, adjacentLabel, required)}
        {renderIcon("leading-icon", leadingIcon, leadingAdornment)}
        <div {...textFieldPart("editor")}>
          {prefixId !== undefined && (
            <span {...textFieldPart("prefix")} id={prefixId}>
              {prefix}
            </span>
          )}
          {props.type === "textarea" ? (
            <Textarea
              {...nativeAttributes(props).attributes}
              {...control}
              render={(part) => (
                <textarea
                  {...part}
                  aria-describedby={description(part["aria-describedby"])}
                />
              )}
            />
          ) : (
            <Input
              {...nativeAttributes(props).attributes}
              {...control}
              type={props.type ?? "text"}
              render={(part) => (
                <input
                  {...part}
                  aria-describedby={description(part["aria-describedby"])}
                />
              )}
            />
          )}
          {suffixId !== undefined && (
            <span {...textFieldPart("suffix")} id={suffixId}>
              {suffix}
            </span>
          )}
        </div>
        {adjacentLabel !== true && labelPart}
        {renderIcon("trailing-icon", trailingIcon, trailingAdornment)}
      </div>
      {renderDetails({
        characterCountLabel,
        count,
        countId,
        errorText,
        required,
        supportingText,
      })}
    </Field>
  );
};
