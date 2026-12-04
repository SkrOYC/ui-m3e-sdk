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
  import type { HTMLInputAttributes, HTMLTextareaAttributes } from "svelte/elements";

  import type {
    TextFieldConfiguration,
    TextFieldType,
  } from "@ui-m3e-sdk/core/descriptions/text-field";

  interface TextFieldContent extends TextFieldConfiguration, Pick<ComponentProps<typeof FoundationInput>, "controller" | "defaultValue" | "onValueChange" | "readOnly" | "value"> {
    readonly leadingIcon?: Snippet;
    readonly trailingIcon?: Snippet;
    readonly leadingAdornment?: Snippet;
    readonly trailingAdornment?: Snippet;
  }

  type NativeAttributes<T> = Omit<T, keyof TextFieldContent | "children" | "defaultvalue" | "maxlength" | "type">;

  export interface TextFieldProps extends TextFieldContent, NativeAttributes<HTMLInputAttributes> {
    readonly type?: TextFieldType;
  }

  export interface TextAreaProps extends TextFieldContent, NativeAttributes<HTMLTextareaAttributes> {
    readonly type: "textarea";
  }

  interface ControlConfiguration extends Omit<TextFieldContent, "value"> {
    readonly disabled?: boolean | null;
    readonly name?: string | null;
    readonly placeholder?: string | null;
    readonly required?: boolean | null;
    readonly type?: TextFieldType | "textarea";
  }

  const nativeAttributes = <T extends ControlConfiguration>(props: T) => {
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
      variant,
      ...attributes
    } = props;
    return attributes;
  };
</script>

<script lang="ts">
  import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/svelte/field";
  import { Input } from "@ui-sdk/svelte/input";
  import { Textarea } from "@ui-sdk/svelte/textarea";

  import {
    defaultCharacterCountLabel,
    formatTextFieldCount,
    textFieldDescriptionReferences,
    textFieldPart,
    textFieldRootAttributes,
    watchTextFieldLocale,
  } from "@ui-m3e-sdk/core/descriptions/text-field";

  let { value = $bindable(), ...props }: TextFieldProps | TextAreaProps = $props();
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
    variant,
  } = $derived(props);

  let surface: HTMLElement | undefined = $state();
  let inheritedLocale: string | undefined = $state();
  const root = $derived(textFieldRootAttributes({ variant }));
  const controlId = $derived(props.id);
  const uniqueId = $props.id();
  const fieldId = $derived(controlId ?? uniqueId);
  const countId = $derived(showCharacterCount ? `${fieldId}-count` : undefined);
  const prefixId = $derived(prefix ? `${fieldId}-prefix` : undefined);
  const suffixId = $derived(suffix ? `${fieldId}-suffix` : undefined);
  const count = $derived(countId === undefined ? "" : formatTextFieldCount(value ?? defaultValue ?? "", maxLength, locale ?? inheritedLocale));

  $effect(() => {
    if (surface && showCharacterCount && locale === undefined) {
      return watchTextFieldLocale(surface, (next) => { inheritedLocale = next; });
    }
  });
</script>

{#snippet labelPart()}
  <FieldLabel {...textFieldPart("label")}>
    {#snippet render({ props, state, children })}
      <label {...props} for={controlId ?? (typeof props.for === "string" ? props.for : undefined)} data-required={required || state.required ? "" : undefined}>
        {@render children?.(state)}
      </label>
    {/snippet}
    {label}{#if required}<span {...textFieldPart("required-mark")} aria-hidden="true">{" *"}</span>{/if}
  </FieldLabel>
{/snippet}

<Field {...root} disabled={disabled ?? undefined} {invalid} name={name ?? undefined}>
  {#snippet render({ props, state, children })}
    <div {...props} data-required={required || state.required ? "" : undefined} data-adjacent-label={adjacentLabel ? "" : undefined} data-support-on-focus={supportOnFocus ? "" : undefined}>
      {@render children?.(state)}
    </div>
  {/snippet}
  {#if adjacentLabel}{@render labelPart()}{/if}
  <div {...textFieldPart("surface")} bind:this={surface}>
    {#if variant === "outlined"}
      <fieldset {...textFieldPart("outline")} aria-hidden="true">
        {#if !adjacentLabel}<legend {...textFieldPart("outline-gap")}>{label}{required ? " *" : ""}</legend>{/if}
      </fieldset>
    {/if}
    {#if leadingAdornment || leadingIcon}
      <span {...textFieldPart("leading-icon")} aria-hidden={leadingAdornment ? undefined : "true"}>{@render (leadingAdornment ?? leadingIcon)?.()}</span>
    {/if}
    <div {...textFieldPart("editor")}>
      {#if prefix}<span {...textFieldPart("prefix")} id={prefixId}>{prefix}</span>{/if}
      {#if props.type === "textarea"}
        <Textarea
          {...nativeAttributes(props)}
          {...textFieldPart("input")}
          {defaultValue}
          {name}
          placeholder={placeholder || " "}
          required={required ?? undefined}
          maxlength={maxLength}
          bind:value
          {onValueChange}
        >
          {#snippet render({ props: part })}
            <textarea {...part} value={value ?? defaultValue} aria-describedby={textFieldDescriptionReferences(part["aria-describedby"], props["aria-describedby"], supportingText, prefixId, suffixId, countId)}></textarea>
          {/snippet}
        </Textarea>
      {:else}
        <Input
          {...nativeAttributes(props)}
          {...textFieldPart("input")}
          {defaultValue}
          {name}
          placeholder={placeholder || " "}
          required={required ?? undefined}
          type={props.type ?? "text"}
          maxlength={maxLength}
          bind:value
          {onValueChange}
        >
          {#snippet render({ props: part })}
            <input {...part} aria-describedby={textFieldDescriptionReferences(part["aria-describedby"], props["aria-describedby"], supportingText, prefixId, suffixId, countId)} />
          {/snippet}
        </Input>
      {/if}
      {#if suffix}<span {...textFieldPart("suffix")} id={suffixId}>{suffix}</span>{/if}
    </div>
    {#if !adjacentLabel}{@render labelPart()}{/if}
    {#if trailingAdornment || trailingIcon}
      <span {...textFieldPart("trailing-icon")} aria-hidden={trailingAdornment ? undefined : "true"}>{@render (trailingAdornment ?? trailingIcon)?.()}</span>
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
    <div {...textFieldPart("announcement")} role="alert" aria-atomic="true">
      <FieldError {...textFieldPart("error-text")}>
        {#snippet render({ props, state })}
          <div {...props} data-required={required || state.required ? "" : undefined}>
            {errorText || state.message}
          </div>
        {/snippet}
      </FieldError>
    </div>
    {#if countId !== undefined}
      <span {...textFieldPart("count")} aria-hidden="true">{count}</span>
      <span {...textFieldPart("count-description")} id={countId}>{characterCountLabel} {count}</span>
    {/if}
  </div>
</Field>
