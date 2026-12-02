<!--
Copyright 2026 the @ui-m3e-sdk contributors (gh:SkrOYC/ui-m3e-sdk)

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->

<script lang="ts" module>
  import type { Input as FoundationInput } from "@ui-sdk/svelte/input";
  import type { ComponentProps, Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  import type {
    TextFieldConfiguration,
    TextFieldType,
  } from "../../../core/src/descriptions/text-field/presentation.js";

  export interface TextFieldProps extends TextFieldConfiguration, Omit<
    HTMLInputAttributes,
    keyof TextFieldConfiguration | "children" | "defaultValue" | "defaultvalue" | "maxlength" | "type" | "value"
  >, Pick<ComponentProps<typeof FoundationInput>, "controller" | "defaultValue" | "onValueChange" | "readOnly" | "value"> {
    readonly type?: TextFieldType;
    readonly leadingIcon?: Snippet;
    readonly trailingIcon?: Snippet;
  }
</script>

<script lang="ts">
  import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/svelte/field";
  import { Input } from "@ui-sdk/svelte/input";

  import { textFieldPart, textFieldRootAttributes } from "../../../core/src/descriptions/text-field/description.js";
  import { formatTextFieldCount, textFieldDescriptionReferences, watchTextFieldLocale } from "../../../core/src/descriptions/text-field/presentation.js";

  let {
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
    value = $bindable(),
    variant,
    ...attributes
  }: TextFieldProps = $props();

  let surface: HTMLElement | undefined = $state();
  let inheritedLocale: string | undefined = $state();
  const root = $derived(textFieldRootAttributes({ variant }));
  const count = $derived(formatTextFieldCount(value ?? defaultValue ?? "", maxLength, locale ?? inheritedLocale));

  $effect(() => {
    if (surface && showCharacterCount && locale === undefined) {
      return watchTextFieldLocale(surface, (next) => { inheritedLocale = next; });
    }
  });
</script>

<Field {...root} disabled={disabled ?? undefined} {invalid} name={name ?? undefined}>
  {#snippet render({ props, state, children })}
    <div {...props} data-required={required || state.required ? "" : undefined}>
      {@render children?.(state)}
    </div>
  {/snippet}
  <div {...textFieldPart("surface")} bind:this={surface}>
    {#if variant === "outlined"}
      <fieldset {...textFieldPart("outline")} aria-hidden="true">
        <legend {...textFieldPart("outline-gap")}>{label}{required ? " *" : ""}</legend>
      </fieldset>
    {/if}
    {#if leadingIcon}
      <span {...textFieldPart("leading-icon")} aria-hidden="true">{@render leadingIcon()}</span>
    {/if}
    <Input
      {...attributes}
      {...textFieldPart("input")}
      {defaultValue}
      {name}
      placeholder={placeholder || " "}
      required={required ?? undefined}
      {type}
      maxlength={maxLength}
      bind:value
      {onValueChange}
    >
      {#snippet render({ props })}
        <input {...props} aria-describedby={textFieldDescriptionReferences(props["aria-describedby"], attributes["aria-describedby"], supportingText)} />
      {/snippet}
    </Input>
    <FieldLabel {...textFieldPart("label")}>
      {#snippet render({ props, state, children })}
        <label {...props} for={attributes.id ?? (typeof props.for === "string" ? props.for : undefined)} data-required={required || state.required ? "" : undefined}>
          {@render children?.(state)}
        </label>
      {/snippet}
      {label}{#if required}<span {...textFieldPart("required-mark")} aria-hidden="true">{" *"}</span>{/if}
    </FieldLabel>
    {#if trailingIcon}
      <span {...textFieldPart("trailing-icon")} aria-hidden="true">{@render trailingIcon()}</span>
    {/if}
  </div>
  <div {...textFieldPart("details")}>
    {#if supportingText}
      <FieldDescription {...textFieldPart("supporting-text")}>
        {#snippet render({ props, state, children })}
          <p {...props} data-required={required || state.required ? "" : undefined}>
            {@render children?.(state)}
          </p>
        {/snippet}
        {supportingText}
      </FieldDescription>
    {/if}
    <FieldError {...textFieldPart("error-text")}>
      {#snippet render({ props, state })}
        <div {...props} data-required={required || state.required ? "" : undefined}>
          {errorText ?? state.message}
        </div>
      {/snippet}
    </FieldError>
    {#if showCharacterCount}
      <span {...textFieldPart("count")}>{count}</span>
    {/if}
  </div>
</Field>
