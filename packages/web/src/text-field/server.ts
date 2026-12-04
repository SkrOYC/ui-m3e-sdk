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

import {
  defaultCharacterCountLabel,
  formatTextFieldCount,
  textFieldPart,
  textFieldRootAttributes,
} from "@ui-m3e-sdk/core/descriptions/text-field";
import type {
  TextFieldConfiguration,
  TextFieldType,
} from "@ui-m3e-sdk/core/descriptions/text-field";
import { field } from "@ui-sdk/core/field";
import { input, textarea } from "@ui-sdk/core/input";

import { foundationPartAttributes } from "../server/foundation.js";
import { renderMarkup } from "../server/markup.js";
import type { MarkupElement, MarkupNode } from "../server/markup.js";

export interface TextFieldProps extends TextFieldConfiguration {
  readonly id: string;
  readonly name?: string;
  readonly type?: TextFieldType | "textarea";
  readonly rows?: number;
  readonly defaultValue?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly pattern?: string;
  readonly minLength?: number;
  readonly autocomplete?: string;
  readonly form?: string;
  readonly "aria-describedby"?: string;
  readonly leadingIcon?: readonly MarkupNode[];
  readonly trailingIcon?: readonly MarkupNode[];
  readonly leadingAdornment?: readonly MarkupNode[];
  readonly trailingAdornment?: readonly MarkupNode[];
}

const present = (condition?: boolean): string | undefined =>
  condition === true ? "" : undefined;
const length = (value?: number): string | undefined =>
  value === undefined ? undefined : String(value);
const messageMarker = (value?: string): string | undefined =>
  value === undefined || value === "" ? "" : undefined;

type PartAttributes = ReturnType<typeof foundationPartAttributes>;

interface FieldParts {
  readonly control: PartAttributes;
  readonly description: PartAttributes;
  readonly error: PartAttributes;
  readonly inputAttributes: PartAttributes;
}

interface ContentIds {
  readonly prefixId?: string;
  readonly suffixId?: string;
}

const renderLabelPart = (
  props: TextFieldProps,
  labelAttributes: PartAttributes
): MarkupElement => {
  const { id, required } = props;
  const requiredAttribute = present(required);
  const labelContent: MarkupNode[] = [props.label];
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

  return {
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
  };
};

const editorMarkup = (
  props: TextFieldProps,
  { control, inputAttributes }: Pick<FieldParts, "control" | "inputAttributes">,
  ids: ContentIds,
  describedBy: string
): MarkupElement => {
  const { prefixId, suffixId } = ids;
  const { defaultValue, disabled, id, name, readOnly, required } = props;
  const multiline = props.type === "textarea";
  const placeholder = props.placeholder ?? "";
  const nativeControl: MarkupElement = {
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
      pattern: multiline ? undefined : props.pattern,
      placeholder: placeholder === "" ? " " : placeholder,
      readonly: present(readOnly),
      required: present(required),
      rows: multiline ? length(props.rows) : undefined,
      type: multiline ? undefined : (props.type ?? "text"),
      value: multiline ? undefined : defaultValue,
    },
    children:
      multiline && defaultValue !== undefined
        ? [defaultValue.startsWith("\n") ? `\n${defaultValue}` : defaultValue]
        : [],
    tag: multiline ? "textarea" : "input",
  };
  const editor: MarkupNode[] = [
    {
      attributes: {
        "data-ui-m3e": "text-field-foundation-input",
        "data-ui-m3e-wrapper": "",
      },
      children: [nativeControl],
      tag: multiline ? "ui-textarea" : "ui-input",
    },
  ];
  if (props.prefix !== undefined && props.prefix !== "") {
    editor.unshift({
      attributes: { ...textFieldPart("prefix"), id: prefixId },
      children: [props.prefix],
      tag: "span",
    });
  }
  if (props.suffix !== undefined && props.suffix !== "") {
    editor.push({
      attributes: { ...textFieldPart("suffix"), id: suffixId },
      children: [props.suffix],
      tag: "span",
    });
  }
  return {
    attributes: textFieldPart("editor"),
    children: editor,
    tag: "div",
  };
};

const surfaceMarkup = (
  props: TextFieldProps,
  labelPart: MarkupElement,
  editor: MarkupElement
): MarkupNode[] => {
  const { required } = props;
  const surface: MarkupNode[] = [];
  if (props.variant === "outlined") {
    surface.push({
      attributes: { ...textFieldPart("outline"), "aria-hidden": "true" },
      children:
        props.adjacentLabel === true
          ? []
          : [
              {
                attributes: textFieldPart("outline-gap"),
                children: [`${props.label}${required === true ? " *" : ""}`],
                tag: "legend",
              },
            ],
      tag: "fieldset",
    });
  }
  const leading = props.leadingAdornment ?? props.leadingIcon;
  if (leading !== undefined) {
    surface.push(
      iconMarkup("leading-icon", leading, props.leadingAdornment === undefined)
    );
  }
  surface.push(editor);
  if (props.adjacentLabel !== true) {
    surface.push(labelPart);
  }
  const trailing = props.trailingAdornment ?? props.trailingIcon;
  if (trailing !== undefined) {
    surface.push(
      iconMarkup(
        "trailing-icon",
        trailing,
        props.trailingAdornment === undefined
      )
    );
  }

  return surface;
};

const detailsMarkup = (
  props: TextFieldProps,
  { description, error }: Pick<FieldParts, "description" | "error">,
  countId: string | undefined
): MarkupNode[] => {
  const { defaultValue, invalid, required } = props;
  const requiredAttribute = present(required);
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
  const errorPart: MarkupElement = {
    attributes: {
      ...error,
      ...textFieldPart("error-text"),
      "data-message": messageMarker(props.errorText),
      "data-required": invalid === true ? requiredAttribute : undefined,
      hidden: present(invalid !== true),
    },
    children: props.errorText === undefined ? [] : [props.errorText],
    tag: "ui-field-error",
  };
  details.push({
    attributes: {
      ...textFieldPart("announcement"),
      "aria-atomic": "true",
      role: "alert",
    },
    children: [errorPart],
    tag: "div",
  });
  if (countId !== undefined) {
    const count = formatTextFieldCount(
      defaultValue ?? "",
      props.maxLength,
      props.locale
    );
    details.push(
      {
        attributes: { ...textFieldPart("count"), "aria-hidden": "true" },
        children: [count],
        tag: "span",
      },
      {
        attributes: { ...textFieldPart("count-description"), id: countId },
        children: [
          `${props.characterCountLabel ?? defaultCharacterCountLabel} ${count}`,
        ],
        tag: "span",
      }
    );
  }

  return details;
};

export const textFieldMarkup = (props: TextFieldProps): MarkupElement => {
  const { defaultValue, disabled, id, invalid, name, readOnly, required } =
    props;
  const multiline = props.type === "textarea";
  const fieldInstance = field({ disabled, id: `${id}-field`, invalid, name });
  const inputInstance = (multiline ? textarea : input)({ defaultValue, id });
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
    const countId =
      props.showCharacterCount === true ? `${id}-count` : undefined;
    const prefixId =
      props.prefix !== undefined && props.prefix !== ""
        ? `${id}-prefix`
        : undefined;
    const suffixId =
      props.suffix !== undefined && props.suffix !== ""
        ? `${id}-suffix`
        : undefined;
    const describedBy = [
      props["aria-describedby"],
      prefixId,
      suffixId,
      countId,
      props.supportingText !== undefined && props.supportingText !== ""
        ? description.id
        : undefined,
      invalid === true ? error.id : undefined,
    ]
      .filter(Boolean)
      .join(" ");

    const parts = { control, description, error, inputAttributes };
    const ids = { prefixId, suffixId };
    const labelPart = renderLabelPart(props, labelAttributes);
    const surface = surfaceMarkup(
      props,
      labelPart,
      editorMarkup(props, parts, ids, describedBy)
    );
    const details = detailsMarkup(props, parts, countId);

    return {
      attributes: {
        autocomplete: props.autocomplete,
        "character-count-label": props.characterCountLabel,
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
        rows: multiline ? length(props.rows) : undefined,
        type: props.type,
        value: defaultValue,
      },
      children: [
        {
          attributes: {
            ...root,
            ...textFieldRootAttributes(props),
            "data-adjacent-label": present(props.adjacentLabel),
            "data-required": requiredAttribute,
            "data-support-on-focus": present(props.supportOnFocus),
            disabled: present(disabled),
            invalid: invalid === undefined ? undefined : String(invalid),
            name,
          },
          children: [
            ...(props.adjacentLabel === true ? [labelPart] : []),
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
  children: readonly MarkupNode[],
  decorative: boolean
): MarkupElement => ({
  attributes: {
    ...textFieldPart(part),
    "aria-hidden": decorative ? "true" : undefined,
  },
  children,
  tag: "span",
});

export const renderTextField = (props: TextFieldProps): string =>
  renderMarkup(textFieldMarkup(props));
