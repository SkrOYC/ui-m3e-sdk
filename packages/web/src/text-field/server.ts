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

import { field } from "@ui-sdk/core/field";
import { input } from "@ui-sdk/core/input";

import {
  textFieldPart,
  textFieldRootAttributes,
} from "../../../core/src/descriptions/text-field/description.js";
import { formatTextFieldCount } from "../../../core/src/descriptions/text-field/presentation.js";
import type {
  TextFieldConfiguration,
  TextFieldType,
} from "../../../core/src/descriptions/text-field/presentation.js";
import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface TextFieldProps extends TextFieldConfiguration {
  readonly id: string;
  readonly name?: string;
  readonly type?: TextFieldType;
  readonly defaultValue?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly pattern?: string;
  readonly minLength?: number;
  readonly autocomplete?: string;
  readonly form?: string;
  readonly leadingIcon?: readonly MarkupNode[];
  readonly trailingIcon?: readonly MarkupNode[];
}

const present = (condition?: boolean): string | undefined =>
  condition === true ? "" : undefined;
const length = (value?: number): string | undefined =>
  value === undefined ? undefined : String(value);
const messageMarker = (value?: string): string | undefined =>
  value === undefined || value === "" ? "" : undefined;

export const textFieldMarkup = (props: TextFieldProps): MarkupElement => {
  const { defaultValue, disabled, id, invalid, name, readOnly, required } =
    props;
  const fieldInstance = field({ disabled, id: `${id}-field`, invalid, name });
  const inputInstance = input({ defaultValue, id });
  try {
    const root = foundationPartAttributes(fieldInstance.part("root"));
    const control = foundationPartAttributes(fieldInstance.part("control"));
    const labelAttributes = foundationPartAttributes(
      fieldInstance.part("label")
    );
    const description = foundationPartAttributes(
      fieldInstance.part("description")
    );
    const error = foundationPartAttributes(fieldInstance.part("error"));
    const inputAttributes = foundationPartAttributes(
      inputInstance.part("root", { disabled, readOnly, required })
    );
    const requiredAttribute = present(required);
    const describedBy = [
      props.supportingText !== undefined && props.supportingText !== ""
        ? description.id
        : undefined,
      invalid === true ? error.id : undefined,
    ]
      .filter(Boolean)
      .join(" ");

    const labelContent: MarkupNode[] = [props.label];
    const placeholder = props.placeholder ?? "";
    if (required === true) {
      labelContent.push({
        attributes: {
          ...textFieldPart("required-mark"),
          "aria-hidden": "true",
        },
        children: [" *"],
        tag: "span",
      });
    }

    const surface: MarkupNode[] = [];
    if (props.variant === "outlined") {
      surface.push({
        attributes: { ...textFieldPart("outline"), "aria-hidden": "true" },
        children: [
          {
            attributes: textFieldPart("outline-gap"),
            children: [`${props.label}${required === true ? " *" : ""}`],
            tag: "legend",
          },
        ],
        tag: "fieldset",
      });
    }
    if (props.leadingIcon !== undefined) {
      surface.push(iconMarkup("leading-icon", props.leadingIcon));
    }
    surface.push(
      {
        attributes: {
          "data-ui-m3e": "text-field-foundation-input",
          "data-ui-m3e-wrapper": "",
        },
        children: [
          {
            attributes: {
              ...control,
              ...inputAttributes,
              ...textFieldPart("input"),
              "aria-describedby": describedBy || undefined,
              autocomplete: props.autocomplete,
              disabled: present(disabled),
              form: props.form,
              id,
              maxlength: length(props.maxLength),
              minlength: length(props.minLength),
              name,
              pattern: props.pattern,
              placeholder: placeholder === "" ? " " : placeholder,
              readonly: present(readOnly),
              required: present(required),
              type: props.type ?? "text",
              value: defaultValue,
            },
            tag: "input",
          },
        ],
        tag: "ui-input",
      },
      {
        attributes: {
          ...labelAttributes,
          "data-required": requiredAttribute,
          "data-ui-m3e": "text-field-foundation-label",
          "data-ui-m3e-wrapper": "",
          for: id,
          id: `${id}-field-label-wrapper`,
        },
        children: [
          {
            attributes: {
              ...labelAttributes,
              ...textFieldPart("label"),
              for: id,
            },
            children: labelContent,
            tag: "label",
          },
        ],
        tag: "ui-field-label",
      }
    );
    if (props.trailingIcon !== undefined) {
      surface.push(iconMarkup("trailing-icon", props.trailingIcon));
    }

    const details: MarkupNode[] = [];
    if (props.supportingText !== undefined && props.supportingText !== "") {
      details.push({
        attributes: {
          ...description,
          ...textFieldPart("supporting-text"),
          "data-required": requiredAttribute,
          role: "paragraph",
        },
        children: [props.supportingText],
        tag: "ui-field-description",
      });
    }
    details.push({
      attributes: {
        ...error,
        ...textFieldPart("error-text"),
        "data-message": messageMarker(props.errorText),
        "data-required": invalid === true ? requiredAttribute : undefined,
        hidden: present(invalid !== true),
      },
      children: props.errorText === undefined ? [] : [props.errorText],
      tag: "ui-field-error",
    });
    if (props.showCharacterCount === true) {
      details.push({
        attributes: textFieldPart("count"),
        children: [
          formatTextFieldCount(
            defaultValue ?? "",
            props.maxLength,
            props.locale
          ),
        ],
        tag: "span",
      });
    }

    return {
      attributes: {
        autocomplete: props.autocomplete,
        "data-ui-m3e": "text-field-web-wrapper",
        "data-ui-m3e-wrapper": "",
        disabled: present(disabled),
        form: props.form,
        locale: props.locale,
        maxlength: length(props.maxLength),
        minlength: length(props.minLength),
        name,
        pattern: props.pattern,
        placeholder: props.placeholder,
        readonly: present(readOnly),
        required: present(required),
        type: props.type,
        value: defaultValue,
      },
      children: [
        {
          attributes: {
            ...root,
            ...textFieldRootAttributes(props),
            "data-required": requiredAttribute,
            disabled: present(disabled),
            invalid: invalid === undefined ? undefined : String(invalid),
            name,
          },
          children: [
            {
              attributes: textFieldPart("surface"),
              children: surface,
              tag: "div",
            },
            {
              attributes: textFieldPart("details"),
              children: details,
              tag: "div",
            },
          ],
          tag: "ui-field",
        },
      ],
      tag: "ui-m3e-text-field",
    };
  } finally {
    inputInstance.destroy();
    fieldInstance.destroy();
  }
};

const iconMarkup = (
  part: "leading-icon" | "trailing-icon",
  children: readonly MarkupNode[]
): MarkupElement => ({
  attributes: { ...textFieldPart(part), "aria-hidden": "true" },
  children,
  tag: "span",
});

export const renderTextField = (props: TextFieldProps): string =>
  renderMarkup(textFieldMarkup(props));
